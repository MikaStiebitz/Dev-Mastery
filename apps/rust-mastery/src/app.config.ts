import { defineApp, type AchievementConfig, type PlacementQuestion } from "@mastery/app/defineApp";
import { L, m, same } from "@mastery/i18n/text";

import { codeText } from "~/content/codeText";
import { COURSES } from "~/content/courses";
import { RUST_PLACEMENT_QUIZ } from "~/content/placementQuiz";

const placement: readonly PlacementQuestion[] = [
    {
        id: "move",
        prompt: L(
            m`${codeText('let a = String::from("hi"); let b = a; println!("{a}");')} What happens?`,
            m`${codeText('let a = String::from("hi"); let b = a; println!("{a}");')} Was passiert?`,
        ),
        answers: [
            { label: L("No idea", "Keine Ahnung"), tier: "beginner" },
            { label: L("It prints hi", "Es gibt hi aus"), tier: "beginner" },
            { label: L("Compile error: a was moved", "Compilerfehler: a wurde verschoben"), tier: "advanced" },
        ],
    },
    {
        id: "option",
        prompt: L(
            m`What does ${codeText("v.get(10)")} return for a Vec with three elements?`,
            m`Was liefert ${codeText("v.get(10)")} bei einem Vec mit drei Elementen?`,
        ),
        answers: [
            { label: L("I have not used it", "Kenne ich nicht"), tier: "beginner" },
            { label: L("It panics", "Es panickt"), tier: "beginner" },
            { label: same("None"), tier: "advanced" },
        ],
    },
    {
        id: "lifetimes",
        prompt: L(
            m`What does ${codeText("<'a>")} in ${codeText("struct Excerpt<'a> { part: &'a str }")} say?`,
            m`Was sagt ${codeText("<'a>")} in ${codeText("struct Excerpt<'a> { part: &'a str }")}?`,
        ),
        answers: [
            { label: L("Not sure", "Bin mir nicht sicher"), tier: "beginner" },
            {
                label: L(
                    "The struct cannot outlive the text it borrows",
                    "Das Struct kann den geborgten Text nicht überleben",
                ),
                tier: "pro",
            },
            { label: L("The reference lives forever", "Die Referenz lebt ewig"), tier: "advanced" },
        ],
    },
    {
        id: "threads",
        prompt: L(
            m`Why does ${codeText("thread::spawn")} need ${codeText("Arc<Mutex<T>>")} to share a counter?`,
            m`Warum braucht ${codeText("thread::spawn")} für einen geteilten Zähler ${codeText("Arc<Mutex<T>>")}?`,
        ),
        answers: [
            { label: L("I have not done threads", "Threads habe ich nicht gemacht"), tier: "beginner" },
            { label: L("To make it faster", "Damit es schneller läuft"), tier: "advanced" },
            {
                label: L(
                    "Arc shares ownership across threads, Mutex allows one writer at a time",
                    "Arc teilt das Eigentum über Threads, Mutex erlaubt einen Schreiber gleichzeitig",
                ),
                tier: "pro",
            },
        ],
    },
];

const achievements: readonly AchievementConfig[] = [
    {
        id: "hello-world",
        title: L("Hello, Cargo", "Hallo, Cargo"),
        description: L("Finish your first level.", "Schließe dein erstes Level ab."),
        rule: { kind: "levels", count: 1 },
    },
    {
        id: "five-levels",
        title: L("Crab on the move", "Krabbe in Fahrt"),
        description: L("Finish 5 levels.", "Schließe 5 Level ab."),
        rule: { kind: "levels", count: 5 },
    },
    {
        id: "fifteen-levels",
        title: L("Borrow checker friend", "Freund des Borrow Checkers"),
        description: L("Finish 15 levels.", "Schließe 15 Level ab."),
        rule: { kind: "levels", count: 15 },
    },
    {
        id: "ten-stars",
        title: L("Ten stars", "Zehn Sterne"),
        description: L("Collect 10 stars.", "Sammle 10 Sterne."),
        rule: { kind: "stars", count: 10 },
    },
    {
        id: "fifty-stars",
        title: L("Fifty stars", "Fünfzig Sterne"),
        description: L("Collect 50 stars.", "Sammle 50 Sterne."),
        rule: { kind: "stars", count: 50 },
    },
    {
        id: "beginner-done",
        title: L("Owner of the basics", "Besitzer der Grundlagen"),
        description: L("Finish the Rust basics course.", "Schließe den Kurs Rust-Grundlagen ab."),
        rule: { kind: "course", course: "beginner" },
    },
    {
        id: "advanced-done",
        title: L("Everyday Rustacean", "Alltags-Rustacean"),
        description: L("Finish the Everyday Rust course.", "Schließe den Kurs Rust im Alltag ab."),
        rule: { kind: "course", course: "advanced" },
    },
    {
        id: "pro-done",
        title: L("Systems thinker", "Systemdenker"),
        description: L("Finish the Systems Rust course.", "Schließe den Kurs Systems-Rust ab."),
        rule: { kind: "course", course: "pro" },
    },
    {
        id: "beginner-perfect",
        title: L("Clean compile", "Sauber kompiliert"),
        description: L(
            "Earn three stars in every level of Rust basics.",
            "Hole in jedem Level der Rust-Grundlagen drei Sterne.",
        ),
        rule: { kind: "perfect-course", course: "beginner" },
    },
    {
        id: "exam-beginner",
        title: L("Certified basics", "Grundlagen zertifiziert"),
        description: L("Pass the Rust basics exam.", "Bestehe die Prüfung der Rust-Grundlagen."),
        rule: { kind: "exam", course: "beginner" },
    },
    {
        id: "exam-advanced",
        title: L("Certified everyday Rust", "Rust im Alltag zertifiziert"),
        description: L("Pass the Everyday Rust exam.", "Bestehe die Prüfung Rust im Alltag."),
        rule: { kind: "exam", course: "advanced" },
    },
    {
        id: "exam-pro",
        title: L("Certified systems", "Systems zertifiziert"),
        description: L("Pass the Systems Rust exam.", "Bestehe die Prüfung Systems-Rust."),
        rule: { kind: "exam", course: "pro" },
    },
    {
        id: "all-courses",
        title: L("Fearless", "Furchtlos"),
        description: L("Finish every course.", "Schließe jeden Kurs ab."),
        rule: { kind: "all-courses" },
    },
];

/** Rust Mastery's courses, placement question, achievements and exams, in the framework's format. */
export const rustApp = defineApp({
    id: "rust",
    name: "Rust Mastery",
    /** Dev Mastery Pro: the hardest course, its first levels stay free to try. See docs/pricing.md. */
    pro: [{ course: "pro", freeLevels: 2 }],
    brand: { icon: "cog", palette: "palette-rust" },
    courses: COURSES.map(course => ({
        id: course.id,
        tier: course.tier,
        title: course.title,
        description: course.description,
        levels: course.levels.map(level => ({ id: level.id, title: level.title, kind: "challenge" as const })),
    })),
    placement: { questions: placement, quiz: RUST_PLACEMENT_QUIZ },
    achievements,
    exams: COURSES.map(course => ({ course: course.id, passPercent: 70 })),
    xpPerLevel: 10,
});
