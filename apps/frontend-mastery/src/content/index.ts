import { same } from "@mastery/i18n/text";

import { BATTLES } from "./battles";
import { CSS_BASICS } from "./css-basics";
import { CSS_LAYOUT } from "./css-layout";
import { CSS_MODERN } from "./css-modern";
import { HTML_A11Y } from "./html-a11y";
import { EXAM_CAPSTONES } from "./exams";
import { TAILWIND } from "./tailwind";
import type { BattleContent, CourseContent, CourseId, LevelContent, Localized } from "./types";

export * from "./types";
export { BATTLES };

/** The lesson courses, in teaching order. Battles are a course of their own (`BATTLE_COURSE`). */
export const COURSES: readonly CourseContent[] = [
    {
        id: "css-basics",
        tier: "beginner",
        engine: "css",
        title: { en: "CSS basics", de: "CSS-Grundlagen" },
        description: {
            en: "Boxes, colours, text and position: how the browser turns your rules into a page.",
            de: "Boxen, Farben, Text und Position: wie der Browser aus deinen Regeln eine Seite macht.",
        },
        levels: CSS_BASICS,
    },
    {
        id: "html-a11y",
        tier: "beginner",
        engine: "css",
        // HTML needs no CSS first: open from the start.
        requires: null,
        title: { en: "HTML semantics and accessibility", de: "HTML-Semantik und Barrierefreiheit" },
        description: {
            en: "Elements that say what they are, forms, keyboard, screen readers and contrast: pages everyone can use.",
            de: "Elemente, die sagen, was sie sind, Formulare, Tastatur, Screenreader und Kontrast: Seiten, die alle nutzen können.",
        },
        levels: HTML_A11Y,
    },
    {
        id: "css-layout",
        tier: "advanced",
        engine: "css",
        // Named, so the course before it in the list does not lock it.
        requires: "css-basics",
        title: { en: "Layout and responsive", de: "Layout und Responsive" },
        description: {
            en: "Flexbox, Grid and media queries: put things where you want them, on every screen.",
            de: "Flexbox, Grid und Media Queries: Dinge dorthin setzen, wo sie hingehören, auf jedem Bildschirm.",
        },
        levels: CSS_LAYOUT,
    },
    {
        id: "css-modern",
        tier: "pro",
        engine: "css",
        requires: "css-layout",
        title: { en: "Modern CSS", de: "Modernes CSS" },
        description: {
            en: "Custom properties, :has(), nesting, container queries, layers, subgrid and more.",
            de: "Custom Properties, :has(), Nesting, Container Queries, Layers, Subgrid und mehr.",
        },
        levels: CSS_MODERN,
    },
    {
        id: "tailwind",
        tier: "advanced",
        engine: "tailwind",
        // Open from the start for anyone who knows the basics of CSS; the placement opens it too.
        requires: "css-basics",
        title: same("Tailwind CSS v4"),
        description: {
            en: "Utility classes, variants, the theme and @apply, with Tailwind v4 compiling live in your browser.",
            de: "Utility-Klassen, Varianten, Theme und @apply, mit Tailwind v4, das live in deinem Browser kompiliert.",
        },
        levels: TAILWIND,
    },
];

/** CSS battles: a picture to rebuild, scored by pixels. Open to everyone from the start. */
export const BATTLE_COURSE = {
    id: "battles" as const,
    tier: "advanced" as const,
    requires: null,
    title: { en: "CSS battles", de: "CSS-Battles" } satisfies Localized,
    description: {
        en: "Rebuild a picture with CSS alone. The closer the pixels, the more stars.",
        de: "Baue ein Bild nur mit CSS nach. Je genauer die Pixel, desto mehr Sterne.",
    } satisfies Localized,
    battles: BATTLES,
};

export { EXAM_CAPSTONES };

export type Entry =
    | { type: "lesson"; course: CourseContent; level: LevelContent; number: number }
    | { type: "battle"; battle: BattleContent; number: number };

/** Every level of every course in teaching order, battles last. */
export const ALL_ENTRIES: readonly Entry[] = [
    ...COURSES.flatMap(course =>
        course.levels.map((level, index): Entry => ({ type: "lesson", course, level, number: index + 1 })),
    ),
    ...BATTLES.map((battle, index): Entry => ({ type: "battle", battle, number: index + 1 })),
];

export const ALL_LEVEL_IDS: readonly string[] = ALL_ENTRIES.map(entry =>
    entry.type === "lesson" ? entry.level.id : entry.battle.id,
);

const BY_ID = new Map(ALL_ENTRIES.map(entry => [entry.type === "lesson" ? entry.level.id : entry.battle.id, entry]));

export function findEntry(id: string): Entry | undefined {
    return BY_ID.get(id);
}

export function findCourseContent(id: string): CourseContent | undefined {
    return COURSES.find(course => course.id === id);
}

export function isCourseId(id: string): id is CourseId {
    return id === "battles" || COURSES.some(course => course.id === id);
}

/** The entry after this one in the same course, for "next level". */
export function nextEntry(id: string): Entry | undefined {
    const index = ALL_LEVEL_IDS.indexOf(id);
    const next = ALL_ENTRIES[index + 1];
    const current = ALL_ENTRIES[index];
    if (!current || !next) return undefined;
    const sameCourse =
        current.type === "battle"
            ? next.type === "battle"
            : next.type === "lesson" && next.course.id === current.course.id;
    return sameCourse ? next : undefined;
}
