"use client";

import { ProCheckout, ProSkinPicker, safeBackPath, useProAccess } from "@mastery/account/Pro";
import { useAccountServices } from "@mastery/account/services";
import { AppIcon } from "@mastery/app/AppIcon";
import { ArrowLeft, BadgeCheck, Bot, Check, Gem, Heart, Palette, Sparkles } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { useAccountDialog } from "~/components/account/AccountDialog";
import { useI18n } from "~/contexts/LanguageContext";
import { GAMES } from "~/lib/games";
import type { TranslationKey } from "~/translations/en";

/** The apps with a Pro part, in the cabinet's order. Git and SQL have none. */
const PRO_APPS: Readonly<Record<string, TranslationKey>> = {
    terminal: "pro.app.terminal",
    python: "pro.app.python",
    rust: "pro.app.rust",
    agentic: "pro.app.agentic",
    frontend: "pro.app.frontend",
    api: "pro.app.api",
    math: "pro.app.math",
    robotics: "pro.app.robotics",
    network: "pro.app.network",
};

const SUPPORT_EMAIL = "support@devmastery.org";

function Bullet({ children, icon: Icon = Check }: { children: string; icon?: typeof Check }) {
    return (
        <li className="text-gm-ink-soft flex items-start gap-2.5 text-sm leading-relaxed">
            <Icon className="text-gm-lime mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            {children}
        </li>
    );
}

/**
 * devmastery.org/pro: what Dev Mastery Pro is, what it opens in each app, and the button to Stripe.
 * Every app's Pro lock links here with `?back=` (its own path on this origin), so a buyer gets back
 * to the level they were on.
 */
export function ProPage() {
    const { t, language } = useI18n();
    const services = useAccountServices();
    const dialog = useAccountDialog();
    const { pro } = useProAccess();
    const [back, setBack] = useState<string | null>(null);

    useEffect(() => {
        setBack(safeBackPath(new URLSearchParams(window.location.search).get("back")));
    }, []);

    const apps = GAMES.filter(game => PRO_APPS[game.id] !== undefined);
    const [helpBefore, helpAfter] = t("pro.help", { email: "\u0000" }).split("\u0000");
    const [legalBefore, legalMiddle, legalAfter] = t("pro.legal", { terms: "\u0000", privacy: "\u0000" }).split(
        "\u0000",
    );

    return (
        <div className="mx-auto max-w-6xl px-4 pt-10 pb-24 sm:px-6 sm:pt-14">
            {back ? (
                <a
                    href={back}
                    className="text-gm-ink-soft hover:text-gm-ink focus-visible:outline-gm-cyan inline-flex items-center gap-2 rounded-lg text-sm font-semibold focus-visible:outline-3 focus-visible:outline-offset-4">
                    <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                    {t("pro.back")}
                </a>
            ) : (
                <Link
                    href="/"
                    className="text-gm-ink-soft hover:text-gm-ink focus-visible:outline-gm-cyan inline-flex items-center gap-2 rounded-lg text-sm font-semibold focus-visible:outline-3 focus-visible:outline-offset-4">
                    <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                    {t("progress.page.back")}
                </Link>
            )}

            <p className="text-gm-gold mt-6 flex items-center gap-2 text-xs font-bold tracking-wider uppercase">
                <Gem className="pro-float h-4 w-4" aria-hidden="true" />
                {t("pro.kicker")}
            </p>
            <h1 className="font-display text-gm-ink mt-3 text-[clamp(2rem,6vw,3.6rem)] leading-[1.02] text-balance">
                {t("pro.title")}
            </h1>
            <p className="text-gm-ink-soft mt-4 max-w-[42rem] text-lg leading-relaxed text-pretty">{t("pro.lead")}</p>

            <div className="mt-8 grid gap-6 lg:grid-cols-[1.2fr_1fr] lg:items-start">
                <section aria-labelledby="pro-unlocks" className="gm-panel p-5 sm:p-7">
                    <h2 id="pro-unlocks" className="font-display text-gm-ink text-xl">
                        {t("pro.unlocks.title")}
                    </h2>
                    <p className="text-gm-ink-dim mt-1 text-sm">{t("pro.unlocks.note")}</p>
                    <ul className="mt-5 grid gap-3">
                        {apps.map(app => (
                            <li key={app.id} className={`${app.palette} pro-lift group flex items-start gap-3`}>
                                <span className="border-gm-grape-edge bg-gm-grape text-gm-ink flex h-9 w-9 shrink-0 items-center justify-center rounded-[0.7rem] border-2 transition-transform duration-200 group-hover:-rotate-6 motion-reduce:transition-none">
                                    <AppIcon name={app.icon} className="h-4 w-4" />
                                </span>
                                <span className="min-w-0">
                                    <a
                                        href={app.path}
                                        className="text-gm-ink hover:text-gm-cyan focus-visible:outline-gm-cyan block rounded text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2">
                                        {app.name}
                                    </a>
                                    <span className="text-gm-ink-soft block text-sm leading-relaxed">
                                        {t(PRO_APPS[app.id]!)}
                                    </span>
                                </span>
                            </li>
                        ))}
                    </ul>
                </section>

                <div className="grid gap-6">
                    <section aria-labelledby="pro-buy" className="gm-panel pro-aura border-transparent p-5 sm:p-7">
                        <h2 id="pro-buy" className="font-display text-gm-ink flex items-center gap-2 text-xl">
                            {pro ? (
                                <BadgeCheck className="text-gm-lime h-5 w-5" aria-hidden="true" />
                            ) : (
                                <Sparkles className="text-gm-gold pro-float h-5 w-5" aria-hidden="true" />
                            )}
                            {t("pro.buy.title")}
                        </h2>
                        <ProCheckout className="mt-4" onSignIn={() => dialog?.openAccount()} continueHref={back} />
                        <p className="text-gm-ink-dim mt-4 text-xs leading-relaxed">
                            {legalBefore}
                            <a href="/pro/bedingungen/" className="text-gm-cyan underline-offset-4 hover:underline">
                                {t("footer.proTerms")}
                            </a>
                            {legalMiddle}
                            <a href="/datenschutz/" className="text-gm-cyan underline-offset-4 hover:underline">
                                {t("footer.privacy")}
                            </a>
                            {legalAfter}
                        </p>
                    </section>

                    <section aria-labelledby="pro-extras" className="gm-panel p-5 sm:p-7">
                        <h2 id="pro-extras" className="font-display text-gm-ink text-xl">
                            {t("pro.extras.title")}
                        </h2>
                        <ul className="mt-4 grid gap-2.5">
                            <Bullet icon={Bot}>{t("pro.extras.ai")}</Bullet>
                            <Bullet icon={Palette}>{t("pro.extras.skins")}</Bullet>
                            <Bullet icon={Gem}>{t("pro.extras.badge")}</Bullet>
                            <Bullet icon={Heart}>{t("pro.extras.perks")}</Bullet>
                        </ul>
                    </section>

                    <section aria-labelledby="pro-free" className="gm-panel p-5 sm:p-7">
                        <h2 id="pro-free" className="font-display text-gm-ink text-xl">
                            {t("pro.free.title")}
                        </h2>
                        <ul className="mt-4 grid gap-2.5">
                            <Bullet>{t("pro.free.git")}</Bullet>
                            <Bullet>{t("pro.free.courses")}</Bullet>
                            <Bullet>{t("pro.free.account")}</Bullet>
                        </ul>
                    </section>
                </div>
            </div>

            <section aria-labelledby="pro-skins" className="gm-panel mt-6 p-5 sm:p-7">
                <h2 id="pro-skins" className="sr-only">
                    {t("pro.skins.title")}
                </h2>
                <ProSkinPicker enabled={pro} preview t={services.t} language={language} />
            </section>

            <p className="text-gm-ink-dim mt-6 text-sm">
                {helpBefore}
                <a
                    href={`mailto:${SUPPORT_EMAIL}`}
                    className="text-gm-cyan underline-offset-4 hover:underline focus-visible:outline-2">
                    {SUPPORT_EMAIL}
                </a>
                {helpAfter}
            </p>
        </div>
    );
}
