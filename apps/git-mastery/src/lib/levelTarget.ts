import { toStageKey } from "~/lib/stageIds";

export interface LevelTarget {
    /** The key progress is stored under ("TeamWork"), never the lowercase id. */
    stage: string;
    level: number;
}

/**
 * Which level a link's `?stage=` and `?level=` name, or null when they name none.
 *
 * Links in the wild spell the stage both ways ("TeamWork" from the app, "teamwork" from older
 * shares and hand-typed URLs). The level page used to hand the parameter on as it came, so a
 * lowercase link saved the player's position and progress under a key nothing else reads. Here it
 * is translated once; anything that is not a real level (no parameters, "level=abc", a level the
 * stage does not have) is null, and the caller falls back to where the player was.
 */
export function resolveLevelTarget(
    stageParam: string | null | undefined,
    levelParam: string | null | undefined,
    levelExists: (stage: string, level: number) => boolean,
): LevelTarget | null {
    if (!stageParam || !levelParam) return null;
    if (!/^\d+$/.test(levelParam.trim())) return null;

    const level = Number.parseInt(levelParam, 10);
    const stage = toStageKey(stageParam.trim());
    if (level < 1 || !levelExists(stage, level)) return null;

    return { stage, level };
}
