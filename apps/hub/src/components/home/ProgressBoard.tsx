"use client";

import { AppIcon } from "@mastery/app/AppIcon";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";

import { AccountPanel } from "~/components/account/AccountPanel";
import { useAccount } from "~/components/account/HubAccountProvider";
import { Meter } from "~/components/progress/Meter";
import { OverviewFacts, SourceNote, TierFacts } from "~/components/progress/Facts";
import { Pips } from "~/components/progress/Pips";
import { useI18n } from "~/contexts/LanguageContext";
import { percentLabel } from "~/lib/format";
import { GAMES } from "~/lib/games";
import { useOverview } from "~/lib/useOverview";

/**
 * Every app's progress in one place, next to the account. The big number is what has been cleared
 * of everything there is; below it each app that was started shows its share, its three
 * difficulties and one square per level. An app not started yet is one short row (its cabinet is
 * right above), so eleven apps do not become eleven empty panels on a phone. The details
 * (activity, exams, stars) are on /progress.
 */
export function ProgressBoard() {
    const { t, tn } = useI18n();
    const account = useAccount();
    const overview = useOverview();
    // What was played comes first, the most recent on top (like /progress); the rest keeps the cabinets' order.
    const ordered = useMemo(
        () =>
            [...overview.apps].sort((a, b) => {
                if (a.started !== b.started) return a.started ? -1 : 1;
                return b.lastAt - a.lastAt;
            }),
        [overview.apps],
    );

    return (
        <section
            id="progress"
            aria-labelledby="progress-title"
            className="mx-auto max-w-6xl scroll-mt-20 px-4 pb-24 sm:px-6">
            <div className="grid gap-8 lg:grid-cols-[3fr_2fr] lg:items-start">
                <div>
                    <h2
                        id="progress-title"
                        className="font-display text-gm-ink text-[clamp(1.6rem,4vw,2.6rem)] leading-[1.05] text-balance max-sm:[overflow-wrap:anywhere]">
                        {t("progress.title")}
                    </h2>
                    <p className="text-gm-ink-soft mt-4 max-w-[36rem] leading-relaxed">{t("progress.intro")}</p>

                    <div className="gm-panel mt-6 p-5 sm:p-6">
                        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
                            <p className="flex items-baseline gap-x-3">
                                <span className="font-display text-gm-ink text-[clamp(2.6rem,9vw,4rem)] leading-none tabular-nums">
                                    {overview.done}
                                </span>
                                <span className="text-gm-ink-soft text-sm leading-tight font-semibold">
                                    {t("progress.of", { total: overview.total })}
                                    <br />
                                    {t("progress.cleared")}
                                </span>
                            </p>
                            <p className="font-display text-gm-lime text-[clamp(1.5rem,5vw,2.2rem)] leading-none tabular-nums">
                                {t("progress.percent", { percent: percentLabel(overview.done, overview.percent) })}
                            </p>
                        </div>
                        <Meter
                            size="lg"
                            percent={overview.percent}
                            started={overview.done > 0}
                            label={t("progress.levelsOf", { done: overview.done, total: overview.total })}
                            className="mt-4"
                        />
                        <div className="mt-4">
                            {overview.done > 0 ? (
                                <OverviewFacts overview={overview} />
                            ) : (
                                <p className="text-gm-ink-soft text-sm">{t("progress.none")}</p>
                            )}
                        </div>
                    </div>

                    <ul className="mt-5 grid gap-3">
                        {ordered.map(app => {
                            const game = GAMES.find(entry => entry.id === app.id);
                            if (!game) return null;
                            if (!app.started) {
                                return (
                                    <li key={game.id} className={game.palette}>
                                        <a
                                            href={game.path}
                                            className="gm-panel group/row hover:border-gm-grape-hi focus-visible:outline-gm-cyan flex min-h-16 items-center gap-3 px-4 py-3 transition-colors duration-150 focus-visible:outline-3 focus-visible:outline-offset-2">
                                            <span className="border-gm-grape-edge bg-gm-grape text-gm-ink flex h-10 w-10 shrink-0 items-center justify-center rounded-[0.8rem] border-2">
                                                <AppIcon name={game.icon} className="h-5 w-5" />
                                            </span>
                                            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                                                <span className="font-display text-gm-ink text-base leading-tight">
                                                    {game.name}
                                                </span>
                                                <span className="text-gm-ink-dim text-xs tabular-nums">
                                                    {tn("progress.levels", app.total)} · {t("games.fresh")}
                                                </span>
                                            </span>
                                            <span className="text-gm-ink-soft group-hover/row:text-gm-ink inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold">
                                                <span className="max-sm:sr-only">{t("progress.play")}</span>
                                                <ArrowRight
                                                    className="text-gm-lime h-4 w-4 rtl:rotate-180"
                                                    aria-hidden="true"
                                                />
                                            </span>
                                        </a>
                                    </li>
                                );
                            }
                            return (
                                <li key={game.id} className={`${game.palette} gm-panel grid gap-3 p-4`}>
                                    <div className="flex items-center gap-3">
                                        <span className="border-gm-grape-edge bg-gm-grape text-gm-ink flex h-10 w-10 shrink-0 items-center justify-center rounded-[0.8rem] border-2">
                                            <AppIcon name={game.icon} className="h-5 w-5" />
                                        </span>
                                        <span className="font-display text-gm-ink min-w-0 flex-1 text-lg leading-tight">
                                            {game.name}
                                        </span>
                                        <span className="font-display text-gm-lime text-xl tabular-nums">
                                            {t("progress.percent", { percent: percentLabel(app.done, app.percent) })}
                                        </span>
                                    </div>
                                    <div
                                        role="img"
                                        aria-label={t("progress.levelsOf", { done: app.done, total: app.total })}>
                                        <Pips app={app} size="sm" />
                                    </div>
                                    <TierFacts app={app} />
                                    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                                        <SourceNote source={app.source} />
                                        <a href={game.path} className="btn-arcade btn-arcade-sm btn-arcade-night">
                                            {t("games.continue", { game: game.name })}
                                            <ArrowRight
                                                className="text-gm-lime h-4 w-4 rtl:rotate-180"
                                                aria-hidden="true"
                                            />
                                        </a>
                                    </div>
                                </li>
                            );
                        })}
                    </ul>

                    <div className="mt-5">
                        <Link href="/progress/" className="btn-arcade btn-arcade-lime">
                            {t("progress.details")}
                            <ArrowRight className="h-5 w-5 rtl:rotate-180" aria-hidden="true" />
                        </Link>
                    </div>

                    {account.session && account.status === "offline" ? (
                        <p className="text-gm-ink-dim mt-3 text-xs">{t("account.offline")}</p>
                    ) : null}
                    {account.session && account.status === "loading" ? (
                        <p className="text-gm-ink-dim mt-3 text-xs" role="status">
                            {t("account.loading")}
                        </p>
                    ) : null}
                </div>

                <div className="lg:sticky lg:top-24">
                    <AccountPanel />
                </div>
            </div>
        </section>
    );
}
