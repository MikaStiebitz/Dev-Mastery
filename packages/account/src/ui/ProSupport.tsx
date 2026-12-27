"use client";

import { useEffect, useState } from "react";
import { Check, Gem } from "lucide-react";

import { useOptionalAccountServices } from "../services";
import { useShopOpen } from "../shopOpen";
import { useProPrice } from "../useProPrice";
import { proPageHref, useProAccess } from "./Pro";

/**
 * Pro in the support asks (the sponsor dialog and the home-page ask of Git, SQL and the hub): buying
 * Pro comes first, a plain donation second. Somebody who pays gets something for it.
 */

/**
 * Is there a Pro to offer here (on sale, and not already owned by the signed-in account)? Null means
 * no: the ask stays the plain one. Otherwise the texts the ask uses in place of its own.
 */
export function useProSupport(): { costs: string; nudge: (count: number) => string } | null {
    const services = useOptionalAccountServices();
    const shop = useShopOpen();
    const { pro } = useProAccess();
    if (!services || shop.open !== true || pro) return null;
    const { t } = services;
    return { costs: t("supportProCosts"), nudge: count => t("supportProNudge", { count }) };
}

/** The offer itself, and the line that leads over to the donation links. Only with `useProSupport()`. */
export function ProSupportOffer({ className = "", onFollow }: { className?: string; onFollow?: () => void }) {
    const services = useOptionalAccountServices();
    const price = useProPrice();
    const [href, setHref] = useState("https://devmastery.org/pro");
    useEffect(() => {
        const here = window.location.pathname;
        setHref(proPageHref(here === "/" ? undefined : here));
    }, []);
    if (!services) return null;
    const { t } = services;

    return (
        <div className={className}>
            <div className="border-gm-gold-edge bg-gm-gold/10 rounded-xl border-2 p-4 text-start">
                <p className="text-gm-gold flex items-center gap-2 text-sm font-semibold">
                    <Gem className="h-4 w-4 shrink-0" aria-hidden="true" />
                    {t("proSection")}
                </p>
                <p className="text-gm-ink mt-1 text-sm leading-snug">{t("supportProText")}</p>
                <ul className="mt-2.5 space-y-1">
                    {[t("proPerkCourses"), t("proPerkAi"), t("proPerkSkins")].map(perk => (
                        <li key={perk} className="text-gm-ink-soft flex items-start gap-2 text-sm leading-snug">
                            <Check className="text-gm-lime mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                            {perk}
                        </li>
                    ))}
                </ul>
                <a href={href} onClick={onFollow} className="btn-arcade btn-arcade-gold btn-arcade-sm mt-3 w-full">
                    <Gem className="h-4 w-4" aria-hidden="true" />
                    {t("proUnlock")}
                </a>
                {price && <p className="text-gm-ink-dim mt-2 text-center text-xs">{t("proPriceLine", { price })}</p>}
            </div>
            <p className="text-gm-ink-dim before:bg-gm-line after:bg-gm-line mt-4 flex items-center gap-3 text-xs before:h-px before:flex-1 after:h-px after:flex-1">
                {t("supportOrDonate")}
            </p>
        </div>
    );
}
