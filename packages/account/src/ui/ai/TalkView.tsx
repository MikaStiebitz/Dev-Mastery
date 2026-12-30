"use client";

import { separator } from "@mastery/i18n/languages";
import { useEffect, useRef, useState } from "react";
import { AudioLines, Languages, Lock, MessageSquareText, Square, Volume2 } from "lucide-react";

import { Button } from "@mastery/ui/button";
import { cn } from "@mastery/ui/cn";

import { canRecord } from "../../speech";
import { AI_SESSION_TURNS } from "../../ai";
import type { AiStringKey, AiTranslate } from "../../aiStrings";
import { languageName } from "../../voice/languages";
import { NATURAL_VOICES, kokoro, kokoroVoices, parakeetUnderstands, supertonic } from "../../voice/naturalVoice";
import { speechModel } from "../../voice/speaker";
import { useVoiceSettings } from "../../voice/settings";
import { speakableText } from "../../voice/text";
import { InterviewSetup } from "./InterviewSetup";
import { NaturalVoiceOffer } from "./NaturalVoice";
import { ListenLanguage, useTalkLanguage } from "./parts";
import type { Conversation } from "./useConversation";
import { useTalk, type Phase, type Purpose } from "./useTalk";
import type { Tutor } from "./useTutor";

const PURPOSES: readonly { id: Purpose; title: AiStringKey; text: AiStringKey }[] = [
    { id: "free", title: "talkFree", text: "talkFreeText" },
    { id: "teach", title: "teach", text: "teachText" },
    { id: "interview", title: "interview", text: "interviewText" },
];

const PHASE_LABEL: Readonly<Record<Phase, AiStringKey>> = {
    idle: "talkStart",
    listening: "talkListening",
    thinking: "talkThinking",
    speaking: "talkSpeaking",
};

/**
 * Talking to the tutor, hands free: it listens, answers aloud while it is still writing, and listens again.
 * Answers are written for the ear (short, one question at the end), and a conversation can have a goal: an
 * interview, or explaining a topic to the tutor. What was said stands in the chat afterwards.
 */
export function TalkView({
    tutor,
    conversation,
    active,
    onChat,
    onVoiceSettings,
    onPro,
}: {
    tutor: Tutor;
    conversation: Conversation;
    active: boolean;
    onChat(): void;
    onVoiceSettings(): void;
    onPro(): void;
}) {
    const { language, t, trial } = tutor;
    const { session } = conversation;
    /** What is spoken here, by both sides. */
    const preferred = useTalkLanguage(language);
    const [purpose, setPurpose] = useState<Purpose>(session?.kind ?? "free");
    const [interviewLanguage, setInterviewLanguage] = useState<string | null>(null);
    const spoken = session?.interview?.language ?? (purpose === "interview" ? interviewLanguage : null) ?? preferred;
    const local = useVoiceSettings().parakeet && !trial && parakeetUnderstands(spoken);
    const [autoLanguage, setAutoLanguage] = useState(false);
    const talk = useTalk(tutor, conversation, spoken, active, autoLanguage && !trial && !local);
    const canChooseAutomatic = !trial && !local && canRecord();
    const { running, phase, heard, notice } = talk;
    const label = t(phase === "speaking" && talk.handsFree ? "talkInterrupt" : PHASE_LABEL[phase]);
    const actionLabel = t(phase === "thinking" ? "talkSpeaking" : PHASE_LABEL[phase]);

    // Between two turns the whole answer stands there, for whoever wants to read it again.
    const lastEntry = conversation.entries.at(-1);
    const lastAnswer = lastEntry?.role === "assistant" && !lastEntry.error ? speakableText(lastEntry.content) : "";
    const resting = phase === "idle" && lastAnswer !== "";
    const caption = resting ? lastAnswer : talk.caption;
    const locked = (id: Purpose) => trial && id !== "free";
    const setupInterview = !running && !session && purpose === "interview" && !trial;

    if (!talk.available) {
        return <p className="text-gm-ink-soft flex-1 px-4 py-4 text-sm leading-relaxed">{t("talkNoMic")}</p>;
    }

    /** What was said last: by the learner in small, by the tutor in large. */
    const words = (
        <div className="w-full space-y-2 text-center" aria-live="off">
            {heard && phase !== "listening" && (
                <p className="text-gm-ink-dim line-clamp-2 text-xs leading-relaxed" dir="auto">
                    {t("you")}: {heard}
                </p>
            )}
            <p
                className={cn(
                    "text-gm-ink leading-relaxed text-balance [overflow-wrap:anywhere]",
                    running && "min-h-14",
                    resting ? "text-sm" : "text-base",
                )}
                dir="auto"
                // The caption is also what the learner is saying; only the tutor's words are a machine's.
                data-ai-generated={phase === "speaking" || resting || undefined}>
                {caption}
            </p>
        </div>
    );

    return (
        <>
            <div className="gm-scroll flex flex-1 flex-col overflow-y-auto px-4 py-4">
                {(running || session) && (
                    <p className="text-gm-ink-dim pb-3 text-center text-xs font-semibold">
                        {t(PURPOSES.find(({ id }) => id === (session?.kind ?? purpose))!.title)}
                        {session &&
                            `${separator(language)}${t("sessionStep", {
                                count: Math.min(session.turn + 1, AI_SESSION_TURNS[session.kind]),
                                total: AI_SESSION_TURNS[session.kind],
                            })}`}
                    </p>
                )}
                {running ? (
                    <div className="flex flex-1 flex-col items-center justify-center gap-4 py-4">
                        <Orb phase={phase} level={talk.level} label={actionLabel} small={resting} onTap={talk.tap} />
                        <p className="text-gm-ink text-sm font-semibold" role="status">
                            {label}
                        </p>
                        {words}
                    </div>
                ) : (
                    <div className="space-y-4">
                        {heard ? words : <p className="text-gm-ink-soft text-sm leading-relaxed">{t("talkIntro")}</p>}
                        <TalkSettings
                            language={language}
                            spoken={spoken}
                            local={local}
                            languageMode={
                                setupInterview || (autoLanguage && !local)
                                    ? "hidden"
                                    : session?.interview
                                      ? "fixed"
                                      : "select"
                            }
                            t={t}
                            onVoiceSettings={onVoiceSettings}
                        />
                        {canChooseAutomatic && (
                            <label className="border-gm-line flex cursor-pointer items-start gap-2.5 border-b px-1 pb-3 text-sm">
                                <input
                                    type="checkbox"
                                    checked={autoLanguage}
                                    onChange={event => setAutoLanguage(event.target.checked)}
                                    className="accent-gm-lime focus-visible:outline-gm-cyan mt-1 size-4 shrink-0"
                                />
                                <span className="text-gm-ink">
                                    {t("talkAutoLanguage")}
                                    <span className="text-gm-ink-dim mt-1 block text-xs leading-relaxed">
                                        {t("talkAutoLanguageNote")}
                                    </span>
                                </span>
                            </label>
                        )}
                        {active && !trial && <NaturalVoiceOffer key={spoken} language={spoken} t={t} />}
                        {!session && (
                            <fieldset className="space-y-2">
                                <legend className="text-gm-ink pb-2 text-sm font-semibold">{t("talkPurpose")}</legend>
                                {PURPOSES.map(({ id, title, text }) => (
                                    <label
                                        key={id}
                                        className={cn(
                                            "has-focus-visible:outline-gm-cyan hover:bg-gm-deep flex cursor-pointer items-start gap-2.5 rounded-lg px-3 py-2 transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 motion-reduce:transition-none",
                                            purpose === id && "bg-gm-deep",
                                        )}>
                                        <input
                                            type="radio"
                                            name="talk-purpose"
                                            className="accent-gm-lime mt-1 h-3.5 w-3.5 shrink-0"
                                            checked={purpose === id}
                                            onChange={() => (locked(id) ? onPro() : setPurpose(id))}
                                        />
                                        <span className="min-w-0 flex-1">
                                            <span className="text-gm-ink block text-sm leading-snug font-semibold">
                                                {t(title)}
                                            </span>
                                            <span className="text-gm-ink-dim block text-xs leading-relaxed">
                                                {t(text)}
                                            </span>
                                        </span>
                                        {locked(id) && (
                                            <Lock className="text-gm-ink-dim mt-1 h-3.5 w-3.5" aria-hidden="true" />
                                        )}
                                    </label>
                                ))}
                            </fieldset>
                        )}
                        {setupInterview && (
                            <InterviewSetup
                                t={t}
                                language={spoken}
                                onLanguageChange={setInterviewLanguage}
                                disabled={conversation.busy || !tutor.affordable("session")}
                                onStart={interview => talk.begin("interview", interview)}
                            />
                        )}
                    </div>
                )}
            </div>

            <div className="border-gm-line space-y-2 border-t-2 px-4 pt-3 pb-3">
                {notice && (
                    <p className="text-gm-gold text-center text-xs leading-relaxed" role="alert">
                        {notice}
                    </p>
                )}
                {!running && !setupInterview && (
                    <Button
                        type="button"
                        className="w-full"
                        onClick={() => talk.begin(purpose)}
                        disabled={conversation.busy}>
                        <AudioLines className="h-4 w-4" aria-hidden="true" />
                        {t("talkStart")}
                    </Button>
                )}
                {(running || conversation.entries.length > 0) && (
                    <div className="flex flex-wrap items-center justify-center gap-2">
                        {running && (
                            <Button type="button" variant="outline" size="sm" onClick={talk.end}>
                                <Square className="h-3.5 w-3.5" aria-hidden="true" />
                                {t("talkEnd")}
                            </Button>
                        )}
                        {conversation.entries.length > 0 && (
                            <Button type="button" variant="ghost" size="sm" onClick={onChat}>
                                <MessageSquareText className="h-3.5 w-3.5" aria-hidden="true" />
                                {t("talkTranscript")}
                            </Button>
                        )}
                    </div>
                )}
                <p className="text-gm-ink-dim text-center text-[0.68rem] leading-snug">
                    {t("talkNote")} {running && talk.handsFree && t("talkOpenMic")}
                </p>
            </div>
        </>
    );
}

/** What the conversation will sound like: its language and its voice, both to be changed here. */
function TalkSettings({
    language,
    spoken,
    languageMode,
    local,
    t,
    onVoiceSettings,
}: {
    language: string;
    spoken: string;
    local: boolean;
    languageMode: "select" | "fixed" | "hidden";
    t: AiTranslate;
    onVoiceSettings(): void;
}) {
    const { naturalVoice, kokoroVoice } = useVoiceSettings();
    supertonic.useState();
    kokoro.useState();
    const model = speechModel(spoken);
    const voice =
        model === kokoro
            ? "Kokoro · " + kokoroVoices(spoken)[kokoroVoice]
            : model === supertonic
              ? "Supertonic · " + NATURAL_VOICES[naturalVoice]
              : t("browserTitle");
    return (
        <div className="border-gm-line bg-gm-void divide-gm-line divide-y-2 rounded-2xl border-2">
            {languageMode !== "hidden" && (
                <div className="space-y-1 px-3 py-2">
                    <div className="flex items-center gap-2.5">
                        <Languages className="text-gm-gold h-4 w-4 shrink-0" aria-hidden="true" />
                        <p className="text-gm-ink min-w-0 flex-1 text-sm font-semibold">{t("talkLanguage")}</p>
                        {languageMode === "select" ? (
                            <ListenLanguage language={language} t={t} />
                        ) : (
                            <span className="text-gm-ink-soft text-xs" lang={spoken}>
                                {languageName(spoken)}
                            </span>
                        )}
                    </div>
                    <p className="text-gm-ink-dim ps-6.5 text-xs leading-relaxed">{t("talkLanguageText")}</p>
                </div>
            )}
            <div className="flex items-center gap-2.5 py-1 ps-3 pe-1">
                <Volume2 className="text-gm-gold h-4 w-4 shrink-0" aria-hidden="true" />
                <p className="text-gm-ink min-w-0 flex-1 text-sm font-semibold">
                    {voice}
                    {local && <span className="text-gm-lime block text-xs">Parakeet V3</span>}
                </p>
                <Button type="button" variant="ghost" size="sm" onClick={onVoiceSettings}>
                    {t("voiceChange")}
                </Button>
            </div>
        </div>
    );
}

const BARS = [0.5, 0.8, 1, 0.8, 0.5];

const FACE: Readonly<Record<Phase, string>> = {
    idle: "border-gm-lime-edge bg-gm-lime text-gm-void shadow-[0_6px_0_var(--color-gm-lime-edge)]",
    listening: "border-gm-coral-edge bg-gm-coral text-gm-void shadow-[0_6px_0_var(--color-gm-coral-edge)]",
    thinking: "border-gm-line bg-gm-deep text-gm-ink-dim shadow-[0_6px_0_var(--color-gm-line)]",
    speaking: "border-gm-grape-edge bg-gm-grape text-gm-ink shadow-[0_6px_0_var(--color-gm-grape-edge)]",
};

/**
 * The big button of the conversation. Its bars follow the voice where the browser lets us hear it (the
 * natural voice, an open microphone), and otherwise just move while somebody is talking.
 */
function Orb({
    phase,
    level,
    label,
    small,
    onTap,
}: {
    phase: Phase;
    level(): number | null;
    label: string;
    small: boolean;
    onTap(): void;
}) {
    const bars = useRef<(HTMLSpanElement | null)[]>([]);
    const levelRef = useRef(level);
    levelRef.current = level;

    useEffect(() => {
        const set = (heights: readonly number[]) =>
            bars.current.forEach((bar, n) => {
                if (bar) bar.style.transform = `scaleY(${heights[n]!.toFixed(3)})`;
            });
        const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? true;
        if (still || phase === "idle") {
            set(BARS.map(height => height * (phase === "idle" ? 0.45 : 0.8)));
            return;
        }
        let frame = 0;
        const draw = (time: number) => {
            const loud = phase === "speaking" || phase === "listening" ? levelRef.current() : null;
            set(
                BARS.map((height, n) => {
                    const wave = (Math.sin(time / 130 + n * 1.9) + Math.sin(time / 210 + n * 0.7)) / 4 + 0.5;
                    if (phase === "thinking") return 0.2 + 0.2 * (Math.sin(time / 260 - n * 0.8) / 2 + 0.5);
                    return Math.max(0.16, height * (loud === null ? 0.3 + 0.6 * wave : 0.25 * wave + 0.9 * loud));
                }),
            );
            frame = window.requestAnimationFrame(draw);
        };
        frame = window.requestAnimationFrame(draw);
        return () => window.cancelAnimationFrame(frame);
    }, [phase]);

    return (
        <button
            type="button"
            onClick={onTap}
            aria-label={label}
            className={cn(
                "focus-visible:outline-gm-cyan grid shrink-0 cursor-pointer place-items-center rounded-full border-4 transition-[background-color,border-color,box-shadow,translate,width,height] duration-200 focus-visible:outline-3 focus-visible:outline-offset-4 active:translate-y-1 active:shadow-none motion-reduce:transition-none",
                small ? "h-24 w-24" : "h-32 w-32",
                FACE[phase],
            )}>
            <span className="flex h-14 items-center gap-1.5" aria-hidden="true">
                {BARS.map((_, n) => (
                    <span
                        key={n}
                        ref={node => {
                            bars.current[n] = node;
                        }}
                        className="h-full w-2 rounded-full bg-current"
                    />
                ))}
            </span>
        </button>
    );
}
