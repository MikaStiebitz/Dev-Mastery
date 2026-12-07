"use client";

import type { LeaderboardProfile } from "@mastery/account";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@mastery/ui/dialog";
import { Lock } from "lucide-react";

import { useI18n } from "~/contexts/LanguageContext";
import { XP_PER_LEVEL } from "~/lib/progress";
import { getRankStatus } from "~/lib/ranks";

import { ACHIEVEMENT_ICONS, ACHIEVEMENT_ORDER } from "../achievements/achievementIcons";

/** Another player, as the board knows them: rank title, numbers and every achievement. */
export function PlayerDialog({
    username,
    profile,
    onClose,
}: {
    username: string | null;
    profile: LeaderboardProfile | null;
    onClose: () => void;
}) {
    const { t, language } = useI18n();
    const open = username !== null && profile !== null;
    const unlocked = new Set(profile?.achievements ?? []);
    const since = profile
        ? new Date(profile.since).toLocaleDateString(language, { year: "numeric", month: "long" })
        : "";

    return (
        <Dialog open={open} onOpenChange={next => !next && onClose()}>
            <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-lg">
                {username && profile && (
                    <>
                        <DialogHeader>
                            <DialogTitle className="[overflow-wrap:anywhere]">{username}</DialogTitle>
                            <DialogDescription>
                                {t(`rank.${getRankStatus(profile.levels * XP_PER_LEVEL).rank.id}`)} ·{" "}
                                {t("leaderboard.profile.since", { date: since })}
                            </DialogDescription>
                        </DialogHeader>

                        <dl className="mt-4 grid grid-cols-2 gap-3">
                            <div className="gm-inset p-3">
                                <dt className="text-gm-ink-dim text-xs uppercase">{t("leaderboard.colScore")}</dt>
                                <dd className="font-display text-gm-ink text-2xl tabular-nums">{profile.score}</dd>
                            </div>
                            <div className="gm-inset p-3">
                                <dt className="text-gm-ink-dim text-xs uppercase">{t("leaderboard.colLevels")}</dt>
                                <dd className="font-display text-gm-ink text-2xl tabular-nums">{profile.levels}</dd>
                            </div>
                        </dl>

                        <section aria-labelledby="profile-achievements" className="mt-5">
                            <h3 id="profile-achievements" className="text-gm-ink mb-2 text-sm font-semibold">
                                {t("leaderboard.profile.achievements", {
                                    count: ACHIEVEMENT_ORDER.filter(id => unlocked.has(id)).length,
                                    total: ACHIEVEMENT_ORDER.length,
                                })}
                            </h3>
                            <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                {ACHIEVEMENT_ORDER.map(id => {
                                    const done = unlocked.has(id);
                                    const Icon = ACHIEVEMENT_ICONS[id];
                                    return (
                                        <li
                                            key={id}
                                            className={`gm-inset flex items-center gap-2 p-2 ${done ? "" : "opacity-50"}`}>
                                            <span
                                                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] border-2 ${
                                                    done
                                                        ? "border-gm-gold-edge bg-gm-gold text-gm-void"
                                                        : "border-gm-line bg-gm-night text-gm-ink-dim"
                                                }`}
                                                aria-hidden="true">
                                                {done ? <Icon className="h-4 w-4" /> : <Lock className="h-3.5 w-3.5" />}
                                            </span>
                                            <span className="text-gm-ink text-sm font-semibold">
                                                {t(`achievement.${id}.name`)}
                                                <span className="sr-only">
                                                    {" "}
                                                    (
                                                    {done
                                                        ? t("achievements.state.unlocked")
                                                        : t("achievements.state.locked")}
                                                    )
                                                </span>
                                            </span>
                                        </li>
                                    );
                                })}
                            </ul>
                        </section>
                    </>
                )}
            </DialogContent>
        </Dialog>
    );
}
