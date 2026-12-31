"use client";

import { useEffect, useState } from "react";
import { AudioLines, Check, Download, Loader2 } from "lucide-react";

import { Button } from "@mastery/ui/button";

import type { AiStringKey, AiTranslate } from "../../aiStrings";
import { kokoro, kokoroSpeaks, supertonic, naturalVoiceSpeaks, type NaturalVoiceError } from "../../voice/naturalVoice";
import { updateVoiceSettings, useVoiceSettings } from "../../voice/settings";

export const NATURAL_ERRORS: Readonly<Record<NaturalVoiceError, AiStringKey>> = {
    network: "naturalErrorNetwork",
    unreachable: "naturalErrorNetwork",
    damaged: "naturalErrorNetwork",
    space: "naturalErrorSpace",
    slow: "naturalErrorSlow",
    engine: "naturalErrorEngine",
};

export const megabytes = (bytes: number) => Math.round(bytes / 1e6);

/** How far the download is. */
export function NaturalProgress({ loaded, bytes, t }: { loaded: number; bytes: number; t: AiTranslate }) {
    const percent = bytes ? (loaded / bytes) * 100 : 0;
    return (
        <div className="space-y-1.5">
            <div
                className="bg-gm-line h-2 overflow-hidden rounded-full"
                role="progressbar"
                aria-label={t("naturalTitle")}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(percent)}>
                <div
                    className="bg-gm-lime h-full rounded-full transition-[width] duration-200"
                    style={{ width: `${percent}%` }}
                />
            </div>
            <p className="text-gm-ink-dim text-xs">
                {t("naturalDownloading", { loaded: megabytes(loaded), size: megabytes(bytes) })}
            </p>
        </div>
    );
}

/** A spinner while a downloaded voice is loaded into memory. */
export function NaturalStarting({ t }: { t: AiTranslate }) {
    return (
        <p className="text-gm-ink-dim flex items-center gap-2 text-xs" role="status">
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            {t("naturalStarting")}
        </p>
    );
}

/**
 * Asks whether to download the natural voice, where somebody is about to hear the tutor. It shows itself only
 * where that makes sense: a computer that can run the voice and does not have it, a language the voice speaks,
 * and nobody who said no before. Downloads require a click.
 */
export function NaturalVoiceOffer({ language, t }: { language: string; t: AiTranslate }) {
    const { offerDeclined, engine } = useVoiceSettings();
    const model = kokoroSpeaks(language) ? kokoro : supertonic;
    const natural = model.useState();
    /** Said yes here, so what becomes of it is shown here too. */
    const [accepted, setAccepted] = useState(false);
    const wanted =
        (kokoroSpeaks(language) || naturalVoiceSpeaks(language)) &&
        !offerDeclined &&
        !(engine === "natural" && naturalVoiceSpeaks(language));
    useEffect(() => {
        if (wanted) void model.check();
    }, [wanted, model]);

    const { phase } = natural;
    const busy = phase === "downloading" || phase === "starting";
    if (!(phase === "downloading" || (accepted ? phase !== "unsupported" : wanted && phase === "absent"))) return null;

    const download = async () => {
        setAccepted(true);
        const result = await model.install();
        if (result.phase === "ready")
            updateVoiceSettings({ engine: model === kokoro || engine === "kokoro" ? "kokoro" : "natural" });
    };
    return (
        <section className="border-gm-gold-edge bg-gm-deep space-y-2.5 rounded-2xl border-2 p-3" aria-live="polite">
            <div className="flex items-start gap-2.5">
                {phase === "ready" ? (
                    <Check className="text-gm-lime mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                ) : (
                    <AudioLines className="text-gm-gold mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                )}
                <div className="min-w-0 flex-1 space-y-1">
                    <h4 className="text-gm-ink text-sm leading-snug font-semibold">
                        {phase === "ready" ? t("offerReady") : t("offerTitle")}
                    </h4>
                    {(phase === "absent" || busy) && (
                        <p className="text-gm-ink-soft text-xs leading-relaxed">
                            {model === kokoro ? "Kokoro" : "Supertonic 3"} · {busy ? t("offerLoading") : t("offerText")}
                        </p>
                    )}
                </div>
            </div>
            {natural.phase === "absent" && (
                <div className="flex flex-wrap gap-2">
                    <Button type="button" variant="outline" size="sm" onClick={download}>
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        {t("naturalInstall", { size: megabytes(natural.bytes) })}
                    </Button>
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                            setAccepted(false);
                            updateVoiceSettings({ offerDeclined: true });
                        }}>
                        {t("offerNo")}
                    </Button>
                </div>
            )}
            {natural.phase === "downloading" && <NaturalProgress loaded={natural.loaded} bytes={natural.bytes} t={t} />}
            {natural.phase === "starting" && <NaturalStarting t={t} />}
            {natural.phase === "failed" && (
                <>
                    <p className="text-gm-coral text-xs leading-relaxed">{t(NATURAL_ERRORS[natural.error])}</p>
                    {natural.error !== "slow" && (
                        <Button type="button" variant="outline" size="sm" onClick={download}>
                            {t("tryAgain")}
                        </Button>
                    )}
                </>
            )}
        </section>
    );
}
