import { ADVANCED } from "./levels/advanced";
import { BEGINNER } from "./levels/beginner";
import { PRO } from "./levels/pro";
import type { Level, Localized } from "./types";

export type { Level, Localized, Goal, Quiz, ScriptCase, HomeFs } from "./types";

export interface CourseContent {
    id: "beginner" | "advanced" | "pro";
    tier: "beginner" | "advanced" | "pro";
    title: Localized;
    description: Localized;
    levels: readonly Level[];
}

export const COURSES: readonly CourseContent[] = [
    {
        id: "beginner",
        tier: "beginner",
        title: { en: "Shell basics", de: "Shell-Grundlagen" },
        description: {
            en: "Find your way around: folders, files, paths and the first redirects.",
            de: "Finde dich zurecht: Ordner, Dateien, Pfade und die ersten Umleitungen.",
        },
        levels: BEGINNER,
    },
    {
        id: "advanced",
        tier: "advanced",
        title: { en: "Pipes, search and rights", de: "Pipes, Suche und Rechte" },
        description: {
            en: "Chain tools together, search with grep and find, reshape text and control who may do what.",
            de: "Verkette Werkzeuge, suche mit grep und find, forme Text um und steuere, wer was darf.",
        },
        levels: ADVANCED,
    },
    {
        id: "pro",
        tier: "pro",
        title: { en: "Processes and scripts", de: "Prozesse und Skripte" },
        description: {
            en: "Manage running programs, shape your environment and automate work with real shell scripts.",
            de: "Steuere laufende Programme, gestalte deine Umgebung und automatisiere Arbeit mit echten Shell-Skripten.",
        },
        levels: PRO,
    },
];

export const ALL_LEVELS: readonly Level[] = COURSES.flatMap(course => course.levels);

export function findLevel(id: string): Level | undefined {
    return ALL_LEVELS.find(level => level.id === id);
}
