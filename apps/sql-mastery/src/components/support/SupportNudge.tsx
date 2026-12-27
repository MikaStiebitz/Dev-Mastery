"use client";

import { ProSupportOffer, useProSupport } from "@mastery/account/ProSupport";
import { LATE_COPY_FROM } from "@mastery/supporter/nudge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@mastery/ui/dialog";
import { Heart, Server, Sparkles, Unlock } from "lucide-react";
import { usePathname } from "next/navigation";

import { useI18n } from "~/contexts/LanguageContext";
import { supporterCodesConfigured } from "~/lib/support/store";
import { useSupportAsk } from "~/lib/support/useSupportAsk";

import { useSponsor } from "./SupportRoot";
import { SupportLinks } from "./SupportLinks";

/** How long the home page gets to settle before it is asked of the learner. */
const SETTLE_MS = 4000;

/**
 * The firm version of the ask: a dialog on the home page, where the learner lands between sessions
 * and nothing is waiting on their typing. "Later" is always one tap away and never means "never".
 */
export function SupportNudge() {
    const pathname = usePathname();
    const { t } = useI18n();
    const sponsor = useSponsor();
    const proOffer = useProSupport();
    // Only the home page: levels and the playground are places where a learner is mid-task.
    const { open, close, followed, completedLevels } = useSupportAsk({ enabled: pathname === "/", delayMs: SETTLE_MS });

    return (
        <Dialog open={open} onOpenChange={next => !next && close()}>
            <DialogContent className="max-w-md" closeLabel={t("support.dialog.close")}>
                <DialogHeader>
                    <span
                        className="border-gm-gold-edge bg-gm-gold text-gm-void mb-1 flex h-14 w-14 items-center justify-center rounded-[1rem] border-2"
                        aria-hidden="true">
                        <Heart className="h-7 w-7 fill-current" />
                    </span>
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
                    <ul className="text-gm-ink-soft mt-5 flex flex-col gap-2 text-sm">
                        {[
                            { icon: Server, label: t("support.hosting") },
                            { icon: Sparkles, label: t("support.development") },
                            { icon: Unlock, label: t("support.openSource") },
                        ].map(({ icon: Icon, label }) => (
                            <li key={label} className="flex items-center gap-3">
                                <Icon className="text-gm-gold h-4 w-4 shrink-0" aria-hidden="true" />
                                {label}
                            </li>
                        ))}
                    </ul>
                )}

                <SupportLinks
                    className={proOffer ? "mt-3" : "mt-6"}
                    quiet={proOffer !== null}
                    onFollow={() => followed()}
                />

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
