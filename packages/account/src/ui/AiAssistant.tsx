"use client";

import {
    Fragment,
    useCallback,
    useEffect,
    useId,
    useLayoutEffect,
    useMemo,
    useRef,
    useState,
    type CSSProperties,
    type ReactNode,
} from "react";
import {
    AudioLines,
    BookOpen,
    Compass,
    Gem,
    GraduationCap,
    Lightbulb,
    Loader2,
    Mic,
    RotateCcw,
    SendHorizontal,
    Sparkles,
    Square,
    Volume2,
    VolumeX,
    X,
} from "lucide-react";

import { Button } from "@mastery/ui/button";
import { cn } from "@mastery/ui/cn";

import { createAiClient, type AiChatMessage, type AiMode } from "../ai";
import {
    isExamPath,
    learnerProgress,
    looksLikeLevelPath,
    pageContext,
    useAiOpenRequest,
    useAiPageState,
} from "../aiContext";
import { AI_SUBJECT_LABELS, createAiTranslator, type AiStringKey, type AiTranslate } from "../aiStrings";
import { useOptionalAccountServices } from "../services";
import { shopKnownClosed, useShopOpen } from "../shopOpen";
import {
    canRecognizeSpeech,
    canRecord,
    canSpeak,
    disableNativeRecognition,
    primeSpeech,
    RECOGNITION_FALLBACK_ERRORS,
    speak,
    startDictation,
    startRecording,
    stopSpeaking,
    type Recording,
} from "../speech";
import { useEntitlements } from "../useEntitlements";
import { useProPrice } from "../useProPrice";
import { useOptionalAccountDialog } from "./AccountDialog";
import { TrialOver, useTrialAccess } from "./AiTrial";
import { proPageHref } from "./Pro";

/**
 * The AI tutor of Dev Mastery Pro: a button in the corner of every page of every app, and a chat
 * panel behind it. On a level it offers "give me a hint" and "explain it differently" and reads the
 * page (and what the learner typed) so its hints fit; everywhere else it answers questions about the
 * app's subject. It never hands out a solution: that rule is the Worker's, in its system prompt.
 *
 * Speaking: the microphone button dictates into the field, and "voice chat" reads each answer aloud
 * and then listens for the next question, so a learner can talk to it hands-free.
 *
 * Without Pro a signed-in account gets a few free answers (`AiTrial.tsx`); after that, and for a
 * visitor who is signed out, the panel says what the tutor is and links to Pro. The Worker decides.
 */

interface Entry extends AiChatMessage {
    id: number;
    /** A quick action the learner pressed instead of typing: shown as its label. On an answer, what it answered. */
    action?: AiMode;
    cached?: boolean;
    error?: boolean;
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

function writeHistory(app: string, entries: Entry[]): void {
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

/** The path, kept current across client-side navigation (which fires no event of its own). */
function usePathname(): string {
    const [path, setPath] = useState("");
    useEffect(() => {
        const read = () => setPath(window.location.pathname);
        read();
        const timer = window.setInterval(read, 800);
        window.addEventListener("popstate", read);
        return () => {
            window.clearInterval(timer);
            window.removeEventListener("popstate", read);
        };
    }, []);
    return path;
}

/* ---------- A small, safe Markdown: code, bold, lists, paragraphs. No HTML is ever injected. ---------- */

const SAFE_PATH = /^\/(?!\/)[\w\-./?=&%#]*$/;

/**
 * The path a tutor link may open, or null. Only links into this site: the tutor is told to use the level
 * links it was given, and anything else stays plain text, so an answer never sends a learner somewhere
 * unknown. The model sometimes writes those links out in full (`https://devmastery.org/python/levels/…`),
 * so a full address on this site or on devmastery.org is cut back to its path. Exported for tests.
 */
export function tutorLinkPath(href: string, origin?: string): string | null {
    if (SAFE_PATH.test(href)) return href;
    let url: URL;
    try {
        url = new URL(href);
    } catch {
        return null;
    }
    const host = url.hostname.replace(/^www\./, "");
    const here = origin ? new URL(origin).hostname.replace(/^www\./, "") : null;
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    if (host !== "devmastery.org" && host !== here) return null;
    const path = `${url.pathname}${url.search}${url.hash}`;
    return SAFE_PATH.test(path) ? path : null;
}

function inline(text: string, key: string): ReactNode[] {
    const out: ReactNode[] = [];
    const pattern = /(`[^`]+`|\*\*[^*]+\*\*|\[[^\]\n]+\]\([^)\s]+\))/g;
    let last = 0;
    let match: RegExpExecArray | null;
    let i = 0;
    while ((match = pattern.exec(text))) {
        if (match.index > last) out.push(text.slice(last, match.index));
        const token = match[0];
        if (token.startsWith("[")) {
            const split = token.indexOf("](");
            const label = token.slice(1, split);
            const href = tutorLinkPath(
                token.slice(split + 2, -1),
                typeof window === "undefined" ? undefined : window.location.origin,
            );
            out.push(
                href ? (
                    <a
                        key={`${key}-${i}`}
                        href={href}
                        className="text-gm-cyan decoration-gm-cyan/50 font-semibold underline underline-offset-2 hover:decoration-2">
                        {label}
                    </a>
                ) : (
                    label
                ),
            );
        } else if (token.startsWith("`")) {
            out.push(
                <code
                    key={`${key}-${i}`}
                    className="bg-gm-void text-gm-cyan rounded px-1 py-0.5 font-mono text-[0.85em]">
                    {token.slice(1, -1)}
                </code>,
            );
        } else {
            out.push(
                <strong key={`${key}-${i}`} className="text-gm-ink font-semibold">
                    {/* The model likes to bold its links: `**[Variables](/python/levels/variables/)**`. */}
                    {inline(token.slice(2, -2), `${key}-${i}`)}
                </strong>,
            );
        }
        last = match.index + token.length;
        i += 1;
    }
    if (last < text.length) out.push(text.slice(last));
    return out;
}

export function AiMarkdown({ text }: { text: string }) {
    const blocks: ReactNode[] = [];
    const parts = text.split(/```[a-zA-Z0-9-]*\n?/);
    parts.forEach((part, index) => {
        if (index % 2 === 1) {
            blocks.push(
                <pre
                    key={`c${index}`}
                    className="gm-inset gm-scroll overflow-x-auto px-3 py-2 font-mono text-xs leading-relaxed">
                    {part.replace(/\n$/, "")}
                </pre>,
            );
            return;
        }
        const lines = part.split("\n");
        let list: { ordered: boolean; items: string[] } | null = null;
        let paragraph: string[] = [];
        const flushParagraph = () => {
            if (paragraph.length) {
                const key = `p${index}-${blocks.length}`;
                blocks.push(
                    <p key={key}>
                        {paragraph.map((line, n) => (
                            <Fragment key={n}>
                                {n > 0 && <br />}
                                {inline(line, `${key}-${n}`)}
                            </Fragment>
                        ))}
                    </p>,
                );
                paragraph = [];
            }
        };
        const flushList = () => {
            if (list) {
                const key = `l${index}-${blocks.length}`;
                const items = list.items.map((item, n) => <li key={n}>{inline(item, `${key}-${n}`)}</li>);
                blocks.push(
                    list.ordered ? (
                        <ol key={key} className="list-decimal space-y-1 ps-5">
                            {items}
                        </ol>
                    ) : (
                        <ul key={key} className="list-disc space-y-1 ps-5">
                            {items}
                        </ul>
                    ),
                );
                list = null;
            }
        };
        for (const raw of lines) {
            const line = raw.trimEnd();
            const bullet = /^\s*[-*•]\s+(.*)$/.exec(line);
            const numbered = /^\s*\d+[.)]\s+(.*)$/.exec(line);
            if (bullet || numbered) {
                flushParagraph();
                const ordered = Boolean(numbered);
                if (!list || list.ordered !== ordered) {
                    flushList();
                    list = { ordered, items: [] };
                }
                list.items.push((bullet ?? numbered)![1]!.replace(/^#+\s*/, ""));
            } else if (line.trim() === "") {
                flushParagraph();
                flushList();
            } else {
                flushList();
                paragraph.push(line.replace(/^#+\s*/, ""));
            }
        }
        flushParagraph();
        flushList();
    });
    return <div className="space-y-2">{blocks}</div>;
}

/* ---------- The panel ---------- */

interface ChatProps {
    app: string;
    language: string;
    t: AiTranslate;
    onClose(): void;
    inLevel: boolean;
    /** A free account on its trial: a count of free answers, no dictation through the Worker. */
    trial?: boolean;
}

function errorText(t: AiTranslate, code: string, limit: number | null): string {
    switch (code) {
        case "ai_quota_exhausted":
            return t("errorQuota", { limit: limit ?? 30 });
        case "ai_busy":
        case "ai_unavailable":
            return t("errorBusy");
        case "pro_required":
            return t("errorPro");
        case "rate_limited":
            return t("errorRate");
        case "network_error":
            return t("errorNetwork");
        default:
            return t("errorGeneric");
    }
}

function Chat({ app, language, t, inLevel, onClose, trial = false }: ChatProps) {
    const services = useOptionalAccountServices()!;
    const { level, learner } = useAiPageState();
    const hintCounts = useRef<Record<string, number>>(readHintCounts(app));
    const client = useMemo(() => createAiClient({ baseUrl: services.billing.baseUrl }), [services.billing.baseUrl]);
    const [entries, setEntries] = useState<Entry[]>(() => readHistory(app));
    const [draft, setDraft] = useState("");
    const [busy, setBusy] = useState(false);
    const [remaining, setRemaining] = useState<number | null>(null);
    const [limit, setLimit] = useState<number | null>(null);
    const [listening, setListening] = useState<"off" | "speech" | "recording" | "transcribing">("off");
    const [interim, setInterim] = useState("");
    const [voiceMode, setVoiceMode] = useState(false);
    const [reading, setReading] = useState<number | null>(null);
    const [notice, setNotice] = useState<string | null>(null);
    const abort = useRef<AbortController | null>(null);
    const stopDictation = useRef<(() => void) | null>(null);
    const recording = useRef<Recording | null>(null);
    const list = useRef<HTMLDivElement>(null);
    const field = useRef<HTMLTextAreaElement>(null);
    const nextId = useRef(entries.reduce((max, entry) => Math.max(max, entry.id), 0) + 1);
    const voiceRef = useRef(voiceMode);
    voiceRef.current = voiceMode;
    const subject = (AI_SUBJECT_LABELS[app] ?? AI_SUBJECT_LABELS.hub!)[language.startsWith("de") ? "de" : "en"];
    const speechInput = canRecognizeSpeech() || (!trial && canRecord());
    const trialOver = trial && remaining === 0 && !busy;
    const logId = useId();

    useEffect(() => writeHistory(app, entries), [app, entries]);
    useEffect(() => {
        list.current?.scrollTo({ top: list.current.scrollHeight });
    }, [entries, busy]);
    // Phones get the keyboard only when they tap the field, not as soon as the panel opens.
    useEffect(() => {
        if (window.matchMedia?.("(min-width: 640px)").matches) field.current?.focus();
    }, []);
    // The field grows with what is typed (up to its max height) and drops back to one line when empty.
    useLayoutEffect(() => {
        const el = field.current;
        if (!el) return;
        el.style.height = "";
        if (!draft) return;
        const border = el.offsetHeight - el.clientHeight;
        el.style.height = `${el.scrollHeight + border}px`;
    }, [draft]);

    useEffect(() => {
        let live = true;
        void services
            .authed(token => client.status(token))
            .then(result => {
                if (!live || !result.ok) return;
                const free = result.pro ? undefined : result.trial;
                setRemaining(free ? free.remaining : result.remaining.messages);
                setLimit(free ? free.limit : result.limits.messages);
            });
        return () => {
            live = false;
        };
    }, [client, services]);

    // Closing the panel stops everything it started.
    useEffect(
        () => () => {
            abort.current?.abort();
            stopDictation.current?.();
            recording.current?.cancel();
            stopSpeaking();
        },
        [],
    );

    const listenRef = useRef<() => void>(() => undefined);

    const readAloud = useCallback(
        (entry: Entry, thenListen: boolean) => {
            if (!canSpeak()) return;
            setReading(entry.id);
            speak(entry.content, language, finished => {
                setReading(current => (current === entry.id ? null : current));
                // Only a reading that ran to its end hands over to listening; a stopped one does not.
                if (finished && thenListen && voiceRef.current) listenRef.current();
            });
        },
        [language],
    );

    const send = useCallback(
        // `answerAs` marks what the answer is when a chat question asks for something else (a new quiz question).
        async (mode: AiMode, text?: string, answerAs: AiMode = mode) => {
            const question = (text ?? "").trim();
            if (busy || (mode === "chat" && !question)) return;
            stopSpeaking();
            setReading(null);
            setNotice(null);
            const page = pageContext(level, learner);
            const here = typeof window === "undefined" ? "" : window.location.pathname + window.location.search;
            if (mode === "hint") page.hints = hintCounts.current[here] ?? 0;
            const progress = mode === "chat" || mode === "plan" || mode === "quiz" ? learnerProgress(learner) : "";
            const userEntry: Entry = {
                id: nextId.current++,
                role: "user",
                content: question,
                action: mode === "chat" ? undefined : mode,
            };
            if (mode !== "chat") {
                userEntry.content =
                    mode === "hint"
                        ? page.attempt
                            ? t("actionCheck")
                            : t("actionHint")
                        : mode === "plan"
                          ? t("actionPlan")
                          : mode === "quiz"
                            ? t("actionQuiz")
                            : t("actionExplain");
            }
            const answerId = nextId.current++;
            const history: AiChatMessage[] = [...entries, userEntry]
                .filter(entry => !entry.error)
                .map(({ role, content }) => ({ role, content }));
            setEntries(current => [
                ...current,
                userEntry,
                { id: answerId, role: "assistant", content: "", action: answerAs },
            ]);
            setDraft("");
            setBusy(true);
            const controller = new AbortController();
            abort.current = controller;
            let streamed = "";
            const result = await services.authed(token =>
                client.ask(
                    token,
                    {
                        app,
                        mode,
                        language,
                        page,
                        messages: mode === "chat" ? history : [],
                        ...(progress ? { progress } : {}),
                    },
                    delta => {
                        streamed += delta;
                        setEntries(current =>
                            current.map(entry => (entry.id === answerId ? { ...entry, content: streamed } : entry)),
                        );
                    },
                    controller.signal,
                ),
            );
            abort.current = null;
            setBusy(false);
            if (result.ok) {
                setRemaining(result.remaining);
                if (mode === "hint") {
                    hintCounts.current = { ...hintCounts.current, [here]: (hintCounts.current[here] ?? 0) + 1 };
                    writeHintCounts(app, hintCounts.current);
                }
                const done: Entry = {
                    id: answerId,
                    role: "assistant",
                    content: result.text,
                    cached: result.cached,
                    action: answerAs,
                };
                setEntries(current => current.map(entry => (entry.id === answerId ? done : entry)));
                if (voiceRef.current) readAloud(done, true);
                return;
            }
            if (result.code === "aborted") {
                setEntries(current =>
                    current
                        .map(entry => (entry.id === answerId ? { ...entry, content: streamed } : entry))
                        .filter(entry => entry.id !== answerId || entry.content),
                );
                return;
            }
            if (result.code === "ai_quota_exhausted" || result.code === "pro_required") setRemaining(0);
            // The answer came but its closing event did not: the question still counted on the server.
            else if (streamed) setRemaining(current => (current === null ? current : Math.max(current - 1, 0)));
            const message = errorText(t, result.code, limit);
            setEntries(current =>
                current.map(entry =>
                    entry.id === answerId ? { ...entry, content: streamed || message, error: !streamed } : entry,
                ),
            );
        },
        [busy, client, entries, language, learner, level, limit, readAloud, services, t, app],
    );

    const sendRef = useRef(send);
    sendRef.current = send;

    const record = useCallback(async () => {
        // Speech to text on the Worker is Pro only, so a trial never records.
        if (trial || !canRecord()) return;
        try {
            recording.current = await startRecording(() => void finishRecordingRef.current());
            setListening("recording");
        } catch {
            setNotice(t("errorMic"));
        }
    }, [t, trial]);

    /** `auto`: voice chat starts listening by itself after reading an answer, without a tap. */
    const listen = useCallback(
        async (auto = false) => {
            stopSpeaking();
            setReading(null);
            setNotice(null);
            if (canRecognizeSpeech()) {
                let heard = "";
                let fallBack = false;
                setInterim("");
                const stop = startDictation(language, {
                    onInterim: text => setInterim(text),
                    onFinal: text => {
                        heard = `${heard} ${text}`.trim();
                        setInterim("");
                        if (!voiceRef.current) setDraft(current => `${current} ${text}`.trim());
                    },
                    onError: code => {
                        if (RECOGNITION_FALLBACK_ERRORS.has(code) && !trial && canRecord()) {
                            // The browser's own recognition does not work here: record instead, now and from now on.
                            disableNativeRecognition();
                            fallBack = true;
                        } else if (code === "not-allowed") setNotice(auto ? t("tapToTalk") : t("errorMic"));
                        else if (code === "audio-capture") setNotice(t("errorNoMic"));
                        else if (code === "no-speech") setNotice(t("errorNoSpeech"));
                        else if (RECOGNITION_FALLBACK_ERRORS.has(code)) setNotice(t("errorDictation"));
                    },
                    onEnd: () => {
                        stopDictation.current = null;
                        setListening("off");
                        setInterim("");
                        if (fallBack) void record();
                        else if (voiceRef.current && heard) void sendRef.current("chat", heard);
                    },
                });
                if (stop) {
                    stopDictation.current = stop;
                    setListening("speech");
                    return;
                }
            }
            await record();
        },
        [language, record, t, trial],
    );
    listenRef.current = () => void listen(true);

    const finishRecording = useCallback(async () => {
        const active = recording.current;
        recording.current = null;
        if (!active) return;
        setListening("transcribing");
        const audio = await active.stop();
        if (!audio) {
            setListening("off");
            return;
        }
        const result = await services.authed(token => client.transcribe(token, audio, language));
        setListening("off");
        if (!result.ok) {
            setNotice(errorText(t, result.code, limit));
            return;
        }
        if (!result.text) {
            setNotice(t("errorNoSpeech"));
            return;
        }
        if (voiceRef.current) void sendRef.current("chat", result.text);
        else setDraft(current => `${current} ${result.text}`.trim());
    }, [client, language, limit, services, t]);
    const finishRecordingRef = useRef(finishRecording);
    finishRecordingRef.current = finishRecording;

    const toggleMic = () => {
        if (listening === "speech") {
            stopDictation.current?.();
            return;
        }
        if (listening === "recording") {
            void finishRecording();
            return;
        }
        if (listening === "off") void listen();
    };

    const toggleVoice = () => {
        const next = !voiceMode;
        setVoiceMode(next);
        voiceRef.current = next;
        if (next) {
            primeSpeech();
            if (!busy && listening === "off") void listen();
        } else {
            stopSpeaking();
            setReading(null);
            stopDictation.current?.();
        }
    };

    const clear = () => {
        abort.current?.abort();
        stopSpeaking();
        setEntries([]);
        setNotice(null);
    };

    const showRemaining = remaining !== null && limit !== null && limit > 0;

    return (
        <>
            <header className="border-gm-line flex items-start gap-3 border-b-2 px-4 py-3">
                <span className="bg-gm-grape border-gm-grape-edge mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl border-2">
                    <Sparkles className="text-gm-ink h-4.5 w-4.5" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                    <h2 className="text-gm-ink text-base leading-tight font-semibold">{t("title")}</h2>
                    <p className="text-gm-ink-dim mt-0.5 text-xs leading-snug">
                        {!showRemaining || (trial && remaining === 0)
                            ? t("subtitle")
                            : remaining === 1
                              ? t(trial ? "trialLeftOne" : "remainingOne")
                              : t(trial ? "trialLeft" : "remaining", { count: remaining })}
                    </p>
                </div>
                <div className="flex shrink-0 items-center gap-0.5">
                    {speechInput && canSpeak() && (
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className={cn("h-9 w-9", voiceMode && "bg-gm-deep text-gm-lime")}
                            aria-pressed={voiceMode}
                            title={voiceMode ? t("voiceModeOn") : t("voiceMode")}
                            aria-label={t("voiceMode")}
                            onClick={toggleVoice}>
                            <AudioLines className="h-4 w-4" aria-hidden="true" />
                        </Button>
                    )}
                    {entries.length > 0 && (
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-9 w-9"
                            title={t("clear")}
                            aria-label={t("clear")}
                            onClick={clear}>
                            <RotateCcw className="h-4 w-4" aria-hidden="true" />
                        </Button>
                    )}
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-9 w-9"
                        title={t("close")}
                        aria-label={t("close")}
                        onClick={onClose}>
                        <X className="h-4 w-4" aria-hidden="true" />
                    </Button>
                </div>
            </header>

            <div
                ref={list}
                id={logId}
                role="log"
                aria-live="polite"
                aria-busy={busy}
                className="gm-scroll flex-1 space-y-3 overflow-y-auto px-4 py-4">
                {entries.length === 0 && (
                    <p className="text-gm-ink-soft text-sm leading-relaxed">
                        {inLevel ? t("emptyLevel") : t("emptyGeneral", { subject })}
                    </p>
                )}
                {entries.map(entry =>
                    entry.role === "user" ? (
                        <div key={entry.id} className="flex justify-end">
                            <p
                                className={cn(
                                    "bg-gm-grape text-gm-ink max-w-[85%] min-w-0 rounded-2xl rounded-ee-md px-3.5 py-2 text-sm leading-relaxed [overflow-wrap:anywhere] whitespace-pre-wrap",
                                    entry.action && "bg-gm-deep border-gm-line border-2 italic",
                                )}>
                                <span className="sr-only">{t("you")}: </span>
                                {entry.content}
                            </p>
                        </div>
                    ) : (
                        <div key={entry.id} className="flex flex-col items-start gap-1">
                            <div
                                className={cn(
                                    "gm-inset text-gm-ink-soft max-w-[92%] min-w-0 rounded-ss-md px-3.5 py-2.5 text-sm leading-relaxed [overflow-wrap:anywhere]",
                                    entry.error && "border-gm-coral-edge text-gm-coral",
                                )}>
                                <span className="sr-only">{t("tutor")}: </span>
                                {entry.content ? (
                                    <AiMarkdown text={entry.content} />
                                ) : (
                                    <span className="text-gm-ink-dim inline-flex items-center gap-2">
                                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                                        {t("thinking")}
                                    </span>
                                )}
                            </div>
                            {entry.content && !entry.error && (busy ? entry.id !== entries.at(-1)?.id : true) && (
                                <div className="text-gm-ink-dim flex items-center gap-2 ps-1 text-[0.7rem]">
                                    {canSpeak() && (
                                        <button
                                            type="button"
                                            className="hover:text-gm-ink inline-flex items-center gap-1 rounded focus-visible:outline-2"
                                            onClick={() => {
                                                if (reading === entry.id) {
                                                    stopSpeaking();
                                                    setReading(null);
                                                } else {
                                                    primeSpeech();
                                                    readAloud(entry, false);
                                                }
                                            }}>
                                            {reading === entry.id ? (
                                                <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
                                            ) : (
                                                <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                                            )}
                                            {reading === entry.id ? t("stopReading") : t("readAloud")}
                                        </button>
                                    )}
                                    {entry.cached && <span>· {t("cachedNote")}</span>}
                                </div>
                            )}
                            {!busy && !entry.error && entry.content && entry.id === entries.at(-1)?.id && (
                                <FollowUps
                                    entry={entry}
                                    inQuiz={entries.slice(-6).some(other => other.action === "quiz")}
                                    t={t}
                                    onAsk={(text, answerAs) => void send("chat", text, answerAs)}
                                />
                            )}
                        </div>
                    ),
                )}
            </div>

            {trialOver && <TrialOver t={t} />}
            <div hidden={trialOver} className="border-gm-line space-y-2.5 border-t-2 px-3 pt-3 pb-3">
                {(inLevel || entries.length === 0 || learner) && (
                    <div className="flex flex-wrap gap-2">
                        {inLevel ? (
                            <>
                                <QuickAction
                                    icon={Lightbulb}
                                    label={t("actionHint")}
                                    disabled={busy}
                                    onClick={() => void send("hint")}
                                />
                                <QuickAction
                                    icon={BookOpen}
                                    label={t("actionExplain")}
                                    disabled={busy}
                                    onClick={() => void send("explain")}
                                />
                                <QuickAction
                                    icon={GraduationCap}
                                    label={t("actionQuiz")}
                                    disabled={busy}
                                    onClick={() => void send("quiz")}
                                />
                            </>
                        ) : (
                            <>
                                <QuickAction
                                    icon={BookOpen}
                                    label={t("suggestionWhat")}
                                    disabled={busy}
                                    onClick={() => void send("chat", t("suggestionWhat"))}
                                />
                                {learner ? (
                                    <>
                                        <QuickAction
                                            icon={Compass}
                                            label={t("actionPlan")}
                                            disabled={busy}
                                            onClick={() => void send("plan")}
                                        />
                                        <QuickAction
                                            icon={GraduationCap}
                                            label={t("actionQuiz")}
                                            disabled={busy}
                                            onClick={() => void send("quiz")}
                                        />
                                    </>
                                ) : (
                                    <QuickAction
                                        icon={Lightbulb}
                                        label={t("suggestionStart")}
                                        disabled={busy}
                                        onClick={() => void send("chat", t("suggestionStart"))}
                                    />
                                )}
                            </>
                        )}
                    </div>
                )}
                {(notice || listening !== "off") && (
                    <p className="text-gm-ink-dim flex items-center gap-2 px-1 text-xs" role="status">
                        {listening === "speech" || listening === "recording" ? (
                            <>
                                <span className="bg-gm-coral h-2 w-2 animate-pulse rounded-full" aria-hidden="true" />
                                {interim || (listening === "recording" ? t("recordingHint") : t("listening"))}
                            </>
                        ) : listening === "transcribing" ? (
                            <>
                                <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                                {t("transcribing")}
                            </>
                        ) : (
                            notice
                        )}
                    </p>
                )}
                <form
                    className="flex items-end gap-2"
                    onSubmit={event => {
                        event.preventDefault();
                        void send("chat", draft);
                    }}>
                    <label className="sr-only" htmlFor={`${logId}-field`}>
                        {inLevel ? t("placeholderLevel") : t("fieldLabel", { subject })}
                    </label>
                    <textarea
                        id={`${logId}-field`}
                        ref={field}
                        rows={1}
                        value={draft}
                        maxLength={1500}
                        onChange={event => setDraft(event.target.value)}
                        onKeyDown={event => {
                            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                                event.preventDefault();
                                void send("chat", draft);
                            }
                        }}
                        placeholder={inLevel ? t("placeholderLevel") : t("placeholder")}
                        className="gm-field gm-scroll h-11 max-h-32 min-h-11 min-w-0 flex-1 resize-none py-2.5 text-base leading-5 placeholder:truncate"
                    />
                    {speechInput && (
                        <Button
                            type="button"
                            variant={listening === "speech" || listening === "recording" ? "destructive" : "outline"}
                            size="icon"
                            className="shrink-0"
                            disabled={busy || listening === "transcribing"}
                            title={listening === "off" ? t("dictate") : t("dictateStop")}
                            aria-label={listening === "off" ? t("dictate") : t("dictateStop")}
                            aria-pressed={listening !== "off"}
                            onClick={toggleMic}>
                            {listening === "transcribing" ? (
                                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                            ) : (
                                <Mic className="h-4 w-4" aria-hidden="true" />
                            )}
                        </Button>
                    )}
                    {busy ? (
                        <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            className="shrink-0"
                            title={t("stop")}
                            aria-label={t("stop")}
                            onClick={() => abort.current?.abort()}>
                            <Square className="h-4 w-4" aria-hidden="true" />
                        </Button>
                    ) : (
                        <Button
                            type="submit"
                            size="icon"
                            className="shrink-0"
                            disabled={!draft.trim()}
                            title={t("send")}
                            aria-label={t("send")}>
                            <SendHorizontal className="h-4 w-4" aria-hidden="true" />
                        </Button>
                    )}
                </form>
                <p className="text-gm-ink-dim px-1 text-[0.68rem] leading-snug">{t("privacy")}</p>
            </div>
        </>
    );
}

/**
 * One tap to go on from the newest answer, so learners need not know what to type. Each one is an
 * ordinary chat question (it counts like one). A quiz question waits for the learner's own answer.
 */
function FollowUps({
    entry,
    inQuiz,
    t,
    onAsk,
}: {
    entry: Entry;
    /** A quiz question was asked a moment ago: this answer checked the learner's reply to it. */
    inQuiz: boolean;
    t: AiTranslate;
    onAsk(text: string, answerAs?: AiMode): void;
}) {
    if (entry.action === "quiz" || entry.action === "plan") return null;
    const keys: AiStringKey[] = inQuiz ? ["followNext"] : ["followSimpler", "followExample", "followQuiz"];
    const options = keys.map(key => ({ key, text: t(key) }));
    return (
        <div className="flex flex-wrap gap-1.5 ps-1 pt-0.5">
            {options.map(option => (
                <button
                    key={option.key}
                    type="button"
                    onClick={() =>
                        onAsk(
                            option.text,
                            option.key === "followNext" || option.key === "followQuiz" ? "quiz" : undefined,
                        )
                    }
                    className="border-gm-line text-gm-ink-dim hover:border-gm-grape-hi hover:text-gm-ink focus-visible:outline-gm-cyan rounded-full border px-2.5 py-1 text-[0.7rem] font-semibold transition-colors focus-visible:outline-2">
                    {option.text}
                </button>
            ))}
        </div>
    );
}

function QuickAction({
    icon: Icon,
    label,
    onClick,
    disabled,
}: {
    icon: typeof Lightbulb;
    label: string;
    onClick(): void;
    disabled?: boolean;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            disabled={disabled}
            className="border-gm-line bg-gm-void text-gm-ink-soft hover:border-gm-grape-hi hover:text-gm-ink focus-visible:outline-gm-cyan inline-flex max-w-full items-center gap-1.5 rounded-full border-2 px-3 py-1.5 text-start text-xs font-semibold transition-colors focus-visible:outline-2 disabled:opacity-50">
            <Icon className="text-gm-gold h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {label}
        </button>
    );
}

/** An account without Pro: its free trial while it lasts, the locked panel otherwise. */
function WithoutPro(props: Omit<ChatProps, "trial"> & { onSignIn?: () => void }) {
    const { onSignIn, ...chat } = props;
    const access = useTrialAccess();
    if (access === "pro" || access === "trial") return <Chat {...chat} trial={access === "trial"} />;
    if (access === "checking") {
        return (
            <div className="grid flex-1 place-items-center">
                <Loader2 className="text-gm-ink-dim h-6 w-6 animate-spin" aria-hidden="true" />
            </div>
        );
    }
    return <Locked t={chat.t} onClose={chat.onClose} onSignIn={onSignIn} used={access === "used"} />;
}

/** What someone without Pro (or signed out) sees in the panel. */
function Locked({
    t,
    onClose,
    onSignIn,
    used,
}: {
    t: AiTranslate;
    onClose(): void;
    onSignIn?: () => void;
    used?: boolean;
}) {
    const services = useOptionalAccountServices()!;
    const dialog = useOptionalAccountDialog();
    const signIn = onSignIn ?? (dialog ? () => dialog.openAccount() : null);
    const shop = useShopOpen();
    const price = useProPrice();
    const [href, setHref] = useState("https://devmastery.org/pro");
    useEffect(() => setHref(proPageHref(window.location.pathname + window.location.search)), []);
    const perks = [
        { icon: Lightbulb, text: t("actionHint") },
        { icon: BookOpen, text: t("actionExplain") },
        { icon: GraduationCap, text: t("actionQuiz") },
        { icon: Mic, text: `${t("dictate")} · ${t("voiceMode")}` },
    ];
    return (
        <>
            <header className="flex items-start justify-end px-3 pt-3">
                <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-9 w-9"
                    aria-label={t("close")}
                    onClick={onClose}>
                    <X className="h-4 w-4" aria-hidden="true" />
                </Button>
            </header>
            <div className="flex-1 space-y-4 overflow-y-auto px-5 pb-5">
                <span className="bg-gm-grape border-gm-grape-edge grid h-12 w-12 place-items-center rounded-2xl border-2">
                    <Sparkles className="text-gm-ink h-6 w-6" aria-hidden="true" />
                </span>
                <h2 className="text-gm-ink text-lg leading-snug font-semibold">{t("lockedTitle")}</h2>
                {used && <p className="text-gm-gold text-sm font-semibold">{t("trialUsed")}</p>}
                <p className="text-gm-ink-soft text-sm leading-relaxed">{t("lockedBody")}</p>
                <div className="space-y-2" aria-hidden="true">
                    <p className="bg-gm-deep border-gm-line text-gm-ink ms-auto w-fit max-w-[85%] rounded-2xl rounded-ee-md border px-3 py-2 text-sm">
                        {t("lockedDemoQuestion")}
                    </p>
                    <p className="border-gm-grape-edge bg-gm-grape/15 text-gm-ink w-fit max-w-[90%] rounded-2xl rounded-es-md border px-3 py-2 text-sm leading-relaxed">
                        {t("lockedDemoAnswer")}
                    </p>
                </div>
                <ul className="space-y-2">
                    {perks.map(({ icon: Icon, text }) => (
                        <li key={text} className="text-gm-ink-soft flex items-center gap-2 text-sm">
                            <Icon className="text-gm-gold h-4 w-4 shrink-0" aria-hidden="true" />
                            {text}
                        </li>
                    ))}
                </ul>
                <p className="text-gm-ink-dim text-sm leading-relaxed">{t("lockedMore")}</p>
                {shop.open !== false && price && (
                    <p className="text-gm-gold text-sm font-semibold">{t("lockedPrice", { price })}</p>
                )}
                {!services.signedIn && <p className="text-gm-ink text-sm">{t("signInBody")}</p>}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                    {shop.open === false ? (
                        <p className="text-gm-ink-dim text-sm">{t("lockedSoon")}</p>
                    ) : (
                        <Button asChild>
                            <a href={href}>
                                <Gem className="h-4 w-4" aria-hidden="true" />
                                {t("getPro")}
                            </a>
                        </Button>
                    )}
                    {!services.signedIn && signIn && (
                        <Button
                            type="button"
                            variant="ghost"
                            onClick={() => {
                                onClose();
                                signIn();
                            }}>
                            {t("signIn")}
                        </Button>
                    )}
                </div>
            </div>
        </>
    );
}

export interface AiAssistantProps {
    /** The app's id: `git`, `sql`, …, or `hub` on devmastery.org itself. */
    app: string;
    /** Overrides the services' language. */
    language?: string;
    /** Opens the app's own sign-in dialog, where it has one apart from the shared dialog (Git, the hub). */
    onSignIn?: () => void;
}

/** The tutor's button and panel. Mount once per app, inside the account services. */
/**
 * On phones the on-screen keyboard shrinks only the visual viewport, so a panel pinned to the
 * layout viewport ends up behind the keyboard. Keep it inside the visible part instead.
 */
function usePhonePanelBox(active: boolean): CSSProperties | undefined {
    const [box, setBox] = useState<CSSProperties>();
    useEffect(() => {
        const viewport = window.visualViewport;
        if (!active || !viewport || !window.matchMedia) {
            setBox(undefined);
            return;
        }
        const phone = window.matchMedia("(max-width: 639px)");
        const update = () => {
            if (!phone.matches || viewport.scale > 1.01) {
                setBox(undefined);
                return;
            }
            const height = Math.min(viewport.height - 16, 672);
            setBox({ top: viewport.offsetTop + viewport.height - 8 - height, bottom: "auto", height });
        };
        update();
        viewport.addEventListener("resize", update);
        viewport.addEventListener("scroll", update);
        phone.addEventListener("change", update);
        return () => {
            viewport.removeEventListener("resize", update);
            viewport.removeEventListener("scroll", update);
            phone.removeEventListener("change", update);
        };
    }, [active]);
    return box;
}

export function AiAssistant({ app, language: languageProp, onSignIn }: AiAssistantProps) {
    const services = useOptionalAccountServices();
    const { pro } = useEntitlements();
    const { level, off } = useAiPageState();
    const path = usePathname();
    const [open, setOpen] = useState(false);
    const [mounted, setMounted] = useState(false);
    const panelId = useId();
    const launcher = useRef<HTMLButtonElement>(null);
    const language = languageProp ?? services?.language ?? "en";
    const t = useMemo(() => createAiTranslator(language), [language]);
    useEffect(() => setMounted(true), []);

    const hidden = off > 0 || isExamPath(path);
    const inLevel = level !== null || looksLikeLevelPath(path);
    const phoneBox = usePhonePanelBox(open);
    useAiOpenRequest(useCallback(() => setOpen(true), []));

    useEffect(() => {
        if (hidden) setOpen(false);
    }, [hidden]);

    useEffect(() => {
        if (!open) return;
        const onKey = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                setOpen(false);
                launcher.current?.focus();
            }
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [open]);

    if (!mounted || !services?.enabled || hidden) return null;

    return (
        <div data-ai-ignore="" className="contents">
            {!open && (
                <div className="fixed end-4 bottom-4 z-(--z-dropdown) sm:end-6 sm:bottom-6">
                    <button
                        ref={launcher}
                        type="button"
                        onClick={() => setOpen(true)}
                        aria-expanded={false}
                        aria-controls={panelId}
                        className="btn-arcade btn-arcade-grape btn-arcade-sm">
                        <Sparkles className="h-4 w-4" aria-hidden="true" />
                        <span className="max-sm:sr-only">{inLevel ? t("launcherLevel") : t("launcher")}</span>
                        {!pro && !shopKnownClosed() && (
                            <span className="border-gm-gold-edge bg-gm-void text-gm-gold rounded-full border px-1.5 py-px text-[0.65rem] leading-tight font-bold uppercase">
                                Pro
                            </span>
                        )}
                        {pro && inLevel && (
                            <span
                                className="bg-gm-lime absolute -end-1 -top-1 h-2.5 w-2.5 rounded-full"
                                aria-hidden="true"
                            />
                        )}
                    </button>
                </div>
            )}
            {open && (
                <section
                    id={panelId}
                    role="dialog"
                    aria-modal="false"
                    aria-label={t("title")}
                    style={phoneBox}
                    className="gm-panel fixed inset-x-2 bottom-2 z-(--z-overlay) flex h-[min(42rem,calc(100dvh-1rem))] flex-col overflow-hidden rounded-[1.2rem] shadow-[0_18px_60px_rgb(0_0_0/0.5)] sm:inset-x-auto sm:end-6 sm:bottom-6 sm:h-[min(40rem,calc(100dvh-3rem))] sm:w-[25rem]">
                    {pro ? (
                        <Chat app={app} language={language} t={t} inLevel={inLevel} onClose={() => setOpen(false)} />
                    ) : (
                        <WithoutPro
                            app={app}
                            language={language}
                            t={t}
                            inLevel={inLevel}
                            onSignIn={onSignIn}
                            onClose={() => setOpen(false)}
                        />
                    )}
                </section>
            )}
        </div>
    );
}
