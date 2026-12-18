import { defineApp, type AchievementConfig, type LevelConfig, type LevelKind } from "@mastery/app/defineApp";

import { COURSES, EXAM_PASS_PERCENT, type LevelContent } from "~/content";
import { ROBOTICS_PLACEMENT_QUIZ } from "~/content/placementQuiz";

/**
 * Robotics Mastery as the framework sees it. The courses and their levels come from the content
 * files, so the ids the progress, the account and the Worker's catalog key on can never drift from
 * what is taught; `worker/src/catalogs/robotics.ts` is the one copy, kept honest by a parity test.
 */

function kindOf(level: LevelContent): LevelKind {
    return level.kind === "exercise" ? "challenge" : level.kind;
}

const levelConfig = (level: LevelContent): LevelConfig => ({ id: level.id, title: level.title, kind: kindOf(level) });

const achievements: readonly AchievementConfig[] = [
    {
        id: "first-spark",
        title: { en: "First spark", de: "Erster Funke" },
        description: { en: "Finish your first level.", de: "Schließe dein erstes Level ab." },
        rule: { kind: "levels", count: 1 },
    },
    {
        id: "powered-up",
        title: { en: "Powered up", de: "Unter Strom" },
        description: { en: "Finish 8 levels.", de: "Schließe 8 Level ab." },
        rule: { kind: "levels", count: 8 },
    },
    {
        id: "closed-loop",
        title: { en: "Closed loop", de: "Geschlossener Kreis" },
        description: { en: "Finish 25 levels.", de: "Schließe 25 Level ab." },
        rule: { kind: "levels", count: 25 },
    },
    {
        id: "star-collector",
        title: { en: "Star collector", de: "Sternesammler" },
        description: { en: "Earn 50 stars.", de: "Sammle 50 Sterne." },
        rule: { kind: "stars", count: 50 },
    },
    {
        id: "solder-master",
        title: { en: "Steady hand", de: "Ruhige Hand" },
        description: { en: "Finish the Beginner course.", de: "Schließe den Einsteiger-Kurs ab." },
        rule: { kind: "course", course: "beginner" },
    },
    {
        id: "kinematician",
        title: { en: "Kinematician", de: "Kinematiker" },
        description: { en: "Finish the Advanced course.", de: "Schließe den Kurs Fortgeschritten ab." },
        rule: { kind: "course", course: "advanced" },
    },
    {
        id: "control-engineer",
        title: { en: "Control engineer", de: "Regelungstechniker" },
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
        id: "full-robot",
        title: { en: "Whole robot", de: "Ganzer Roboter" },
        description: { en: "Finish all three courses.", de: "Schließe alle drei Kurse ab." },
        rule: { kind: "all-courses" },
    },
];

export const roboticsApp = defineApp({
    id: "robotics",
    name: "Robotics Mastery",
    /** Dev Mastery Pro: the hardest course, its first levels stay free to try. See docs/pricing.md. */
    pro: [{ course: "pro", freeLevels: 3 }],
    brand: { icon: "cpu", palette: "palette-robotics" },
    courses: COURSES.map(course => ({
        id: course.id,
        tier: course.tier,
        title: course.title,
        description: course.description,
        levels: course.levels.map(levelConfig),
    })),
    placement: {
        quiz: ROBOTICS_PLACEMENT_QUIZ,
        questions: [
            {
                id: "ohm",
                prompt: {
                    en: "A 5 V supply, a 250 Ω resistor. How much current flows?",
                    de: "5 V Versorgung, ein 250-Ω-Widerstand. Wie viel Strom fließt?",
                },
                answers: [
                    { label: { en: "No idea how to work that out", de: "Keine Ahnung, wie man das rechnet" }, tier: "beginner" },
                    { label: { en: "20 mA, that is Ohm's law", de: "20 mA, das ist das ohmsche Gesetz" }, tier: "advanced" },
                    {
                        label: {
                            en: "20 mA, and I would check the resistor's power too",
                            de: "20 mA, und ich würde auch die Leistung am Widerstand prüfen",
                        },
                        tier: "pro",
                    },
                ],
            },
            {
                id: "trig",
                prompt: {
                    en: "How comfortable are you with sine, cosine and rotation matrices?",
                    de: "Wie sicher bist du mit Sinus, Kosinus und Rotationsmatrizen?",
                },
                answers: [
                    { label: { en: "I remember the words from school", de: "Ich kenne die Wörter aus der Schule" }, tier: "beginner" },
                    {
                        label: { en: "Sine and cosine yes, matrices not really", de: "Sinus und Kosinus ja, Matrizen eher nicht" },
                        tier: "advanced",
                    },
                    {
                        label: { en: "I can rotate and chain coordinate frames", de: "Ich kann Koordinatensysteme drehen und verketten" },
                        tier: "pro",
                    },
                ],
            },
            {
                id: "ik",
                prompt: {
                    en: "A robot arm should put its gripper at a point. What computes the joint angles?",
                    de: "Ein Roboterarm soll seinen Greifer an einen Punkt bringen. Was berechnet die Gelenkwinkel?",
                },
                answers: [
                    { label: { en: "Not sure", de: "Weiß ich nicht" }, tier: "beginner" },
                    { label: { en: "Inverse kinematics, but I could not do it myself", de: "Inverse Kinematik, aber selbst rechnen könnte ich das nicht" }, tier: "advanced" },
                    {
                        label: { en: "Inverse kinematics, I have solved a two-link arm", de: "Inverse Kinematik, einen Zweigelenkarm habe ich schon gelöst" },
                        tier: "pro",
                    },
                ],
            },
            {
                id: "pid",
                prompt: {
                    en: "What does the I in a PID controller do?",
                    de: "Was macht das I in einem PID-Regler?",
                },
                answers: [
                    { label: { en: "What is a PID controller?", de: "Was ist ein PID-Regler?" }, tier: "beginner" },
                    { label: { en: "Something with the error over time", de: "Irgendwas mit dem Fehler über die Zeit" }, tier: "advanced" },
                    {
                        label: { en: "It removes the steady-state error; watch out for windup", de: "Es beseitigt die bleibende Abweichung; Vorsicht vor Windup" },
                        tier: "pro",
                    },
                ],
            },
        ],
    },
    achievements,
    exams: COURSES.map(course => ({ course: course.id, passPercent: EXAM_PASS_PERCENT })),
});
