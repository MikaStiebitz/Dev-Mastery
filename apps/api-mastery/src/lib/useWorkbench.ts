"use client";

import { useCallback, useEffect, useReducer, useRef, useState } from "react";

import type { Draft } from "~/content/types";
import { startTask } from "~/lib/grade";
import { draftFrom, requestFrom, type EditorDraft } from "~/lib/draft";
import type { HttpRequest } from "~/sim/http";
import type { Exchange, Session } from "~/sim/session";
import type { ServerConfig } from "~/sim/server";

export interface Workbench {
    session: Session;
    /** Bumps on every send, wait and reset: a cheap key for what depends on the session. */
    version: number;
    draft: EditorDraft;
    setDraft(next: EditorDraft): void;
    /** Sends the draft; returns what came back. */
    send(): Exchange;
    wait(seconds: number): void;
    /** A fresh server and an empty history; the editor goes back to the starter. */
    reset(): void;
    /** The exchange shown in the response panel: the last one unless the learner picked another. */
    shown: Exchange | null;
    select(id: number | null): void;
}

// ── Surviving a reload ───────────────────────────────────────────────────────
// The server is deterministic, so the requests and waits of a session are enough to rebuild it.
// They are kept for this tab only (sessionStorage): a reload in the middle of a task changes nothing.

const SAVED_PREFIX = "api-mastery-session:";

interface Saved {
    steps: (HttpRequest | number)[];
    draft: EditorDraft;
}

function isDraft(value: unknown): value is EditorDraft {
    const draft = value as EditorDraft | null;
    return (
        typeof draft === "object" &&
        draft !== null &&
        typeof draft.method === "string" &&
        typeof draft.url === "string" &&
        typeof draft.body === "string" &&
        Array.isArray(draft.headers) &&
        draft.headers.every(row => Array.isArray(row) && typeof row[0] === "string" && typeof row[1] === "string")
    );
}

function restore(key: string, server: ServerConfig | undefined): { session: Session; draft: EditorDraft } | null {
    try {
        const raw = window.sessionStorage.getItem(SAVED_PREFIX + key);
        if (!raw) return null;
        const saved = JSON.parse(raw) as Saved;
        if (!Array.isArray(saved.steps) || !isDraft(saved.draft)) return null;
        const session = startTask({ server });
        for (const step of saved.steps) {
            if (typeof step === "number") session.wait(step);
            else session.send(step);
        }
        return { session, draft: saved.draft };
    } catch {
        return null;
    }
}

function save(key: string, session: Session, draft: EditorDraft) {
    try {
        const steps = session.history.map(entry => (entry.kind === "wait" ? entry.seconds : entry.request));
        window.sessionStorage.setItem(SAVED_PREFIX + key, JSON.stringify({ steps, draft } satisfies Saved));
    } catch {
        // Storage is full or switched off: the session then lives only as long as the page.
    }
}

/** Forgets what a reload would bring back, so a task starts from a clean server. */
export function clearSavedSession(key: string) {
    try {
        window.sessionStorage.removeItem(SAVED_PREFIX + key);
    } catch {
        // Nothing was kept.
    }
}

/**
 * One practice session of the simulated API: the server, its history, and the request editor. The
 * session is a mutable object (the engine is plain TypeScript, not React), so a counter says when
 * to render again.
 *
 * With `persistKey` the session comes back after a reload. Only pass it from a component that
 * renders after hydration: the first render already reads the browser's storage.
 */
export function useWorkbench(options: { server?: ServerConfig; starter?: Draft; persistKey?: string }): Workbench {
    const { server, starter, persistKey } = options;
    const initial = useRef<{ session: Session; draft: EditorDraft } | null>(null);
    if (!initial.current) {
        const saved = persistKey && typeof window !== "undefined" ? restore(persistKey, server) : null;
        initial.current = saved ?? { session: startTask({ server }), draft: draftFrom(starter) };
    }
    const sessionRef = useRef<Session>(initial.current.session);
    const [version, bump] = useReducer((count: number) => count + 1, 0);
    const [draft, setDraft] = useState<EditorDraft>(initial.current.draft);
    const [picked, setPicked] = useState<number | null>(null);

    const session = sessionRef.current;
    const send = useCallback(() => {
        const exchange = sessionRef.current.send(requestFrom(draft));
        setPicked(null);
        bump();
        return exchange;
    }, [draft]);
    const wait = useCallback((seconds: number) => {
        sessionRef.current.wait(seconds);
        bump();
    }, []);
    const reset = useCallback(() => {
        sessionRef.current = startTask({ server });
        setDraft(draftFrom(starter));
        setPicked(null);
        bump();
    }, [server, starter]);

    useEffect(() => {
        if (persistKey) save(persistKey, sessionRef.current, draft);
    }, [persistKey, version, draft]);

    const exchanges = session.exchanges;
    const shown = (picked !== null ? exchanges.find(entry => entry.id === picked) : undefined) ?? exchanges[exchanges.length - 1] ?? null;
    return { session, version, draft, setDraft, send, wait, reset, shown, select: setPicked };
}
