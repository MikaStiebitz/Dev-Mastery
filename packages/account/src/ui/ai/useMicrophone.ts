"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
    canRecognizeSpeech,
    canRecord,
    disableNativeRecognition,
    RECOGNITION_FALLBACK_ERRORS,
    startDictation,
    startRecording,
    type Recording,
} from "../../speech";
import { stopSpeaking } from "../../voice/speaker";
import { useVoiceSettings } from "../../voice/settings";
import type { Tutor } from "./useTutor";

export interface Microphone {
    /** Can this browser listen at all (for this account)? */
    available: boolean;
    state: "off" | "speech" | "recording" | "transcribing";
    /** The words so far, while the learner is still speaking. */
    interim: string;
    /** Why listening did not work, for the learner to read. */
    notice: string | null;
    /** `auto`: it starts by itself, after an answer was read, without a tap. */
    start(auto?: boolean): void;
    /** Done speaking: use what was heard. */
    stop(): void;
    /** Never mind: throw away what was heard. */
    cancel(): void;
}

/**
 * Listens once and hands over what was said, in the language the learner chose to speak. The browser's own
 * recognition where it works, else a recording that the Worker turns into text (Pro only).
 */
export function useMicrophone(tutor: Tutor, onHeard: (text: string) => void): Microphone {
    const { t, trial, transcribe, errorText } = tutor;
    const listenIn = useVoiceSettings().listen ?? tutor.language;
    const [state, setState] = useState<Microphone["state"]>("off");
    const [interim, setInterim] = useState("");
    const [notice, setNotice] = useState<string | null>(null);
    const heardRef = useRef(onHeard);
    heardRef.current = onHeard;
    const dictation = useRef<{ stop(): void; dropped: boolean } | null>(null);
    const recording = useRef<Recording | null>(null);

    const finishRecording = useCallback(async () => {
        const active = recording.current;
        recording.current = null;
        if (!active) return;
        setState("transcribing");
        const audio = await active.stop();
        const result = audio && (await transcribe(audio, listenIn));
        setState("off");
        if (!result) return;
        if (!result.ok) setNotice(errorText(result.code));
        else if (!result.text) setNotice(t("errorNoSpeech"));
        else heardRef.current(result.text);
    }, [errorText, listenIn, t, transcribe]);

    const record = useCallback(async () => {
        // Speech to text on the Worker is Pro only, so a trial never records.
        if (trial || !canRecord()) return;
        try {
            recording.current = await startRecording(() => void finishRecording());
            setState("recording");
        } catch {
            setNotice(t("errorMic"));
        }
    }, [finishRecording, t, trial]);

    const start = useCallback(
        (auto = false) => {
            if (dictation.current || recording.current) return;
            stopSpeaking();
            setNotice(null);
            setInterim("");
            if (canRecognizeSpeech()) {
                let heard = "";
                let fallBack = false;
                const session = { stop: () => undefined as void, dropped: false };
                const stop = startDictation(listenIn, {
                    onInterim: setInterim,
                    onFinal: text => {
                        heard = `${heard} ${text}`.trim();
                        setInterim(heard);
                    },
                    onError: code => {
                        if (RECOGNITION_FALLBACK_ERRORS.has(code) && !trial && canRecord()) {
                            // The browser's own recognition does not work here: record instead, now and from now on.
                            disableNativeRecognition();
                            fallBack = true;
                        } else if (code === "not-allowed") setNotice(auto ? t("tapToTalk") : t("errorMic"));
                        else if (code === "audio-capture") setNotice(t("errorNoMic"));
                        else if (code === "no-speech") setNotice(auto ? t("tapToTalk") : t("errorNoSpeech"));
                        else if (RECOGNITION_FALLBACK_ERRORS.has(code)) setNotice(t("errorDictation"));
                    },
                    onEnd: () => {
                        if (dictation.current === session) dictation.current = null;
                        setState("off");
                        setInterim("");
                        if (session.dropped) return;
                        if (fallBack) void record();
                        else if (heard) heardRef.current(heard);
                    },
                });
                if (stop) {
                    session.stop = stop;
                    dictation.current = session;
                    setState("speech");
                    return;
                }
            }
            void record();
        },
        [listenIn, record, t, trial],
    );

    const stop = useCallback(() => {
        if (dictation.current) dictation.current.stop();
        else void finishRecording();
    }, [finishRecording]);

    const cancel = useCallback(() => {
        if (dictation.current) {
            dictation.current.dropped = true;
            dictation.current.stop();
        }
        recording.current?.cancel();
        recording.current = null;
        setState(current => (current === "recording" ? "off" : current));
    }, []);

    useEffect(() => cancel, [cancel]);

    const available = canRecognizeSpeech() || (!trial && canRecord());
    return useMemo(
        () => ({ available, state, interim, notice, start, stop, cancel }),
        [available, cancel, interim, notice, start, state, stop],
    );
}
