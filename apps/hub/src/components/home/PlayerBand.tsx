"use client";

import { AppIcon } from "@mastery/app/AppIcon";
import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { useAccount } from "~/components/account/HubAccountProvider";
import { OverviewFacts } from "~/components/progress/Facts";
import { Meter } from "~/components/progress/Meter";
import { useI18n } from "~/contexts/LanguageContext";
import { percentLabel } from "~/lib/format";
import { GAMES } from "~/lib/games";
import type { Overview } from "~/lib/overview";

const RECENT = 3;

/**
 * A returning player's record: the total, the streak and the last few games to go on with. Someone
 * who has not played yet does not get a table of zeros; the band is simply not there. Everything
 * else (every app, activity, exams) is on /progress.
 */
export function PlayerBand({ overview }: { overview: Overview }) {
    const { t, language } = useI18n();
    const account = useAccount();
    if (overview.done === 0) return null;
    const recent = overview.apps
        .filter(app => app.started)
        .sort((a, b) => b.lastAt - a.lastAt)
        .slice(0, RECENT);

    return (
        <section
            id="progress"
            aria-labelledby="progress-title"
            className="mx-auto grid max-w-6xl scroll-mt-20 gap-x-12 gap-y-7 px-4 pt-14 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:items-center">
            <div className="min-w-0">
                <h2
                    id="progress-title"
                    className="font-display text-gm-ink text-[clamp(1.4rem,5vw,2.1rem)] leading-tight text-balance">
                    {t("progress.title")}
                </h2>
                <p className="mt-4 flex items-end gap-3">
                    <span className="font-display text-gm-lime text-[clamp(2.8rem,9vw,4rem)] leading-[0.85] tabular-nums">
                        {overview.done.toLocaleString(language)}
                    </span>
                    <span className="text-gm-ink-soft text-sm leading-tight font-semibold">
                        {t("progress.of", { total: overview.total })}
                        <br />
                        {t("progress.cleared")}
                    </span>
                    <span className="font-display text-gm-ink ms-auto text-xl leading-none tabular-nums">
                        {percentLabel(overview.done, overview.percent, language)}
                    </span>
                </p>
                <Meter
                    size="lg"
                    percent={overview.percent}
                    started
                    label={t("progress.levelsOf", { done: overview.done, total: overview.total })}
                    className="mt-3"
                />
                <div className="mt-4">
                    <OverviewFacts overview={overview} />
                </div>
                {account.session && account.status !== "ready" ? (
                    <p className="text-gm-ink-dim mt-3 text-xs" role="status">
                        {account.status === "offline"
                            ? t("account.offline")
                            : account.status === "loading"
                              ? t("account.loading")
                              : null}
                    </p>
                ) : null}
            </div>

            <div className="min-w-0">
                <ul className="grid gap-2.5">
                    {recent.map(app => {
                        const game = GAMES.find(entry => entry.id === app.id);
                        if (!game) return null;
                        return (
                            <li key={app.id} className={game.palette}>
                                <a
                                    href={game.path}
                                    aria-label={t("games.continue", { game: game.name })}
                                    className="row-link group">
                                    <span className="tile-icon">
                                        <AppIcon name={game.icon} className="h-6 w-6" />
                                    </span>
                                    <span className="flex min-w-0 flex-1 flex-col gap-2">
                                        <span className="flex items-baseline justify-between gap-3">
                                            <span
                                                lang="en"
                                                className="font-display text-gm-ink truncate text-base leading-tight">
                                                {game.name}
                                            </span>
                                            <span className="text-gm-ink-soft shrink-0 text-xs font-semibold tabular-nums">
                                                {t("tile.done", { done: app.done, total: app.total })}
                                            </span>
                                        </span>
                                        <Meter
                                            size="sm"
                                            percent={app.percent}
                                            started
                                            label={t("progress.levelsOf", { done: app.done, total: app.total })}
                                        />
                                    </span>
                                    <ArrowRight
                                        className="text-gm-lime h-5 w-5 shrink-0 transition-transform duration-200 group-hover:translate-x-1 motion-reduce:transition-none rtl:rotate-180 rtl:group-hover:-translate-x-1"
                                        aria-hidden="true"
                                    />
                                </a>
                            </li>
                        );
                    })}
                </ul>
                <Link href="/progress/" className="btn-arcade btn-arcade-sm btn-arcade-night mt-5">
                    {t("progress.details")}
                    <ArrowRight className="text-gm-lime h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                </Link>
            </div>
        </section>
    );
}
