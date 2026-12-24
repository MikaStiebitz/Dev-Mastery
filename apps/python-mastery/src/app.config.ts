import { defineApp, type CourseConfig } from "@mastery/app/defineApp";
import { L, m, same } from "@mastery/i18n/text";

import { COURSE_LEVELS, type CourseId } from "~/content";
import { codeText } from "~/content/codeText";
import type { PythonLevel } from "~/content/types";
import { PYTHON_PLACEMENT_QUIZ } from "~/content/placementQuiz";

/**
 * Python Mastery as the platform sees it: three courses (beginner, advanced, pro), the first-visit
 * placement question, achievements and the exams that gate the certificates. The levels' ids and
 * titles come from the content, so the course map, the saves and the account catalog cannot drift.
 *
 * Course and level ids are never renamed: saves, accounts and classes key on them. Add a level
 * instead (and add it to worker/src/catalogs/python.ts).
 */

const levelsOf = (id: CourseId): CourseConfig["levels"] =>
    COURSE_LEVELS[id].map((level: PythonLevel) => ({ id: level.id, title: level.title, kind: "challenge" as const }));

export const pythonApp = defineApp({
    id: "python",
    name: "Python Mastery",
    /** Dev Mastery Pro: the hardest course, its first levels stay free to try. See docs/pricing.md. */
    pro: [{ course: "pro", freeLevels: 3 }],
    brand: { icon: "python", palette: "palette-python" },
    courses: [
        {
            id: "beginner",
            tier: "beginner",
            title: { en: "Python Basics", de: "Python-Grundlagen" },
            description: {
                en: "Variables, text, decisions, loops, lists, dictionaries and your first functions.",
                de: "Variablen, Text, Entscheidungen, Schleifen, Listen, Dictionaries und deine ersten Funktionen.",
            },
            levels: levelsOf("beginner"),
        },
        {
            id: "advanced",
            tier: "advanced",
            title: { en: "Python Advanced", de: "Python für Fortgeschrittene" },
            description: {
                en: "Comprehensions, sorting, exceptions, the standard library, classes and inheritance.",
                de: "Comprehensions, Sortieren, Exceptions, die Standardbibliothek, Klassen und Vererbung.",
            },
            levels: levelsOf("advanced"),
        },
        {
            id: "pro",
            tier: "pro",
            title: { en: "Python Pro", de: "Python Pro" },
            description: {
                en: "Closures, decorators, generators, context managers, dataclasses, pattern matching and caching.",
                de: "Closures, Decorators, Generatoren, Kontextmanager, Dataclasses, Pattern Matching und Caching.",
            },
            levels: levelsOf("pro"),
        },
    ],
    placement: {
        quiz: PYTHON_PLACEMENT_QUIZ,
        questions: [
            {
                id: "slicing",
                prompt: L(
                    m`What does ${codeText("print(len([1, 2, 3][1:]))")} show?`,
                    m`Was gibt ${codeText("print(len([1, 2, 3][1:]))")} aus?`,
                ),
                answers: [
                    { label: { en: "I do not know yet", de: "Weiß ich noch nicht" }, tier: "beginner" },
                    { label: same("3"), tier: "beginner" },
                    { label: same("2"), tier: "advanced" },
                ],
            },
            {
                id: "comprehension",
                prompt: L(
                    m`What is ${codeText("[x * x for x in range(5) if x % 2]")}?`,
                    m`Was ergibt ${codeText("[x * x for x in range(5) if x % 2]")}?`,
                ),
                answers: [
                    { label: { en: "I do not know yet", de: "Weiß ich noch nicht" }, tier: "beginner" },
                    { label: codeText("[0, 4, 16]"), tier: "beginner" },
                    { label: codeText("[1, 9]"), tier: "advanced" },
                ],
            },
            {
                id: "generator",
                prompt: L(
                    m`A generator yields ${codeText("0, 1, 2, ...")} without end. After ${codeText("g = counter(); next(g)")}, what does ${codeText("print(next(g))")} show?`,
                    m`Ein Generator liefert ${codeText("0, 1, 2, ...")} ohne Ende. Nach ${codeText("g = counter(); next(g)")}: Was gibt ${codeText("print(next(g))")} aus?`,
                ),
                answers: [
                    { label: { en: "I do not know yet", de: "Weiß ich noch nicht" }, tier: "beginner" },
                    { label: same("0"), tier: "advanced" },
                    { label: same("1"), tier: "pro" },
                ],
            },
        ],
    },
    achievements: [
        {
            id: "hello",
            title: { en: "Hello, Python", de: "Hallo, Python" },
            description: { en: "Solve your first level.", de: "Löse dein erstes Level." },
            rule: { kind: "levels", count: 1 },
        },
        {
            id: "ten-levels",
            title: { en: "On a roll", de: "Im Flow" },
            description: { en: "Solve 10 levels.", de: "Löse 10 Level." },
            rule: { kind: "levels", count: 10 },
        },
        {
            id: "thirty-levels",
            title: { en: "Code runner", de: "Code-Läufer" },
            description: { en: "Solve 30 levels.", de: "Löse 30 Level." },
            rule: { kind: "levels", count: 30 },
        },
        {
            id: "stars-50",
            title: { en: "Star collector", de: "Sternesammler" },
            description: { en: "Earn 50 stars.", de: "Sammle 50 Sterne." },
            rule: { kind: "stars", count: 50 },
        },
        {
            id: "beginner-done",
            title: { en: "Basics complete", de: "Grundlagen geschafft" },
            description: { en: "Finish the Python Basics course.", de: "Schließe den Kurs Python-Grundlagen ab." },
            rule: { kind: "course", course: "beginner" },
        },
        {
            id: "beginner-perfect",
            title: { en: "Flawless basics", de: "Makellose Grundlagen" },
            description: { en: "Three stars on every Basics level.", de: "Drei Sterne in jedem Grundlagen-Level." },
            rule: { kind: "perfect-course", course: "beginner" },
        },
        {
            id: "advanced-done",
            title: { en: "Advanced complete", de: "Fortgeschritten geschafft" },
            description: { en: "Finish the Python Advanced course.", de: "Schließe den Kurs für Fortgeschrittene ab." },
            rule: { kind: "course", course: "advanced" },
        },
        {
            id: "pro-done",
            title: { en: "Pythonista", de: "Pythonista" },
            description: { en: "Finish the Python Pro course.", de: "Schließe den Kurs Python Pro ab." },
            rule: { kind: "course", course: "pro" },
        },
        {
            id: "exam-beginner",
            title: { en: "Certified: Basics", de: "Zertifiziert: Grundlagen" },
            description: { en: "Pass the Basics exam.", de: "Bestehe die Prüfung der Grundlagen." },
            rule: { kind: "exam", course: "beginner" },
        },
        {
            id: "exam-advanced",
            title: { en: "Certified: Advanced", de: "Zertifiziert: Fortgeschritten" },
            description: { en: "Pass the Advanced exam.", de: "Bestehe die Prüfung für Fortgeschrittene." },
            rule: { kind: "exam", course: "advanced" },
        },
        {
            id: "exam-pro",
            title: { en: "Certified: Pro", de: "Zertifiziert: Pro" },
            description: { en: "Pass the Pro exam.", de: "Bestehe die Pro-Prüfung." },
            rule: { kind: "exam", course: "pro" },
        },
        {
            id: "all-courses",
            title: { en: "Python Master", de: "Python-Meister" },
            description: { en: "Finish all three courses.", de: "Schließe alle drei Kurse ab." },
            rule: { kind: "all-courses" },
        },
    ],
    exams: [
        { course: "beginner", passPercent: 70 },
        { course: "advanced", passPercent: 70 },
        { course: "pro", passPercent: 70 },
    ],
});

/** A level's path inside the app (trailing slash: the static export's canonical form). */
export function levelPath(levelId: string): string {
    return `/levels/${levelId}/`;
}

export function examPath(courseId: string): string {
    return `/exam/${courseId}/`;
}
