"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@mastery/ui/button";
import { Toast, ToastViewport } from "@mastery/ui/toast";
import { Zap, RotateCw, WifiOff } from "lucide-react";
import {
    createUpdateApplier,
    keepFilesInUse,
    serviceWorkerUrls,
    settleUpdate,
    staticFilesInUse,
    watchForUpdates,
    type WorkerLike,
} from "./serviceWorkerClient";
import { pwaText } from "./strings";

/**
 * Remembers that the one-time "ready for offline" notice was shown. One key for the whole origin, not
 * one per app: all apps on devmastery.org share localStorage, and the notice is about the device, so
 * it appears once for the first app opened and never again in the others.
 */
const OFFLINE_READY_KEY = "mastery-offline-ready-shown";

/** Keys of the per-app notice from earlier builds ("rust-mastery-offline-ready-shown"): already seen counts as seen. */
const LEGACY_OFFLINE_READY_SUFFIX = "-offline-ready-shown";

/** A tab left open for hours still learns about a deploy, without asking more often than this. */
const UPDATE_CHECK_INTERVAL_MS = 60 * 60 * 1000;

/** The "ready for offline" notice reads in about three seconds; it stays three times that. */
const OFFLINE_READY_VISIBLE_MS = 9000;

let offlineNoticeShownThisPage = false;

/** Whether this browser has not seen the "ready for offline" notice yet. */
function offlineReadyNoticeDue(): boolean {
    if (offlineNoticeShownThisPage) return false;
    try {
        if (localStorage.getItem(OFFLINE_READY_KEY) !== null) return false;
        for (let i = 0; i < localStorage.length; i++) {
            if (localStorage.key(i)?.endsWith(LEGACY_OFFLINE_READY_SUFFIX)) return false;
        }
        return true;
    } catch {
        return true;
    }
}

/**
 * Recorded when the notice is actually on screen, not when it is queued: toasts wait while a dialog
 * is open, and a player who reloads during the first-visit welcome has not seen it yet. When storage
 * is unavailable (some private modes) it falls back to once per page load rather than never.
 */
function rememberOfflineReadyNoticeShown() {
    offlineNoticeShownThisPage = true;
    try {
        localStorage.setItem(OFFLINE_READY_KEY, new Date().toISOString());
    } catch {
        // Storage blocked: the module flag above still keeps it to one showing per page load.
    }
}

/**
 * `next dev` must never run behind a service worker: a worker left over from trying the production
 * build on the same port would serve cached chunks and hide every edit. Development removes it.
 */
async function removeWorkersInDevelopment() {
    if (!("serviceWorker" in navigator)) return;
    const registrations = await navigator.serviceWorker.getRegistrations();
    await Promise.all(registrations.map(registration => registration.unregister()));
}

export interface PwaRootProps {
    /** The app's id, as in its cache names and storage keys ("rust"). */
    appId: string;
    /** The app's display name, used in the "ready for offline" notice. */
    appName: string;
    language: string;
}

/**
 * Everything the offline support needs at the top of the app, mounted once in the root layout:
 * registers the worker and reports "ready for offline" and "update available".
 */
export function PwaRoot({ appId, appName, language }: PwaRootProps) {
    const t = (key: Parameters<typeof pwaText>[1]) => pwaText(language, key, { app: appName });
    const [updateReady, setUpdateReady] = useState(false);
    const [offlineReady, setOfflineReady] = useState(false);
    const [reloading, setReloading] = useState(false);
    const registrationRef = useRef<ServiceWorkerRegistration | null>(null);
    const applyUpdate = useMemo(() => createUpdateApplier(() => window.location.reload()), []);

    useEffect(() => {
        if (process.env.NODE_ENV !== "production") {
            void removeWorkersInDevelopment().catch(() => undefined);
            return;
        }
        if (!("serviceWorker" in navigator)) return;

        const container = navigator.serviceWorker;
        const { scriptUrl, scope } = serviceWorkerUrls(process.env.NEXT_PUBLIC_BASE_PATH ?? "");
        let disposed = false;
        let stopWatching: () => void = () => undefined;
        let lastUpdateCheck = Date.now();
        // Only the newest waiting worker's answer counts; an older one may answer after it.
        let latestUpdate = 0;

        const onUpdateReady = (worker: WorkerLike) => {
            const update = ++latestUpdate;
            void settleUpdate(worker, process.env.NEXT_PUBLIC_BUILD_ID ?? "").then(outcome => {
                if (disposed || update !== latestUpdate) return;
                // A worker of this page's own build took over quietly: nothing new for the player.
                setUpdateReady(outcome === "notify");
            });
        };

        const register = async () => {
            try {
                // updateViaCache "none": the browser never answers the update check for sw.js from
                // its HTTP cache (Cloudflare's assets may be cached for a while), so a deploy is seen immediately.
                const registration = await container.register(scriptUrl, { scope, updateViaCache: "none" });
                if (disposed) return;
                registrationRef.current = registration;
                stopWatching = watchForUpdates(registration, container, onUpdateReady);
            } catch {
                // No worker (blocked storage, an old browser): the site keeps working online as before.
            }
        };

        // Let the first visit paint and hydrate before the precache starts downloading.
        if (document.readyState === "complete") void register();
        else window.addEventListener("load", () => void register(), { once: true });

        const checkForUpdate = () => {
            const registration = registrationRef.current;
            if (!registration || document.visibilityState !== "visible" || !navigator.onLine) return;
            if (Date.now() - lastUpdateCheck < UPDATE_CHECK_INTERVAL_MS) return;
            lastUpdateCheck = Date.now();
            registration.update().catch(() => undefined);
        };
        document.addEventListener("visibilitychange", checkForUpdate);

        return () => {
            disposed = true;
            stopWatching();
            document.removeEventListener("visibilitychange", checkForUpdate);
        };
    }, [appId]);

    // The worker precaches everything but the language catalogs, so the page names the files it runs on:
    // once a worker is active (which is after it finished precaching), after an update took over, and
    // when the language changes, because `language` changes only once its catalog has arrived.
    useEffect(() => {
        if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
        return keepFilesInUse(
            navigator.serviceWorker,
            () => staticFilesInUse(process.env.NEXT_PUBLIC_BASE_PATH ?? ""),
            () => {
                if (offlineReadyNoticeDue()) setOfflineReady(true);
            },
        );
    }, [language]);

    const reload = useCallback(() => {
        const registration = registrationRef.current;
        if (!registration) {
            window.location.reload();
            return;
        }
        if (applyUpdate(registration, navigator.serviceWorker)) setReloading(true);
    }, [applyUpdate]);

    const closeUpdate = useCallback(() => setUpdateReady(false), []);
    const closeOfflineReady = useCallback(() => setOfflineReady(false), []);

    return (
        <>
            <ToastViewport hotkeyHint={t("toast.hotkey")}>
                {offlineReady && (
                    <Toast
                        tone="lime"
                        icon={<WifiOff />}
                        title={t("ready.title")}
                        closeLabel={t("toast.close")}
                        lang={language}
                        onClose={closeOfflineReady}
                        onShown={rememberOfflineReadyNoticeShown}
                        autoCloseMs={OFFLINE_READY_VISIBLE_MS}>
                        {t("ready.body")}
                    </Toast>
                )}
                {updateReady && (
                    <Toast
                        tone="grape"
                        icon={<Zap />}
                        title={t("update.title")}
                        closeLabel={t("toast.close")}
                        lang={language}
                        onClose={closeUpdate}
                        action={
                            <Button onClick={reload} disabled={reloading}>
                                <RotateCw
                                    className={
                                        reloading ? "h-4 w-4 animate-spin motion-reduce:animate-none" : "h-4 w-4"
                                    }
                                    aria-hidden="true"
                                />
                                {t("update.reload")}
                            </Button>
                        }>
                        {t("update.body")}
                    </Toast>
                )}
            </ToastViewport>
        </>
    );
}
