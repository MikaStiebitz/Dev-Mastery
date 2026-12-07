import { acceptedOrders, type Answer } from "~/lib/check";
import type { Task } from "~/content/types";

/** The answer that solves a task, straight from the task data. Tests use it to play every task. */
export function solutionOf(task: Task): Answer {
    switch (task.kind) {
        case "choice":
            return { kind: "choice", index: task.options.findIndex(option => option.correct) };
        case "lines":
            return { kind: "lines", lines: [...task.answer] };
        case "fix":
            return { kind: "fix", index: task.options.findIndex(option => option.ok) };
        case "arrange":
            return { kind: "arrange", order: [...acceptedOrders(task)[0]!] };
        case "blank":
            return { kind: "blank", values: task.blanks.map(blank => blank.accept[0]!) };
    }
}
