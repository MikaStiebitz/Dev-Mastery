import { fireEvent, screen } from "@testing-library/react";

import type { Task } from "~/content/types";
import { solutionOf } from "~/lib/check";

/** Answers a task the way a learner would: through the widgets, with no shortcut into the state. */
export function solveInUi(task: Task) {
    const solution = solutionOf(task);
    switch (solution.kind) {
        case "choice": {
            fireEvent.click(screen.getAllByRole("radio")[solution.index]!);
            break;
        }
        case "number": {
            const fields = screen.getAllByRole("textbox");
            solution.values.forEach((value, index) => fireEvent.change(fields[index]!, { target: { value } }));
            break;
        }
        case "expr":
            fireEvent.change(screen.getByRole("textbox", { name: "Your expression" }), {
                target: { value: solution.value },
            });
            break;
        case "set":
            if (solution.none) fireEvent.click(screen.getByRole("checkbox", { name: "No solution" }));
            else
                fireEvent.change(screen.getByRole("textbox", { name: "Solutions" }), {
                    target: { value: solution.value },
                });
            break;
        case "points":
            for (const [x, y] of solution.points) {
                fireEvent.change(screen.getByRole("textbox", { name: "x coordinate" }), {
                    target: { value: String(x) },
                });
                fireEvent.change(screen.getByRole("textbox", { name: "y coordinate" }), {
                    target: { value: String(y) },
                });
                fireEvent.click(screen.getByRole("button", { name: "Place" }));
            }
            break;
        case "graph":
            for (const [name, value] of Object.entries(solution.values)) {
                fireEvent.change(screen.getByRole("slider", { name }), { target: { value: String(value) } });
            }
            break;
    }
}
