import {
    classRules,
    levelDue,
    type LevelAttempt,
    type MemberProgress,
    type TeacherClassDetail,
} from "@mastery/account";

/**
 * The numbers behind the teacher's statistics, from the dashboard the Worker answered and nothing
 * else: no request of its own. Pure, so every rule (what "stuck" means, what an average leaves out)
 * is tested on its own.
 *
 * A completion synced by an older build carries no statistics. It still counts as done and for the
 * stars, but it is left out of every average about mistakes, hints and time, so "unknown" never
 * reads as "no mistakes".
 */

/** Failed tries (errors and wrong answers) on one unsolved level that count as stuck. */
export const STUCK_TRIES = 3;
/** Minutes on one unsolved level that count as stuck, however few the tries. */
export const STUCK_MINUTES = 12;
/** An attempt with no report for this long is no longer someone working right now. */
export const ACTIVE_MINUTES = 30;

const MINUTE = 60_000;

export interface OpenAttempt extends LevelAttempt {
    username: string;
    levelId: string;
    tries: number;
    /** Reported within `ACTIVE_MINUTES`. */
    active: boolean;
    /** Active, and over `STUCK_TRIES` or `STUCK_MINUTES`. */
    stuck: boolean;
    /** Milliseconds from opening the level to the latest report. */
    elapsed: number;
}

export function openAttempt(username: string, levelId: string, attempt: LevelAttempt, now: number): OpenAttempt {
    const tries = attempt.mistakes + attempt.wrong;
    const started = Date.parse(attempt.startedAt);
    const updated = Date.parse(attempt.updatedAt);
    const active = now - updated <= ACTIVE_MINUTES * MINUTE;
    const elapsed = Math.max(0, now - started);
    return {
        ...attempt,
        username,
        levelId,
        tries,
        active,
        stuck: active && (tries >= STUCK_TRIES || elapsed >= STUCK_MINUTES * MINUTE),
        elapsed,
    };
}

/** Every open attempt in the class, stuck ones first, then the most tries, then the longest. */
export function openAttempts(detail: TeacherClassDetail, now: number): OpenAttempt[] {
    const levels = new Set(detail.levels);
    const all: OpenAttempt[] = [];
    for (const member of detail.members) {
        for (const [levelId, attempt] of Object.entries(member.attempts ?? {})) {
            if (!levels.has(levelId) || member.completed[levelId]) continue;
            all.push(openAttempt(member.username, levelId, attempt, now));
        }
    }
    return all.sort(
        (a, b) =>
            Number(b.stuck) - Number(a.stuck) ||
            Number(b.active) - Number(a.active) ||
            b.tries - a.tries ||
            b.elapsed - a.elapsed,
    );
}

export interface LevelStats {
    levelId: string;
    members: number;
    done: number;
    /** Average stars of those done; null when nobody is. */
    avgStars: number | null;
    /** Failed tries per completion with known statistics; null when none are known. */
    avgTries: number | null;
    /** Share (0 to 1) of known completions and open attempts that opened the hints. */
    hintedShare: number | null;
    /** Median seconds to solve, of completions that reported it. */
    medianSeconds: number | null;
    /** Students who opened the level and have not solved it. */
    opened: number;
    /** Of those, the ones on it right now. */
    working: number;
    stuck: number;
    /** Failed tries of every known completion and open attempt together. */
    totalTries: number;
    /** The level's deadline (its own or the class's), ISO. */
    dueAt: string | null;
    /** Students not done once the deadline has passed. */
    overdue: number;
}

function median(values: number[]): number | null {
    if (values.length === 0) return null;
    const sorted = [...values].sort((a, b) => a - b);
    const middle = Math.floor(sorted.length / 2);
    return sorted.length % 2 ? sorted[middle]! : (sorted[middle - 1]! + sorted[middle]!) / 2;
}

const average = (values: number[]) =>
    values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;

export function levelStats(detail: TeacherClassDetail, levelId: string, now: number): LevelStats {
    const rules = classRules(detail);
    const dueAt = levelDue(rules, detail.dueAt, levelId);
    const pastDue = dueAt !== null && Date.parse(dueAt) < now;
    const stars: number[] = [];
    const tries: number[] = [];
    const hinted: boolean[] = [];
    const seconds: number[] = [];
    let totalTries = 0;
    let opened = 0;
    let working = 0;
    let stuck = 0;
    let overdue = 0;

    for (const member of detail.members) {
        const record = member.completed[levelId];
        if (record) {
            stars.push(record.stars);
            if (typeof record.mistakes === "number" || typeof record.wrong === "number") {
                const count = (record.mistakes ?? 0) + (record.wrong ?? 0);
                tries.push(count);
                totalTries += count;
            }
            if (typeof record.hinted === "boolean") hinted.push(record.hinted);
            if (typeof record.seconds === "number") seconds.push(record.seconds);
            continue;
        }
        if (pastDue) overdue += 1;
        const attempt = member.attempts?.[levelId];
        if (!attempt) continue;
        const open = openAttempt(member.username, levelId, attempt, now);
        opened += 1;
        totalTries += open.tries;
        hinted.push(open.hinted);
        if (open.active) working += 1;
        if (open.stuck) stuck += 1;
    }

    return {
        levelId,
        members: detail.members.length,
        done: stars.length,
        avgStars: average(stars),
        avgTries: average(tries),
        hintedShare: hinted.length ? hinted.filter(Boolean).length / hinted.length : null,
        medianSeconds: median(seconds),
        opened,
        working,
        stuck,
        totalTries,
        dueAt,
        overdue,
    };
}

export interface ClassOverview {
    members: number;
    levels: number;
    /** Share (0 to 1) of all member-level pairs that are done. */
    progress: number;
    /** Members who finished every level. */
    finished: number;
    stuckNow: number;
    workingNow: number;
    /** The levels with the most failed tries per student who touched them, hardest first (at most 3). */
    hardest: LevelStats[];
}

/** A level's difficulty: failed tries per student who completed or opened it. */
export function difficulty(stats: LevelStats): number {
    const touched = stats.done + stats.opened;
    return touched > 0 ? stats.totalTries / touched : 0;
}

export function classOverview(detail: TeacherClassDetail, now: number): ClassOverview {
    const perLevel = detail.levels.map(id => levelStats(detail, id, now));
    const pairs = detail.members.length * detail.levels.length;
    const done = perLevel.reduce((sum, stats) => sum + stats.done, 0);
    const finished = detail.members.filter((member: MemberProgress) =>
        detail.levels.every(id => member.completed[id]),
    ).length;
    const attempts = openAttempts(detail, now);
    return {
        members: detail.members.length,
        levels: detail.levels.length,
        progress: pairs > 0 ? done / pairs : 0,
        finished,
        stuckNow: new Set(attempts.filter(item => item.stuck).map(item => item.username)).size,
        workingNow: new Set(attempts.filter(item => item.active).map(item => item.username)).size,
        hardest: perLevel
            .filter(stats => stats.totalTries > 0)
            .sort((a, b) => difficulty(b) - difficulty(a))
            .slice(0, 3),
    };
}

/**
 * Seconds as "45 sec", "4 min", "1 hr 5 min": short enough for a table cell. Not "narrow": that is
 * "۲h" in Persian, and in Turkish the hour ("2s") looks like seconds.
 */
export function formatDuration(seconds: number, language: string): string {
    const format = (value: number, unit: "second" | "minute" | "hour") =>
        new Intl.NumberFormat(language, { style: "unit", unit, unitDisplay: "short" }).format(value);
    if (seconds < 60) return format(Math.round(seconds), "second");
    const minutes = Math.round(seconds / 60);
    if (minutes < 60) return format(minutes, "minute");
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;
    return rest ? `${format(hours, "hour")} ${format(rest, "minute")}` : format(hours, "hour");
}
