import type { PosterHero } from "@mastery/ui/share/poster";
import { fillTemplate } from "@mastery/ui/share/platforms";

import { levelPath } from "~/content";
import { SITE_URL } from "~/lib/site";

import { SHARE_COLORS as C } from "../palette";
import { drawSqlArt, type SqlResultSnapshot } from "../sqlArt";
import type { ShareKind } from "./types";

export interface LevelShareCard {
    kind: "level";
    courseId: string;
    courseName: string;
    levelId: string;
    /** "1.03", see `levelCode`. */
    levelCode: string;
    levelName: string;
    /** 1–3. */
    stars: number;
    /** This level finished its chapter. */
    stageCleared: boolean;
    /** The query that solved the level, as typed. */
    query: string;
    /** What it returned, or null for a task that changes data. */
    result: SqlResultSnapshot | null;
}

const stars = (count: number) => "★".repeat(count) + "☆".repeat(Math.max(0, 3 - count));

export const levelKind: ShareKind<LevelShareCard> = {
    titleKey: "share.dialog.title.level",
    descriptionKey: "share.dialog.description.level",
    text: (card, t) =>
        fillTemplate(t(card.stars >= 3 ? "share.text.levelPerfect" : "share.text.level"), {
            level: card.levelName,
            course: card.courseName,
            stars: stars(card.stars),
        }),
    // The level's own page, so the link opens the task rather than a landing page.
    url: card => `${SITE_URL}${levelPath(card.levelId)}`,
    filenameSubject: card => `level-${card.levelCode.replace(".", "-")}`,
    hero: (card, { t, language }): PosterHero => {
        const rows = (shown: number, total: number, truncated: boolean) =>
            fillTemplate(
                t(truncated || total > shown ? "share.card.rowsMore" : "share.card.rows"),
                { shown, total },
                language,
            );
        return {
            kicker: fillTemplate(
                t("share.card.levelKicker"),
                { code: card.levelCode, course: card.courseName },
                language,
            ),
            title: card.levelName,
            stars: { count: card.stars, label: t(`share.card.stars${Math.max(1, Math.min(3, card.stars))}`) },
            keycap: {
                text: t(card.stageCleared ? "share.card.stageCleared" : "share.card.levelCleared"),
                face: C.lime,
                edge: C.limeEdge,
            },
            ticker: t("share.card.challenge"),
            art: {
                kind: "custom",
                path: `~/${card.courseId}/${card.levelId}.db`,
                draw: (frame, body) =>
                    drawSqlArt(frame, body, { query: card.query, result: card.result, rowsLabel: rows }),
            },
        };
    },
};
