import { useCallback, useEffect, useState } from "react";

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
 */
export function useDraft(key: string, starter: string) {
    const [code, setCodeState] = useState(starter);

    useEffect(() => {
        setCodeState(read(key) ?? starter);
    }, [key, starter]);

    const setCode = useCallback(
        (next: string) => {
            setCodeState(next);
            write(key, next === starter ? null : next);
        },
        [key, starter],
    );

    const reset = useCallback(() => {
        write(key, null);
        setCodeState(starter);
    }, [key, starter]);

    return { code, setCode, reset };
}

/** The lines `input()` will return from a text box: one per line, a final empty line ignored. */
export function inputLines(text: string): string[] {
    if (text === "") return [];
    const lines = text.replace(/\r\n?/g, "\n").split("\n");
    if (lines[lines.length - 1] === "") lines.pop();
    return lines;
}
