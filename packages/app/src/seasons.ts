/**
 * The calendar behind the seasonal decoration layer: which season is on today, and whether the
 * visitor switched it off. Pure and framework-free, so every app and the tests share one answer.
 *
 * The layer is purely visual. It never touches progress, coins, shop themes or any other feature
 * (SQL Mastery's "seasonal events" are a separate thing).
 */

export type SeasonId = "christmas" | "newyear" | "halloween" | "spring";

/** What the particle field draws for a season. */
export type ParticleKind = "snow" | "confetti" | "embers" | "petals";

export interface Season {
    id: SeasonId;
    /** First and last day, inclusive, as [month 1-12, day]. A range may wrap over New Year. */
    from: readonly [number, number];
    to: readonly [number, number];
    particles: ParticleKind;
    /**
     * Whether the season switches itself on by date. A season that is not live is ready but off: it
     * only shows as a preview (`?season=<id>`). To turn one on for real, set this to true.
     */
    live: boolean;
    /** What the toggle calls the decoration, per language. Other languages use English. */
    name: Record<"en" | "de", string>;
}

/**
 * In order of priority: the first live season whose range holds today wins. To add a season: append
 * an entry here, give it a particle kind (or add one in seasonalField.ts) and a trim in
 * seasonalCss.ts. Only winter (all of December) is live for now; the others are prepared and off.
 */
export const SEASONS: readonly Season[] = [
    {
        id: "newyear",
        from: [12, 31],
        to: [1, 3],
        particles: "confetti",
        live: false,
        name: { en: "New Year decorations", de: "Silvester-Deko" },
    },
    {
        id: "christmas",
        from: [12, 1],
        to: [12, 31],
        particles: "snow",
        live: true,
        name: { en: "Christmas decorations", de: "Weihnachtsdeko" },
    },
    {
        id: "halloween",
        from: [10, 20],
        to: [11, 1],
        particles: "embers",
        live: false,
        name: { en: "Halloween decorations", de: "Halloween-Deko" },
    },
    {
        id: "spring",
        from: [3, 20],
        to: [4, 30],
        particles: "petals",
        live: false,
        name: { en: "Spring decorations", de: "Frühlingsdeko" },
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
