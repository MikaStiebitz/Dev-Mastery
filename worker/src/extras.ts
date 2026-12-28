/**
 * Account extras: what an app keeps on a device that is not level progress, so a second browser
 * shows it too. Final-exam results, earned certificates, the SQL shop's bought items and the SQL
 * arcade's scores.
 *
 * None of it is priced or ranked. Git's coins, shop and minigames stay in the ledger (`ledger.ts`),
 * and the leaderboards never read this. So, like the stars, these are cosmetic claims the server
 * cannot referee: what it does enforce is the shape (known ids only, bounded sizes) and the one rule
 * that makes syncing safe, which is that every field only ever grows. A pass is never taken back,
 * a best score never drops, a bought item never disappears, and two devices merged in either order
 * give the same answer. That is what lets a client send whatever it has and adopt the answer.
 *
 * Pure on purpose, like `apps.ts`: no database and no request. `packages/account/src/extras.ts`
 * holds the client's copy of `mergeExtras`; the Worker is deployed on its own and bundles nothing
 * from the apps, so a parity test (`packages/account/test/extras-parity.test.ts`) keeps the two the same.
 */

/**
 * Not imported from `validate.ts`: that file reaches the Worker's runtime types, and this one is
 * also read by the apps' type-checks through `packages/account/test/extras-parity.test.ts`.
 */
function isPlainRecord(value: unknown): value is Record<string, unknown> {
    if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
    const proto = Object.getPrototypeOf(value) as unknown;
    return proto === Object.prototype || proto === null;
}

export interface ExtrasApp {
    readonly id: string;
    /** Courses that have a final exam, which is also the set of certificates. */
    readonly courses: ReadonlySet<string>;
    /** SQL only: the shop's items and the arcade's games. Empty for an app without them. */
    readonly shopItems: ReadonlySet<string>;
    readonly arcadeGames: ReadonlySet<string>;
}

/**
 * The registry. Only apps that have extras are listed: Git has exams and certificates, SQL has those
 * plus the shop and the arcade. Ids are copies of the apps' own and are checked by each app's parity
 * test, so a new course or item is added here in the same change that adds it to the game.
 */
const EXTRAS_APPS: ReadonlyMap<string, ExtrasApp> = new Map([
    [
        "git",
        {
            id: "git",
            courses: new Set(["beginner", "advanced", "pro"]),
            shopItems: new Set<string>(),
            arcadeGames: new Set<string>(),
        },
    ],
    [
        "sql",
        {
            id: "sql",
            courses: new Set(["beginner", "sql-advanced", "sql-pro"]),
            shopItems: new Set([
                "zebra",
                "phosphor",
                "wide",
                "dusk",
                "copper",
                "graphite",
                "legend",
                "relation",
                "blueprint",
                "ledger",
            ]),
            arcadeGames: new Set(["clause-order", "bug-hunt", "result-guess", "join-detective"]),
        },
    ],
    [
        "agentic",
        {
            id: "agentic",
            courses: new Set(["beginner", "advanced", "pro", "toolbox", "review"]),
            shopItems: new Set<string>(),
            arcadeGames: new Set<string>(),
        },
    ],
    [
        "api",
        {
            id: "api",
            courses: new Set(["beginner", "advanced", "pro"]),
            shopItems: new Set<string>(),
            arcadeGames: new Set<string>(),
        },
    ],
    [
        "frontend",
        {
            id: "frontend",
            courses: new Set(["css-basics", "html-a11y", "css-layout", "css-modern", "tailwind"]),
            shopItems: new Set<string>(),
            arcadeGames: new Set<string>(),
        },
    ],
    [
        "python",
        {
            id: "python",
            courses: new Set(["beginner", "advanced", "pro"]),
            shopItems: new Set<string>(),
            arcadeGames: new Set<string>(),
        },
    ],
    [
        "terminal",
        {
            id: "terminal",
            courses: new Set(["beginner", "advanced", "pro"]),
            shopItems: new Set<string>(),
            arcadeGames: new Set<string>(),
        },
    ],
    [
        "rust",
        {
            id: "rust",
            courses: new Set(["beginner", "advanced", "pro"]),
            shopItems: new Set<string>(),
            arcadeGames: new Set<string>(),
        },
    ],    [
        "robotics",
        {
            id: "robotics",
            courses: new Set(["beginner", "advanced", "pro"]),
            shopItems: new Set<string>(),
            arcadeGames: new Set<string>(),
        },
    ],
    [
        "math",
        {
            id: "math",
            courses: new Set([
                "numbers",
                "fractions",
                "geometry-basics",
                "algebra",
                "functions",
                "geometry",
                "stochastics",
                "calculus",
                "linear-algebra",
                "higher-math",
            ]),
            shopItems: new Set<string>(),
            arcadeGames: new Set<string>(),
        },
    ],
    [
        "network",
        {
            id: "network",
            courses: new Set(["beginner", "advanced", "pro"]),
            shopItems: new Set<string>(),
            arcadeGames: new Set<string>(),
        },
    ],
]);

/** A Map lookup, so `__proto__` is just an unknown app. */
export function findExtrasApp(id: string): ExtrasApp | null {
    return EXTRAS_APPS.get(id) ?? null;
}

export interface ExamRecord {
    /** Passed at least once. Never goes back to false. */
    passed: boolean;
    /** ISO time of the first pass. */
    passedAt?: string;
    /** Most tasks ever solved in one attempt, and out of how many. */
    bestSolved: number;
    total: number;
    attempts: number;
    /** Fastest passing attempt in ms (Git keeps it, SQL does not). */
    bestPassDurationMs?: number;
    /** The most recent attempt, so a retake can draw other tasks. */
    lastTaskIds: string[];
    lastSolved?: number;
    lastPassed?: boolean;
}

export interface ArcadeRecord {
    best: number;
    plays: number;
    /** The reward was paid once; it is never paid again. */
    paid: boolean;
}

export interface Extras {
    exams: Record<string, ExamRecord>;
    certificates: {
        /** Courses whose certificate was earned: once earned, kept. */
        kept: string[];
        /** Course → the date its certificate was first issued (an ISO date or time). Never a name. */
        issued: Record<string, string>;
    };
    shop: { owned: string[] };
    arcade: Record<string, ArcadeRecord>;
}

export const EMPTY_EXTRAS: Extras = Object.freeze({
    exams: {},
    certificates: { kept: [], issued: {} },
    shop: { owned: [] },
    arcade: {},
}) as Extras;

export const MAX_TASK_IDS = 12;
const MAX_TASK_ID_LENGTH = 64;
const MAX_COUNT = 100_000;
const MAX_DURATION_MS = 24 * 3600 * 1000;
const MAX_DATE_LENGTH = 40;
/** Scores in the arcade are small; this only stops a nonsense value from being stored. */
const MAX_ARCADE_BEST = 100_000;

function count(value: unknown, max = MAX_COUNT): number | null {
    return typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= max ? value : null;
}

/** A date or time the server can order: it must parse, and is kept as sent. */
function dateString(value: unknown): string | null {
    if (typeof value !== "string" || value.length === 0 || value.length > MAX_DATE_LENGTH) return null;
    return Number.isFinite(Date.parse(value)) ? value : null;
}

function earlierDate(a: string | undefined, b: string | undefined): string | undefined {
    if (a === undefined) return b;
    if (b === undefined) return a;
    const left = Date.parse(a);
    const right = Date.parse(b);
    if (left === right) return a <= b ? a : b;
    return left < right ? a : b;
}

function parseExam(raw: unknown): ExamRecord | null {
    if (!isPlainRecord(raw)) return null;
    const bestSolved = count(raw.bestSolved, 99);
    const total = count(raw.total, 99);
    const attempts = count(raw.attempts);
    if (typeof raw.passed !== "boolean" || bestSolved === null || total === null || attempts === null) return null;
    const record: ExamRecord = { passed: raw.passed, bestSolved, total, attempts, lastTaskIds: [] };
    if (raw.passedAt !== undefined && raw.passedAt !== null) {
        const passedAt = dateString(raw.passedAt);
        if (passedAt === null) return null;
        record.passedAt = passedAt;
    }
    if (raw.bestPassDurationMs !== undefined && raw.bestPassDurationMs !== null) {
        const ms = count(raw.bestPassDurationMs, MAX_DURATION_MS);
        if (ms === null) return null;
        record.bestPassDurationMs = ms;
    }
    if (raw.lastTaskIds !== undefined) {
        if (!Array.isArray(raw.lastTaskIds) || raw.lastTaskIds.length > MAX_TASK_IDS) return null;
        for (const id of raw.lastTaskIds as unknown[]) {
            if (typeof id !== "string" || id.length === 0 || id.length > MAX_TASK_ID_LENGTH) return null;
            record.lastTaskIds.push(id);
        }
    }
    if (raw.lastSolved !== undefined && raw.lastSolved !== null) {
        const solved = count(raw.lastSolved, 99);
        if (solved === null) return null;
        record.lastSolved = solved;
    }
    if (raw.lastPassed !== undefined && raw.lastPassed !== null) {
        if (typeof raw.lastPassed !== "boolean") return null;
        record.lastPassed = raw.lastPassed;
    }
    return record;
}

function parseArcade(raw: unknown): ArcadeRecord | null {
    if (!isPlainRecord(raw)) return null;
    const best = count(raw.best, MAX_ARCADE_BEST);
    const plays = count(raw.plays);
    if (best === null || plays === null || typeof raw.paid !== "boolean") return null;
    return { best, plays, paid: raw.paid };
}

/** A string list of known ids, each once, in the app's own order. Null when it is not a list of strings. */
function parseIdList(raw: unknown, known: ReadonlySet<string>): string[] | null {
    if (!Array.isArray(raw) || raw.length > 64) return null;
    const seen = new Set<string>();
    for (const id of raw as unknown[]) {
        if (typeof id !== "string") return null;
        // An id this Worker does not know is what an item looks like that the site shipped first.
        // It is not stored and does not fail the request, so the rest still applies.
        if (known.has(id)) seen.add(id);
    }
    return [...known].filter(id => seen.has(id));
}

/**
 * Parse and validate a request body (or a stored row) against the app's registry. Null means the
 * body is malformed, and the whole request is refused with a 400: a record with a negative count
 * or a string where a number belongs is a broken client, and storing the rest would hide the bug.
 *
 * Every part is optional, because a device with nothing to say about one of them says nothing.
 * Ids the app does not know are dropped silently, for the reason `parseIdList` gives; so are the
 * parts the app does not have (a Git body that names a shop is simply a client from the future).
 */
export function validateExtras(raw: unknown, app: ExtrasApp): Extras | null {
    if (!isPlainRecord(raw)) return null;
    const extras: Extras = { exams: {}, certificates: { kept: [], issued: {} }, shop: { owned: [] }, arcade: {} };

    if (raw.exams !== undefined) {
        if (!isPlainRecord(raw.exams)) return null;
        for (const [course, value] of Object.entries(raw.exams)) {
            if (!app.courses.has(course)) continue;
            const record = parseExam(value);
            if (!record) return null;
            extras.exams[course] = record;
        }
    }

    if (raw.certificates !== undefined) {
        if (!isPlainRecord(raw.certificates)) return null;
        const { kept, issued } = raw.certificates;
        if (kept !== undefined) {
            const list = parseIdList(kept, app.courses);
            if (!list) return null;
            extras.certificates.kept = list;
        }
        if (issued !== undefined) {
            if (!isPlainRecord(issued)) return null;
            for (const [course, value] of Object.entries(issued)) {
                if (!app.courses.has(course)) continue;
                const date = dateString(value);
                if (date === null) return null;
                extras.certificates.issued[course] = date;
            }
        }
    }

    if (raw.shop !== undefined) {
        if (!isPlainRecord(raw.shop)) return null;
        if (raw.shop.owned !== undefined) {
            const owned = parseIdList(raw.shop.owned, app.shopItems);
            if (!owned) return null;
            extras.shop.owned = owned;
        }
    }

    if (raw.arcade !== undefined) {
        if (!isPlainRecord(raw.arcade)) return null;
        for (const [game, value] of Object.entries(raw.arcade)) {
            if (!app.arcadeGames.has(game)) continue;
            const record = parseArcade(value);
            if (!record) return null;
            extras.arcade[game] = record;
        }
    }

    return extras;
}

/** Two copies of one course's exam record combined; see `mergeExtras`. */
function mergeExam(a: ExamRecord, b: ExamRecord): ExamRecord {
    // The copy that has seen more attempts knows the latest one; on a tie the stored one wins.
    const latest = b.attempts > a.attempts ? b : a;
    const merged: ExamRecord = {
        passed: a.passed || b.passed,
        bestSolved: Math.max(a.bestSolved, b.bestSolved),
        total: latest.total,
        attempts: Math.max(a.attempts, b.attempts),
        lastTaskIds: [...latest.lastTaskIds],
    };
    const passedAt = earlierDate(a.passedAt, b.passedAt);
    if (passedAt !== undefined) merged.passedAt = passedAt;
    const times = [a.bestPassDurationMs, b.bestPassDurationMs].filter((ms): ms is number => ms !== undefined);
    if (times.length > 0) merged.bestPassDurationMs = Math.min(...times);
    if (latest.lastSolved !== undefined) merged.lastSolved = latest.lastSolved;
    if (latest.lastPassed !== undefined) merged.lastPassed = latest.lastPassed;
    return merged;
}

function mergeArcade(a: ArcadeRecord, b: ArcadeRecord): ArcadeRecord {
    return { best: Math.max(a.best, b.best), plays: Math.max(a.plays, b.plays), paid: a.paid || b.paid };
}

/** Both lists' ids, each once, in the order `order` gives. */
function unionIds(a: readonly string[], b: readonly string[], order: ReadonlySet<string>): string[] {
    const all = new Set([...a, ...b]);
    return [...order].filter(id => all.has(id));
}

/**
 * Two copies combined. Commutative, associative and idempotent, because every part only grows: a
 * pass or a paid reward is an OR, a best or a count the larger, a first date the earlier, a list the
 * union. So a device can send everything it has on every sync, and replaying a request or sending
 * two in either order changes nothing.
 */
export function mergeExtras(a: Extras, b: Extras, app: ExtrasApp): Extras {
    const exams: Record<string, ExamRecord> = {};
    for (const course of app.courses) {
        const left = a.exams[course];
        const right = b.exams[course];
        if (left && right) exams[course] = mergeExam(left, right);
        else if (left ?? right) exams[course] = { ...(left ?? right)!, lastTaskIds: [...(left ?? right)!.lastTaskIds] };
    }

    const issued: Record<string, string> = {};
    for (const course of app.courses) {
        const date = earlierDate(a.certificates.issued[course], b.certificates.issued[course]);
        if (date !== undefined) issued[course] = date;
    }

    const arcade: Record<string, ArcadeRecord> = {};
    for (const game of app.arcadeGames) {
        const left = a.arcade[game];
        const right = b.arcade[game];
        if (left && right) arcade[game] = mergeArcade(left, right);
        else if (left ?? right) arcade[game] = { ...(left ?? right)! };
    }

    return {
        exams,
        certificates: { kept: unionIds(a.certificates.kept, b.certificates.kept, app.courses), issued },
        shop: { owned: unionIds(a.shop.owned, b.shop.owned, app.shopItems) },
        arcade,
    };
}

/** Whether there is nothing in it, so an empty row is never written. */
export function isEmptyExtras(extras: Extras): boolean {
    return (
        Object.keys(extras.exams).length === 0 &&
        extras.certificates.kept.length === 0 &&
        Object.keys(extras.certificates.issued).length === 0 &&
        extras.shop.owned.length === 0 &&
        Object.keys(extras.arcade).length === 0
    );
}

/** The stored form. Keys are written in one fixed order so equal extras are equal strings. */
export function serializeExtras(extras: Extras): string {
    return JSON.stringify(extras);
}

/** The stored row read back. Anything unreadable is treated as nothing stored, not as an error. */
export function parseStoredExtras(text: string | null | undefined, app: ExtrasApp): Extras {
    if (!text) return structuredClone(EMPTY_EXTRAS);
    try {
        return validateExtras(JSON.parse(text) as unknown, app) ?? structuredClone(EMPTY_EXTRAS);
    } catch {
        return structuredClone(EMPTY_EXTRAS);
    }
}
