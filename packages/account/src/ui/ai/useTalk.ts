"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { AI_SESSION_TURNS, type AiSessionKind, type InterviewSetup } from "../../ai";
import { RECOGNITION_FALLBACK_ERRORS } from "../../speech";
import { canHear, canHearWhileSpeaking, openEar, type Ear, type EarEvents } from "../../voice/ear";
import { detectLanguage, languageName } from "../../voice/languages";
import { parakeet, parakeetUnderstands, transcribeLocally } from "../../voice/naturalVoice";
import { useVoiceSettings } from "../../voice/settings";
import { createSpeaker, primeSpeech, stopSpeaking, type Speaker } from "../../voice/speaker";
import type { Conversation, SendOptions, SendResult } from "./useConversation";
import type { Tutor } from "./useTutor";

export type Purpose = "free" | AiSessionKind;
export type Phase = "idle" | "listening" | "thinking" | "speaking";

export interface Talk {
    /** Can this browser listen at all (for this account)? */
    available: boolean;
    /** The learner can interrupt by talking, not only with a tap. */
    handsFree: boolean;
    running: boolean;
    phase: Phase;
    /** What is being said right now, by whoever has the word. */
    caption: string;
    /** What the learner said last. */
    heard: string;
    notice: string | null;
    begin(purpose: Purpose, interview?: InterviewSetup): void;
    /** The big button: done speaking, interrupt, or go on, depending on the phase. */
    tap(): void;
    end(): void;
    /** How loud the one who speaks is, 0 to 1, or null when unknown. */
    level(): number | null;
}

/** An exercise is for thinking aloud, so its pauses may be longer. */
const PATIENCE = { chat: 1, session: 1.6 } as const;

/**
 * A conversation by voice: listening, thinking, speaking, and listening again. The learner can take the word
 * at any time; then the tutor stops and remembers how much of its answer was heard.
 */
export function useTalk(
    tutor: Tutor,
    conversation: Conversation,
    language: string,
    active: boolean,
    autoLanguage = false,
): Talk {
    const { t, trial } = tutor;
    const local = useVoiceSettings().parakeet && !trial;
    const [usingParakeet, setUsingParakeet] = useState(false);
    const [running, setRunning] = useState(false);
    const [phase, setPhase] = useState<Phase>("idle");
    const [caption, setCaption] = useState("");
    const [heard, setHeard] = useState("");
    const [notice, setNotice] = useState<string | null>(null);
    const ear = useRef<Ear | null>(null);
    const voiceLanguage = useRef(language);
    const speaker = useRef<Speaker | null>(null);
    /** The sentences of this answer that were said. */
    const said = useRef<string[]>([]);

    const quiet = useCallback(() => {
        const own = speaker.current;
        speaker.current = null;
        own?.stop();
    }, []);
    const end = useCallback(() => {
        ear.current?.close();
        ear.current = null;
        quiet();
        setRunning(false);
        setPhase("idle");
        setCaption("");
    }, [quiet]);
    useEffect(() => end, [end]);
    // Another tab has its own use for the microphone and the voice. An answer on its way still arrives in the chat.
    useEffect(() => {
        if (!active) end();
    }, [active, end]);

    const listen = () => {
        setCaption("");
        setPhase("listening");
        ear.current?.listen();
    };
    /** Nobody speaks: the answer stands there to read, and the learner taps to go on. */
    const rest = (text: string | null) => {
        ear.current?.close();
        setCaption("");
        setPhase("idle");
        setNotice(text);
    };

    /** Say an answer while it arrives, then listen for the reply. */
    const converse = async (ask: (options: SendOptions) => Promise<SendResult | null>, last: boolean) => {
        const conversing = ear.current;
        const spoken = voiceLanguage.current;
        stopSpeaking();
        setNotice(null);
        setCaption("");
        setPhase("thinking");
        conversing?.watch();
        said.current = [];
        let text = "";
        const own = createSpeaker(
            spoken,
            {
                onSentence: sentence => {
                    if (speaker.current !== own) return;
                    said.current.push(sentence);
                    conversing?.said(sentence);
                    setCaption(sentence);
                    setPhase("speaking");
                },
                onEnd: finished => {
                    if (speaker.current !== own) return;
                    speaker.current = null;
                    if (last) end();
                    else if (finished && said.current.length) listen();
                    else {
                        const name = languageName(detectLanguage(text, spoken));
                        rest(said.current.length ? null : t("browserNone", { language: name }));
                    }
                },
            },
            { eager: true },
        );
        speaker.current = own;
        const result = await ask({
            spoken: true,
            language: spoken,
            onDelta: delta => {
                text += delta;
                if (speaker.current === own) own?.push(delta);
            },
        });
        // Interrupted, or ended: somebody else has the word by now.
        if (ear.current !== conversing || speaker.current !== own) return;
        if (result?.ok) {
            // Without any voice the answer is still there to read.
            if (own) own.finish();
            else end();
            return;
        }
        end();
        if (result && !result.aborted) setNotice(result.message);
    };

    /** The learner takes the word. */
    const interrupt = () => {
        if (speaker.current) conversation.interrupted(said.current.slice(0, -1).join(" "));
        said.current = [];
        quiet();
        conversation.stop();
        setCaption("");
        setPhase("listening");
    };

    const events: EarEvents = {
        onWords: setCaption,
        onDone: () => {
            setCaption("");
            setPhase("thinking");
        },
        onTurn: text => {
            setHeard(text);
            const { session } = conversation;
            const last = session !== null && session.turn + 1 >= AI_SESSION_TURNS[session.kind];
            void converse(options => conversation.send("chat", text, options), last);
        },
        onInterrupt: interrupt,
        onQuiet: () => rest(t("tapToTalk")),
        onError: code => {
            if (code === "local_stt") rest(t("localError"));
            else if (code === "not-allowed") rest(t("errorMic"));
            else if (code === "audio-capture") rest(t("errorNoMic"));
            else if (code === "broken" || RECOGNITION_FALLBACK_ERRORS.has(code)) rest(t("errorDictation"));
            else rest(tutor.errorText(code));
        },
    };
    // The ear and its timers outlive the render that opened them; they always reach the newest handlers.
    const latest = useRef({ events, conversation });
    latest.current = { events, conversation };

    const begin = (purpose: Purpose, interview?: InterviewSetup) => {
        if (conversation.busy || (purpose !== "free" && !conversation.session && !tutor.affordable("session"))) return;
        const spoken = conversation.session?.interview?.language ?? interview?.language ?? language;
        const useLocal = local && parakeetUnderstands(spoken);
        setUsingParakeet(useLocal);
        if (useLocal) void parakeet.start();
        voiceLanguage.current = spoken;
        primeSpeech();
        setNotice(null);
        setHeard("");
        setRunning(true);
        ear.current?.close();
        ear.current = openEar(
            {
                language: spoken,
                patience: () => PATIENCE[latest.current.conversation.session ? "session" : "chat"],
                preferTranscription: autoLanguage || useLocal,
                local: useLocal,
                transcribe: useLocal
                    ? transcribeLocally
                    : trial
                      ? null
                      : (audio, signal) => tutor.transcribe(audio, autoLanguage ? null : spoken, signal),
            },
            {
                onWords: text => latest.current.events.onWords(text),
                onDone: () => latest.current.events.onDone(),
                onTurn: text => latest.current.events.onTurn(text),
                onInterrupt: () => latest.current.events.onInterrupt(),
                onQuiet: () => latest.current.events.onQuiet(),
                onError: code => latest.current.events.onError(code),
            },
        );
        if (conversation.session || purpose === "free") listen();
        else void converse(options => conversation.startSession(purpose, { ...options, interview }), false);
    };

    const tap = () => {
        if (phase === "listening") ear.current?.finish();
        else {
            setNotice(null);
            if (phase !== "idle") interrupt();
            listen();
        }
    };
    const stop = () => {
        conversation.stop();
        end();
    };

    const available = canHear(!trial);
    const handsFree = usingParakeet ? canHearWhileSpeaking(true) : !autoLanguage && canHearWhileSpeaking();
    const level = useCallback(
        () => (speaker.current && said.current.length ? speaker.current.level() : (ear.current?.level() ?? null)),
        [],
    );
    return { available, handsFree, running, phase, caption, heard, notice, begin, tap, end: stop, level };
}
