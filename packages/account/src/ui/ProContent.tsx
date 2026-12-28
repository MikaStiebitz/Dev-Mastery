"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

import { Button } from "@mastery/ui/button";

import { installProPack, loadProPack, type ProPackSource } from "../proPack";
import { useOptionalAccountServices } from "../services";
import { useEntitlements } from "../useEntitlements";
import { useOptionalAccountDialog } from "./AccountDialog";
import { ProLock } from "./Pro";

/**
 * A paid level or exam, which the app only ships as a stub: it loads the course's pack (proPack.ts),
 * fills the stubs and then renders `children`. Sits inside `ProGate`, so only someone who may open it
 * gets here.
 */

export interface ProContentProps {
    baseUrl: string;
    app: string;
    course: string;
    /** The paid levels of the course as the app has them: the stubs a pack fills. */
    stubs: readonly { id: string }[];
    /** Does the app have everything this page shows? True for a free level and after a pack arrived. */
    ready: () => boolean;
}

const sourceOf = (
    { baseUrl, app, course }: ProContentProps | ProPrefetchProps,
    authed: ProPackSource["authed"],
): ProPackSource => ({ baseUrl, app, course, authed });

export function ProContent(props: ProContentProps & { children: ReactNode }) {
    const { stubs, ready, children } = props;
    const services = useOptionalAccountServices();
    const dialog = useOptionalAccountDialog();
    const signedIn = services?.signedIn ?? false;
    const [done, setDone] = useState(false);
    const [problem, setProblem] = useState<string | null>(null);
    const [attempt, setAttempt] = useState(0);
    const [mounted, setMounted] = useState(false);
    useEffect(() => setMounted(true), []);

    // The latest props without restarting the download when the page renders again.
    const latest = useRef(props);
    latest.current = props;
    const authed = services?.authed;

    useEffect(() => {
        const { ready: has } = latest.current;
        if (has() || !authed || !latest.current.baseUrl) return;
        let gone = false;
        setProblem(null);
        void loadProPack(sourceOf(latest.current, authed), pack => {
            const ids = new Set(pack.levels.map(level => level.id));
            return latest.current.stubs.every(stub => ids.has(stub.id));
        }).then(result => {
            if (result.ok) installProPack(latest.current.stubs, result.pack);
            if (gone) return;
            if (result.ok) setDone(true);
            else setProblem(result.code);
        });
        return () => {
            gone = true;
        };
    }, [authed, signedIn, attempt, stubs]);

    // A free level is ready from the start; a paid one once its pack is in.
    if (done || ready()) return <>{children}</>;

    const code = problem ?? (services?.enabled && props.baseUrl ? null : "content_unavailable");
    if (!services || !mounted || code === null) return <div className="min-h-[40vh]" aria-busy="true" />;
    if (code === "pro_required") return <ProLock />;

    const { t } = services;
    const signIn = code === "unauthorized";
    const message = signIn ? "proContentSignIn" : code === "network_error" ? "proContentOffline" : "proContentFailed";
    return (
        <section className="gm-panel mx-auto max-w-xl space-y-4 p-6" role="status">
            <p className="text-gm-ink-soft text-sm leading-relaxed">{t(message)}</p>
            {signIn && dialog ? (
                <Button type="button" onClick={() => dialog.openAccount()}>
                    {t("proHaveIt")}
                </Button>
            ) : (
                <Button type="button" onClick={() => setAttempt(value => value + 1)}>
                    {t("proContentRetry")}
                </Button>
            )}
        </section>
    );
}

export type ProPrefetchProps = Pick<ProContentProps, "baseUrl" | "app" | "course" | "stubs">;

/**
 * Fetches a Pro account's course ahead of time, so it is there offline before its first level was
 * opened. Renders nothing.
 */
export function ProPrefetch(props: ProPrefetchProps) {
    const services = useOptionalAccountServices();
    const { pro } = useEntitlements();
    const authed = services?.authed;
    const signedIn = services?.signedIn ?? false;
    const latest = useRef(props);
    latest.current = props;

    useEffect(() => {
        if (!pro || !signedIn || !authed || !latest.current.baseUrl) return;
        void loadProPack(sourceOf(latest.current, authed)).then(result => {
            if (result.ok) installProPack(latest.current.stubs, result.pack);
        });
    }, [pro, signedIn, authed]);

    return null;
}
