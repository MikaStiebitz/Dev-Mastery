"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { AI_SESSION_TURNS, type AiChatMessage, type AiMode, type AiSessionKind, type InterviewSetup } from "../../ai";
import { learnerProgress, pageContext, useAiPageState } from "../../aiContext";
import { withSnippet } from "../../code/snippet";
import { speakableText } from "../../voice/text";
import type { Tutor } from "./useTutor";

/**
 * The one conversation of the panel. The chat types into it and the voice talks into it, so what was said is
 * there to read, and an interview begun by voice can go on in writing.
 */

export interface Entry extends AiChatMessage {
    id: number;
    /** A quick action the learner pressed instead of typing: shown as its label. On an answer, what it answered. */
    action?: AiMode;
    cached?: boolean;
    /** The answer was stopped because it became a program. */
    cut?: boolean;
    error?: boolean;
    /** What was heard of an answer that the learner interrupted: the tutor should not believe it said it all. */
    heard?: string;
}

export interface Session {
    kind: AiSessionKind;
    /** Answers the learner has given. */
    turn: number;
    /** The conversation before this entry is not part of it. */
    firstId: number;
    interview?: InterviewSetup;
}

export interface SendOptions {
    /** What the answer is, when a chat question asks for something else (a new quiz question). */
    answerAs?: AiMode;
    /** The answer is for listening. */
    spoken?: boolean;
    /** The language of a conversation by voice, when it is not the app's. */
    language?: string;
    interview?: InterviewSetup;
    onDelta?(text: string): void;
}

export type SendResult = { ok: true; text: string } | { ok: false; aborted: boolean; message: string };

export interface Conversation {
    entries: readonly Entry[];
    busy: boolean;
    session: Session | null;
    /** Null when there was nothing to send, or an answer is still coming. */
    send(mode: AiMode, text?: string, options?: SendOptions): Promise<SendResult | null>;
    startSession(kind: AiSessionKind, options?: SendOptions): Promise<SendResult | null>;
    endSession(): void;
    /** Stop the answer that is coming. */
    stop(): void;
    /** The learner interrupted the newest answer after this much of it. */
    interrupted(heard: string): void;
    clear(): void;
}

const HISTORY_KEY = (app: string) => `dev-mastery-ai-chat:${app}`;
const MAX_KEPT = 24;

function readHistory(app: string): Entry[] {
    try {
        const raw = JSON.parse(window.sessionStorage.getItem(HISTORY_KEY(app)) ?? "[]") as unknown;
        if (!Array.isArray(raw)) return [];
        return raw
            .filter(
                (entry): entry is Entry =>
                    typeof entry === "object" &&
                    entry !== null &&
                    (entry.role === "user" || entry.role === "assistant") &&
                    typeof entry.content === "string",
            )
            .slice(-MAX_KEPT);
    } catch {
        return [];
    }
}

function writeHistory(app: string, entries: readonly Entry[]): void {
    try {
        const kept = entries.filter(entry => !entry.error).slice(-MAX_KEPT);
        window.sessionStorage.setItem(HISTORY_KEY(app), JSON.stringify(kept));
    } catch {
        // Storage refused: the conversation just does not survive a reload.
    }
}

const HINTS_KEY = (app: string) => `dev-mastery-ai-hints:${app}`;

/** Hints asked for per level page in this browser tab, so each next hint gets more concrete. */
function readHintCounts(app: string): Record<string, number> {
    try {
        const raw = JSON.parse(window.sessionStorage.getItem(HINTS_KEY(app)) ?? "{}") as unknown;
        if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return {};
        return Object.fromEntries(
            Object.entries(raw).filter((entry): entry is [string, number] => typeof entry[1] === "number"),
        );
    } catch {
        return {};
    }
}

function writeHintCounts(app: string, counts: Record<string, number>): void {
    try {
        const recent = Object.entries(counts).slice(-50);
        window.sessionStorage.setItem(HINTS_KEY(app), JSON.stringify(Object.fromEntries(recent)));
    } catch {
        // Storage refused: hints just start over after a reload.
    }
}

/** The Worker reads only the newest messages, and with pieces of code in them the rest would be a lot to send. */
function trimHistory(history: AiChatMessage[]): void {
    let chars = 0;
    let from = history.length;
    while (from > 0 && history.length - from < 12) {
        chars += history[from - 1]!.content.length;
        if (chars > 10_000 && from < history.length) break;
        from -= 1;
    }
    history.splice(0, from);
}

const WITH_PROGRESS: ReadonlySet<AiMode> = new Set(["chat", "plan", "quiz", "session"]);

export function useConversation(tutor: Tutor): Conversation {
    const { app, t, ask, errorText } = tutor;
    const { level, learner } = useAiPageState();
    const [entries, setEntries] = useState<Entry[]>(() => readHistory(app));
    const [busy, setBusy] = useState(false);
    const [session, setSession] = useState<Session | null>(null);
    const hintCounts = useRef<Record<string, number>>(readHintCounts(app));
    const abort = useRef<AbortController | null>(null);
    const nextId = useRef(entries.reduce((max, entry) => Math.max(max, entry.id), 0) + 1);
    // What the calls below read: they are started by timers and voices, long after the render they came from.
    const now = useRef({ entries, session, level, learner });
    now.current = { entries, session, level, learner };

    useEffect(() => writeHistory(app, entries), [app, entries]);
    useEffect(() => () => abort.current?.abort(), []);

    const label = useCallback(
        (mode: AiMode, kind: AiSessionKind | undefined, attempt: string): string => {
            switch (mode) {
                case "hint":
                    return attempt ? t("actionCheck") : t("actionHint");
                case "plan":
                    return t("actionPlan");
                case "quiz":
                    return t("actionQuiz");
                case "session":
                    return kind === "interview" ? t("interview") : t("teach");
                default:
                    return t("actionExplain");
            }
        },
        [t],
    );

    const run = useCallback(
        async (mode: AiMode, question: string, start: AiSessionKind | null, options: SendOptions) => {
            if (abort.current) return null;
            const page = pageContext(now.current.level, now.current.learner);
            const here = window.location.pathname + window.location.search;
            if (mode === "hint") page.hints = hintCounts.current[here] ?? 0;
            // A question asked during a session is the learner's next answer in it.
            const running = start ? null : now.current.session;
            const asked: AiMode = start || (running && mode === "chat") ? "session" : mode;
            const { answerAs = asked, spoken = false } = options;

            const userEntry: Entry = {
                id: nextId.current++,
                role: "user",
                content: question || label(asked, start ?? undefined, page.attempt),
                action: question && mode !== "review" ? undefined : asked,
            };
            const turn = running ? running.turn + 1 : 0;
            let current: Session | null = null;
            if (start) {
                current = {
                    kind: start,
                    turn: 0,
                    firstId: userEntry.id,
                    ...(start === "interview" && options.interview ? { interview: options.interview } : {}),
                };
            } else if (asked === "session") current = running;
            if (mode !== "chat" && !start) setSession(null);

            const history: AiChatMessage[] = [...now.current.entries, userEntry]
                .filter(entry => !entry.error && (!current || entry.id > current.firstId))
                .reduce<AiChatMessage[]>((all, { role, content: said, heard, action }) => {
                    const content = action === "review" && role === "user" ? withSnippet("", said) : said;
                    const before = all.at(-1);
                    // Somebody who went on talking before the answer came said one thing, in two pieces.
                    if (role === "user" && before?.role === "user") before.content += `\n${content}`;
                    else all.push({ role, content: heard ?? content });
                    return all;
                }, []);
            trimHistory(history);
            const progress = WITH_PROGRESS.has(asked) ? learnerProgress(now.current.learner) : "";
            const answerId = nextId.current++;
            setEntries(before => [
                ...before,
                userEntry,
                { id: answerId, role: "assistant", content: "", action: answerAs },
            ]);
            if (start) setSession(current);
            setBusy(true);
            const controller = new AbortController();
            abort.current = controller;
            let streamed = "";
            const show = (change: Partial<Entry>) =>
                setEntries(all => all.map(entry => (entry.id === answerId ? { ...entry, ...change } : entry)));
            const { interview } = current ?? {};
            const language = interview?.language ?? options.language;
            const result = await ask(
                {
                    mode: asked,
                    page,
                    messages: asked === "chat" || (asked === "session" && !start) ? history : [],
                    ...(progress ? { progress } : {}),
                    ...(spoken ? { spoken } : {}),
                    ...(language ? { language } : {}),
                    ...(current
                        ? {
                              session: {
                                  kind: current.kind,
                                  turn,
                                  ...(interview
                                      ? {
                                            interview: {
                                                role: interview.role,
                                                focus: interview.focus,
                                                level: interview.level,
                                            },
                                        }
                                      : {}),
                              },
                          }
                        : {}),
                    ...(asked === "review" ? { code: question } : {}),
                },
                delta => {
                    if (abort.current !== controller) return;
                    streamed += delta;
                    show({ content: streamed });
                    options.onDelta?.(delta);
                },
                controller.signal,
            );
            // `stop`, `clear` and unmounting have let go of it already.
            if (abort.current !== controller) {
                setEntries(all => all.filter(entry => entry.id !== answerId || entry.content));
                return { ok: false, aborted: true, message: "" } as const;
            }
            abort.current = null;
            setBusy(false);

            if (result.ok) {
                if (mode === "hint") {
                    hintCounts.current = { ...hintCounts.current, [here]: (hintCounts.current[here] ?? 0) + 1 };
                    writeHintCounts(app, hintCounts.current);
                }
                show({ content: result.text, cached: result.cached, cut: result.cut });
                if (current) {
                    const { kind, firstId } = current;
                    setSession(open =>
                        open?.firstId !== firstId ? open : turn >= AI_SESSION_TURNS[kind] ? null : { ...open, turn },
                    );
                }
                return { ok: true, text: result.text } as const;
            }
            const aborted = result.code === "aborted";
            const message = aborted ? "" : errorText(result.code);
            if (start) setSession(open => (open?.firstId === current?.firstId ? null : open));
            if (aborted) setEntries(all => all.filter(entry => entry.id !== answerId || entry.content));
            else show({ content: streamed || message, error: !streamed });
            return { ok: false, aborted, message } as const;
        },
        [app, ask, errorText, label],
    );

    const send = useCallback<Conversation["send"]>(
        async (mode, text = "", options = {}) => {
            const question = text.trim();
            if ((mode === "chat" || mode === "review") && !question) return null;
            return run(mode, question, null, options);
        },
        [run],
    );
    const startSession = useCallback<Conversation["startSession"]>(
        (kind, options = {}) => run("session", "", kind, options),
        [run],
    );
    const stop = useCallback(() => {
        abort.current?.abort();
        // At once, not when the request has noticed: the learner may already be asking the next thing.
        abort.current = null;
        setBusy(false);
    }, []);
    const interrupted = useCallback((heard: string) => {
        setEntries(all => {
            const last = all.at(-1);
            if (last?.role !== "assistant" || last.error || heard.length >= speakableText(last.content).length)
                return all;
            const interruption = "[Learner interrupted the spoken reply.]";
            return [...all.slice(0, -1), { ...last, heard: heard ? `${heard} ${interruption}` : interruption }];
        });
    }, []);
    const clear = useCallback(() => {
        stop();
        setEntries([]);
        setSession(null);
    }, [stop]);
    const endSession = useCallback(() => setSession(null), []);

    return useMemo(
        () => ({ entries, busy, session, send, startSession, endSession, stop, interrupted, clear }),
        [busy, clear, endSession, entries, interrupted, send, session, startSession, stop],
    );
}
