import { defineApp, type LevelConfig } from "../src/defineApp";

const levels = (prefix: string, count: number): LevelConfig[] =>
    Array.from({ length: count }, (_, index) => ({
        id: `${prefix}-${index + 1}`,
        title: { en: `${prefix} ${index + 1}`, de: `${prefix} ${index + 1}` },
        kind: index === 0 ? "lesson" : "quiz",
    }));

/** A small content app in the shape Agentic Mastery would have: lessons and quizzes in three tiers. */
export const demoApp = defineApp({
    id: "demo",
    name: "Demo Mastery",
    brand: { icon: "bot", palette: "palette-demo" },
    courses: [
        { id: "basics", tier: "beginner", title: { en: "Basics", de: "Grundlagen" }, levels: levels("basics", 3) },
        { id: "flows", tier: "advanced", title: { en: "Flows", de: "Abläufe" }, levels: levels("flows", 2) },
        { id: "orchestra", tier: "pro", title: { en: "Orchestration", de: "Orchestrierung" }, levels: levels("orch", 2) },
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
    },
    achievements: [
        { id: "first", title: { en: "First", de: "Erste" }, description: { en: "", de: "" }, rule: { kind: "levels", count: 1 } },
        { id: "basics-done", title: { en: "B", de: "B" }, description: { en: "", de: "" }, rule: { kind: "course", course: "basics" } },
        { id: "basics-perfect", title: { en: "P", de: "P" }, description: { en: "", de: "" }, rule: { kind: "perfect-course", course: "basics" } },
        { id: "exam", title: { en: "E", de: "E" }, description: { en: "", de: "" }, rule: { kind: "exam", course: "basics" } },
        { id: "all", title: { en: "A", de: "A" }, description: { en: "", de: "" }, rule: { kind: "all-courses" } },
    ],
    exams: [{ course: "basics", passPercent: 70 }],
});
