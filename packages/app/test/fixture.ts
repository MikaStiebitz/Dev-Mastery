import { defineApp, type AppConfig, type LevelConfig, type Tier } from "../src/defineApp";
import type { QuizQuestion } from "../src/quiz";

const levels = (prefix: string, count: number): LevelConfig[] =>
    Array.from({ length: count }, (_, index) => ({
        id: `${prefix}-${index + 1}`,
        title: { en: `${prefix} ${index + 1}`, de: `${prefix} ${index + 1}` },
        kind: index === 0 ? "lesson" : "quiz",
    }));

const q = (id: string, tier: Tier, topic: string): QuizQuestion => ({
    id,
    tier,
    topic: { en: topic, de: `${topic} (de)` },
    prompt: { en: `${id}?`, de: `${id}? (de)` },
    options: [
        { en: `${id} right`, de: `${id} richtig` },
        { en: `${id} wrong`, de: `${id} falsch` },
        { en: `${id} also wrong`, de: `${id} auch falsch` },
    ],
    answer: 0,
});

/** Four questions per tier, each its own topic; the right option is always "<id> right". */
export const demoQuiz: QuizQuestion[] = [
    q("b1", "beginner", "Prompts"),
    q("b2", "beginner", "Context"),
    q("b3", "beginner", "Tokens"),
    q("b4", "beginner", "Roles"),
    q("a1", "advanced", "Plans"),
    q("a2", "advanced", "Tests"),
    q("a3", "advanced", "Reviews"),
    q("a4", "advanced", "Sandboxes"),
    q("p1", "pro", "MCP"),
    q("p2", "pro", "Skills"),
    q("p3", "pro", "Subagents"),
];

/** A small content app in the shape Agentic Mastery would have: lessons and quizzes in three tiers. */
const demoConfig: AppConfig = {
    id: "demo",
    name: "Demo Mastery",
    brand: { icon: "bot", palette: "palette-demo" },
    courses: [
        { id: "basics", tier: "beginner", title: { en: "Basics", de: "Grundlagen" }, levels: levels("basics", 3) },
        { id: "flows", tier: "advanced", title: { en: "Flows", de: "Abläufe" }, levels: levels("flows", 2) },
        {
            id: "orchestra",
            tier: "pro",
            title: { en: "Orchestration", de: "Orchestrierung" },
            levels: levels("orch", 2),
        },
    ],
    placement: {
        questions: [
            {
                id: "prompting",
                prompt: { en: "Prompting?", de: "Prompting?" },
                answers: [
                    { label: { en: "New", de: "Neu" }, tier: "beginner" },
                    { label: { en: "Some", de: "Etwas" }, tier: "advanced" },
                    { label: { en: "Daily", de: "Täglich" }, tier: "pro" },
                ],
            },
            {
                id: "mcp",
                prompt: { en: "MCP?", de: "MCP?" },
                answers: [
                    { label: { en: "No", de: "Nein" }, tier: "beginner" },
                    { label: { en: "Yes", de: "Ja" }, tier: "pro" },
                ],
            },
        ],
        quiz: demoQuiz,
    },
    achievements: [
        {
            id: "first",
            title: { en: "First", de: "Erste" },
            description: { en: "", de: "" },
            rule: { kind: "levels", count: 1 },
        },
        {
            id: "basics-done",
            title: { en: "B", de: "B" },
            description: { en: "", de: "" },
            rule: { kind: "course", course: "basics" },
        },
        {
            id: "basics-perfect",
            title: { en: "P", de: "P" },
            description: { en: "", de: "" },
            rule: { kind: "perfect-course", course: "basics" },
        },
        {
            id: "exam",
            title: { en: "E", de: "E" },
            description: { en: "", de: "" },
            rule: { kind: "exam", course: "basics" },
        },
        { id: "all", title: { en: "A", de: "A" }, description: { en: "", de: "" }, rule: { kind: "all-courses" } },
    ],
    exams: [{ course: "basics", passPercent: 70 }],
};

export const demoApp = defineApp(demoConfig);

/** The same app without a quiz bank: the dialog offers the self-assessment questions instead. */
export const demoAppWithoutQuiz = defineApp({
    ...demoConfig,
    placement: { questions: demoConfig.placement!.questions },
});
