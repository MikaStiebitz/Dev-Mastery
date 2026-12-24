"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, AudioLines, BookOpen, Briefcase, Code2, Dumbbell, Gem, Lightbulb, Sparkles, X } from "lucide-react";

import { Button } from "@mastery/ui/button";

import type { AiTranslate } from "../../aiStrings";
import { useOptionalAccountServices } from "../../services";
import { useShopOpen } from "../../shopOpen";
import { useProPrice } from "../../useProPrice";
import { useOptionalAccountDialog } from "../AccountDialog";
import { proPageHref } from "../Pro";

/** What someone without Pro sees: signed out, out of free answers, or tapping a Pro exercise on the trial. */
export function Locked({
    t,
    onClose,
    onBack,
    onSignIn,
    used,
}: {
    t: AiTranslate;
    onClose(): void;
    /** On the trial: back to the free answers that are left. */
    onBack?: () => void;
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
        { icon: Lightbulb, text: t("perkHelp") },
        { icon: Dumbbell, text: t("perkRounds") },
        { icon: Briefcase, text: t("perkTalks") },
        { icon: AudioLines, text: t("perkVoice") },
        { icon: Code2, text: t("perkCode") },
        { icon: BookOpen, text: t("lockedMore") },
    ];
    return (
        <>
            <header className="flex items-start justify-between px-3 pt-3">
                {onBack ? (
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
                ) : (
                    <span />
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
            </header>
            <div className="gm-scroll flex-1 space-y-4 overflow-y-auto px-5 pb-5">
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
                        <li key={text} className="text-gm-ink-soft flex items-start gap-2 text-sm leading-relaxed">
                            <Icon className="text-gm-gold mt-1 h-4 w-4 shrink-0" aria-hidden="true" />
                            {text}
                        </li>
                    ))}
                </ul>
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
