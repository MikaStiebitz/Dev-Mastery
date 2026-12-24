import { percentText } from "@mastery/i18n/numbers";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** "2 hours ago", "yesterday", "vor 3 Tagen": the way a person would say how long ago it was. */
export function formatAgo(at: number, now: number, language: string): string {
    const formatter = new Intl.RelativeTimeFormat(language, { numeric: "auto" });
    const elapsed = Math.max(0, now - at);
    if (elapsed < MINUTE) return formatter.format(0, "second");
    if (elapsed < HOUR) return formatter.format(-Math.floor(elapsed / MINUTE), "minute");
    if (elapsed < DAY) return formatter.format(-Math.floor(elapsed / HOUR), "hour");
    if (elapsed < 30 * DAY) {
        // Calendar days, so 23:00 yesterday read at 01:00 is "yesterday", not "2 hours ago" or "today".
        const today = new Date(now).setHours(0, 0, 0, 0);
        const then = new Date(at).setHours(0, 0, 0, 0);
        return formatter.format(-Math.max(1, Math.round((today - then) / DAY)), "day");
    }
    if (elapsed < 365 * DAY) return formatter.format(-Math.floor(elapsed / (30 * DAY)), "month");
    return formatter.format(-Math.floor(elapsed / (365 * DAY)), "year");
}

/**
 * "34%", or "%34" and "۳۴٪". The share is rounded down (so that 100 means everything), which makes a
 * first level out of hundreds "0%": that reads as "nothing counted", so it says "<1%". Persian says it in
 * words, because the sign turns round in a line from right to left.
 */
export function percentLabel(done: number, percent: number, language: string): string {
    if (done === 0 || percent > 0) return percentText(percent, language);
    const one = percentText(1, language);
    return language === "fa" ? `کمتر از ${one}` : `<${one}`;
}

/** "Dec 8" / "8. Dez.", for a day key like "2026-12-08". */
export function formatDay(key: string, language: string): string {
    const [year, month, day] = key.split("-").map(Number) as [number, number, number];
    return new Intl.DateTimeFormat(language, { day: "numeric", month: "short" }).format(new Date(year, month - 1, day));
}
