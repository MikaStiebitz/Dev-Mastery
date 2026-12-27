/**
 * Levels added to a course after its release, and the rule that keeps them from taking anything away.
 *
 * A course certificate, the course that unlocks after it and its badges rest on "every level done".
 * Adding a level would take all three from everyone who had finished (GitHub discussion #151). So a
 * course also counts as complete for someone who had done every level that existed before a wave of
 * new ones, before the wave's `since` day. Whoever starts later does the new levels too.
 *
 * The rule reads only completion times, which sync with the account, so it holds on every device.
 * A wave is never removed and its ids never change. Add a new wave for new levels.
 */

export interface LevelWave {
    /** `YYYY-MM-DD`, a few days after the release: finishing the older levels before it is enough. */
    since: string;
    /** App id to the ids of the levels this wave added. Git's are "stage/number" in lowercase. */
    levels: Readonly<Record<string, readonly string[]>>;
}

export const LEVEL_WAVES: readonly LevelWave[] = [{ since: "2027-01-04", levels: {} }];

/** Level id to the day it was added, for one app. Empty for levels of the first release. */
export function addedSince(appId: string, waves: readonly LevelWave[] = LEVEL_WAVES): ReadonlyMap<string, string> {
    const map = new Map<string, string>();
    for (const wave of waves) for (const id of wave.levels[appId] ?? []) map.set(id, wave.since);
    return map;
}

/**
 * The levels a finished course rests on, or null when it is not finished: all of them, or the ones
 * that existed when the learner finished it.
 *
 * `doneAt` is when a level was done, in ms: 0 when that is not known, undefined when it is not done.
 */
export function countedIds(
    ids: readonly string[],
    added: ReadonlyMap<string, string>,
    doneAt: (id: string) => number | undefined,
): readonly string[] | null {
    if (ids.every(id => doneAt(id) !== undefined)) return ids;
    const days = [...new Set(ids.flatMap(id => added.get(id) ?? []))].sort();
    for (const day of days) {
        const older = ids.filter(id => (added.get(id) ?? "") < day);
        const limit = Date.parse(day);
        const finishedInTime = older.every(id => {
            const at = doneAt(id);
            return at !== undefined && at < limit;
        });
        // A course that is new as a whole has no older levels, and nobody has finished it before.
        if (older.length > 0 && finishedInTime) return ids.filter(id => older.includes(id) || doneAt(id) !== undefined);
    }
    return null;
}
