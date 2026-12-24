import { fillTemplate } from "@mastery/ui/share/platforms";
import type { PosterHero, RailStation, ShareFormatId } from "@mastery/ui/share/poster";

import { SITE_URL } from "~/env";

import { SHARE_COLORS as C } from "./palette";

export type ShareTranslate = (key: string) => string;
export interface ShareContext {
    t: ShareTranslate;
    language: string;
}

export const SOCIAL_FORMATS: readonly ShareFormatId[] = ["landscape", "square", "story"];

/** The progress across all courses: levels, stars, XP and the three courses as stations. */
export interface ProgressShareCard {
    kind: "progress";
    levelsDone: number;
    levelsTotal: number;
    stars: number;
    xp: number;
    /** The courses in order, already translated. */
    stations: RailStation[];
    /** Index of the course the learner is in, or -1 when everything is done. */
    current: number;
}

/** A passed course: the learner's name is optional and stays on the device. */
export interface CertificateShareCard {
    kind: "certificate";
    courseId: string;
    courseName: string;
    name: string;
    examPercent: number;
    stars: number;
    maxStars: number;
    levelsTotal: number;
}

export type RoboticsShareCard = ProgressShareCard | CertificateShareCard;

const number = (value: number, language: string) => value.toLocaleString(language);
/** "85%" with the sign of the language: "%85" in Turkish, "۸۵٪" in Persian. */
const percent = (value: number, language: string) =>
    (value / 100).toLocaleString(language, { style: "percent" }).replace(/\s/g, "");

export function shareText(card: RoboticsShareCard, t: ShareTranslate, language: string): string {
    return card.kind === "progress"
        ? fillTemplate(t("share.text.progress"), { levels: card.levelsDone, stars: card.stars }, language)
        : fillTemplate(t("share.text.certificate"), { course: card.courseName, percent: card.examPercent }, language);
}

export const shareUrl = (): string => `${SITE_URL}/`;

export function filenameSubject(card: RoboticsShareCard): string {
    return card.kind === "progress" ? "progress" : `certificate-${card.courseId}`;
}

export const titleKey = (card: RoboticsShareCard): string =>
    card.kind === "progress" ? "share.dialog.title.progress" : "share.dialog.title.certificate";

export function heroOf(card: RoboticsShareCard, { t, language }: ShareContext): PosterHero {
    if (card.kind === "progress") {
        return {
            kicker: t("share.card.progressKicker"),
            title: t("share.card.progressTitle"),
            stats: [
                {
                    value: `${number(card.levelsDone, language)}/${number(card.levelsTotal, language)}`,
                    label: t("share.card.levels"),
                    tone: C.lime,
                },
                { value: number(card.stars, language), label: t("share.card.stars"), tone: C.gold },
                { value: number(card.xp, language), label: t("share.card.xp"), tone: C.ink },
            ],
            ticker: t("share.card.tagline"),
            art: {
                kind: "rail",
                path: "~/robotics/progress.md",
                stations: card.stations,
                current: card.current,
                currentLabel: t("share.card.here"),
            },
        };
    }
    return {
        kicker: fillTemplate(t("share.card.certificateKicker"), { course: card.courseName }, language),
        title: fillTemplate(t("share.card.certificateTitle"), { course: card.courseName }, language),
        subtitle: card.name || undefined,
        stats: [
            { value: number(card.levelsTotal, language), label: t("share.card.levels"), tone: C.lime },
            {
                value: `${number(card.stars, language)}/${number(card.maxStars, language)}`,
                label: t("share.card.stars"),
                tone: C.gold,
            },
        ],
        ticker: t("share.card.tagline"),
        art: {
            kind: "score",
            path: `~/certificates/${card.courseId}.md`,
            scoreLabel: t("share.card.exam"),
            score: percent(card.examPercent, language),
            best: null,
        },
    };
}
