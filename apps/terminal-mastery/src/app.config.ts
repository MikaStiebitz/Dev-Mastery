import { defineApp } from "@mastery/app/defineApp";

import { COURSES } from "~/content";
import { TERMINAL_PLACEMENT_QUIZ } from "~/content/placementQuiz";

/**
 * The shape of the app for the framework: courses in three tiers, the placement question,
 * achievements and exams. What the levels teach lives in `src/content`; ids here are never renamed
 * (saves, accounts and classes key on them).
 */
export const terminalApp = defineApp({
    id: "terminal",
    name: "Terminal Mastery",
    /** Dev Mastery Pro: the hardest course, its first levels stay free to try. See docs/pricing.md. */
    pro: [{ course: "pro", freeLevels: 3 }],
    brand: { icon: "terminal", palette: "palette-terminal" },
    courses: COURSES.map(course => ({
        id: course.id,
        tier: course.tier,
        title: course.title,
        description: course.description,
        levels: course.levels.map(level => ({ id: level.id, title: level.title, kind: level.kind })),
    })),
    placement: {
        quiz: TERMINAL_PLACEMENT_QUIZ,
        questions: [
            {
                id: "pipes",
                prompt: {
                    en: "What does `ls | wc -l` print?",
                    de: "Was gibt `ls | wc -l` aus?",
                },
                answers: [
                    { label: { en: "No idea", de: "Keine Ahnung" }, tier: "beginner" },
                    { label: { en: "A list of files, sorted", de: "Eine sortierte Dateiliste" }, tier: "beginner" },
                    { label: { en: "The number of entries in the folder", de: "Die Anzahl der Einträge im Ordner" }, tier: "advanced" },
                ],
            },
            {
                id: "permissions",
                prompt: {
                    en: "What does `chmod 600 notes.txt` do?",
                    de: "Was bewirkt `chmod 600 notes.txt`?",
                },
                answers: [
                    { label: { en: "No idea", de: "Keine Ahnung" }, tier: "beginner" },
                    { label: { en: "Deletes the file", de: "Löscht die Datei" }, tier: "beginner" },
                    { label: { en: "Only the owner may read and write it", de: "Nur der Besitzer darf sie lesen und schreiben" }, tier: "advanced" },
                ],
            },
            {
                id: "scripts",
                prompt: {
                    en: "A script prints `$1`. What is that?",
                    de: "Ein Skript gibt `$1` aus. Was ist das?",
                },
                answers: [
                    { label: { en: "No idea", de: "Keine Ahnung" }, tier: "beginner" },
                    { label: { en: "A price in dollars", de: "Ein Preis in Dollar" }, tier: "beginner" },
                    { label: { en: "The first argument of the script", de: "Das erste Argument des Skripts" }, tier: "pro" },
                ],
            },
        ],
    },
    achievements: [
        { id: "first-command", title: { en: "Hello, shell", de: "Hallo, Shell" }, description: { en: "Solve your first level.", de: "Löse dein erstes Level." }, rule: { kind: "levels", count: 1 } },
        { id: "ten-levels", title: { en: "Getting fluent", de: "Es läuft" }, description: { en: "Solve 10 levels.", de: "Löse 10 Level." }, rule: { kind: "levels", count: 10 } },
        { id: "thirty-levels", title: { en: "Shell regular", de: "Stammgast", context: "a guest who comes often" }, description: { en: "Solve 30 levels.", de: "Löse 30 Level." }, rule: { kind: "levels", count: 30 } },
        { id: "star-collector", title: { en: "Star collector", de: "Sternesammler" }, description: { en: "Earn 60 stars.", de: "Sammle 60 Sterne." }, rule: { kind: "stars", count: 60 } },
        { id: "beginner-done", title: { en: "Found my way", de: "Zurechtgefunden" }, description: { en: "Finish the Shell basics course.", de: "Schließe den Kurs Shell-Grundlagen ab." }, rule: { kind: "course", course: "beginner" } },
        { id: "advanced-done", title: { en: "Pipe fitter", de: "Rohrleger", context: "a joke: the trade that joins pipes, and shell pipes" }, description: { en: "Finish the Pipes, search and rights course.", de: "Schließe den Kurs Pipes, Suche und Rechte ab." }, rule: { kind: "course", course: "advanced" } },
        { id: "pro-done", title: { en: "Script wizard", de: "Skript-Zauberer" }, description: { en: "Finish the Processes and scripts course.", de: "Schließe den Kurs Prozesse und Skripte ab." }, rule: { kind: "course", course: "pro" } },
        { id: "perfect-beginner", title: { en: "Flawless start", de: "Makelloser Start" }, description: { en: "Three stars on every Shell basics level.", de: "Drei Sterne in jedem Level der Shell-Grundlagen." }, rule: { kind: "perfect-course", course: "beginner" } },
        { id: "exam-beginner", title: { en: "Certified: basics", de: "Zertifiziert: Grundlagen" }, description: { en: "Pass the Shell basics exam.", de: "Bestehe die Prüfung der Shell-Grundlagen." }, rule: { kind: "exam", course: "beginner" } },
        { id: "exam-advanced", title: { en: "Certified: pipes", de: "Zertifiziert: Pipes" }, description: { en: "Pass the Pipes, search and rights exam.", de: "Bestehe die Prüfung für Pipes, Suche und Rechte." }, rule: { kind: "exam", course: "advanced" } },
        { id: "exam-pro", title: { en: "Certified: scripting", de: "Zertifiziert: Skripte" }, description: { en: "Pass the Processes and scripts exam.", de: "Bestehe die Prüfung für Prozesse und Skripte." }, rule: { kind: "exam", course: "pro" } },
        { id: "all-courses", title: { en: "Terminal master", de: "Terminal-Meister" }, description: { en: "Finish every course.", de: "Schließe jeden Kurs ab." }, rule: { kind: "all-courses" } },
    ],
    exams: [
        { course: "beginner", passPercent: 70 },
        { course: "advanced", passPercent: 70 },
        { course: "pro", passPercent: 70 },
    ],
});
