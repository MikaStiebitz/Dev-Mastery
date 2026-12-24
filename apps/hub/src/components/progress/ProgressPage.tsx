"use client";

import { AppIcon } from "@mastery/app/AppIcon";
import { separator } from "@mastery/i18n/languages";
import { outOf, percentText } from "@mastery/i18n/numbers";
import { ArrowLeft, ArrowRight, Award, Check, CircleDashed } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";

import { useAccountDialog } from "~/components/account/AccountDialog";
import { useAccount } from "~/components/account/HubAccountProvider";
import { useI18n } from "~/contexts/LanguageContext";
import { formatAgo, percentLabel } from "~/lib/format";
import { GAMES } from "~/lib/games";
import type { AppOverview, TierOverview } from "~/lib/overview";
import { useOverview } from "~/lib/useOverview";

import { ActivityCalendar, CALENDAR_WEEKS } from "./ActivityCalendar";
import { OverviewFacts, SourceNote } from "./Facts";
import { Meter } from "./Meter";
import { PipRow } from "./Pips";

/** The exam and certificate state of one tier, as one short status next to its bar. */
function TierStatus({ tier }: { tier: TierOverview }) {
    const { t, language } = useI18n();
    if (tier.certificatesTotal === 0) return null;
    if (tier.certificates === tier.certificatesTotal) {
        return (
            <span className="text-gm-gold inline-flex items-center gap-1.5 text-xs font-bold">
                <Award className="h-3.5 w-3.5" aria-hidden="true" />
                {t("progress.certificate")}
            </span>
        );
    }
    if (tier.examsPassed > 0) {
        return (
            <span className="text-gm-lime inline-flex items-center gap-1.5 text-xs font-bold">
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                {t("progress.examPassed")}
                {tier.examPercent !== null ? `${separator(language)}${percentText(tier.examPercent, language)}` : ""}
            </span>
        );
    }
    return (
        <span className="text-gm-ink-dim inline-flex items-center gap-1.5 text-xs font-semibold">
            <CircleDashed className="h-3.5 w-3.5" aria-hidden="true" />
            {tier.examPercent !== null ? t("progress.examBest", { percent: tier.examPercent }) : t("progress.examOpen")}
        </span>
    );
}

function AppCard({ app, now }: { app: AppOverview; now: number }) {
    const { t, tn, language } = useI18n();
    const game = GAMES.find(entry => entry.id === app.id);
    if (!game) return null;

    return (
        <li className={`${game.palette} gm-panel flex flex-col gap-5 p-5`}>
            <div className="flex items-center gap-3">
                <span className="border-gm-grape-edge bg-gm-grape text-gm-ink flex h-11 w-11 shrink-0 items-center justify-center rounded-[0.8rem] border-2">
                    <AppIcon name={game.icon} className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                    <h3 lang="en" className="font-display text-gm-ink text-lg leading-tight">
                        {game.name}
                    </h3>
                    <p className="text-gm-ink-dim text-sm tabular-nums">
                        {app.started
                            ? t("progress.levelsOf", { done: app.done, total: app.total })
                            : t("progress.notStarted")}
                    </p>
                </div>
                <p className={`font-display text-2xl tabular-nums ${app.started ? "text-gm-lime" : "text-gm-ink-dim"}`}>
                    {percentLabel(app.done, app.percent, language)}
                </p>
            </div>

            <Meter
                percent={app.percent}
                started={app.started}
                label={t("progress.levelsOf", { done: app.done, total: app.total })}
            />

            <ul className="grid gap-3.5">
                {app.tiers.map(tier => (
                    <li key={tier.tier} className="grid gap-1.5">
                        <div className="flex items-baseline justify-between gap-3">
                            <span className="text-gm-ink text-sm font-bold">{t(`progress.tier.${tier.tier}`)}</span>
                            <span className="text-gm-ink-soft text-sm font-semibold tabular-nums">
                                {outOf(tier.done, tier.total, language)}
                            </span>
                        </div>
                        <div
                            role="img"
                            aria-label={`${t(`progress.tier.${tier.tier}`)}: ${t("progress.levelsOf", { done: tier.done, total: tier.total })}`}>
                            <PipRow
                                cells={app.courses
                                    .filter(course => course.tier === tier.tier)
                                    .flatMap(course => course.cells)}
                            />
                        </div>
                        <TierStatus tier={tier} />
                    </li>
                ))}
            </ul>

            <div className="border-gm-line mt-auto grid gap-3 border-t-2 pt-4">
                {/* Nothing to count before the first level: no "0 of 0 stars". */}
                {app.started ? (
                    <p className="text-gm-ink-soft flex flex-wrap gap-x-4 gap-y-1 text-sm">
                        {app.id === "git" ? (
                            <span>{tn("games.coins", app.coins)}</span>
                        ) : (
                            <span>{t("progress.stars", { stars: app.stars, max: app.done * 3 })}</span>
                        )}
                        {app.lastAt > 0 ? (
                            <span>{t("progress.last", { when: formatAgo(app.lastAt, now, language) })}</span>
                        ) : null}
                    </p>
                ) : null}
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                    <SourceNote source={app.source} />
                    <a href={game.path} className="btn-arcade btn-arcade-sm btn-arcade-night">
                        {t(app.started ? "progress.continueApp" : "progress.startApp", { game: game.name })}
                        <ArrowRight className="text-gm-lime h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                    </a>
                </div>
            </div>
        </li>
    );
}

/**
 * /progress: the whole record in detail. The overall count and the activity calendar on top, then one
 * card per app with its three difficulties, exams and certificates. It reads only what the hub can
 * already see (this origin's saves and the account), so it is a static page like the rest of the hub.
 */
export function ProgressPage() {
    const { t, tn, language } = useI18n();
    const account = useAccount();
    const accountDialog = useAccountDialog();
    const overview = useOverview();

    // The apps played most recently first; the ones not started keep the cabinet's order after them.
    const ordered = useMemo(
        () =>
            [...overview.apps].sort((a, b) => {
                if (a.started !== b.started) return a.started ? -1 : 1;
                return b.lastAt - a.lastAt;
            }),
        [overview.apps],
    );
    const activeDays = Object.values(overview.activity).filter(count => count > 0).length;

    return (
        <div className="mx-auto max-w-6xl px-4 pt-10 pb-24 sm:px-6 sm:pt-14">
            <Link
                href="/"
                className="text-gm-ink-soft hover:text-gm-ink focus-visible:outline-gm-cyan inline-flex items-center gap-2 rounded-lg text-sm font-semibold focus-visible:outline-3 focus-visible:outline-offset-4">
                <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                {t("progress.page.back")}
            </Link>

            <h1 className="font-display text-gm-ink mt-5 text-[clamp(2rem,6vw,3.6rem)] leading-[1.02] text-balance max-sm:[overflow-wrap:anywhere]">
                {t("progress.page.title")}
            </h1>
            <p className="text-gm-ink-soft mt-4 max-w-[40rem] text-lg leading-relaxed text-pretty">
                {t("progress.page.lede")}
            </p>

            <section
                aria-labelledby="overall-title"
                className="gm-panel mt-8 grid gap-8 p-5 sm:p-7 lg:grid-cols-[1fr_1.15fr] lg:gap-12">
                <div>
                    <h2 id="overall-title" className="sr-only">
                        {t("progress.overall")}
                    </h2>
                    <p className="flex items-baseline gap-x-3">
                        <span className="font-display text-gm-ink text-[clamp(3.2rem,12vw,5.5rem)] leading-none tabular-nums">
                            {overview.done.toLocaleString(language)}
                        </span>
                        <span className="text-gm-ink-soft text-base leading-tight font-semibold">
                            {t("progress.of", { total: overview.total })}
                            <br />
                            {t("progress.cleared")}
                        </span>
                    </p>
                    <Meter
                        size="lg"
                        percent={overview.percent}
                        started={overview.done > 0}
                        label={t("progress.levelsOf", { done: overview.done, total: overview.total })}
                        className="mt-5"
                    />
                    <p className="font-display text-gm-lime mt-3 text-2xl tabular-nums">
                        {percentLabel(overview.done, overview.percent, language)}
                    </p>
                    <p className="text-gm-ink-soft mt-4 text-sm leading-relaxed">
                        {t("progress.overall.levels", {
                            apps: overview.appsStarted,
                            allApps: overview.apps.length,
                        })}
                        {overview.stars > 0
                            ? `${separator(language)}${tn("progress.overall.stars", overview.stars)}`
                            : ""}
                        {overview.coins > 0
                            ? `${separator(language)}${tn("progress.overall.coins", overview.coins)}`
                            : ""}
                    </p>
                    <div className="mt-4">
                        <OverviewFacts overview={overview} />
                    </div>
                </div>

                <section aria-labelledby="activity-title">
                    <h2 id="activity-title" className="font-display text-gm-ink text-xl">
                        {t("progress.activity.title")}
                    </h2>
                    <p className="text-gm-ink-dim mt-1 mb-4 text-sm">
                        {t("progress.activity.lede", { weeks: CALENDAR_WEEKS })}
                    </p>
                    <ActivityCalendar activity={overview.activity} now={overview.now} />
                    <p className="text-gm-ink-soft mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm font-semibold">
                        <span>
                            {activeDays > 0 ? tn("progress.activity.days", activeDays) : t("progress.activity.none")}
                        </span>
                        {overview.streak.best > 0 ? (
                            <span>{tn("progress.activity.best", overview.streak.best)}</span>
                        ) : null}
                    </p>
                    {overview.apps.some(app => app.id === "git" && app.started) ? (
                        <p className="text-gm-ink-dim mt-2 text-xs leading-relaxed">{t("progress.activity.note")}</p>
                    ) : null}
                </section>
            </section>

            {account.enabled && !account.session ? (
                <p className="text-gm-ink-soft mt-4 text-sm">
                    {t("progress.signInHint")}{" "}
                    {accountDialog ? (
                        // Right here, in the dialog: no detour over the home page.
                        <button
                            type="button"
                            onClick={accountDialog.openAccount}
                            aria-haspopup="dialog"
                            className="text-gm-lime focus-visible:outline-gm-cyan cursor-pointer rounded font-semibold underline underline-offset-4 focus-visible:outline-3 focus-visible:outline-offset-2">
                            {t("progress.signInLink")}
                        </button>
                    ) : (
                        <Link href="/#progress" className="text-gm-lime font-semibold underline underline-offset-4">
                            {t("progress.signInLink")}
                        </Link>
                    )}
                </p>
            ) : null}
            {account.session ? (
                <p className="mt-4 text-sm">
                    <Link href="/certificates/" className="text-gm-lime font-semibold underline underline-offset-4">
                        {t("cert.manage")}
                    </Link>
                </p>
            ) : null}
            {account.session && account.status === "offline" ? (
                <p className="text-gm-coral mt-4 text-sm">{t("progress.accountOffline")}</p>
            ) : null}
            {account.session && account.status === "loading" ? (
                <p className="text-gm-ink-dim mt-4 text-sm" role="status">
                    {t("progress.accountLoading")}
                </p>
            ) : null}

            <section aria-labelledby="apps-title" className="mt-14">
                <h2 id="apps-title" className="font-display text-gm-ink text-[clamp(1.5rem,4vw,2.2rem)] leading-[1.05]">
                    {t("progress.apps.title")}
                </h2>
                <p className="text-gm-ink-soft mt-3 max-w-[36rem] leading-relaxed">{t("progress.apps.lede")}</p>
                <ul className="mt-6 grid gap-5 md:grid-cols-2" lang={language}>
                    {ordered.map(app => (
                        <AppCard key={app.id} app={app} now={overview.now || Date.now()} />
                    ))}
                </ul>
            </section>
        </div>
    );
}
