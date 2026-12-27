"use client";

import { separator } from "@mastery/i18n/languages";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import {
    BookOpen,
    Compass,
    GraduationCap,
    Lightbulb,
    Loader2,
    Mic,
    SendHorizontal,
    Square,
    Volume2,
    VolumeX,
    X,
} from "lucide-react";

import { Button } from "@mastery/ui/button";
import { cn } from "@mastery/ui/cn";

import { AI_SESSION_TURNS, type AiMode } from "../../ai";
import { useAiPageState } from "../../aiContext";
import { AI_SUBJECT_LABELS, type AiStringKey, type AiTranslate } from "../../aiStrings";
import { canSpeak } from "../../voice/browserVoice";
import { detectLanguage } from "../../voice/languages";
import { createSpeaker, primeSpeech, stopSpeaking } from "../../voice/speaker";
import { TrialOver } from "../AiTrial";
import { AiMarkdown } from "./markdown";
import { NaturalVoiceOffer } from "./NaturalVoice";
import { ListenLanguage, QuickAction } from "./parts";
import type { Conversation, Entry } from "./useConversation";
import { useMicrophone } from "./useMicrophone";
import type { Tutor } from "./useTutor";

/** The written conversation: hints and explanations in a level, questions anywhere, dictation into the field. */
export function ChatView({
    tutor,
    conversation,
    inLevel,
    active,
}: {
    tutor: Tutor;
    conversation: Conversation;
    inLevel: boolean;
    /** Is this the tab being looked at? */
    active: boolean;
}) {
    const { app, language, t, trial, remaining } = tutor;
    const { entries, busy, session, send } = conversation;
    const { learner } = useAiPageState();
    const [draft, setDraft] = useState("");
    const [reading, setReading] = useState<number | null>(null);
    /** The language of the last answer read aloud: there the natural voice is offered. */
    const [offerIn, setOfferIn] = useState<string | null>(null);
    const list = useRef<HTMLDivElement>(null);
    const field = useRef<HTMLTextAreaElement>(null);
    const id = useId();
    const mic = useMicrophone(tutor, text => setDraft(current => `${current} ${text}`.trim()));
    const subjects = AI_SUBJECT_LABELS[app] ?? AI_SUBJECT_LABELS.hub!;
    const subject = subjects[language] ?? subjects[language.split("-")[0]!] ?? subjects.en!;
    const trialOver = trial && remaining === 0 && !busy;
    const listening = mic.state === "speech" || mic.state === "recording";

    useEffect(() => {
        if (active) list.current?.scrollTo({ top: list.current.scrollHeight });
    }, [entries, busy, active]);
    // Phones get the keyboard only when they tap the field, not as soon as the panel opens.
    useEffect(() => {
        if (active && window.matchMedia?.("(min-width: 640px)").matches) field.current?.focus();
    }, [active]);
    // The field grows with what is typed (up to its max height) and drops back to one line when empty.
    useLayoutEffect(() => {
        const el = field.current;
        if (!el) return;
        el.style.height = "";
        if (!draft) return;
        const border = el.offsetHeight - el.clientHeight;
        el.style.height = `${el.scrollHeight + border}px`;
    }, [draft]);
    // Another tab has its own use for the microphone and the voice.
    const { cancel } = mic;
    useEffect(() => {
        if (!active) cancel();
    }, [active, cancel]);

    const ask = (mode: AiMode, text?: string, answerAs?: AiMode) => {
        stopSpeaking();
        void send(mode, text, { answerAs });
    };
    const submit = () => {
        if (busy || !draft.trim()) return;
        ask("chat", draft);
        setDraft("");
    };
    const readAloud = (entry: Entry) => {
        if (reading === entry.id) {
            stopSpeaking();
            return;
        }
        // Whoever wants to hear answers may want to hear them in a better voice.
        if (!trial) setOfferIn(detectLanguage(entry.content, language));
        primeSpeech();
        const speaker = createSpeaker(language, {
            onEnd: () => setReading(current => (current === entry.id ? null : current)),
        });
        if (!speaker) return;
        setReading(entry.id);
        speaker.push(entry.content);
        speaker.finish();
    };

    return (
        <>
            {session && (
                <div className="border-gm-line bg-gm-deep flex items-center gap-2 border-b-2 px-4 py-2">
                    <p className="text-gm-ink min-w-0 flex-1 text-xs leading-snug font-semibold">
                        {session.kind === "interview" ? t("interview") : t("teach")}
                        <span className="text-gm-ink-dim font-normal">
                            {separator(language)}
                            {t("sessionStep", {
                                count: Math.min(session.turn + 1, AI_SESSION_TURNS[session.kind]),
                                total: AI_SESSION_TURNS[session.kind],
                            })}
                        </span>
                    </p>
                    <Button type="button" variant="ghost" size="sm" onClick={conversation.endSession}>
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                        {t("sessionEnd")}
                    </Button>
                </div>
            )}
            <div
                ref={list}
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
                                dir={entry.action === "review" ? "ltr" : "auto"}
                                className={cn(
                                    "bg-gm-grape text-gm-ink max-w-[85%] min-w-0 rounded-2xl rounded-ee-md px-3.5 py-2 text-sm leading-relaxed [overflow-wrap:anywhere] whitespace-pre-wrap",
                                    entry.action && "bg-gm-deep border-gm-line border-2",
                                    entry.action === "review" &&
                                        "gm-scroll max-h-40 overflow-y-auto font-mono text-xs leading-relaxed",
                                    entry.action && entry.action !== "review" && "italic",
                                )}>
                                <span className="sr-only" dir="auto">
                                    {t("you")}:{" "}
                                </span>
                                {entry.content}
                            </p>
                        </div>
                    ) : (
                        <div key={entry.id} className="flex flex-col items-start gap-1">
                            <div
                                dir="auto"
                                className={cn(
                                    "gm-inset text-gm-ink-soft max-w-[92%] min-w-0 rounded-ss-md px-3.5 py-2.5 text-sm leading-relaxed [overflow-wrap:anywhere]",
                                    entry.error && "border-gm-coral-edge text-gm-coral",
                                )}>
                                <span className="sr-only" dir="auto">
                                    {t("tutor")}:{" "}
                                </span>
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
                                            onClick={() => readAloud(entry)}>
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
                            {!busy && !session && !entry.error && entry.content && entry.id === entries.at(-1)?.id && (
                                <FollowUps
                                    entry={entry}
                                    inQuiz={entries.slice(-6).some(other => other.action === "quiz")}
                                    t={t}
                                    onAsk={(text, answerAs) => ask("chat", text, answerAs)}
                                />
                            )}
                        </div>
                    ),
                )}
            </div>

            {offerIn && (
                <div className="px-3 pb-3 empty:hidden">
                    <NaturalVoiceOffer language={offerIn} t={t} />
                </div>
            )}
            {trialOver && <TrialOver t={t} />}
            <div hidden={trialOver} className="border-gm-line space-y-2.5 border-t-2 px-3 pt-3 pb-3">
                {!session && (inLevel || entries.length === 0 || learner) && (
                    <div className="flex flex-wrap gap-2">
                        {inLevel ? (
                            <>
                                <QuickAction
                                    icon={Lightbulb}
                                    label={t("actionHint")}
                                    disabled={busy}
                                    onClick={() => ask("hint")}
                                />
                                <QuickAction
                                    icon={BookOpen}
                                    label={t("actionExplain")}
                                    disabled={busy}
                                    onClick={() => ask("explain")}
                                />
                                <QuickAction
                                    icon={GraduationCap}
                                    label={t("actionQuiz")}
                                    disabled={busy}
                                    onClick={() => ask("quiz")}
                                />
                            </>
                        ) : (
                            <>
                                <QuickAction
                                    icon={BookOpen}
                                    label={t("suggestionWhat")}
                                    disabled={busy}
                                    onClick={() => ask("chat", t("suggestionWhat"))}
                                />
                                {learner ? (
                                    <>
                                        <QuickAction
                                            icon={Compass}
                                            label={t("actionPlan")}
                                            disabled={busy}
                                            onClick={() => ask("plan")}
                                        />
                                        <QuickAction
                                            icon={GraduationCap}
                                            label={t("actionQuiz")}
                                            disabled={busy}
                                            onClick={() => ask("quiz")}
                                        />
                                    </>
                                ) : (
                                    <QuickAction
                                        icon={Lightbulb}
                                        label={t("suggestionStart")}
                                        disabled={busy}
                                        onClick={() => ask("chat", t("suggestionStart"))}
                                    />
                                )}
                            </>
                        )}
                    </div>
                )}
                {(mic.notice || mic.state !== "off") && (
                    <p className="text-gm-ink-dim flex items-center gap-2 px-1 text-xs" role="status">
                        {listening ? (
                            <>
                                <span
                                    className="bg-gm-coral h-2 w-2 rounded-full motion-safe:animate-pulse"
                                    aria-hidden="true"
                                />
                                {mic.interim || (mic.state === "recording" ? t("recordingHint") : t("listening"))}
                            </>
                        ) : mic.state === "transcribing" ? (
                            <>
                                <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                                {t("transcribing")}
                            </>
                        ) : (
                            mic.notice
                        )}
                    </p>
                )}
                <form
                    className="flex items-end gap-2"
                    onSubmit={event => {
                        event.preventDefault();
                        submit();
                    }}>
                    <label className="sr-only" htmlFor={`${id}-field`}>
                        {session
                            ? t("placeholderSession")
                            : inLevel
                              ? t("placeholderLevel")
                              : t("fieldLabel", { subject })}
                    </label>
                    <textarea
                        id={`${id}-field`}
                        ref={field}
                        rows={1}
                        dir="auto"
                        value={draft}
                        maxLength={1500}
                        onChange={event => setDraft(event.target.value)}
                        onKeyDown={event => {
                            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                                event.preventDefault();
                                submit();
                            }
                        }}
                        placeholder={
                            session ? t("placeholderSession") : inLevel ? t("placeholderLevel") : t("placeholder")
                        }
                        className="gm-field gm-scroll h-11 max-h-32 min-h-11 min-w-0 flex-1 resize-none py-2.5 text-base leading-5 placeholder:truncate"
                    />
                    {mic.available && (
                        <Button
                            type="button"
                            variant={listening ? "destructive" : "outline"}
                            size="icon"
                            className="shrink-0"
                            disabled={busy || mic.state === "transcribing"}
                            title={mic.state === "off" ? t("dictate") : t("dictateStop")}
                            aria-label={mic.state === "off" ? t("dictate") : t("dictateStop")}
                            aria-pressed={mic.state !== "off"}
                            onClick={() => (listening ? mic.stop() : mic.start())}>
                            {mic.state === "transcribing" ? (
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
                            onClick={conversation.stop}>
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
                            <SendHorizontal className="h-4 w-4 rtl:-scale-x-100" aria-hidden="true" />
                        </Button>
                    )}
                </form>
                <div className="flex items-center gap-3">
                    {mic.available && <ListenLanguage language={language} t={t} className="w-32 shrink-0" />}
                    <p className="text-gm-ink-dim min-w-0 flex-1 text-[0.68rem] leading-snug">{t("privacy")}</p>
                </div>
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
    if (entry.action === "quiz" || entry.action === "plan" || entry.action === "session") return null;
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
