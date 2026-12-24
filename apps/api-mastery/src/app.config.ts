import { defineApp, type AchievementConfig, type LevelConfig, type LevelKind } from "@mastery/app/defineApp";
import { same } from "@mastery/i18n/text";

import { COURSES, EXAM_PASS_PERCENT, type LevelDef } from "~/content";
import { API_PLACEMENT_QUIZ } from "~/content/placementQuiz";

/**
 * API Mastery as the framework sees it. The courses and their levels come from the content files,
 * so the ids the progress, the account and the Worker's catalog key on can never drift from what is
 * taught; `worker/src/catalogs/api.ts` is the one copy, kept honest by a parity test.
 */

const kindOf = (level: LevelDef): LevelKind => (level.kind === "challenge" ? "challenge" : "quiz");

const levelConfig = (level: LevelDef): LevelConfig => ({ id: level.id, title: level.title, kind: kindOf(level) });

const achievements: readonly AchievementConfig[] = [
    {
        id: "first-request",
        title: { en: "First request", de: "Erster Request" },
        description: { en: "Finish your first level.", de: "Schließe dein erstes Level ab." },
        rule: { kind: "levels", count: 1 },
    },
    {
        id: "warmed-up",
        title: { en: "Warmed up", de: "Warmgelaufen" },
        description: { en: "Finish 10 levels.", de: "Schließe 10 Level ab." },
        rule: { kind: "levels", count: 10 },
    },
    {
        id: "two-hundred-ok",
        title: same("200 OK"),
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
        id: "http-fluent",
        title: { en: "HTTP fluent", de: "HTTP-sicher" },
        description: { en: "Finish the Beginner course.", de: "Schließe den Einsteiger-Kurs ab." },
        rule: { kind: "course", course: "beginner" },
    },
    {
        id: "trusted-client",
        title: { en: "Trusted client", de: "Vertrauenswürdiger Client" },
        description: { en: "Finish the Advanced course.", de: "Schließe den Kurs Fortgeschritten ab." },
        rule: { kind: "course", course: "advanced" },
    },
    {
        id: "integrator",
        title: { en: "Integrator", de: "Integrator", context: "someone who connects systems" },
        description: { en: "Finish the Pro course.", de: "Schließe den Profi-Kurs ab." },
        rule: { kind: "course", course: "pro" },
    },
    {
        id: "flawless-beginner",
        title: { en: "No 4xx", de: "Kein 4xx" },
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
        id: "full-stack-api",
        title: { en: "API all the way", de: "API von vorne bis hinten" },
        description: { en: "Finish all three courses.", de: "Schließe alle drei Kurse ab." },
        rule: { kind: "all-courses" },
    },
];

export const apiApp = defineApp({
    id: "api",
    name: "API Mastery",
    /** Dev Mastery Pro: the hardest course, its first levels stay free to try. See docs/pricing.md. */
    pro: [{ course: "pro", freeLevels: 3 }],
    brand: { icon: "plug", palette: "palette-api" },
    courses: COURSES.map(course => ({
        id: course.id,
        tier: course.tier,
        title: course.title,
        description: course.description,
        levels: course.levels.map(levelConfig),
    })),
    placement: {
        quiz: API_PLACEMENT_QUIZ,
        questions: [
            {
                id: "status",
                prompt: {
                    en: "A request comes back with 404. What does that tell you?",
                    de: "Ein Request kommt mit 404 zurück. Was sagt dir das?",
                },
                answers: [
                    { label: { en: "No idea", de: "Keine Ahnung" }, tier: "beginner" },
                    { label: { en: "The server works, but there is nothing at that address", de: "Der Server läuft, aber unter der Adresse ist nichts" }, tier: "advanced" },
                    { label: { en: "I read status codes, headers and bodies together, not one alone", de: "Ich lese Statuscode, Header und Body zusammen, nicht einzeln" }, tier: "pro" },
                ],
            },
            {
                id: "auth",
                prompt: {
                    en: "How do you call an endpoint that needs a login?",
                    de: "Wie rufst du einen Endpunkt auf, der einen Login braucht?",
                },
                answers: [
                    { label: { en: "I have never done that", de: "Das habe ich noch nie gemacht" }, tier: "beginner" },
                    { label: { en: "Log in, then send the token as `Authorization: Bearer`", de: "Einloggen, dann das Token als `Authorization: Bearer` senden" }, tier: "advanced" },
                    { label: { en: "Refresh tokens, scopes and expiry are part of my client", de: "Refresh-Tokens, Scopes und Ablauf sind Teil meines Clients" }, tier: "pro" },
                ],
            },
            {
                id: "paging",
                prompt: {
                    en: "A list has 4000 items and the API returns 50 at a time. What do you do?",
                    de: "Eine Liste hat 4000 Einträge und die API liefert 50 auf einmal. Was tust du?",
                },
                answers: [
                    { label: { en: "I would not know where to start", de: "Ich wüsste nicht, wo ich anfangen soll" }, tier: "beginner" },
                    { label: { en: "Follow the next page or `Link` header until it ends", de: "Der nächsten Seite oder dem `Link`-Header folgen, bis es endet" }, tier: "advanced" },
                    { label: { en: "Use cursors, and think about what changes while I page", de: "Cursor benutzen und bedenken, was sich ändert, während ich blättere" }, tier: "pro" },
                ],
            },
            {
                id: "events",
                prompt: {
                    en: "A service should tell you when an order is paid. How?",
                    de: "Ein Dienst soll dir Bescheid sagen, wenn eine Bestellung bezahlt ist. Wie?",
                },
                answers: [
                    { label: { en: "I would ask it again and again", de: "Ich würde immer wieder nachfragen" }, tier: "beginner" },
                    { label: { en: "Poll with a sensible interval", de: "Mit sinnvollem Abstand abfragen (Polling)" }, tier: "advanced" },
                    { label: { en: "A webhook with a verified signature, and idempotent handling", de: "Ein Webhook mit geprüfter Signatur und idempotenter Verarbeitung" }, tier: "pro" },
                ],
            },
        ],
    },
    achievements,
    exams: COURSES.map(course => ({ course: course.id, passPercent: EXAM_PASS_PERCENT })),
});
