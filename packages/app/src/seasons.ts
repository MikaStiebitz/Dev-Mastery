import { L, type Localized } from "@mastery/i18n/text";

/**
 * The calendar behind the seasonal decoration layer: which season is on today, and whether the
 * visitor switched it off. Pure and framework-free, so every app and the tests share one answer.
 *
 * The layer is purely visual. It never touches progress, coins, shop themes or any other feature
 * (SQL Mastery's "seasonal events" are a separate thing).
 */

export type SeasonId = "christmas" | "newyear" | "halloween" | "spring" | "summer" | "autumn";

/** What moves over the page during a season. */
export type ParticleKind = "snow" | "fireworks" | "bats" | "petals" | "fireflies" | "leaves";

export interface Season {
    id: SeasonId;
    /** First and last day, inclusive, as [month 1-12, day]. A range may wrap over New Year. */
    from: readonly [number, number];
    to: readonly [number, number];
    particles: ParticleKind;
    /**
     * Whether the season switches itself on by date. A season that is not live only shows as a
     * preview (`?season=<id>`). To take one out of the year, set this to false.
     */
    live: boolean;
    /** What the toggle says while the decoration is off, and while it is on. */
    turnOn: Localized;
    turnOff: Localized;
}

/**
 * In order of priority: the first live season whose range holds today wins (New Year's Eve beats
 * Christmas). Every season is a short visit, a month at most, so the page is plain most of the year.
 * To add one: append an entry here, give it a moving picture in seasonalField.ts and a trim in
 * seasonalCss.ts.
 */
export const SEASONS: readonly Season[] = [
    {
        id: "newyear",
        from: [12, 31],
        to: [1, 3],
        particles: "fireworks",
        live: true,
        turnOn: L("Turn on New Year decorations", "Silvester-Deko einschalten"),
        turnOff: L("Turn off New Year decorations", "Silvester-Deko ausschalten"),
    },
    {
        id: "christmas",
        from: [12, 1],
        to: [12, 31],
        particles: "snow",
        live: true,
        turnOn: L("Turn on Christmas decorations", "Weihnachtsdeko einschalten"),
        turnOff: L("Turn off Christmas decorations", "Weihnachtsdeko ausschalten"),
    },
    {
        id: "halloween",
        from: [10, 20],
        to: [11, 1],
        particles: "bats",
        live: true,
        turnOn: L("Turn on Halloween decorations", "Halloween-Deko einschalten"),
        turnOff: L("Turn off Halloween decorations", "Halloween-Deko ausschalten"),
    },
    {
        id: "spring",
        from: [3, 20],
        to: [4, 6],
        particles: "petals",
        live: true,
        turnOn: L("Turn on spring decorations", "Frühlingsdeko einschalten"),
        turnOff: L("Turn off spring decorations", "Frühlingsdeko ausschalten"),
    },
    {
        id: "summer",
        from: [6, 21],
        to: [7, 5],
        particles: "fireflies",
        live: true,
        turnOn: L("Turn on summer decorations", "Sommerdeko einschalten"),
        turnOff: L("Turn off summer decorations", "Sommerdeko ausschalten"),
    },
    {
        id: "autumn",
        from: [9, 22],
        to: [10, 6],
        particles: "leaves",
        live: true,
        turnOn: L("Turn on autumn decorations", "Herbstdeko einschalten"),
        turnOff: L("Turn off autumn decorations", "Herbstdeko ausschalten"),
    },
];

function dayKey(month: number, day: number): number {
    return month * 100 + day;
}

function inRange(date: Date, season: Season): boolean {
    const today = dayKey(date.getMonth() + 1, date.getDate());
    const from = dayKey(...season.from);
    const to = dayKey(...season.to);
    // A range that wraps over New Year (31 Dec to 3 Jan) holds the days after `from` or before `to`.
    return from <= to ? today >= from && today <= to : today >= from || today <= to;
}

/** The live season that is on for this date, or null in between. */
export function seasonForDate(date: Date, seasons: readonly Season[] = SEASONS): Season | null {
    return seasons.find(season => season.live && inRange(date, season)) ?? null;
}

export function seasonById(id: string | null | undefined): Season | null {
    return SEASONS.find(season => season.id === id) ?? null;
}

/** The visitor's choice, remembered in the browser: "off" means the decoration is switched off. */
export const SEASONAL_STORAGE_KEY = "mastery-seasonal-decor";

/** For checking a season out of its dates: `?season=halloween`, kept for the browser session. */
export const SEASONAL_PREVIEW_KEY = "mastery-season-preview";

export function readSeasonalEnabled(storage: Pick<Storage, "getItem"> | null): boolean {
    try {
        return storage?.getItem(SEASONAL_STORAGE_KEY) !== "off";
    } catch {
        return true;
    }
}

export function writeSeasonalEnabled(storage: Pick<Storage, "setItem" | "removeItem"> | null, enabled: boolean): void {
    try {
        if (enabled) storage?.removeItem(SEASONAL_STORAGE_KEY);
        else storage?.setItem(SEASONAL_STORAGE_KEY, "off");
    } catch {
        /* a browser with storage blocked simply forgets the choice */
    }
}

/**
 * Today's season, unless a preview was asked for (`?season=<id>` in the address, remembered for the
 * tab; `?season=none` clears it).
 */
export function resolveSeason(
    now: Date,
    search: string,
    session: Pick<Storage, "getItem" | "setItem" | "removeItem"> | null,
): Season | null {
    let preview: string | null = null;
    try {
        const asked = new URLSearchParams(search).get("season");
        if (asked === "none") session?.removeItem(SEASONAL_PREVIEW_KEY);
        else if (asked) session?.setItem(SEASONAL_PREVIEW_KEY, asked);
        preview = asked === "none" ? null : (asked ?? session?.getItem(SEASONAL_PREVIEW_KEY) ?? null);
    } catch {
        /* no session storage: the address alone decides */
        preview = new URLSearchParams(search).get("season");
    }
    return seasonById(preview) ?? seasonForDate(now);
}
