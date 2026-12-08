"use client";

import { useMemo } from "react";

import { useI18n } from "~/contexts/LanguageContext";
import { formatDay } from "~/lib/format";
import { dayKey } from "~/lib/overview";

export const CALENDAR_WEEKS = 18;

interface Day {
    key: string;
    count: number;
    future: boolean;
    today: boolean;
}

/** The last `weeks` weeks as columns, Monday on top, ending with the week of `now`. */
export function calendarDays(activity: Readonly<Record<string, number>>, now: number, weeks: number): Day[] {
    const today = new Date(now);
    today.setHours(12, 0, 0, 0);
    const sinceMonday = (today.getDay() + 6) % 7;
    const first = new Date(today);
    first.setDate(today.getDate() - sinceMonday - (weeks - 1) * 7);
    const todayKey = dayKey(today.getTime());
    return Array.from({ length: weeks * 7 }, (_, index) => {
        const date = new Date(first);
        date.setDate(first.getDate() + index);
        const key = dayKey(date.getTime());
        return { key, count: activity[key] ?? 0, future: date.getTime() > today.getTime(), today: key === todayKey };
    });
}

function shade(count: number): string {
    if (count <= 0) return "bg-gm-deep border-gm-line border";
    if (count === 1) return "bg-gm-lime/45";
    if (count <= 3) return "bg-gm-lime/75";
    return "bg-gm-lime shadow-[0_2px_0_var(--color-gm-lime-edge)]";
}

/** Levels first cleared per day, as a contribution grid in the pips' language. */
export function ActivityCalendar({ activity, now }: { activity: Readonly<Record<string, number>>; now: number }) {
    const { t, language } = useI18n();
    const days = useMemo(() => calendarDays(activity, now || Date.now(), CALENDAR_WEEKS), [activity, now]);
    const active = days.filter(day => day.count > 0).length;

    return (
        <div>
            <div
                role="img"
                aria-label={`${t("progress.activity.lede", { weeks: CALENDAR_WEEKS })}: ${t("progress.activity.days", { count: active })}`}
                className="grid grid-flow-col grid-rows-7 gap-[3px] sm:gap-1"
                style={{ gridTemplateColumns: `repeat(${CALENDAR_WEEKS}, minmax(0, 1fr))` }}>
                {days.map(day =>
                    day.future ? (
                        <span key={day.key} className="aspect-square" />
                    ) : (
                        <span
                            key={day.key}
                            title={
                                day.count === 1
                                    ? t("progress.activity.dayOne", { day: formatDay(day.key, language) })
                                    : t("progress.activity.day", {
                                          day: formatDay(day.key, language),
                                          count: day.count,
                                      })
                            }
                            className={`${shade(day.count)} aspect-square rounded-[3px] ${
                                day.today ? "outline-gm-ink outline-2 outline-offset-1" : ""
                            }`}
                        />
                    ),
                )}
            </div>
        </div>
    );
}
