"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import type { Files } from "~/content/types";

/**
 * What the learner has typed, kept per level on this device so a reload or a day away loses nothing.
 * Drafts never go to the account (they are work in progress, not progress), and a level's reset
 * brings the starter back.
 */

const PREFIX = "frontend-mastery-draft:";

function storage(): Storage | null {
    try {
        return typeof window === "undefined" ? null : window.localStorage;
    } catch {
        return null;
    }
}

export function readDraft(key: string): Files | null {
    try {
        const raw = storage()?.getItem(PREFIX + key);
        if (!raw) return null;
        const value = JSON.parse(raw) as Partial<Files>;
        return typeof value.html === "string" && typeof value.css === "string"
            ? { html: value.html, css: value.css }
            : null;
    } catch {
        return null;
    }
}

export function writeDraft(key: string, files: Files | null): void {
    try {
        if (files) storage()?.setItem(PREFIX + key, JSON.stringify(files));
        else storage()?.removeItem(PREFIX + key);
    } catch {
        // Storage is full or blocked: the session still works, it just does not remember.
    }
}

/**
 * The files of an editor: the draft when there is one, else the starter. The first render is always
 * the starter (so the static page hydrates cleanly); the draft is applied right after mount.
 */
export function useDraft(
    key: string,
    starter: Files,
): { files: Files; setFiles: (files: Files) => void; reset: () => void; restored: boolean } {
    const [files, setFilesState] = useState<Files>(starter);
    const [restored, setRestored] = useState(false);
    const timer = useRef<number | null>(null);

    useEffect(() => {
        const draft = readDraft(key);
        setFilesState(draft ?? starter);
        setRestored(true);
        // The starter object of a level never changes; the key does.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [key]);

    const setFiles = useCallback(
        (next: Files) => {
            setFilesState(next);
            if (timer.current !== null) window.clearTimeout(timer.current);
            timer.current = window.setTimeout(() => writeDraft(key, next), 400);
        },
        [key],
    );

    const reset = useCallback(() => {
        if (timer.current !== null) window.clearTimeout(timer.current);
        writeDraft(key, null);
        setFilesState(starter);
    }, [key, starter]);

    return { files, setFiles, reset, restored };
}
