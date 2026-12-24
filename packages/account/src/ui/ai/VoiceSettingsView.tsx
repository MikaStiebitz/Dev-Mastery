"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, Download, Gauge, Loader2, Mic, Play, Square, Trash2, Volume2 } from "lucide-react";

import { Button } from "@mastery/ui/button";
import { cn } from "@mastery/ui/cn";

import type { AiStringKey, AiTranslate } from "../../aiStrings";
import { browserVoices, canSpeak, onVoicesChanged } from "../../voice/browserVoice";
import { baseLanguage, languageName } from "../../voice/languages";
import {
    checkNaturalVoice,
    installNaturalVoice,
    NATURAL_VOICES,
    naturalVoiceSpeaks,
    removeNaturalVoice,
    useNaturalVoiceState,
    type NaturalVoiceError,
} from "../../voice/naturalVoice";
import { RATES, updateVoiceSettings, useVoiceSettings } from "../../voice/settings";
import { createSpeaker, primeSpeech, stopSpeaking } from "../../voice/speaker";
import { ListenLanguage, PanelSelect, ProTag } from "./parts";

const ERRORS: Readonly<Record<NaturalVoiceError, AiStringKey>> = {
    network: "naturalErrorNetwork",
    unreachable: "naturalErrorNetwork",
    damaged: "naturalErrorNetwork",
    space: "naturalErrorSpace",
    slow: "naturalErrorSlow",
    engine: "naturalErrorEngine",
};

const megabytes = (bytes: number) => Math.round(bytes / 1e6);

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

    const voices = browserVoices(language);
    const known = baseLanguage(language);
    const chosen = settings.engine === "natural" && natural.phase !== "absent" ? "natural" : "browser";
    const speaksIt = naturalVoiceSpeaks(language);
    const installed = natural.phase === "installed" || natural.phase === "starting" || natural.phase === "ready";

    const test = () => {
        if (testing) {
            stopSpeaking();
            return;
        }
        primeSpeech();
        const speaker = createSpeaker(language, { onEnd: () => setTesting(false) });
        if (!speaker) return;
        setTesting(true);
        speaker.push(t("voiceSample"));
        speaker.finish();
    };
    const install = async () => {
        const result = await installNaturalVoice();
        if (result.phase === "ready") updateVoiceSettings({ engine: "natural" });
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
                            <p className="text-gm-ink-dim text-xs leading-relaxed">{t("naturalText")}</p>
                        </div>
                    </div>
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
                            <Button type="button" size="sm" onClick={() => void install()}>
                                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                                {t("naturalInstall", { size: megabytes(natural.bytes) })}
                            </Button>
                            <p className="text-gm-ink-dim text-xs leading-relaxed">{t("naturalInstallNote")}</p>
                        </div>
                    ) : natural.phase === "downloading" ? (
                        <div className="space-y-1.5" role="status">
                            <div
                                className="bg-gm-line h-2 overflow-hidden rounded-full"
                                role="progressbar"
                                aria-label={t("naturalTitle")}
                                aria-valuemin={0}
                                aria-valuemax={100}
                                aria-valuenow={natural.bytes ? Math.round((natural.loaded / natural.bytes) * 100) : 0}>
                                <div
                                    className="bg-gm-lime h-full rounded-full transition-[width] duration-200"
                                    style={{ width: `${natural.bytes ? (natural.loaded / natural.bytes) * 100 : 0}%` }}
                                />
                            </div>
                            <p className="text-gm-ink-dim text-xs">
                                {t("naturalDownloading", {
                                    loaded: megabytes(natural.loaded),
                                    size: megabytes(natural.bytes),
                                })}
                            </p>
                        </div>
                    ) : natural.phase === "failed" ? (
                        <div className="space-y-2">
                            <p className="text-gm-coral text-xs leading-relaxed" role="alert">
                                {t(ERRORS[natural.error])}
                            </p>
                            {natural.error !== "slow" && (
                                <Button type="button" variant="outline" size="sm" onClick={() => void install()}>
                                    {t("tryAgain")}
                                </Button>
                            )}
                        </div>
                    ) : (
                        <div className="space-y-2">
                            {natural.phase === "starting" && (
                                <p className="text-gm-ink-dim flex items-center gap-2 text-xs" role="status">
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                                    {t("naturalStarting")}
                                </p>
                            )}
                            {!speaksIt && (
                                <p className="text-gm-gold text-xs leading-relaxed">
                                    {t("naturalNotThis", { language: languageName(language) })}
                                </p>
                            )}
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
                                        updateVoiceSettings({ engine: "browser" });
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
                                {t("browserNone", { language: languageName(language) })}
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

                <section className="space-y-2 pt-1">
                    <h4 className="text-gm-ink flex items-center gap-2 text-sm font-semibold">
                        <Mic className="text-gm-gold h-4 w-4" aria-hidden="true" />
                        {t("listenLanguage")}
                    </h4>
                    <ListenLanguage language={language} t={t} />
                    <p className="text-gm-ink-dim text-xs leading-relaxed">{t("listenText")}</p>
                </section>
            </div>
        </>
    );
}
