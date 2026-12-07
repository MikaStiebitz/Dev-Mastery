import type { ResultSet } from "@mastery/sql-engine";

import { COURSES, levelCode, type LevelEntry, type Localized } from "~/content";
import { currentCourse, summary, type Progress } from "~/lib/progress";
import { getRankStatus } from "~/lib/ranks";

import type { LevelShareCard, ProgressShareCard } from "./kinds";
import type { SqlResultSnapshot } from "./sqlArt";

type Pick = (text: Localized) => string;
type Translate = (key: string) => string;

/** Rows kept for the card: it draws at most six, and a copy of a whole result has no use there. */
const KEPT_ROWS = 12;

export function snapshotResult(result: ResultSet | undefined): SqlResultSnapshot | null {
    if (!result || result.columns.length === 0) return null;
    return {
        columns: result.columns.slice(0, 6),
        rows: result.display.slice(0, KEPT_ROWS).map(row => row.slice(0, 6)),
        total: result.display.length,
        truncated: result.truncated,
    };
}

export function buildLevelCard(input: {
    entry: LevelEntry;
    stars: number;
    query: string;
    result: ResultSet | undefined;
    pick: Pick;
}): LevelShareCard {
    const { entry, stars, query, result, pick } = input;
    const stageLevels = entry.stage.levels;
    return {
        kind: "level",
        courseId: entry.course.id,
        courseName: pick(entry.course.title),
        levelId: entry.level.id,
        levelCode: levelCode(entry),
        levelName: pick(entry.level.title),
        stars,
        stageCleared: stageLevels[stageLevels.length - 1]?.id === entry.level.id,
        query,
        result: snapshotResult(result),
    };
}

export function buildProgressCard(input: { progress: Progress; pick: Pick; t: Translate }): ProgressShareCard {
    const { progress, pick, t } = input;
    // Rank, levels, stars and XP count every course; the rail shows the course being played.
    const totals = summary(progress);
    const course = currentCourse(progress) ?? COURSES[0]!;
    const stages = course.stages.map(stage => ({
        name: pick(stage.title),
        done: stage.levels.filter(level => progress.levels[level.id]).length,
        total: stage.levels.length,
    }));
    const rank = getRankStatus(totals.xp).rank;
    return {
        kind: "progress",
        rankId: rank.id,
        rankName: t(`rank.${rank.id}`),
        courseName: pick(course.title),
        levelsDone: totals.completed,
        levelsTotal: totals.total,
        stars: totals.stars,
        xp: totals.xp,
        stages,
        currentStage: stages.findIndex(stage => stage.total > 0 && stage.done < stage.total),
    };
}
