"use client";

import { ProSupportOffer, useProSupport } from "@mastery/account/ProSupport";
import { afterClick, afterShown, isNudgeDue, LATE_COPY_FROM } from "@mastery/supporter/nudge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@mastery/ui/dialog";
import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import { useI18n } from "~/contexts/LanguageContext";
import { useSavedProgress } from "~/lib/progress";
import {
    ensureFirstSeen,
    readNudgeState,
    supporterCodesConfigured,
    useNudgeState,
    useSupporter,
    writeNudgeState,
} from "~/lib/support";

import { HeartBadge, SponsorDialog, SupportLinks, SupportReasons } from "./SponsorDialog";

interface SponsorContextValue {
    openSponsor: () => void;
}

const SponsorContext = createContext<SponsorContextValue | null>(null);

/** Opens the sponsor dialog from anywhere inside `<SupportRoot>`; null outside it (a test). */
export function useSponsor(): SponsorContextValue | null {
    return useContext(SponsorContext);
}

/** How long the home page gets to settle before it asks. */
const SETTLE_MS = 4000;
/** How long to wait before trying again when a dialog is in the way. */
const RETRY_MS = 3000;

/**
 * The ask, on the same schedule as in every Mastery app (`@mastery/supporter/nudge`): not before a
 * handful of solved levels, never for a supporter, and every time it is shown the next one waits
 * longer. The hub counts the levels solved in every app on this device.
 */
function SupportNudge() {
    const { t } = useI18n();
    const pathname = usePathname();
    const sponsor = useSponsor();
    const progress = useSavedProgress();
    const supporter = useSupporter();
    const state = useNudgeState();
    const proOffer = useProSupport();
    const [open, setOpen] = useState(false);

    const enabled = pathname === "/";
    const completedLevels = Object.values(progress).reduce((sum, snapshot) => sum + (snapshot?.levels ?? 0), 0);
    const isSupporter = supporter !== null;

    useEffect(() => {
        if (enabled) ensureFirstSeen();
    }, [enabled]);

    const due = enabled && isNudgeDue({ completedLevels, isSupporter, inClass: false, state, now: new Date() });

    useEffect(() => {
        if (!due || open) return;
        let timer: number;
        const attempt = () => {
            const current = readNudgeState();
            if (!isNudgeDue({ completedLevels, isSupporter, inClass: false, state: current, now: new Date() })) return;
            // Never on top of a dialog the visitor opened, and not in a hidden tab.
            if (document.visibilityState !== "visible" || document.querySelector('[role="dialog"]')) {
                timer = window.setTimeout(attempt, RETRY_MS);
                return;
            }
            writeNudgeState(afterShown(current, new Date()));
            setOpen(true);
        };
        timer = window.setTimeout(attempt, SETTLE_MS);
        return () => window.clearTimeout(timer);
    }, [due, open, completedLevels, isSupporter]);

    const close = useCallback(() => setOpen(false), []);
    /** A sponsor link was opened: the visitor is on their way, so the next ask waits two months. */
    const followed = useCallback(() => writeNudgeState(afterClick(readNudgeState(), new Date())), []);

    return (
        <Dialog open={open && !isSupporter} onOpenChange={next => !next && close()}>
            <DialogContent className="flex max-w-md flex-col" closeLabel={t("support.dialog.close")}>
                <DialogHeader>
                    <HeartBadge />
                    <DialogTitle>{t("support.nudge.title")}</DialogTitle>
                    <DialogDescription className="text-base">
                        {proOffer?.nudge(completedLevels) ??
                            t(
                                completedLevels >= LATE_COPY_FROM
                                    ? "support.nudge.body.late"
                                    : "support.nudge.body.early",
                                { count: completedLevels },
                            )}
                    </DialogDescription>
                </DialogHeader>
                {proOffer ? (
                    <ProSupportOffer
                        className="mt-5"
                        onFollow={() => {
                            followed();
                            close();
                        }}
                    />
                ) : (
                    <div className="mt-5">
                        <SupportReasons />
                    </div>
                )}
                <SupportLinks className={proOffer ? "mt-3" : "mt-6"} quiet={proOffer !== null} onFollow={followed} />
                <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                    <button type="button" onClick={close} className="btn-arcade btn-arcade-night btn-arcade-sm flex-1">
                        {t("support.nudge.later")}
                    </button>
                    {supporterCodesConfigured() && sponsor && (
                        <button
                            type="button"
                            onClick={() => {
                                close();
                                sponsor.openSponsor();
                            }}
                            className="text-gm-ink-soft hover:text-gm-ink focus-visible:outline-gm-cyan min-h-11 flex-1 cursor-pointer rounded-[0.7rem] px-3 text-sm font-semibold focus-visible:outline-3 focus-visible:outline-offset-2">
                            {t("support.nudge.already")}
                        </button>
                    )}
                </div>
                <p className="text-gm-ink-dim mt-4 text-center text-xs">{t("support.nudge.note")}</p>
            </DialogContent>
        </Dialog>
    );
}

/** Sponsoring around the whole hub: the one sponsor dialog and the occasional ask on the home page. */
export function SupportRoot({ children }: { children: ReactNode }) {
    const [open, setOpen] = useState(false);
    const value = useMemo(() => ({ openSponsor: () => setOpen(true) }), []);
    return (
        <SponsorContext.Provider value={value}>
            {children}
            <SponsorDialog open={open} onOpenChange={setOpen} />
            <SupportNudge />
        </SponsorContext.Provider>
    );
}
