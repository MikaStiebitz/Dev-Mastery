import { outOf } from "@mastery/i18n/numbers";
import type { PosterHero, RailStation } from "@mastery/ui/share/poster";
import { fillTemplate } from "@mastery/ui/share/platforms";

import { SITE_URL } from "~/lib/site";

import { SHARE_COLORS as C } from "../palette";
import type { ShareKind } from "./types";

export interface ProgressShareCard {
    kind: "progress";
    rankId: string;
    rankName: string;
    /** The course the learner is on, already translated. */
    courseName: string;
    levelsDone: number;
    levelsTotal: number;
    stars: number;
    xp: number;
    /** The chapters of that course, in order. */
    stages: RailStation[];
    /** Index of the chapter the learner is in, or -1 when the course is finished. */
    currentStage: number;
}

export const progressKind: ShareKind<ProgressShareCard> = {
    titleKey: "share.dialog.title.progress",
    text: (card, t, language) =>
        fillTemplate(
            t("share.text.progress"),
            { levels: card.levelsDone, rank: card.rankName, stars: card.stars },
            language,
        ),
    url: () => `${SITE_URL}/`,
    filenameSubject: card => `progress-${card.rankId}`,
    hero: (card, { t, language }): PosterHero => {
        const number = (value: number) => value.toLocaleString(language);
        return {
            kicker: fillTemplate(t("share.card.progressKicker"), { course: card.courseName }, language),
            title: card.rankName,
            stats: [
                {
                    value: outOf(card.levelsDone, card.levelsTotal, language),
                    label: t("share.card.levels"),
                    tone: C.lime,
                },
                { value: number(card.stars), label: t("share.card.stars"), tone: C.gold },
                { value: number(card.xp), label: t("share.card.xp"), tone: C.ink },
            ],
            ticker: t("share.card.tagline"),
            art: {
                kind: "rail",
                path: "~/progress.db",
                stations: card.stages,
                current: card.currentStage,
                currentLabel: t("share.card.here"),
            },
        };
    },
};
