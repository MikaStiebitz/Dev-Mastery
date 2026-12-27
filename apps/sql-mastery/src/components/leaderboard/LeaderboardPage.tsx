"use client";

import type { ApiFailure, Leaderboard } from "@mastery/account";
import { useOptionalAccount } from "@mastery/account/AuthProvider";
import { useOptionalAccountDialog } from "@mastery/account/AccountDialog";
import { Loader2, RefreshCw, Trophy, UserRound } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { useI18n } from "~/contexts/LanguageContext";
import { leaderboardApi, rivalHint } from "~/lib/leaderboardApi";
import { XP_PER_LEVEL, useHydrated } from "~/lib/progress";
import { getRankStatus } from "~/lib/ranks";

import { AchievementStrip } from "../achievements/AchievementStrip";
import { PageLayout } from "../layout/PageLayout";
import { PlayerDialog } from "./PlayerDialog";

type Load = { state: "loading" } | { state: "error"; failure: ApiFailure } | { state: "ready"; data: Leaderboard };

/** Gold, silver and bronze tones for the first three places; everything else stays quiet. */
function placeTone(rank: number): string {
    if (rank === 1) return "text-gm-gold font-bold";
    if (rank === 2) return "text-gm-ink font-bold";
    if (rank === 3) return "text-gm-coral font-bold";
    return "text-gm-ink-soft";
}

function LeaderboardView() {
    const { t, language } = useI18n();
    const account = useOptionalAccount();
    const dialog = useOptionalAccountDialog();
    const signedIn = account?.signedIn === true && account.username !== null;
    const [load, setLoad] = useState<Load>({ state: "loading" });
    const [toggling, setToggling] = useState(false);
    const [openPlayer, setOpenPlayer] = useState<string | null>(null);
    const latest = useRef(0);

    const refresh = useCallback(async () => {
        const ticket = ++latest.current;
        setLoad(current => (current.state === "ready" ? current : { state: "loading" }));
        // A signed-in caller also gets their own live standing; an expired session is retried as a guest.
        let result = account?.signedIn ? await account.authed(token => leaderboardApi.fetch(token)) : null;
        if (!result || !result.ok) result = await leaderboardApi.fetch();
        if (ticket !== latest.current) return;
        setLoad(result.ok ? { state: "ready", data: result } : { state: "error", failure: result });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [account?.signedIn, account?.authed]);

    // Reload when signing in or out, so "your standing" appears and disappears with the session.
    useEffect(() => {
        void refresh();
    }, [refresh]);

    const toggleHidden = async (hidden: boolean) => {
        if (!account) return;
        setToggling(true);
        const result = await account.authed(token => leaderboardApi.setHidden(token, hidden));
        setToggling(false);
        if (result.ok) await refresh();
    };

    const data = load.state === "ready" ? load.data : null;
    const me = data?.me ?? null;
    const hint = useMemo(
        () => (data && me ? rivalHint({ score: me.score, rank: me.rank, hidden: me.hidden }, data.top) : null),
        [data, me],
    );

    if (load.state === "loading") {
        return (
            <div className="flex items-center gap-2" role="status">
                <Loader2 className="text-gm-cyan h-5 w-5 animate-spin" aria-hidden="true" />
                <span className="text-gm-ink-soft">{t("leaderboard.loading")}</span>
            </div>
        );
    }

    if (load.state === "error" || !data) {
        // A Worker that was not updated yet has no app boards: a different sentence than a flaky network.
        const missing = load.state === "error" && (load.failure.status === 404 || load.failure.code === "unknown_app");
        return (
            <div className="space-y-3" role="alert">
                <p className="text-gm-coral">{missing ? t("leaderboard.unavailable") : t("leaderboard.error")}</p>
                <button
                    type="button"
                    className="btn-arcade btn-arcade-sm btn-arcade-night"
                    onClick={() => void refresh()}>
                    <RefreshCw className="h-4 w-4" aria-hidden="true" />
                    {t("leaderboard.retry")}
                </button>
            </div>
        );
    }

    const updated = new Date(data.generatedAt).toLocaleTimeString(language, { hour: "2-digit", minute: "2-digit" });
    const mine = signedIn ? account?.username : null;
    const hintText =
        hint === null
            ? null
            : hint.kind === "ahead"
              ? t("leaderboard.rivalAhead", { name: hint.name, points: hint.points })
              : hint.kind === "top"
                ? t("leaderboard.rivalTop", { points: hint.points, count: hint.count })
                : t("leaderboard.rivalLead", { points: hint.points });

    return (
        <>
            <div className="sheet mb-6 space-y-3 p-4">
                {signedIn && me ? (
                    <>
                        <p
                            className="text-gm-ink flex items-center gap-2 font-semibold"
                            data-testid="leaderboard-standing">
                            <UserRound className="text-gm-cyan h-4 w-4" aria-hidden="true" />
                            {me.hidden
                                ? t("leaderboard.standingHidden")
                                : me.rank === null
                                  ? t("leaderboard.standingNone")
                                  : t("leaderboard.standing", { rank: me.rank, total: data.total })}
                        </p>
                        {hintText && <p className="text-gm-ink-soft text-sm">{hintText}</p>}
                        <label className="flex cursor-pointer items-start gap-3">
                            <button
                                type="button"
                                role="switch"
                                aria-checked={!me.hidden}
                                disabled={toggling}
                                onClick={() => void toggleHidden(!me.hidden)}
                                className={`focus-visible:outline-gm-cyan relative mt-0.5 h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 transition-colors focus-visible:outline-3 focus-visible:outline-offset-2 ${
                                    me.hidden ? "border-gm-line bg-gm-void" : "border-gm-lime-edge bg-gm-lime"
                                }`}>
                                <span
                                    className={`bg-gm-ink absolute top-0.5 h-4 w-4 rounded-full transition-[inset-inline-start] ${
                                        me.hidden ? "start-0.5" : "start-5"
                                    }`}
                                    aria-hidden="true"
                                />
                                <span className="sr-only">{t("leaderboard.toggle")}</span>
                            </button>
                            <span>
                                <span className="text-gm-ink block text-sm font-semibold">
                                    {t("leaderboard.toggle")}
                                </span>
                                <span className="text-gm-ink-dim block text-xs">{t("leaderboard.toggleHint")}</span>
                            </span>
                        </label>
                    </>
                ) : (
                    <button type="button" className="btn-arcade btn-arcade-sm" onClick={() => dialog?.openAccount()}>
                        <UserRound className="h-4 w-4" aria-hidden="true" />
                        {t("leaderboard.signInCta")}
                    </button>
                )}
            </div>

            {data.top.length === 0 ? (
                <p className="text-gm-ink-soft">{t("leaderboard.empty")}</p>
            ) : (
                <section className="sheet overflow-hidden shadow-[0_6px_0_var(--color-gm-line)]">
                    <div className="sheet-head">
                        <span className="sheet-tab">{String(data.top.length).padStart(2, "0")}</span>
                        <h2 className="sheet-title">{t("leaderboard.title")}</h2>
                    </div>
                    <div
                        aria-hidden="true"
                        className="text-gm-ink-dim border-gm-rule grid grid-cols-[2.5rem_minmax(0,1fr)_auto] items-center gap-3 border-b px-4 py-2 text-xs uppercase sm:grid-cols-[2.5rem_minmax(0,1fr)_4rem_5rem]">
                        <span>{t("leaderboard.colRank")}</span>
                        <span>{t("leaderboard.colPlayer")}</span>
                        <span className="hidden text-end sm:block">{t("leaderboard.colLevels")}</span>
                        <span className="text-end">{t("leaderboard.colScore")}</span>
                    </div>
                    <ol data-testid="leaderboard-list">
                        {data.top.map(entry => {
                            const isMe = mine === entry.username;
                            return (
                                <li key={entry.username} className="border-gm-rule border-b last:border-b-0">
                                    <button
                                        type="button"
                                        onClick={() => setOpenPlayer(entry.username)}
                                        aria-label={t("leaderboard.viewProfile", { name: entry.username })}
                                        data-me={isMe || undefined}
                                        className={`hover:bg-gm-deep focus-visible:outline-gm-cyan grid w-full cursor-pointer grid-cols-[2.5rem_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 text-start transition-colors focus-visible:outline-3 focus-visible:-outline-offset-2 sm:grid-cols-[2.5rem_minmax(0,1fr)_4rem_5rem] ${
                                            isMe ? "bg-gm-deep" : ""
                                        }`}>
                                        <span className={`tabular-nums ${placeTone(entry.rank)}`}>{entry.rank}</span>
                                        <span className="min-w-0">
                                            <span className="text-gm-ink block font-semibold [overflow-wrap:anywhere]">
                                                {entry.username}
                                                {isMe && (
                                                    <span className="bg-gm-grape text-gm-ink ms-2 rounded-full px-2 py-0.5 text-xs">
                                                        {t("leaderboard.you")}
                                                    </span>
                                                )}
                                            </span>
                                            <span className="text-gm-ink-dim block text-xs">
                                                {t(`rank.${getRankStatus(entry.levels * XP_PER_LEVEL).rank.id}`)}
                                            </span>
                                            <AchievementStrip ids={entry.achievements} className="mt-1" />
                                        </span>
                                        <span className="text-gm-ink-soft hidden text-end tabular-nums sm:block">
                                            {entry.levels}
                                        </span>
                                        <span className="text-gm-ink text-end font-semibold tabular-nums">
                                            {entry.score}
                                        </span>
                                    </button>
                                </li>
                            );
                        })}
                    </ol>
                </section>
            )}

            <p className="text-gm-ink-dim mt-6 text-xs">{t("leaderboard.footnote")}</p>
            <p className="text-gm-ink-dim mt-1 text-xs">{t("leaderboard.updated", { time: updated })}</p>

            <PlayerDialog
                username={openPlayer}
                profile={openPlayer ? (data.profiles[openPlayer] ?? null) : null}
                onClose={() => setOpenPlayer(null)}
            />
        </>
    );
}

/** /leaderboard/: the board of everyone on an account who has not switched it off. */
export function LeaderboardPage() {
    const { t } = useI18n();
    const account = useOptionalAccount();
    const hydrated = useHydrated();
    const enabled = account?.enabled === true;

    return (
        <PageLayout>
            <section className="container mx-auto px-4 pt-10 pb-24 sm:pt-14">
                <div className="mx-auto max-w-3xl">
                    <h1 className="font-display text-gm-ink flex items-center gap-3 text-[clamp(2rem,5vw,3.25rem)] leading-none tracking-[0.01em] [overflow-wrap:anywhere] sm:[overflow-wrap:normal]">
                        <Trophy className="text-gm-gold h-8 w-8 shrink-0" aria-hidden="true" />
                        <span className="min-w-0 [text-wrap:balance]">{t("leaderboard.title")}</span>
                    </h1>
                    <p className="text-gm-ink-soft mt-4 mb-4 max-w-[42rem] text-lg leading-relaxed text-pretty">
                        {t("leaderboard.subtitle")}
                    </p>
                    <p className="mb-8">
                        <Link
                            href="/achievements/"
                            className="text-gm-cyan hover:text-gm-ink focus-visible:outline-gm-cyan text-sm font-semibold underline underline-offset-4 focus-visible:outline-3 focus-visible:outline-offset-2">
                            {t("leaderboard.toAchievements")}
                        </Link>
                    </p>

                    {/* Sessions live in localStorage, so the static HTML cannot know whether anyone is signed in. */}
                    {!hydrated ? null : enabled ? (
                        <LeaderboardView />
                    ) : (
                        <p className="text-gm-ink-soft">{t("leaderboard.disabled")}</p>
                    )}
                </div>
            </section>
        </PageLayout>
    );
}
