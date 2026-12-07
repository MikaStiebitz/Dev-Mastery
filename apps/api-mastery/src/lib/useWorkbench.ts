"use client";

import { useCallback, useReducer, useRef, useState } from "react";

import type { Draft } from "~/content/types";
import { startTask } from "~/lib/grade";
import { draftFrom, requestFrom, type EditorDraft } from "~/lib/draft";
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

/**
 * One practice session of the simulated API: the server, its history, and the request editor. The
 * session is a mutable object (the engine is plain TypeScript, not React), so a counter says when
 * to render again.
 */
export function useWorkbench(options: { server?: ServerConfig; starter?: Draft }): Workbench {
    const { server, starter } = options;
    const sessionRef = useRef<Session | null>(null);
    if (!sessionRef.current) sessionRef.current = startTask({ server });
    const [version, bump] = useReducer((count: number) => count + 1, 0);
    const [draft, setDraft] = useState<EditorDraft>(() => draftFrom(starter));
    const [picked, setPicked] = useState<number | null>(null);

    const session = sessionRef.current;
    const send = useCallback(() => {
        const exchange = sessionRef.current!.send(requestFrom(draft));
        setPicked(null);
        bump();
        return exchange;
    }, [draft]);
    const wait = useCallback((seconds: number) => {
        sessionRef.current!.wait(seconds);
        bump();
    }, []);
    const reset = useCallback(() => {
        sessionRef.current = startTask({ server });
        setDraft(draftFrom(starter));
        setPicked(null);
        bump();
    }, [server, starter]);

    const exchanges = session.exchanges;
    const shown = (picked !== null ? exchanges.find(entry => entry.id === picked) : undefined) ?? exchanges[exchanges.length - 1] ?? null;
    return { session, version, draft, setDraft, send, wait, reset, shown, select: setPicked };
}
