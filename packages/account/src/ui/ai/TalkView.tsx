"use client";

import { separator } from "@mastery/i18n/languages";
import { useCallback, useEffect, useRef, useState } from "react";
import { AudioLines, Languages, Lock, MessageSquareText, Square, Volume2 } from "lucide-react";

import { Button } from "@mastery/ui/button";
import { cn } from "@mastery/ui/cn";

import { AI_SESSION_TURNS, type AiSessionKind } from "../../ai";
import type { AiStringKey, AiTranslate } from "../../aiStrings";
import { detectLanguage, languageName } from "../../voice/languages";
import { NATURAL_VOICES, naturalVoiceSpeaks, useNaturalVoiceState } from "../../voice/naturalVoice";
import { useVoiceSettings } from "../../voice/settings";
import { createSpeaker, primeSpeech, stopSpeaking, type Speaker } from "../../voice/speaker";
import { speakableText } from "../../voice/text";
import { NaturalVoiceOffer } from "./NaturalVoice";
import { ListenLanguage, useTalkLanguage } from "./parts";
import type { Conversation, SendOptions, SendResult } from "./useConversation";
import { useMicrophone } from "./useMicrophone";
import type { Tutor } from "./useTutor";

type Purpose = "free" | AiSessionKind;
type Phase = "idle" | "listening" | "thinking" | "speaking";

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
    const spoken = useTalkLanguage(language);
    const [purpose, setPurpose] = useState<Purpose>(session?.kind ?? "free");
    const [running, setRunning] = useState(false);
    const [answering, setAnswering] = useState(false);
    const [saying, setSaying] = useState<string | null>(null);
    const [heard, setHeard] = useState("");
    const [notice, setNotice] = useState<string | null>(null);
    const speaker = useRef<Speaker | null>(null);
    const runningRef = useRef(false);
    const mic = useMicrophone(tutor, text => void answer(text));
    const { start: listen, cancel: stopListening } = mic;
    // After an interview's last answer nobody is asked anything any more.
    const openSession = useRef(session);
    openSession.current = session;

    const setRun = (value: boolean) => {
        runningRef.current = value;
        setRunning(value);
    };

    /** Say an answer while it arrives, then listen for the reply. */
    const converse = async (ask: (options: SendOptions) => Promise<SendResult | null>, last: boolean) => {
        stopSpeaking();
        setNotice(null);
        setSaying(null);
        setAnswering(true);
        let text = "";
        let said = false;
        const own = createSpeaker(spoken, {
            onSentence: sentence => {
                said = true;
                setSaying(sentence);
            },
            onEnd: finished => {
                if (speaker.current !== own) return;
                speaker.current = null;
                setSaying(null);
                if (!runningRef.current) return;
                if (last) setRun(false);
                // Nothing was heard: the answer stands there to read, and the learner taps when they are ready.
                if (!said) setNotice(t("browserNone", { language: languageName(detectLanguage(text, spoken)) }));
                else if (finished && !last) listen(true);
            },
        });
        speaker.current = own;
        const result = await ask({
            spoken: true,
            language: spoken,
            onDelta: delta => {
                text += delta;
                own?.push(delta);
            },
        });
        setAnswering(false);
        if (result?.ok) {
            // Without any voice the answer is still there to read.
            if (own) own.finish();
            else setRun(false);
            return;
        }
        own?.stop();
        setRun(false);
        if (result && !result.aborted) setNotice(result.message);
    };

    const answer = async (text: string) => {
        if (!runningRef.current) return;
        setHeard(text);
        const open = openSession.current;
        const last = open !== null && open.turn + 1 >= AI_SESSION_TURNS[open.kind];
        await converse(options => conversation.send("chat", text, options), last);
    };

    const begin = () => {
        primeSpeech();
        setNotice(null);
        setHeard("");
        setRun(true);
        if (session || purpose === "free") listen();
        else void converse(options => conversation.startSession(purpose, options), false);
    };

    const end = useCallback(() => {
        runningRef.current = false;
        setRunning(false);
        setSaying(null);
        stopListening();
        speaker.current?.stop();
        speaker.current = null;
    }, [stopListening]);

    useEffect(() => {
        if (!active) end();
    }, [active, end]);
    useEffect(() => end, [end]);

    const phase: Phase =
        mic.state === "speech" || mic.state === "recording"
            ? "listening"
            : saying !== null
              ? "speaking"
              : answering || mic.state === "transcribing" || (running && speaker.current)
                ? "thinking"
                : "idle";

    const tap = () => {
        if (phase === "listening") mic.stop();
        else if (phase === "speaking") {
            // Interrupting: the learner has something to say.
            speaker.current?.stop();
            speaker.current = null;
            setSaying(null);
            conversation.stop();
            listen();
        } else if (phase === "thinking") {
            conversation.stop();
            end();
        } else listen();
    };

    // Between two turns the whole answer stands there, for whoever wants to read it again.
    const lastEntry = conversation.entries.at(-1);
    const lastAnswer = lastEntry?.role === "assistant" && !lastEntry.error ? speakableText(lastEntry.content) : "";
    const resting = phase === "idle" && lastAnswer !== "";
    const caption = phase === "listening" ? mic.interim : phase === "speaking" ? saying : resting ? lastAnswer : "";
    const hint = notice ?? mic.notice;
    const locked = (id: Purpose) => trial && id !== "free";

    if (!mic.available) {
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
                dir="auto">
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
                        <Orb
                            phase={phase}
                            level={() => speaker.current?.level() ?? null}
                            label={t(PHASE_LABEL[phase])}
                            small={resting}
                            onTap={tap}
                        />
                        <p className="text-gm-ink text-sm font-semibold" role="status">
                            {t(PHASE_LABEL[phase])}
                        </p>
                        {words}
                    </div>
                ) : (
                    <div className="space-y-4">
                        {heard ? words : <p className="text-gm-ink-soft text-sm leading-relaxed">{t("talkIntro")}</p>}
                        <TalkSettings language={language} spoken={spoken} t={t} onVoiceSettings={onVoiceSettings} />
                        {active && !trial && <NaturalVoiceOffer language={spoken} t={t} />}
                        {!session && (
                            <fieldset className="space-y-2">
                                <legend className="text-gm-ink pb-2 text-sm font-semibold">{t("talkPurpose")}</legend>
                                {PURPOSES.map(({ id, title, text }) => (
                                    <label
                                        key={id}
                                        className={cn(
                                            "border-gm-line bg-gm-void has-focus-visible:outline-gm-cyan hover:border-gm-grape-hi flex cursor-pointer items-start gap-2.5 rounded-xl border-2 px-3 py-2 transition-colors has-focus-visible:outline-3 has-focus-visible:outline-offset-2",
                                            purpose === id && "border-gm-grape-hi bg-gm-deep",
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
                    </div>
                )}
            </div>

            <div className="border-gm-line space-y-2 border-t-2 px-4 pt-3 pb-3">
                {hint && (
                    <p className="text-gm-gold text-center text-xs leading-relaxed" role="alert">
                        {hint}
                    </p>
                )}
                {!running && (
                    <Button type="button" className="w-full" onClick={begin}>
                        <AudioLines className="h-4 w-4" aria-hidden="true" />
                        {t("talkStart")}
                    </Button>
                )}
                {(running || conversation.entries.length > 0) && (
                    <div className="flex flex-wrap items-center justify-center gap-2">
                        {running && (
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                    conversation.stop();
                                    end();
                                }}>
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
                <p className="text-gm-ink-dim text-center text-[0.68rem] leading-snug">{t("talkNote")}</p>
            </div>
        </>
    );
}

/** What the conversation will sound like: its language and its voice, both to be changed here. */
function TalkSettings({
    language,
    spoken,
    t,
    onVoiceSettings,
}: {
    language: string;
    spoken: string;
    t: AiTranslate;
    onVoiceSettings(): void;
}) {
    const { engine, naturalVoice } = useVoiceSettings();
    const { phase } = useNaturalVoiceState();
    const natural =
        engine === "natural" &&
        naturalVoiceSpeaks(spoken) &&
        phase !== "absent" &&
        phase !== "unsupported" &&
        phase !== "failed";
    return (
        <div className="border-gm-line bg-gm-void divide-gm-line divide-y-2 rounded-2xl border-2">
            <div className="space-y-1 px-3 py-2">
                <div className="flex items-center gap-2.5">
                    <Languages className="text-gm-gold h-4 w-4 shrink-0" aria-hidden="true" />
                    <p className="text-gm-ink min-w-0 flex-1 text-sm font-semibold">{t("talkLanguage")}</p>
                    <ListenLanguage language={language} t={t} />
                </div>
                <p className="text-gm-ink-dim ps-6.5 text-xs leading-relaxed">{t("talkLanguageText")}</p>
            </div>
            <div className="flex items-center gap-2.5 py-1 ps-3 pe-1">
                <Volume2 className="text-gm-gold h-4 w-4 shrink-0" aria-hidden="true" />
                <p className="text-gm-ink min-w-0 flex-1 text-sm font-semibold">
                    {natural ? `${t("naturalTitle")} (${NATURAL_VOICES[naturalVoice]})` : t("browserTitle")}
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
 * natural voice), and otherwise just move while somebody is talking.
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
            const loud = phase === "speaking" ? levelRef.current() : null;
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
