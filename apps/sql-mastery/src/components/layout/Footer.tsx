"use client";

import {
    BookOpen,
    Bug,
    FlaskConical,
    Gamepad2,
    GitBranch,
    Github,
    GraduationCap,
    Home,
    Scale,
    ShieldCheck,
} from "lucide-react";
import Link from "next/link";

import { useI18n } from "~/contexts/LanguageContext";
import { useEngineVersion } from "~/lib/engine";
import { InstallAppButton } from "~/components/pwa/InstallAppButton";
import { GIT_MASTERY_URL, HUB_URL, IMPRINT_URL, REPOSITORY_URL } from "~/lib/site";
import { hubHref } from "@mastery/app/registry";

import { useCheatText } from "~/components/cheatsheet/useCheatText";
import { useErrorText } from "~/components/errors/useErrorText";

import { SupportFooterLink } from "../support/SupportButton";
import { Brand } from "./Brand";

const linkClass =
    "text-gm-ink-soft hover:text-gm-cyan focus-visible:outline-gm-cyan -ms-2 inline-flex min-h-9 items-center gap-2.5 rounded-[0.7rem] px-2 text-sm font-semibold transition-colors duration-150 focus-visible:outline-3 focus-visible:-outline-offset-2";

export function Footer() {
    const { t } = useI18n();
    const finder = useErrorText().text;
    const cheat = useCheatText().text;
    // The SQLite version is only known once a page has started the engine.
    const version = useEngineVersion();

    return (
        <footer className="bg-gm-void border-gm-line mt-auto border-t-2">
            <div className="container mx-auto grid gap-8 px-4 py-10 sm:grid-cols-2 lg:grid-cols-3 lg:gap-12">
                <div className="max-w-sm">
                    <Brand />
                    <p className="text-gm-ink-soft mt-4 text-sm leading-relaxed">{t("footer.tagline")}</p>
                    <p className="text-gm-ink-dim mt-3 flex items-start gap-2 text-xs leading-relaxed">
                        <ShieldCheck className="text-gm-lime mt-px h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>
                            {t("footer.privacy")}
                            {version && ` ${t("footer.engine", { version })}.`}
                        </span>
                    </p>
                </div>

                <nav aria-label={t("footer.nav")}>
                    <ul className="flex flex-col gap-1">
                        <li>
                            <Link href="/" className={linkClass}>
                                <Home className="text-gm-ink-dim h-4 w-4" aria-hidden="true" />
                                {t("nav.home")}
                            </Link>
                        </li>
                        <li>
                            <Link href="/learn/" className={linkClass}>
                                <GraduationCap className="text-gm-ink-dim h-4 w-4" aria-hidden="true" />
                                {t("learn.nav")}
                            </Link>
                        </li>
                        <li>
                            <Link href="/playground/" className={linkClass}>
                                <FlaskConical className="text-gm-ink-dim h-4 w-4" aria-hidden="true" />
                                {t("nav.playground")}
                            </Link>
                        </li>
                        <li>
                            <Link href="/cheatsheet/" className={linkClass}>
                                <BookOpen className="text-gm-ink-dim h-4 w-4" aria-hidden="true" />
                                {cheat("cheat.nav")}
                            </Link>
                        </li>
                        <li>
                            <Link href="/arcade/" className={linkClass}>
                                <Gamepad2 className="text-gm-ink-dim h-4 w-4" aria-hidden="true" />
                                {t("arcade.nav")}
                            </Link>
                        </li>
                        <li>
                            <Link href="/errors/" className={linkClass}>
                                <Bug className="text-gm-ink-dim h-4 w-4" aria-hidden="true" />
                                {finder("finder.nav")}
                            </Link>
                        </li>
                    </ul>
                </nav>

                <div className="flex flex-col gap-1">
                    {/* The way back to every app, in every build: the hub on this origin under
                        devmastery.org, the public hub on sqlmastery.app. A product name, so untranslated. */}
                    <a href={hubHref(HUB_URL)} className={linkClass}>
                        <Gamepad2 className="text-gm-ink-dim h-4 w-4" aria-hidden="true" />
                        Dev Mastery
                    </a>
                    <a href={GIT_MASTERY_URL} className={linkClass}>
                        <GitBranch className="text-gm-grape-hi h-4 w-4" aria-hidden="true" />
                        {t("footer.sister")}
                    </a>
                    <a href={REPOSITORY_URL} target="_blank" rel="noopener noreferrer" className={linkClass}>
                        <Github className="text-gm-ink-dim h-4 w-4" aria-hidden="true" />
                        {t("footer.source")}
                    </a>
                    <SupportFooterLink className={linkClass} />
                    <a href={IMPRINT_URL} className={linkClass}>
                        <Scale className="text-gm-ink-dim h-4 w-4" aria-hidden="true" />
                        Impressum
                    </a>
                    <InstallAppButton className={linkClass} />
                </div>
            </div>
        </footer>
    );
}
