import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, expect, it } from "vitest";

import { plainValue } from "../src/typing";

const dashes = (text: string) => text.replace(/—/g, "--");

function Field({ start, area, plain }: { start: string; area?: boolean; plain?: (text: string) => string }) {
    const [value, setValue] = useState(start);
    const Tag = area ? "textarea" : "input";
    return (
        <Tag
            value={value}
            onChange={(event: { target: HTMLInputElement | HTMLTextAreaElement }) =>
                setValue(plainValue(event.target, plain))
            }
        />
    );
}

afterEach(cleanup);

/** Each sign goes in where the caret is, as in a browser. */
function type(text: string, caret: number) {
    const field = screen.getByRole<HTMLInputElement>("textbox");
    field.setSelectionRange(caret, caret);
    for (const sign of text) {
        const at = field.selectionStart!;
        const value = field.value.slice(0, at) + sign + field.value.slice(at);
        fireEvent.change(field, { target: { value, selectionStart: at + 1, selectionEnd: at + 1 } });
    }
    return [field.value, field.selectionStart];
}

it("keeps the caret where the learner types while the digits become 0-9", () => {
    for (const digits of ["۷۵۵", "٧٥٥", "७५५", "755"]) {
        render(<Field start="chmod  run.sh" />);
        expect(type(digits, 6), digits).toEqual(["chmod 755 run.sh", 9]);
        cleanup();
    }
    render(<Field area start={"head -n  notes.txt\necho done\n"} />);
    expect(type("۱۲", 8)).toEqual(["head -n 12 notes.txt\necho done\n", 10]);
});

it("counts the caret in the new text, which may be longer than what was typed", () => {
    render(<Field start="ls  x" plain={dashes} />);
    expect(type("—all", 3)).toEqual(["ls --all x", 8]);
});
