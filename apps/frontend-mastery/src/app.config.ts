import { defineApp, type AppConfig } from "@mastery/app/defineApp";
import { same } from "@mastery/i18n/text";

import { ALL_ENTRIES, BATTLE_COURSE, COURSES } from "~/content";
import { FRONTEND_PLACEMENT_QUIZ } from "~/content/placementQuiz";

/**
 * Frontend Mastery as the framework sees it. The courses, their levels and the order come straight
 * from the content (`src/content`), so a level added there is a level of the app, of the progress
 * save and (once `worker/src/catalogs/frontend.ts` lists it) of the account.
 */

const lessonCourses: AppConfig["courses"] = COURSES.map(course => ({
    id: course.id,
    tier: course.tier,
    title: course.title,
    description: course.description,
    ...(course.requires !== undefined ? { requires: course.requires } : {}),
    levels: course.levels.map(level => ({ id: level.id, title: level.title, kind: "challenge" as const })),
}));

export const frontendApp = defineApp({
    id: "frontend",
    name: "Frontend Mastery",
    /** Dev Mastery Pro: the hardest course, its first levels stay free to try. See docs/pricing.md. */
    pro: [
        { course: "css-modern", freeLevels: 3 },
        { course: "battles", freeLevels: 6 },
    ],
    brand: { icon: "layout", palette: "palette-frontend" },
    courses: [
        ...lessonCourses,
        {
            id: BATTLE_COURSE.id,
            tier: BATTLE_COURSE.tier,
            title: BATTLE_COURSE.title,
            description: BATTLE_COURSE.description,
            requires: null,
            levels: BATTLE_COURSE.battles.map(battle => ({
                id: battle.id,
                title: battle.title,
                kind: "challenge" as const,
            })),
        },
    ],
    placement: {
        quiz: FRONTEND_PLACEMENT_QUIZ,
        questions: [
            {
                id: "box",
                prompt: {
                    en: "A box is 200px wide with 20px padding and a 5px border. With the default `box-sizing`, how wide is it on screen?",
                    de: "Eine Box ist 200px breit, hat 20px Padding und 5px Rahmen. Wie breit ist sie mit dem Standard-`box-sizing` auf dem Bildschirm?",
                },
                answers: [
                    { label: { en: "No idea yet", de: "Keine Ahnung" }, tier: "beginner" },
                    { label: same("200px"), tier: "beginner" },
                    { label: same("250px"), tier: "advanced" },
                ],
            },
            {
                id: "layout",
                prompt: {
                    en: "Which line puts three children in one row with equal gaps?",
                    de: "Welche Zeile setzt drei Kinder mit gleichmäßigen Abständen in eine Reihe?",
                },
                answers: [
                    { label: { en: "I would use `float`", de: "Ich würde `float` nehmen" }, tier: "beginner" },
                    { label: same("`display: flex; gap: 16px`"), tier: "advanced" },
                    {
                        label: {
                            en: "Flex or grid, depending on rows vs. columns",
                            de: "Flex oder Grid, je nachdem ob Reihen oder Spalten",
                        },
                        tier: "pro",
                    },
                ],
            },
            {
                id: "modern",
                prompt: {
                    en: "What does `.card:has(img)` select?",
                    de: "Was wählt `.card:has(img)` aus?",
                },
                answers: [
                    { label: { en: "Never seen it", de: "Noch nie gesehen" }, tier: "beginner" },
                    { label: { en: "An `img` inside `.card`", de: "Ein `img` in `.card`" }, tier: "advanced" },
                    {
                        label: { en: "A `.card` that contains an `img`", de: "Eine `.card`, die ein `img` enthält" },
                        tier: "pro",
                    },
                ],
            },
        ],
    },
    achievements: [
        {
            id: "first-style",
            title: { en: "First style", de: "Erster Stil" },
            description: { en: "Solve your first level.", de: "Löse dein erstes Level." },
            rule: { kind: "levels", count: 1 },
        },
        {
            id: "ten-levels",
            title: { en: "Ten down", de: "Zehn geschafft" },
            description: { en: "Solve 10 levels.", de: "Löse 10 Level." },
            rule: { kind: "levels", count: 10 },
        },
        {
            id: "box-model",
            title: { en: "Box master", de: "Box-Meister" },
            description: { en: "Finish CSS basics.", de: "Schließe CSS-Grundlagen ab." },
            rule: { kind: "course", course: "css-basics" },
        },
        {
            id: "semantic-html",
            title: { en: "For everyone", de: "Für alle" },
            description: {
                en: "Finish HTML semantics and accessibility.",
                de: "Schließe HTML-Semantik und Barrierefreiheit ab.",
            },
            rule: { kind: "course", course: "html-a11y" },
        },
        {
            id: "layout-pro",
            title: { en: "Layout wizard", de: "Layout-Zauberer" },
            description: { en: "Finish Layout and responsive.", de: "Schließe Layout und Responsive ab." },
            rule: { kind: "course", course: "css-layout" },
        },
        {
            id: "modern-css",
            title: { en: "Modern CSS", de: "Modernes CSS" },
            description: { en: "Finish Modern CSS.", de: "Schließe Modernes CSS ab." },
            rule: { kind: "course", course: "css-modern" },
        },
        {
            id: "utility-first",
            title: { en: "Utility first", de: "Utility first" },
            description: { en: "Finish the Tailwind course.", de: "Schließe den Tailwind-Kurs ab." },
            rule: { kind: "course", course: "tailwind" },
        },
        {
            id: "perfect-basics",
            title: { en: "Pixel perfect", de: "Pixelgenau" },
            description: {
                en: "Three stars on every CSS basics level.",
                de: "Drei Sterne in jedem Level der CSS-Grundlagen.",
            },
            rule: { kind: "perfect-course", course: "css-basics" },
        },
        {
            id: "pixel-poet",
            title: { en: "Pixel poet", de: "Pixel-Poet" },
            description: { en: "Three stars on every CSS battle.", de: "Drei Sterne bei jedem CSS-Battle." },
            rule: { kind: "perfect-course", course: "battles" },
        },
        {
            id: "battle-course",
            title: { en: "Battle-hardened", de: "Battle-erprobt" },
            description: { en: "Win every CSS battle.", de: "Gewinne jedes CSS-Battle." },
            rule: { kind: "course", course: "battles" },
        },
        {
            id: "certified",
            title: { en: "Certified", de: "Zertifiziert" },
            description: { en: "Pass a final exam.", de: "Bestehe eine Abschlussprüfung." },
            rule: { kind: "custom", test: context => context.passedExams.length >= 1 },
        },
        {
            id: "everything",
            title: { en: "Frontend Master", de: "Frontend-Meister" },
            // Four, though there are five exams: whoever earned this before the fifth keeps it.
            description: { en: "Pass four final exams.", de: "Bestehe vier Abschlussprüfungen." },
            rule: { kind: "custom", test: context => context.passedExams.length >= 4 },
        },
    ],
    exams: COURSES.map(course => ({ course: course.id, passPercent: 70 })),
});

/** How many levels and battles the app has (for copy such as "74 levels"). */
export const LEVEL_COUNT = ALL_ENTRIES.length;
