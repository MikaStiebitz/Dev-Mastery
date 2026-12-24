import { defineApp, type AchievementConfig, type LevelConfig, type LevelKind } from "@mastery/app/defineApp";

import { COURSES, EXAM_PASS_PERCENT, type LevelContent } from "~/content";
import { NETWORK_PLACEMENT_QUIZ } from "~/content/placementQuiz";

/**
 * Network Mastery as the framework sees it. The courses and their levels come from the content
 * files, so the ids the progress, the account and the Worker's catalog key on can never drift from
 * what is taught; `worker/src/catalogs/network.ts` is the one copy, kept honest by a parity test.
 */

function kindOf(level: LevelContent): LevelKind {
    return level.kind === "exercise" ? "challenge" : level.kind;
}

const levelConfig = (level: LevelContent): LevelConfig => ({ id: level.id, title: level.title, kind: kindOf(level) });

const achievements: readonly AchievementConfig[] = [
    {
        id: "first-ping",
        title: { en: "First ping", de: "Erster Ping", context: "achievement title" },
        description: { en: "Finish your first level.", de: "Schließe dein erstes Level ab." },
        rule: { kind: "levels", count: 1 },
    },
    {
        id: "link-up",
        title: { en: "Link up", de: "Link aktiv", context: "achievement title: a network link has come up" },
        description: { en: "Finish 8 levels.", de: "Schließe 8 Level ab." },
        rule: { kind: "levels", count: 8 },
    },
    {
        id: "converged",
        title: { en: "Converged", de: "Konvergiert", context: "achievement title: all routers agree on the routes" },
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
        id: "patch-cable",
        title: { en: "Patched in", de: "Eingepatcht", context: "achievement title: connected with a patch cable" },
        description: { en: "Finish the Beginner course.", de: "Schließe den Einsteiger-Kurs ab." },
        rule: { kind: "course", course: "beginner" },
    },
    {
        id: "trunk-line",
        title: { en: "Trunk line", de: "Trunk-Leitung", context: "achievement title: a VLAN trunk between switches" },
        description: { en: "Finish the Advanced course.", de: "Schließe den Kurs Fortgeschritten ab." },
        rule: { kind: "course", course: "advanced" },
    },
    {
        id: "edge-guardian",
        title: { en: "Edge guardian", de: "Hüter am Rand", context: "achievement title: guards the edge of the network" },
        description: { en: "Finish the Pro course.", de: "Schließe den Profi-Kurs ab." },
        rule: { kind: "course", course: "pro" },
    },
    {
        id: "flawless-beginner",
        title: { en: "Zero packet loss", de: "Null Paketverlust" },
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
        id: "full-stack-network",
        title: { en: "Every layer", de: "Alle Schichten", context: "achievement title: the layers of the OSI model" },
        description: { en: "Finish all three courses.", de: "Schließe alle drei Kurse ab." },
        rule: { kind: "all-courses" },
    },
];

export const networkApp = defineApp({
    id: "network",
    name: "Network Mastery",
    /** Dev Mastery Pro: the hardest course, its first levels stay free to try. See docs/pricing.md. */
    pro: [{ course: "pro", freeLevels: 3 }],
    brand: { icon: "network", palette: "palette-network" },
    courses: COURSES.map(course => ({
        id: course.id,
        tier: course.tier,
        title: course.title,
        description: course.description,
        levels: course.levels.map(levelConfig),
    })),
    placement: {
        quiz: NETWORK_PLACEMENT_QUIZ,
        questions: [
            {
                id: "subnet",
                prompt: {
                    en: "A PC has 192.168.1.130/26. What is its network address?",
                    de: "Ein PC hat 192.168.1.130/26. Wie lautet seine Netzadresse?",
                },
                answers: [
                    { label: { en: "No idea what /26 means", de: "Keine Ahnung, was /26 bedeutet" }, tier: "beginner" },
                    { label: { en: "192.168.1.128, I would need a moment", de: "192.168.1.128, ich bräuchte kurz" }, tier: "advanced" },
                    { label: { en: "192.168.1.128, in my head", de: "192.168.1.128, im Kopf" }, tier: "pro" },
                ],
            },
            {
                id: "cli",
                prompt: {
                    en: "Have you configured a router or switch on its command line?",
                    de: "Hast du schon einen Router oder Switch über die Kommandozeile konfiguriert?",
                },
                answers: [
                    { label: { en: "Never", de: "Noch nie" }, tier: "beginner" },
                    { label: { en: "Interfaces and addresses, yes", de: "Interfaces und Adressen, ja" }, tier: "advanced" },
                    { label: { en: "VLANs, trunks and routing too", de: "Auch VLANs, Trunks und Routing" }, tier: "pro" },
                ],
            },
            {
                id: "vlan",
                prompt: {
                    en: "Two PCs sit on the same switch but in different VLANs. Can they ping each other?",
                    de: "Zwei PCs hängen am selben Switch, aber in verschiedenen VLANs. Können sie sich anpingen?",
                },
                answers: [
                    { label: { en: "What is a VLAN?", de: "Was ist ein VLAN?" }, tier: "beginner" },
                    { label: { en: "No, not without a router", de: "Nein, nicht ohne Router" }, tier: "advanced" },
                    {
                        label: { en: "Only through a router or an SVI on a layer-3 switch", de: "Nur über einen Router oder ein SVI auf einem Layer-3-Switch" },
                        tier: "pro",
                    },
                ],
            },
            {
                id: "ospf",
                prompt: {
                    en: "Two routers run OSPF but never become neighbours. Where do you look first?",
                    de: "Zwei Router sprechen OSPF, werden aber nie Nachbarn. Wo schaust du zuerst?",
                },
                answers: [
                    { label: { en: "What is OSPF?", de: "Was ist OSPF?" }, tier: "beginner" },
                    { label: { en: "Something in the routing config", de: "Irgendwas in der Routing-Konfiguration" }, tier: "advanced" },
                    {
                        label: { en: "Area, subnet, timers and passive interfaces", de: "Area, Subnetz, Timer und passive Interfaces" },
                        tier: "pro",
                    },
                ],
            },
        ],
    },
    achievements,
    exams: COURSES.map(course => ({ course: course.id, passPercent: EXAM_PASS_PERCENT })),
});
