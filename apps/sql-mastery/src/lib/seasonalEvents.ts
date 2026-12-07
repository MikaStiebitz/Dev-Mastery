/**
 * Seasonal events: a few weeks a year when every coin counts double and one limited theme is on
 * sale. The same idea as Git Mastery's events (its file is `apps/git-mastery/src/lib/seasonalEvents.ts`),
 * with a calendar that fits SQL.
 *
 * Pure on purpose. Nothing here reads a clock: every function takes `now`, so the calendar is
 * table-driven tests and the UI can render any season under a fixed clock.
 *
 * Windows are whole days in UTC, start and end inclusive, and recur every year. UTC rather than the
 * player's own midnight so that two devices of one account agree on which completions were paid
 * double: coins here are derived from the time of each first completion (`coinsEarned` in
 * `lib/shop.ts`), and a completion at 00:30 in Berlin on 1 December is still 30 November in UTC.
 */

export type SeasonalEventId = "codd-week" | "back-to-schema" | "year-end-close";

/** A calendar day. `month` is 1-12, as people write it, not as `Date` counts it. */
export interface MonthDay {
    month: number;
    day: number;
}

export interface SeasonalEvent {
    id: SeasonalEventId;
    /** First day of the event, inclusive, UTC. */
    start: MonthDay;
    /**
     * Last day of the event, inclusive, UTC. A last day earlier in the year than the first day means
     * the window runs over New Year into the next year.
     */
    end: MonthDay;
    /** The limited theme: one id for the shop item and the `data-sql-theme` it switches on. */
    themeId: LimitedThemeId;
}

export type LimitedThemeId = "relation" | "blueprint" | "ledger";

/** An event's window as epoch milliseconds, `[start, end)`. */
export interface EventWindow {
    start: number;
    end: number;
}

export interface LiveEvent {
    event: SeasonalEvent;
    window: EventWindow;
}

/** What an event does to coins. XP is never touched: it feeds the rank. */
export const SEASONAL_COIN_MULTIPLIER = 2;

/**
 * The calendar. Events never overlap (a test walks two years to prove it).
 *
 * - Codd Week: Edgar F. Codd's paper "A Relational Model of Data for Large Shared Data Banks"
 *   appeared in the June 1970 issue of Communications of the ACM. Everything in SQL starts there.
 * - Back to Schema: September, when school starts, and a good month to start a schema of your own.
 * - Year-End Close: December, when every ledger is balanced and every transaction committed.
 */
export const SEASONAL_EVENTS: readonly SeasonalEvent[] = Object.freeze([
    { id: "codd-week", start: { month: 6, day: 1 }, end: { month: 6, day: 7 }, themeId: "relation" },
    { id: "back-to-schema", start: { month: 9, day: 1 }, end: { month: 9, day: 30 }, themeId: "blueprint" },
    { id: "year-end-close", start: { month: 12, day: 1 }, end: { month: 12, day: 31 }, themeId: "ledger" },
]);

/** The year of Codd's paper. Shown in the Codd Week pitch. */
export const CODD_PAPER_YEAR = 1970;

const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;
const MINUTE_MS = 60 * 1000;

function wrapsYear(event: SeasonalEvent): boolean {
    return (
        event.end.month < event.start.month ||
        (event.end.month === event.start.month && event.end.day < event.start.day)
    );
}

/**
 * The window of `event` that opens in `year`. The end is the midnight after the last day, so the
 * whole last day is inside and the first instant of the next day is not. `Date.UTC` rolls 32
 * December over into 1 January on its own, which is what makes a window ending on 31 December
 * close exactly at New Year.
 */
export function windowInYear(event: SeasonalEvent, year: number): EventWindow {
    const endYear = wrapsYear(event) ? year + 1 : year;
    return {
        start: Date.UTC(year, event.start.month - 1, event.start.day),
        end: Date.UTC(endYear, event.end.month - 1, event.end.day + 1),
    };
}

/**
 * The window of `event` that contains `now`, or null. The window that opened last year is checked
 * as well, because a window that wraps over New Year is still running in January.
 */
export function windowAt(event: SeasonalEvent, now: number): EventWindow | null {
    const year = new Date(now).getUTCFullYear();
    for (const candidate of [year - 1, year]) {
        const window = windowInYear(event, candidate);
        if (now >= window.start && now < window.end) return window;
    }
    return null;
}

/** The window that is running now, or else the next one to open. */
export function nextWindow(event: SeasonalEvent, now: number): EventWindow {
    const live = windowAt(event, now);
    if (live) return live;
    const year = new Date(now).getUTCFullYear();
    const thisYear = windowInYear(event, year);
    return now < thisYear.start ? thisYear : windowInYear(event, year + 1);
}

/** The event running at `now`, if any. Events never overlap (a test walks two years to prove it). */
export function activeEventAt(now: number, events: readonly SeasonalEvent[] = SEASONAL_EVENTS): LiveEvent | null {
    for (const event of events) {
        const window = windowAt(event, now);
        if (window) return { event, window };
    }
    return null;
}

/** 2 while an event runs, 1 otherwise. */
export function seasonalCoinMultiplierAt(now: number, events: readonly SeasonalEvent[] = SEASONAL_EVENTS): 1 | 2 {
    return activeEventAt(now, events) ? SEASONAL_COIN_MULTIPLIER : 1;
}

export function findEvent(id: string): SeasonalEvent | undefined {
    return SEASONAL_EVENTS.find(event => event.id === id);
}

/** The event that sells `themeId`, or undefined for a theme that is always in the shop. */
export function eventForTheme(themeId: string): SeasonalEvent | undefined {
    return SEASONAL_EVENTS.find(event => event.themeId === themeId);
}

/**
 * How the shop treats a limited theme: on sale while its event runs, owned forever once bought, and
 * otherwise a locked teaser that says when it comes back. A teaser rather than nothing, because a
 * limited item nobody knows exists cannot be looked forward to.
 */
export type SeasonalOffer = "on-sale" | "owned" | "teaser";

export function seasonalOffer(event: SeasonalEvent, owned: boolean, now: number): SeasonalOffer {
    if (owned) return "owned";
    return windowAt(event, now) ? "on-sale" : "teaser";
}

/**
 * What is left of a window, in the one unit a person would use: days while more than a day is left,
 * then hours, then minutes. Always rounded up, so a running event never says "0 minutes", and a
 * day that has started still counts — on 3 December, Code Freeze has 29 days left, today included.
 */
export function timeLeftParts(ms: number): { value: number; unit: "day" | "hour" | "minute" } {
    if (ms <= 0) return { value: 0, unit: "minute" };
    if (ms > DAY_MS) return { value: Math.ceil(ms / DAY_MS), unit: "day" };
    if (ms > HOUR_MS) return { value: Math.ceil(ms / HOUR_MS), unit: "hour" };
    return { value: Math.ceil(ms / MINUTE_MS), unit: "minute" };
}

/** Every number this module formats uses Latin digits, whatever the language, like the coin amounts next to them. */
const LATIN_DIGITS = { numberingSystem: "latn" } as const;

/** "28 days", "28 Tage" — the number and its unit, in the player's language. */
export function formatTimeLeft(ms: number, locale: string): string {
    const { value, unit } = timeLeftParts(ms);
    return new Intl.NumberFormat(locale, { ...LATIN_DIGITS, style: "unit", unit, unitDisplay: "long" }).format(value);
}

/** A plain count ("21"), in Latin digits like every other number in the game. */
export function formatCount(value: number, locale: string): string {
    return new Intl.NumberFormat(locale, LATIN_DIGITS).format(value);
}

/**
 * A day of an event window, e.g. "December 31" or "31. Dezember".
 *
 * Formatted in UTC because that is the day the window is defined in; in local time, midnight UTC
 * on the 31st is still the 30th anywhere west of Greenwich. The Gregorian calendar is forced
 * because the events are Gregorian dates — "Open Source October" next to a Solar Hijri date would
 * read as two different months to a Persian player.
 */
export function formatEventDate(ms: number, locale: string, withYear = false): string {
    return new Intl.DateTimeFormat(locale, {
        ...LATIN_DIGITS,
        day: "numeric",
        month: "long",
        ...(withYear ? { year: "numeric" } : {}),
        timeZone: "UTC",
        calendar: "gregory",
    }).format(ms);
}

/** The last day of a window (its end is the midnight after it), for "until 31 December". */
export function lastDayOf(window: EventWindow): number {
    return window.end - DAY_MS;
}

/** How far through its window an event is, 0 to 1. Drives the progress rail on the banner. */
export function windowProgress(window: EventWindow, now: number): number {
    const span = window.end - window.start;
    if (span <= 0) return 1;
    return Math.min(1, Math.max(0, (now - window.start) / span));
}

/** "2×", in the same Latin digits as the coin amount it sits next to. */
export function formatMultiplier(multiplier: number, locale: string): string {
    return `${formatCount(multiplier, locale)}×`;
}

/** How old Codd's paper turns in the year a window opens. */
export function paperAgeAt(window: EventWindow): number {
    return new Date(window.start).getUTCFullYear() - CODD_PAPER_YEAR;
}

/**
 * Whether a completion at `at` (an ISO time) falls in an event, so its coins were paid double.
 * A time that cannot be read is never in one.
 */
export function inEventAt(at: string): boolean {
    const ms = Date.parse(at);
    return Number.isFinite(ms) && activeEventAt(ms) !== null;
}
