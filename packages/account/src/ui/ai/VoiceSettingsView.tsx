"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, Download, Gauge, Languages, Loader2, Play, Square, Trash2, Volume2 } from "lucide-react";

import { Button } from "@mastery/ui/button";
import { cn } from "@mastery/ui/cn";

import type { AiTranslate } from "../../aiStrings";
import { browserVoices, canSpeak, onVoicesChanged } from "../../voice/browserVoice";
import { baseLanguage, GREETINGS, languageName } from "../../voice/languages";
import {
    supertonic,
    kokoro,
    kokoroSpeaks,
    kokoroVoices,
    parakeet,
    parakeetUnderstands,
    NATURAL_VOICES,
    naturalVoiceSpeaks,
} from "../../voice/naturalVoice";
import { RATES, updateVoiceSettings, useVoiceSettings } from "../../voice/settings";
import { createSpeaker, primeSpeech, stopSpeaking } from "../../voice/speaker";
import { megabytes, NATURAL_ERRORS, NaturalProgress } from "./NaturalVoice";
import { ListenLanguage, PanelSelect, ProTag, useTalkLanguage } from "./parts";

/** How the tutor sounds and which language it listens for. */
export function VoiceSettingsView({
    language,
    t,
    trial,
    onBack,
    onPro,
}: {
    language: string;
    t: AiTranslate;
    trial: boolean;
    onBack(): void;
    onPro(): void;
}) {
    const settings = useVoiceSettings();
    const natural = supertonic.useState();
    const kokoroState = kokoro.useState();
    const [testing, setTesting] = useState(false);
    // Chrome loads its list of voices after the page.
    const [, refresh] = useState(0);
    useEffect(() => onVoicesChanged(() => refresh(count => count + 1)), []);
    useEffect(() => {
        if (trial) return;
        void supertonic.check();
        void kokoro.check();
        void parakeet.check();
    }, [trial]);
    useEffect(() => () => stopSpeaking(), []);

    // The voices on offer are those of the language that is spoken, which need not be the app's.
    const spoken = useTalkLanguage(language);
    const voices = browserVoices(spoken);
    const known = baseLanguage(spoken);
    const chosen =
        settings.engine === "kokoro" && kokoroSpeaks(spoken) && available(kokoroState.phase)
            ? "kokoro"
            : settings.engine !== "browser" && naturalVoiceSpeaks(spoken) && available(natural.phase)
              ? "natural"
              : "browser";
    const test = () => {
        if (testing) {
            stopSpeaking();
            return;
        }
        primeSpeech();
        const speaker = createSpeaker(spoken, { onEnd: () => setTesting(false) });
        if (!speaker) return;
        setTesting(true);
        speaker.push(GREETINGS[known] ?? GREETINGS.en!);
        speaker.finish();
    };

    const card = "border-gm-line bg-gm-void rounded-2xl border-2 p-3";
    return (
        <>
            <div className="border-gm-line flex min-h-12 items-center gap-2 border-b-2 px-2 py-1.5">
                <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-9 w-9"
                    title={t("back")}
                    aria-label={t("back")}
                    onClick={onBack}>
                    <ArrowLeft className="h-4 w-4 rtl:-scale-x-100" aria-hidden="true" />
                </Button>
                <h3 className="text-gm-ink text-sm font-semibold">{t("voiceTitle")}</h3>
            </div>
            <div className="gm-scroll flex-1 space-y-3 overflow-y-auto px-4 py-4">
                <section className="space-y-2">
                    <h4 className="text-gm-ink flex items-center gap-2 text-sm font-semibold">
                        <Languages className="text-gm-gold h-4 w-4" aria-hidden="true" />
                        {t("talkLanguage")}
                    </h4>
                    <ListenLanguage language={language} t={t} />
                    <p className="text-gm-ink-dim text-xs leading-relaxed">{t("listenText")}</p>
                </section>

                <ModelControl
                    model={parakeet}
                    language={spoken}
                    selected={settings.parakeet}
                    t={t}
                    trial={trial}
                    onPro={onPro}
                />
                <ModelControl
                    model={kokoro}
                    language={spoken}
                    selected={chosen === "kokoro"}
                    t={t}
                    trial={trial}
                    onPro={onPro}
                />
                <ModelControl
                    model={supertonic}
                    language={spoken}
                    selected={chosen === "natural"}
                    t={t}
                    trial={trial}
                    onPro={onPro}
                />

                {canSpeak() && (
                    <section
                        className={cn(card, "space-y-2.5", chosen === "browser" && "border-gm-grape-hi bg-gm-deep")}>
                        <div className="flex items-start gap-2.5">
                            <input
                                type="radio"
                                name="voice-engine"
                                id="voice-browser"
                                className="accent-gm-lime mt-1 h-3.5 w-3.5 shrink-0"
                                checked={chosen === "browser"}
                                onChange={() => updateVoiceSettings({ engine: "browser" })}
                            />
                            <div className="min-w-0 flex-1">
                                <label htmlFor="voice-browser" className="text-gm-ink block text-sm font-semibold">
                                    {t("browserTitle")}
                                </label>
                                <p className="text-gm-ink-dim text-xs leading-relaxed">{t("browserText")}</p>
                            </div>
                        </div>
                        {voices.length > 0 ? (
                            <PanelSelect
                                icon={Volume2}
                                label={t("voicePick")}
                                value={
                                    voices.find(voice => voice.voiceURI === settings.browserVoices[known])?.voiceURI ??
                                    voices[0]!.voiceURI
                                }
                                onChange={value =>
                                    updateVoiceSettings({
                                        browserVoices: { ...settings.browserVoices, [known]: value },
                                        engine: "browser",
                                    })
                                }>
                                {voices.map(voice => (
                                    <option key={voice.voiceURI} value={voice.voiceURI}>
                                        {voice.localService ? voice.name : `${voice.name} (${t("voiceOnline")})`}
                                    </option>
                                ))}
                            </PanelSelect>
                        ) : (
                            <p className="text-gm-gold text-xs leading-relaxed">
                                {t("browserNone", { language: languageName(spoken) })}
                            </p>
                        )}
                    </section>
                )}

                <div className="flex flex-wrap items-center gap-2">
                    <PanelSelect
                        icon={Gauge}
                        label={t("voiceSpeed")}
                        value={String(settings.rate)}
                        onChange={value => updateVoiceSettings({ rate: Number(value) })}>
                        {RATES.map(rate => (
                            <option key={rate} value={rate}>
                                {t("voiceRate", { rate })}
                            </option>
                        ))}
                    </PanelSelect>
                    <Button type="button" variant="outline" size="sm" onClick={test}>
                        {testing ? (
                            <Square className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                            <Play className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        {testing ? t("stopReading") : t("voiceTest")}
                    </Button>
                </div>
            </div>
        </>
    );
}

const available = (phase: string) => ["installed", "ready", "starting"].includes(phase);

/** Installing is explicit. Choosing a local transcription engine never opts the microphone into an upload. */
function ModelControl({
    model,
    language,
    selected,
    t,
    trial,
    onPro,
}: {
    model: typeof supertonic;
    language: string;
    selected: boolean;
    t: AiTranslate;
    trial: boolean;
    onPro(): void;
}) {
    const settings = useVoiceSettings();
    const state = model.useState();
    const asr = model === parakeet;
    const isKokoro = model === kokoro;
    const name = asr ? "Parakeet V3" : isKokoro ? "Kokoro" : "Supertonic 3";
    const supports = asr
        ? parakeetUnderstands(language)
        : isKokoro
          ? kokoroSpeaks(language)
          : naturalVoiceSpeaks(language);
    const installed = available(state.phase);
    const choose = (enabled = true) => {
        stopSpeaking();
        if (asr) updateVoiceSettings({ parakeet: enabled });
        else if (isKokoro || (settings.engine === "kokoro" && !kokoroSpeaks(language))) {
            updateVoiceSettings({ engine: "kokoro" });
        } else updateVoiceSettings({ engine: "natural" });
    };
    const download = async () => {
        const next = await model.install();
        if (next.phase === "ready") choose();
    };
    const remove = () => {
        stopSpeaking();
        if (asr) updateVoiceSettings({ parakeet: false });
        else if (settings.engine === (isKokoro ? "kokoro" : "natural")) {
            updateVoiceSettings({
                engine: isKokoro && available(supertonic.state().phase) ? "natural" : "browser",
                offerDeclined: true,
            });
        }
        void model.remove();
    };
    return (
        <section
            className={cn(
                "border-gm-line space-y-2.5 rounded-2xl border-2 p-3 transition-colors motion-reduce:transition-none",
                selected ? "border-gm-grape-hi bg-gm-deep" : "bg-gm-void",
            )}
            aria-label={name}>
            <label className="flex items-start gap-2.5">
                <input
                    type={asr ? "checkbox" : "radio"}
                    name={asr ? "recognition" : "voice-engine"}
                    className="accent-gm-lime mt-1 size-4 shrink-0"
                    checked={selected}
                    disabled={trial || !installed || (!asr && !supports)}
                    onChange={event => choose(event.target.checked)}
                />
                <span className="min-w-0 flex-1">
                    <span className="text-gm-ink flex flex-wrap items-center gap-2 text-sm font-semibold">
                        {name}
                        <ProTag />
                    </span>
                    <span className="text-gm-ink-dim block text-xs leading-relaxed">
                        {asr
                            ? t("parakeetText")
                            : isKokoro
                              ? t("kokoroText")
                              : t("naturalText") + " " + t("naturalLanguages")}
                    </span>
                </span>
            </label>
            {!supports && (
                <p className="text-gm-gold text-xs">{t("modelLanguage", { language: languageName(language) })}</p>
            )}
            {trial ? (
                <Button type="button" variant="outline" size="sm" onClick={onPro}>
                    {t("getPro")}
                </Button>
            ) : state.phase === "checking" || state.phase === "unknown" || state.phase === "starting" ? (
                <p className="text-gm-ink-dim flex items-center gap-2 text-xs" role="status">
                    <Loader2 className="size-3.5 motion-safe:animate-spin" aria-hidden="true" />
                    {t(state.phase === "starting" ? "modelStarting" : "naturalChecking")}
                </p>
            ) : state.phase === "unsupported" ? (
                <p className="text-gm-gold text-xs">{t("naturalUnsupported")}</p>
            ) : state.phase === "absent" ? (
                <>
                    <Button type="button" size="sm" variant="outline" onClick={() => void download()}>
                        <Download className="size-3.5" aria-hidden="true" />
                        {t("naturalInstall", { size: megabytes(state.bytes) })}
                    </Button>
                    <p className="text-gm-ink-dim text-xs">{t("naturalInstallNote")}</p>
                </>
            ) : state.phase === "downloading" ? (
                <NaturalProgress t={t} loaded={state.loaded} bytes={state.bytes} />
            ) : (
                <div className="flex flex-wrap items-center gap-2">
                    {state.phase === "failed" ? (
                        <>
                            <p className="text-gm-coral text-xs" role="alert">
                                {t(asr && state.error === "engine" ? "modelFailed" : NATURAL_ERRORS[state.error])}
                            </p>
                            <Button type="button" size="sm" variant="outline" onClick={() => void download()}>
                                {t("tryAgain")}
                            </Button>
                        </>
                    ) : (
                        !asr &&
                        supports && (
                            <PanelSelect
                                icon={Volume2}
                                label={t("voicePick")}
                                value={String(isKokoro ? settings.kokoroVoice : settings.naturalVoice)}
                                onChange={value => {
                                    choose();
                                    updateVoiceSettings(
                                        isKokoro ? { kokoroVoice: Number(value) } : { naturalVoice: Number(value) },
                                    );
                                }}>
                                {(isKokoro ? kokoroVoices(language) : NATURAL_VOICES).map((label, index) => (
                                    <option key={label} value={index}>
                                        {label}
                                    </option>
                                ))}
                            </PanelSelect>
                        )
                    )}
                    <Button type="button" variant="ghost" size="sm" onClick={remove}>
                        <Trash2 className="size-3.5" aria-hidden="true" />
                        {t("naturalRemove")}
                    </Button>
                </div>
            )}
        </section>
    );
}
