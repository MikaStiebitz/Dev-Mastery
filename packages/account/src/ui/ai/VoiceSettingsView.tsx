"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, Download, Gauge, Languages, Loader2, Play, Square, Trash2, Volume2 } from "lucide-react";

import { Button } from "@mastery/ui/button";
import { cn } from "@mastery/ui/cn";

import type { AiTranslate } from "../../aiStrings";
import { browserVoices, canSpeak, onVoicesChanged } from "../../voice/browserVoice";
import { baseLanguage, GREETINGS, languageName } from "../../voice/languages";
import {
    checkNaturalVoice,
    NATURAL_VOICES,
    naturalVoiceSpeaks,
    removeNaturalVoice,
    useNaturalVoiceState,
} from "../../voice/naturalVoice";
import { RATES, updateVoiceSettings, useVoiceSettings } from "../../voice/settings";
import { createSpeaker, primeSpeech, stopSpeaking } from "../../voice/speaker";
import { downloadNaturalVoice, megabytes, NATURAL_ERRORS, NaturalProgress, NaturalStarting } from "./NaturalVoice";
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
    const natural = useNaturalVoiceState();
    const [testing, setTesting] = useState(false);
    // Chrome loads its list of voices after the page.
    const [, refresh] = useState(0);
    useEffect(() => onVoicesChanged(() => refresh(count => count + 1)), []);
    useEffect(() => {
        if (!trial) void checkNaturalVoice();
    }, [trial]);
    useEffect(() => () => stopSpeaking(), []);

    // The voices on offer are those of the language that is spoken, which need not be the app's.
    const spoken = useTalkLanguage(language);
    const voices = browserVoices(spoken);
    const known = baseLanguage(spoken);
    const chosen = settings.engine === "natural" && natural.phase !== "absent" ? "natural" : "browser";
    const speaksIt = naturalVoiceSpeaks(spoken);
    const installed = natural.phase === "installed" || natural.phase === "starting" || natural.phase === "ready";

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

                <section className={cn(card, "space-y-2.5", chosen === "natural" && "border-gm-grape-hi bg-gm-deep")}>
                    <div className="flex items-start gap-2.5">
                        <input
                            type="radio"
                            name="voice-engine"
                            id="voice-natural"
                            className="accent-gm-lime mt-1 h-3.5 w-3.5 shrink-0"
                            checked={chosen === "natural"}
                            disabled={trial || !installed}
                            onChange={() => updateVoiceSettings({ engine: "natural" })}
                        />
                        <div className="min-w-0 flex-1">
                            <label
                                htmlFor="voice-natural"
                                className="text-gm-ink flex flex-wrap items-center gap-2 text-sm font-semibold">
                                {t("naturalTitle")}
                                <ProTag />
                            </label>
                            <p className="text-gm-ink-dim text-xs leading-relaxed">
                                {t("naturalText")} {t("naturalLanguages")}
                            </p>
                        </div>
                    </div>
                    {!speaksIt && natural.phase !== "unsupported" && (
                        <p className="text-gm-gold text-xs leading-relaxed">
                            {t("naturalNotThis", { language: languageName(spoken) })}
                        </p>
                    )}
                    {trial ? (
                        <Button type="button" variant="outline" size="sm" onClick={onPro}>
                            {t("getPro")}
                        </Button>
                    ) : natural.phase === "unknown" || natural.phase === "checking" ? (
                        <p className="text-gm-ink-dim flex items-center gap-2 text-xs" role="status">
                            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                            {t("naturalChecking")}
                        </p>
                    ) : natural.phase === "unsupported" ? (
                        <p className="text-gm-gold text-xs leading-relaxed">{t("naturalUnsupported")}</p>
                    ) : natural.phase === "absent" ? (
                        <div className="space-y-1.5">
                            <Button type="button" size="sm" onClick={() => void downloadNaturalVoice()}>
                                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                                {t("naturalInstall", { size: megabytes(natural.bytes) })}
                            </Button>
                            <p className="text-gm-ink-dim text-xs leading-relaxed">{t("naturalInstallNote")}</p>
                        </div>
                    ) : natural.phase === "downloading" ? (
                        <NaturalProgress loaded={natural.loaded} bytes={natural.bytes} t={t} />
                    ) : natural.phase === "failed" ? (
                        <div className="space-y-2">
                            <p className="text-gm-coral text-xs leading-relaxed" role="alert">
                                {t(NATURAL_ERRORS[natural.error])}
                            </p>
                            {natural.error !== "slow" && (
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => void downloadNaturalVoice()}>
                                    {t("tryAgain")}
                                </Button>
                            )}
                        </div>
                    ) : (
                        <div className="space-y-2">
                            {natural.phase === "starting" && <NaturalStarting t={t} />}
                            <div className="flex flex-wrap items-center gap-2">
                                <PanelSelect
                                    icon={Volume2}
                                    label={t("voicePick")}
                                    value={String(settings.naturalVoice)}
                                    onChange={value =>
                                        updateVoiceSettings({ naturalVoice: Number(value), engine: "natural" })
                                    }>
                                    {NATURAL_VOICES.map((name, index) => (
                                        <option key={name} value={index}>
                                            {name}
                                        </option>
                                    ))}
                                </PanelSelect>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => {
                                        updateVoiceSettings({ engine: "browser", offerDeclined: true });
                                        void removeNaturalVoice();
                                    }}>
                                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                    {t("naturalRemove")}
                                </Button>
                            </div>
                        </div>
                    )}
                </section>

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
