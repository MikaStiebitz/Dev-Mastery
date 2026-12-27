import { defineApp, type AchievementConfig, type LevelConfig, type LevelKind } from "@mastery/app/defineApp";

import { CORE_COURSE_IDS, COURSES, EXAM_PASS_PERCENT, type LevelContent } from "~/content";
import { AGENTIC_PLACEMENT_QUIZ } from "~/content/placementQuiz";

/**
 * Agentic Mastery as the framework sees it. The courses and their levels come from the content
 * files, so the ids the progress, the account and the Worker's catalog key on can never drift from
 * what is taught; `worker/src/catalogs/agentic.ts` is the one copy, kept honest by a parity test.
 */

function kindOf(level: LevelContent): LevelKind {
    return level.kind === "exercise" ? "challenge" : level.kind;
}

const levelConfig = (level: LevelContent): LevelConfig => ({ id: level.id, title: level.title, kind: kindOf(level) });

const achievements: readonly AchievementConfig[] = [
    {
        id: "first-prompt",
        title: { en: "First prompt", de: "Erster Prompt" },
        description: { en: "Finish your first level.", de: "Schließe dein erstes Level ab." },
        rule: { kind: "levels", count: 1 },
    },
    {
        id: "warmed-up",
        title: { en: "Warmed up", de: "Warmgelaufen" },
        description: { en: "Finish 8 levels.", de: "Schließe 8 Level ab." },
        rule: { kind: "levels", count: 8 },
    },
    {
        id: "in-the-loop",
        title: { en: "In the loop", de: "Im Loop" },
        description: { en: "Finish 20 levels.", de: "Schließe 20 Level ab." },
        rule: { kind: "levels", count: 20 },
    },
    {
        id: "star-collector",
        title: { en: "Star collector", de: "Sternesammler" },
        description: { en: "Earn 40 stars.", de: "Sammle 40 Sterne." },
        rule: { kind: "stars", count: 40 },
    },
    {
        id: "prompt-crafter",
        title: { en: "Prompt crafter", de: "Prompt-Handwerker" },
        description: { en: "Finish the Beginner course.", de: "Schließe den Einsteiger-Kurs ab." },
        rule: { kind: "course", course: "beginner" },
    },
    {
        id: "agent-wrangler",
        title: { en: "Agent wrangler", de: "Agenten-Lenker" },
        description: { en: "Finish the Advanced course.", de: "Schließe den Kurs Fortgeschritten ab." },
        rule: { kind: "course", course: "advanced" },
    },
    {
        id: "orchestrator",
        title: { en: "Orchestrator", de: "Dirigent" },
        description: { en: "Finish the Pro course.", de: "Schließe den Profi-Kurs ab." },
        rule: { kind: "course", course: "pro" },
    },
    {
        id: "flawless-beginner",
        title: { en: "Flawless basics", de: "Makellose Basics" },
        description: { en: "Three stars on every Beginner level.", de: "Drei Sterne in jedem Einsteiger-Level." },
        rule: { kind: "perfect-course", course: "beginner" },
    },
    {
        id: "certified-beginner",
        title: { en: "Certified: Beginner", de: "Zertifiziert: Einsteiger" },
        description: { en: "Pass the Beginner exam.", de: "Bestehe die Einsteiger-Prüfung." },
        rule: { kind: "exam", course: "beginner" },
    },
    {
        id: "certified-advanced",
        title: { en: "Certified: Advanced", de: "Zertifiziert: Fortgeschritten" },
        description: { en: "Pass the Advanced exam.", de: "Bestehe die Prüfung Fortgeschritten." },
        rule: { kind: "exam", course: "advanced" },
    },
    {
        id: "certified-pro",
        title: { en: "Certified: Pro", de: "Zertifiziert: Profi" },
        description: { en: "Pass the Pro exam.", de: "Bestehe die Profi-Prüfung." },
        rule: { kind: "exam", course: "pro" },
    },
    {
        id: "full-stack-agentic",
        title: { en: "Human in the loop", de: "Mensch im Loop" },
        description: {
            en: "Finish the Beginner, Advanced and Pro courses.",
            de: "Schließe die Kurse Einsteiger, Fortgeschritten und Profi ab.",
        },
        // Not "all-courses": a course added later (the toolbox) must not take this badge away again.
        rule: { kind: "custom", test: context => CORE_COURSE_IDS.every(id => context.completedCourses.includes(id)) },
    },
    {
        id: "toolsmith",
        title: { en: "Toolsmith", de: "Werkzeugschmied" },
        description: { en: "Finish the Agent toolbox course.", de: "Schließe den Kurs Agenten-Werkzeugkasten ab." },
        rule: { kind: "course", course: "toolbox" },
    },
    {
        id: "certified-toolbox",
        title: { en: "Certified: Agent toolbox", de: "Zertifiziert: Agenten-Werkzeugkasten" },
        description: { en: "Pass the Agent toolbox exam.", de: "Bestehe die Prüfung Agenten-Werkzeugkasten." },
        rule: { kind: "exam", course: "toolbox" },
    },
    {
        id: "second-pair-of-eyes",
        title: { en: "Second pair of eyes", de: "Vier-Augen-Prinzip" },
        description: { en: "Finish the AI code review course.", de: "Schließe den Kurs KI-Code prüfen ab." },
        rule: { kind: "course", course: "review" },
    },
    {
        id: "certified-review",
        title: { en: "Certified: AI code review", de: "Zertifiziert: KI-Code prüfen" },
        description: { en: "Pass the Reviewing AI code exam.", de: "Bestehe die Prüfung KI-Code prüfen." },
        rule: { kind: "exam", course: "review" },
    },
];

export const agenticApp = defineApp({
    id: "agentic",
    name: "Agentic Mastery",
    /** Dev Mastery Pro: the hardest course and AI code review, their first levels free to try. See docs/pricing.md. */
    pro: [
        { course: "pro", freeLevels: 3 },
        { course: "review", freeLevels: 3 },
    ],
    brand: { icon: "bot", palette: "palette-agentic" },
    courses: COURSES.map(course => ({
        id: course.id,
        tier: course.tier,
        ...(course.requires !== undefined ? { requires: course.requires } : {}),
        title: course.title,
        description: course.description,
        levels: course.levels.map(levelConfig),
    })),
    placement: {
        quiz: AGENTIC_PLACEMENT_QUIZ,
        questions: [
            {
                id: "prompting",
                prompt: {
                    en: "How do you usually give an AI assistant a task?",
                    de: "Wie gibst du einer KI normalerweise eine Aufgabe?",
                },
                answers: [
                    {
                        label: {
                            en: "A short sentence, then I see what happens",
                            de: "Ein kurzer Satz, dann schaue ich, was passiert",
                        },
                        tier: "beginner",
                    },
                    {
                        label: {
                            en: "With context, examples and the format I want",
                            de: "Mit Kontext, Beispielen und dem gewünschten Format",
                        },
                        tier: "advanced",
                    },
                    {
                        label: {
                            en: "With reusable instructions that I test and refine",
                            de: "Mit wiederverwendbaren Anweisungen, die ich teste und verfeinere",
                        },
                        tier: "pro",
                    },
                ],
            },
            {
                id: "agents",
                prompt: {
                    en: "Have you worked with a coding agent that edits files and runs commands?",
                    de: "Hast du mit einem Coding-Agenten gearbeitet, der Dateien ändert und Befehle ausführt?",
                },
                answers: [
                    { label: { en: "No, not yet", de: "Nein, noch nicht" }, tier: "beginner" },
                    {
                        label: { en: "Yes, and I approve what it does", de: "Ja, und ich genehmige, was er tut" },
                        tier: "advanced",
                    },
                    {
                        label: {
                            en: "Daily, with permission rules and instruction files",
                            de: "Täglich, mit Berechtigungsregeln und Anweisungsdateien",
                        },
                        tier: "pro",
                    },
                ],
            },
            {
                id: "mcp",
                prompt: { en: "What is an MCP server?", de: "Was ist ein MCP-Server?" },
                answers: [
                    { label: { en: "No idea", de: "Keine Ahnung" }, tier: "beginner" },
                    {
                        label: {
                            en: "A way to give an AI access to tools or data",
                            de: "Eine Möglichkeit, einer KI Werkzeuge oder Daten zugänglich zu machen",
                        },
                        tier: "advanced",
                    },
                    {
                        label: {
                            en: "I have configured or built one",
                            de: "Ich habe schon einen konfiguriert oder gebaut",
                        },
                        tier: "pro",
                    },
                ],
            },
            {
                id: "risk",
                prompt: {
                    en: "An agent wants to run `git push --force`. What do you do?",
                    de: "Ein Agent will `git push --force` ausführen. Was tust du?",
                },
                answers: [
                    {
                        label: {
                            en: "Let it, it will know what it is doing",
                            de: "Ich lasse ihn, er wird schon wissen, was er tut",
                        },
                        tier: "beginner",
                    },
                    {
                        label: {
                            en: "Read the command and decide case by case",
                            de: "Ich lese den Befehl und entscheide im Einzelfall",
                        },
                        tier: "advanced",
                    },
                    {
                        label: {
                            en: "Block it by rule, work in a branch or sandbox",
                            de: "Ich sperre es per Regel und arbeite in Branch oder Sandbox",
                        },
                        tier: "pro",
                    },
                ],
            },
        ],
    },
    achievements,
    exams: COURSES.map(course => ({ course: course.id, passPercent: EXAM_PASS_PERCENT })),
});
