"use client";

import { useProAccess } from "@mastery/account/Pro";
import { useProPrice } from "@mastery/account/useProPrice";
import { Coffee, Gem, GraduationCap, Palette, Sparkles, Trophy, type LucideIcon } from "lucide-react";

import { useAccount } from "~/components/account/HubAccountProvider";
import { useSponsor } from "~/components/support/SupportRoot";
import { useI18n } from "~/contexts/LanguageContext";
import { useSupporter } from "~/lib/support";
import { useSupporterBoard } from "~/lib/supporters";
import type { TranslationKey } from "~/translations/en";

import { HallOfFame } from "./HallOfFame";

/** What Pro brings, in the words of the Pro page, so the two can never promise different things. */
const PERKS: readonly { icon: LucideIcon; title: TranslationKey; body: TranslationKey }[] = [
    { icon: Sparkles, title: "pro.highlight.ai.title", body: "pro.highlight.ai.body" },
    { icon: GraduationCap, title: "pro.highlight.courses.title", body: "pro.highlight.courses.body" },
    { icon: Palette, title: "pro.highlight.skins.title", body: "pro.highlight.skins.body" },
    { icon: Trophy, title: "home.pro.board.title", body: "home.pro.board.body" },
];

/** The coin door: what it costs, and the way to the Pro page. */
function CoinDoor() {
    const { t } = useI18n();
    const price = useProPrice();
    return (
        <a href="/pro/" className="coin-door group">
            <span aria-hidden="true" dir="ltr" className="coin-slot">
                <span className="coin">
                    <Gem className="h-5 w-5" />
                </span>
                <span className="coin-slot-gap" />
            </span>
            <span className="min-w-0 flex-1">
                <span className="font-display block text-[clamp(1.25rem,5vw,1.7rem)] leading-none">
                    {price ? t("home.pro.cta.price", { price }) : t("home.pro.cta")}
                </span>
                <span className="mt-1.5 block text-sm leading-snug font-semibold">
                    {t(price ? "home.pro.termsVat" : "home.pro.terms")}
                </span>
            </span>
        </a>
    );
}

/** Pro and the people behind it: what you get, what it costs, and the board your name can go on. */
export function ProSection() {
    const { t } = useI18n();
    const { session } = useAccount();
    const { pro } = useProAccess();
    const supporter = useSupporter();
    const sponsor = useSponsor();
    const board = useSupporterBoard();
    const owned = pro && session !== null;

    return (
        <section id="pro" aria-labelledby="pro-title" className="pro-hall scroll-mt-16">
            <div className="mx-auto grid max-w-6xl gap-x-12 gap-y-10 px-4 py-16 sm:px-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-center lg:py-20">
                <div className="min-w-0">
                    <h2
                        id="pro-title"
                        className="font-display text-gm-ink text-[clamp(1.7rem,6.4vw,3rem)] leading-[1.04] text-balance max-sm:[overflow-wrap:anywhere]">
                        {t(owned ? "home.pro.owned.title" : supporter ? "home.pro.supporter.title" : "home.pro.title")}
                    </h2>
                    <p className="text-gm-ink mt-4 max-w-[34rem] text-lg leading-relaxed text-pretty">
                        {t(owned ? "home.pro.owned.lead" : "home.pro.lead")}
                    </p>

                    <ul className="mt-7 grid gap-x-8 gap-y-5 sm:grid-cols-2">
                        {PERKS.map(({ icon: Icon, title, body }) => (
                            <li key={title} className="flex items-start gap-3">
                                <Icon className="text-gm-gold mt-0.5 h-6 w-6 shrink-0" aria-hidden="true" />
                                <span className="min-w-0">
                                    <span className="text-gm-ink block font-bold">{t(title)}</span>
                                    <span className="text-gm-ink block text-sm leading-relaxed">{t(body)}</span>
                                </span>
                            </li>
                        ))}
                    </ul>

                    {owned ? null : <CoinDoor />}
                    {sponsor ? (
                        <button
                            type="button"
                            onClick={sponsor.openSponsor}
                            className="text-gm-ink mt-5 inline-flex min-h-11 cursor-pointer items-center gap-2 text-sm font-semibold underline underline-offset-4">
                            <Coffee className="h-4 w-4" aria-hidden="true" />
                            {t("home.pro.coffee")}
                        </button>
                    ) : null}
                </div>

                <HallOfFame board={board} supporter={supporter !== null} />
            </div>
        </section>
    );
}
