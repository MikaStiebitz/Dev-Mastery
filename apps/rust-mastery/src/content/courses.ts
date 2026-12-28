import { ADVANCED_FIRST } from "./advanced1";
import { ADVANCED_SECOND } from "./advanced2";
import { BEGINNER_FIRST } from "./beginner1";
import { BEGINNER_SECOND } from "./beginner2";
import { PRO_ASYNC } from "./async";
import { L } from "./build";
import { ADVANCED_THIRD, BEGINNER_THIRD, PRO_THIRD } from "./more";
import { PRO_FIRST } from "./pro1";
import { PRO_SECOND } from "./pro2";
import type { Course, Level } from "./types";

export const COURSES: readonly Course[] = [
    {
        id: "beginner",
        tier: "beginner",
        title: L("Rust basics", "Rust-Grundlagen"),
        description: L(
            "Cargo, variables, types, functions, and the idea that makes Rust Rust: ownership and borrowing.",
            "Cargo, Variablen, Typen, Funktionen und die Idee, die Rust ausmacht: Ownership und Borrowing.",
        ),
        levels: [...BEGINNER_FIRST, ...BEGINNER_SECOND, ...BEGINNER_THIRD],
    },
    {
        id: "advanced",
        tier: "advanced",
        title: L("Everyday Rust", "Rust im Alltag"),
        description: L(
            "Iterators, Option and Result, collections, lifetimes, generics and traits, error handling and modules.",
            "Iteratoren, Option und Result, Collections, Lifetimes, Generics und Traits, Fehlerbehandlung und Module.",
        ),
        levels: [...ADVANCED_FIRST, ...ADVANCED_SECOND, ...ADVANCED_THIRD],
    },
    {
        id: "pro",
        tier: "pro",
        title: L("Systems Rust", "Systems-Rust"),
        description: L(
            "Smart pointers, interior mutability, trait objects, threads, lifetimes in types, unsafe, idioms and async/await.",
            "Smart Pointer, innere Veränderlichkeit, Trait-Objekte, Threads, Lifetimes in Typen, unsafe, Idiome und async/await.",
        ),
        levels: [...PRO_FIRST, ...PRO_SECOND, ...PRO_THIRD, ...PRO_ASYNC],
    },
];

export const ALL_LEVELS: readonly { level: Level; course: Course; index: number }[] = COURSES.flatMap(course =>
    course.levels.map((level, index) => ({ level, course, index })),
);

export function findLevelContent(id: string) {
    return ALL_LEVELS.find(entry => entry.level.id === id);
}

export function findCourseContent(id: string) {
    return COURSES.find(course => course.id === id);
}

export function levelPath(id: string): string {
    return `/levels/${id}/`;
}

export function examPath(course: string): string {
    return `/exam/${course}/`;
}
