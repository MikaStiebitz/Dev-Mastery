import { isGenerator, type Task, type TaskSource } from "~/content/types";

import { createRng } from "./math/random";

/** A stable number for a string, so each task of a level gets its own stream from one seed. */
export function hashString(text: string): number {
    let hash = 2166136261;
    for (let index = 0; index < text.length; index += 1) {
        hash ^= text.charCodeAt(index);
        hash = Math.imul(hash, 16777619);
    }
    return hash >>> 0;
}

/** A task source as a task: fixed tasks as they are, generators drawn with this seed. */
export function resolveTask(source: TaskSource, seed: number, scope = ""): Task {
    if (!isGenerator(source)) return source;
    const rng = createRng((seed ^ hashString(`${scope}/${source.id}`)) >>> 0);
    return { ...source.gen(rng), id: source.id } as Task;
}

export function resolveTasks(sources: readonly TaskSource[], seed: number, scope = ""): Task[] {
    return sources.map(source => resolveTask(source, seed, scope));
}

/** A fresh seed: a new attempt gets new numbers. */
export function freshSeed(): number {
    return (Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0;
}
