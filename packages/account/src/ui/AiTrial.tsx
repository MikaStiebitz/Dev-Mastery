"use client";

import { useEffect, useState } from "react";
import { Gem, Sparkles } from "lucide-react";

import { Button } from "@mastery/ui/button";

import { createAiClient } from "../ai";
import { openAiTutor } from "../aiContext";
import { useAiTranslator, type AiTranslate } from "../aiStrings";
import { useOptionalAccountServices } from "../services";
import { useShopOpen } from "../shopOpen";
import { useProPrice } from "../useProPrice";
import { proPageHref } from "./Pro";

/** The tutor's free trial: a few answers for a signed-in account without Pro. The Worker counts them. */

export type AiAccess = "checking" | "pro" | "trial" | "used" | "none";

/**
 * What an account that does not look like Pro may do. Decided once per opening of the panel (and
 * again on signing in or out), so using up the last free answer keeps the conversation on screen.
 */
export function useTrialAccess(): AiAccess {
    const services = useOptionalAccountServices()!;
    const [access, setAccess] = useState<AiAccess>("checking");

    useEffect(() => {
        if (!services.signedIn) {
            setAccess("none");
            return;
        }
        let live = true;
        setAccess("checking");
        const client = createAiClient({ baseUrl: services.billing.baseUrl });
        void services
            .authed(token => client.status(token))
            .then(result => {
                if (!live) return;
                if (!result.ok) setAccess("none");
                else if (result.pro) setAccess("pro");
                else if ((result.trial?.remaining ?? 0) > 0) setAccess("trial");
                else setAccess((result.trial?.limit ?? 0) > 0 ? "used" : "none");
            });
        return () => {
            live = false;
        };
        // The services object is new on every render of its provider; only signing in or out matters.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [services.signedIn]);

    return access;
}

/** Takes the place of the input once the last free answer is in. */
export function TrialOver({ t }: { t: AiTranslate }) {
    const shop = useShopOpen();
    const price = useProPrice();
    const [href, setHref] = useState("https://devmastery.org/pro");
    useEffect(() => setHref(proPageHref(window.location.pathname + window.location.search)), []);
    return (
        <div className="border-gm-line space-y-2 border-t-2 px-4 py-3">
            <h3 className="text-gm-ink text-sm font-semibold">{t("trialOverTitle")}</h3>
            <p className="text-gm-ink-soft text-sm leading-relaxed">{t("trialOverBody")}</p>
            <div className="flex flex-wrap items-center gap-3">
                {shop.open === false ? (
                    <p className="text-gm-ink-dim text-sm">{t("lockedSoon")}</p>
                ) : (
                    <>
                        <Button asChild>
                            <a href={href}>
                                <Gem className="h-4 w-4" aria-hidden="true" />
                                {t("getPro")}
                            </a>
                        </Button>
                        {price && <p className="text-gm-gold text-sm font-semibold">{t("lockedPrice", { price })}</p>}
                    </>
                )}
            </div>
        </div>
    );
}

/** For a learner who is stuck: a way into the tutor right where the hints are. */
export function AskTutorButton({ language, className }: { language?: string; className?: string }) {
    const services = useOptionalAccountServices();
    const t = useAiTranslator(language ?? services?.language ?? "en");
    if (!services?.enabled) return null;
    return (
        <Button type="button" variant="ghost" size="sm" className={className} onClick={openAiTutor}>
            <Sparkles className="text-gm-gold h-4 w-4" aria-hidden="true" />
            {t("askTutor")}
        </Button>
    );
}
