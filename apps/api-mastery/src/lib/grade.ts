import type { Ctx, SolverApi, TaskBase } from "~/content/types";
import { request, type HttpRequest } from "~/sim/http";
import { Session, type Exchange } from "~/sim/session";
import { createWorld, type SeedName } from "~/sim/world";

/** Stars from mistakes: the rule every Mastery app shares. */
export function starsFor(mistakes: number): 1 | 2 | 3 {
    if (mistakes <= 0) return 3;
    if (mistakes <= 2) return 2;
    return 1;
}

export function contextOf(session: Session): Ctx {
    return {
        exchanges: session.exchanges,
        history: session.history,
        world: session.world,
        baseline: createWorld(session.seed),
        elapsed: session.elapsed,
        seed: session.seed,
    };
}

/** Requests that failed and were not part of the task: 4xx, 5xx and the ones that never arrived. */
export function countMistakes(task: Pick<TaskBase, "expected">, exchanges: readonly Exchange[]): number {
    const expected = new Set(task.expected ?? []);
    return exchanges.filter(entry => (entry.status >= 400 || entry.status === 0) && !expected.has(entry.status)).length;
}

export interface Grade {
    /** One entry per objective, in order. */
    done: boolean[];
    /** Every objective holds on what the learner sees. */
    solved: boolean;
    /** Solved here but not on the hidden dataset: the answer only fits this data. */
    onlyHere: boolean;
    /** Solved on both. */
    complete: boolean;
    mistakes: number;
    /** The objectives (by index) that this run can no longer tick: only a reset of the server helps. */
    lost: number[];
}

function evaluate(task: TaskBase, session: Session): boolean[] {
    const ctx = contextOf(session);
    return task.objectives.map(entry => {
        try {
            return entry.test(ctx);
        } catch {
            return false;
        }
    });
}

export function grade(task: TaskBase, session: Session): Grade {
    const done = evaluate(task, session);
    const solved = done.length > 0 && done.every(Boolean);
    let onlyHere = false;
    if (solved && task.hidden !== false) {
        const other: SeedName = session.seed === "A" ? "B" : "A";
        onlyHere = !evaluate(task, session.replayOn(other)).every(Boolean);
    }
    const ctx = contextOf(session);
    const lost = task.objectives.flatMap((entry, index) => {
        try {
            return !done[index] && entry.lost?.(ctx) ? [index] : [];
        } catch {
            return [];
        }
    });
    return { done, solved, onlyHere, complete: solved && !onlyHere, mistakes: countMistakes(task, session.exchanges), lost };
}

/** A fresh session with the task's server rules. */
export function startTask(task: Pick<TaskBase, "server">, seed: SeedName = "A"): Session {
    return new Session(seed, task.server ?? {});
}

/** The API the reference solutions use. */
export function solverFor(session: Session): SolverApi {
    return {
        send(method, url, options = {}) {
            const headers = { ...options.headers };
            let body = options.body ?? "";
            if (options.json !== undefined) {
                body = JSON.stringify(options.json);
                if (!Object.keys(headers).some(name => name.toLowerCase() === "content-type")) headers["Content-Type"] = "application/json";
            }
            return session.send(request(method, url, headers, body));
        },
        sendRequest: (input: HttpRequest) => session.send(input),
        wait: seconds => session.wait(seconds),
        get world() {
            return session.world;
        },
    };
}

/** Runs the task's reference solution and grades it: how the content tests prove a task can be solved. */
export function runSolution(task: TaskBase, seed: SeedName = "A"): { session: Session; grade: Grade } {
    const session = startTask(task, seed);
    task.solve(solverFor(session));
    return { session, grade: grade(task, session) };
}
