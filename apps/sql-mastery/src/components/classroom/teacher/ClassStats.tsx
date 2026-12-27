"use client";

import type { TeacherClassDetail } from "@mastery/account";
import { separator } from "@mastery/i18n/languages";
import { outOf } from "@mastery/i18n/numbers";
import Link from "next/link";
import { useMemo, useState } from "react";

import { useI18n } from "~/contexts/LanguageContext";
import { findLevel, levelCode, levelPath } from "~/content";
import { classOverview, difficulty, formatDuration, levelStats, type LevelStats } from "~/lib/classStats";

type Order = "plan" | "hardest" | "least";

/**
 * The class at a glance, then one row per level: how many finished it, the stars, failed tries per
 * completion, how often the hints were opened, the median time, who is on it now and who is late.
 * Everything comes from the dashboard already loaded; nothing here asks the Worker.
 */
export function ClassStats({ detail, loadedAt }: { detail: TeacherClassDetail; loadedAt: number }) {
    const { t, pick, language } = useI18n();
    const [order, setOrder] = useState<Order>("plan");
    const overview = useMemo(() => classOverview(detail, loadedAt), [detail, loadedAt]);
    const rows = useMemo(() => {
        const all = detail.levels.map(id => levelStats(detail, id, loadedAt));
        if (order === "hardest") return [...all].sort((a, b) => difficulty(b) - difficulty(a));
        if (order === "least") return [...all].sort((a, b) => a.done - b.done);
        return all;
    }, [detail, loadedAt, order]);

    const percent = (value: number) => new Intl.NumberFormat(language, { style: "percent" }).format(value);
    const decimal = (value: number) => new Intl.NumberFormat(language, { maximumFractionDigits: 1 }).format(value);

    if (detail.members.length === 0) {
        return <p className="gm-inset text-gm-ink-soft p-5 leading-relaxed">{t("classTeach.stats.noMembers")}</p>;
    }

    return (
        <div className="space-y-6">
            <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <Kpi
                    label={t("classTeach.stats.progress")}
                    value={percent(overview.progress)}
                    bar={overview.progress}
                />
                <Kpi
                    label={t("classTeach.stats.finished")}
                    value={outOf(overview.finished, overview.members, language)}
                    tone={overview.finished > 0 ? "lime" : undefined}
                />
                <Kpi label={t("classTeach.stats.working")} value={overview.workingNow.toLocaleString(language)} />
                <Kpi
                    label={t("classTeach.stats.stuck")}
                    value={overview.stuckNow.toLocaleString(language)}
                    tone={overview.stuckNow > 0 ? "coral" : undefined}
                />
            </dl>

            {overview.hardest.length > 0 && (
                <section aria-labelledby="hardest-title" className="gm-inset p-4">
                    <h3 id="hardest-title" className="text-gm-ink text-sm font-semibold">
                        {t("classTeach.stats.hardest")}
                    </h3>
                    <ol className="mt-2 flex flex-wrap gap-2">
                        {overview.hardest.map(stats => {
                            const entry = findLevel(stats.levelId);
                            if (!entry) return null;
                            return (
                                <li key={stats.levelId}>
                                    <Link
                                        href={levelPath(stats.levelId)}
                                        className="border-gm-line hover:border-gm-coral focus-visible:outline-gm-cyan inline-flex min-h-11 items-center gap-2 rounded-[0.7rem] border-2 px-3 text-sm focus-visible:outline-3 focus-visible:outline-offset-2">
                                        <span className="level-code">{levelCode(entry)}</span>
                                        <span className="text-gm-ink">{pick(entry.level.title)}</span>
                                        <span className="text-gm-coral [font-family:var(--font-code)] text-xs tabular-nums">
                                            {t("classTeach.stats.triesPer", { count: decimal(difficulty(stats)) })}
                                        </span>
                                    </Link>
                                </li>
                            );
                        })}
                    </ol>
                </section>
            )}

            <section aria-labelledby="stats-title" className="sheet min-w-0 shadow-[0_6px_0_var(--color-gm-line)]">
                <div className="sheet-head flex-wrap">
                    <span className="sheet-tab">{t("classTeach.stats.tab")}</span>
                    <h2 id="stats-title" className="sheet-title">
                        {t("classTeach.stats.title")}
                    </h2>
                </div>
                <div className="border-gm-rule flex flex-wrap items-center gap-3 border-b px-4 py-2.5">
                    <div role="group" aria-label={t("classTeach.stats.order")} className="gm-inset flex gap-1 p-1">
                        {(["plan", "hardest", "least"] as const).map(item => (
                            <button
                                key={item}
                                type="button"
                                aria-pressed={order === item}
                                onClick={() => setOrder(item)}
                                className={`focus-visible:outline-gm-cyan min-h-9 cursor-pointer rounded-[0.6rem] px-3 text-sm font-semibold transition-colors duration-150 focus-visible:outline-3 focus-visible:outline-offset-2 ${
                                    order === item ? "bg-gm-grape text-gm-ink" : "text-gm-ink-dim hover:text-gm-ink"
                                }`}>
                                {t(`classTeach.stats.order.${item}`)}
                            </button>
                        ))}
                    </div>
                    <p className="text-gm-ink-dim ms-auto max-w-[48ch] text-xs leading-relaxed">
                        {t("classTeach.stats.unknownNote")}
                    </p>
                </div>
                <div
                    className="scroll-frame gm-scroll relative"
                    role="region"
                    tabIndex={0}
                    aria-labelledby="stats-title">
                    <table className="sql-grid w-full min-w-max text-sm">
                        <thead>
                            <tr className="bg-gm-deep/50 text-gm-ink-dim text-xs">
                                <Th start sticky>
                                    {t("classTeach.stats.col.level")}
                                </Th>
                                <Th>{t("classTeach.stats.col.done")}</Th>
                                <Th>{t("classTeach.stats.col.stars")}</Th>
                                <Th>{t("classTeach.stats.col.tries")}</Th>
                                <Th>{t("classTeach.stats.col.hints")}</Th>
                                <Th>{t("classTeach.stats.col.time")}</Th>
                                <Th>{t("classTeach.stats.col.now")}</Th>
                                <Th start>{t("classTeach.stats.col.due")}</Th>
                            </tr>
                        </thead>
                        <tbody>
                            {rows.map(stats => (
                                <StatsRow
                                    key={stats.levelId}
                                    stats={stats}
                                    loadedAt={loadedAt}
                                    percent={percent}
                                    decimal={decimal}
                                />
                            ))}
                        </tbody>
                    </table>
                </div>
            </section>
        </div>
    );
}

function Th({ children, start, sticky }: { children: React.ReactNode; start?: boolean; sticky?: boolean }) {
    return (
        <th
            scope="col"
            className={`border-gm-line border-b-2 px-3 py-2 font-semibold ${start ? "text-start" : "text-end"} ${
                sticky ? "bg-gm-deep border-gm-line sticky start-0 z-[1] border-e-2" : ""
            }`}>
            {children}
        </th>
    );
}

function StatsRow({
    stats,
    loadedAt,
    percent,
    decimal,
}: {
    stats: LevelStats;
    loadedAt: number;
    percent: (value: number) => string;
    decimal: (value: number) => string;
}) {
    const { t, pick, language } = useI18n();
    const entry = findLevel(stats.levelId);
    const share = stats.members ? stats.done / stats.members : 0;
    const dash = <span className="text-gm-ink-dim">–</span>;
    const due = stats.dueAt ? new Date(stats.dueAt) : null;
    const late = due !== null && due.getTime() < loadedAt;
    return (
        <tr className="group/row border-gm-rule border-b last:border-b-0">
            <th
                scope="row"
                className="bg-gm-night group-hover/row:bg-gm-deep border-gm-line sticky start-0 z-[1] max-w-[16rem] border-e-2 px-3 py-2.5 text-start font-sans font-normal">
                {entry ? (
                    <Link
                        href={levelPath(stats.levelId)}
                        className="hover:text-gm-cyan focus-visible:outline-gm-cyan flex min-w-0 items-baseline gap-2 rounded focus-visible:outline-2">
                        <span className="level-code shrink-0">{levelCode(entry)}</span>
                        <span className="text-gm-ink truncate">{pick(entry.level.title)}</span>
                    </Link>
                ) : (
                    stats.levelId
                )}
            </th>
            <td className="px-3 py-2.5 text-end">
                <span className="inline-flex items-center gap-2">
                    <span
                        className="bg-gm-void hidden h-1.5 w-16 overflow-hidden rounded-full sm:block"
                        aria-hidden="true">
                        <span className="bg-gm-lime block h-full" style={{ width: `${Math.round(share * 100)}%` }} />
                    </span>
                    <span className="tabular-nums">
                        <span className={stats.done === stats.members ? "text-gm-lime" : "text-gm-ink"}>
                            {stats.done}
                        </span>
                        <span className="text-gm-ink-dim">/{stats.members}</span>
                    </span>
                </span>
            </td>
            <td className="text-gm-gold px-3 py-2.5 text-end tabular-nums">
                {stats.avgStars === null ? dash : decimal(stats.avgStars)}
            </td>
            <td className="px-3 py-2.5 text-end tabular-nums">
                {stats.avgTries === null ? (
                    dash
                ) : (
                    <span className={stats.avgTries >= 3 ? "text-gm-coral" : "text-gm-ink"}>
                        {decimal(stats.avgTries)}
                    </span>
                )}
            </td>
            <td className="px-3 py-2.5 text-end tabular-nums">
                {stats.hintedShare === null ? dash : percent(stats.hintedShare)}
            </td>
            <td className="px-3 py-2.5 text-end tabular-nums">
                {stats.medianSeconds === null ? dash : formatDuration(stats.medianSeconds, language)}
            </td>
            <td className="px-3 py-2.5 text-end tabular-nums">
                {stats.working === 0 ? (
                    dash
                ) : (
                    <span className={stats.stuck > 0 ? "text-gm-coral" : "text-gm-cyan"}>
                        {stats.stuck > 0
                            ? t("classTeach.stats.nowStuck", { count: stats.working, stuck: stats.stuck })
                            : stats.working}
                    </span>
                )}
            </td>
            <td className="px-3 py-2.5 whitespace-nowrap">
                {due ? (
                    <span className={late && stats.overdue > 0 ? "text-gm-coral" : "text-gm-ink-soft"}>
                        {new Intl.DateTimeFormat(language, { dateStyle: "short", timeStyle: "short" }).format(due)}
                        {late &&
                            stats.overdue > 0 &&
                            `${separator(language)}${t("classTeach.stats.overdue", { count: stats.overdue })}`}
                    </span>
                ) : (
                    dash
                )}
            </td>
        </tr>
    );
}

function Kpi({ label, value, bar, tone }: { label: string; value: string; bar?: number; tone?: "lime" | "coral" }) {
    return (
        <div className="gm-inset flex flex-col gap-1 p-4">
            <dt className="text-gm-ink-dim [font-family:var(--font-code)] text-xs">{label}</dt>
            <dd
                className={`font-display text-2xl tabular-nums ${
                    tone === "lime" ? "text-gm-lime" : tone === "coral" ? "text-gm-coral" : "text-gm-ink"
                }`}>
                {value}
            </dd>
            {bar !== undefined && (
                <span className="bg-gm-void mt-1 block h-1.5 overflow-hidden rounded-full" aria-hidden="true">
                    <span className="bg-gm-lime block h-full" style={{ width: `${Math.round(bar * 100)}%` }} />
                </span>
            )}
        </div>
    );
}
