import { fireEvent, screen, within } from "@testing-library/react";

import { acceptedOrders } from "~/lib/check";
import type { Task } from "~/content/types";

/** Answers a task the way a learner would: through the widgets, with no shortcut into the state. */
export function solveInUi(task: Task) {
    switch (task.kind) {
        case "choice": {
            const index = task.options.findIndex(option => option.correct);
            fireEvent.click(within(screen.getByRole("radiogroup")).getAllByRole("radio")[index]!);
            break;
        }
        case "fix": {
            const index = task.options.findIndex(option => option.ok);
            fireEvent.click(
                within(screen.getByRole("radiogroup", { name: /Possible changes|Mögliche/ })).getAllByRole("radio")[
                    index
                ]!,
            );
            break;
        }
        case "lines":
            for (const line of task.answer) fireEvent.click(screen.getByRole("button", { name: `Line ${line}` }));
            break;
        case "blank":
            task.blanks.forEach((blank, index) => {
                const control = screen.getByLabelText(`Gap ${index + 1}`);
                fireEvent.change(control, { target: { value: blank.accept[0] } });
            });
            break;
        case "arrange": {
            const target = acceptedOrders(task)[0]!;
            const current = [...task.start];
            for (let position = 0; position < target.length; position += 1) {
                let at = current.indexOf(target[position]!);
                while (at > position) {
                    fireEvent.click(screen.getByRole("button", { name: `Move line ${at + 1} up` }));
                    [current[at - 1], current[at]] = [current[at]!, current[at - 1]!];
                    at -= 1;
                }
            }
            break;
        }
    }
}
