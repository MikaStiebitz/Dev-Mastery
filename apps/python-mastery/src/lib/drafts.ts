import { latinDigits } from "@mastery/i18n/numbers";
import { useCallback, useEffect, useRef, useState } from "react";

/**
 * The learner's unfinished code, per level (or exam task), on this device. A draft is a convenience,
 * not progress: it never goes to the account, and "Reset" brings the starter code back.
 */

const PREFIX = "python-mastery-draft:";

function read(key: string): string | null {
    try {
        return localStorage.getItem(PREFIX + key);
    } catch {
        return null;
    }
}

function write(key: string, value: string | null) {
    try {
        if (value === null) localStorage.removeItem(PREFIX + key);
        else localStorage.setItem(PREFIX + key, value);
    } catch {
        // Storage blocked or full: the code stays in the editor, it just is not kept.
    }
}

/**
 * The code in the editor for `key`, starting from the saved draft or the starter. The first render is
 * always the starter (the static export has no draft), then the saved one replaces it.
 *
 * The starter's comments follow the page's language, so it changes while the page is open. Only an
 * untouched starter is swapped then: what the learner typed stays, also where storage is blocked.
 */
export function useDraft(key: string, starter: string) {
    const [code, setCodeState] = useState(starter);
    const typed = useRef<{ key: string; code: string } | null>(null);

    useEffect(() => {
        if (typed.current?.key !== key) typed.current = null;
        setCodeState(typed.current?.code ?? read(key) ?? starter);
    }, [key, starter]);

    const setCode = useCallback(
        (next: string) => {
            const draft = next === starter ? null : next;
            typed.current = draft === null ? null : { key, code: draft };
            setCodeState(next);
            write(key, draft);
        },
        [key, starter],
    );

    const reset = useCallback(() => {
        typed.current = null;
        write(key, null);
        setCodeState(starter);
    }, [key, starter]);

    return { code, setCode, reset };
}

const NUMBER_LINE = /^\s*[-\u2212\u2013+]?\d+(?:\.\d+)?\s*$/;

/**
 * The lines `input()` will return from a text box: one per line, a final empty line ignored. A line
 * that is a number arrives as Python reads it, whichever digits the keyboard types ("۳٫۵" as "3.5");
 * a line of words stays exactly as typed.
 */
export function inputLines(text: string): string[] {
    if (text === "") return [];
    const lines = text.replace(/\r\n?/g, "\n").split("\n");
    if (lines[lines.length - 1] === "") lines.pop();
    return lines.map(line => {
        const plain = latinDigits(line);
        return NUMBER_LINE.test(plain) ? plain.replace(/[\u2212\u2013]/, "-") : line;
    });
}

/** Python code from a one-line field: digits, commas and minus signs outside a string as Python reads them. */
export const typedExpression = (text: string): string =>
    text
        .split(/("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')/)
        .map((part, index) =>
            index % 2 === 1
                ? part
                : latinDigits(part)
                      .replaceAll("،", ",")
                      .replace(/[\u2212\u2013]/g, "-"),
        )
        .join("");
