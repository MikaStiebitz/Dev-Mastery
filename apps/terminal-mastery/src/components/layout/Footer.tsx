"use client";

import { HubLink } from "@mastery/app/HubLink";
import { LegalLinks } from "@mastery/app/LegalLinks";
import { BookOpen, Github, ShieldCheck } from "lucide-react";
import Link from "next/link";

import { useI18n } from "~/contexts/LanguageContext";
import { HUB_URL, REPOSITORY_URL } from "~/lib/site";

import { Brand } from "./Brand";

const linkClass =
    "text-gm-ink-soft hover:text-gm-cyan focus-visible:outline-gm-cyan inline-flex min-h-9 items-center gap-2.5 rounded-[0.7rem] text-sm font-semibold transition-colors duration-150 focus-visible:outline-3 focus-visible:outline-offset-2";

export function Footer() {
    const { t, language } = useI18n();
    return (
        <footer className="bg-gm-void border-gm-line mt-auto border-t-2">
            <div className="container mx-auto grid gap-8 px-4 py-10 sm:grid-cols-2 lg:grid-cols-3 lg:gap-12">
                <div className="max-w-sm">
                    <Brand />
                    <p className="text-gm-ink-soft mt-4 text-sm leading-relaxed">{t("footer.tagline")}</p>
                    <p className="text-gm-ink-dim mt-3 flex items-start gap-2 text-xs leading-relaxed">
                        <ShieldCheck className="text-gm-lime mt-px h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{t("footer.privacy")}</span>
                    </p>
                </div>
                <nav aria-label={t("footer.nav")}>
                    <ul className="flex flex-col gap-1">
                        <li>
                            <Link href="/#courses" className={linkClass}>
                                {t("nav.courses")}
                            </Link>
                        </li>
                        <li>
                            <Link href="/playground/" className={linkClass}>
                                {t("nav.playground")}
                            </Link>
                        </li>
                        <li>
                            <Link href="/cheatsheet/" className={linkClass}>
                                {t("nav.cheatsheet")}
                            </Link>
                        </li>
                        <li>
                            <Link href="/guides/" lang="en" className={linkClass}>
                                <BookOpen className="text-gm-ink-dim h-4 w-4" aria-hidden="true" />
                                Guides
                            </Link>
                        </li>
                        <li>
                            <Link href="/achievements/" className={linkClass}>
                                {t("nav.achievements")}
                            </Link>
                        </li>
                    </ul>
                </nav>
                <div className="flex flex-col items-start gap-2">
                    <HubLink language={language} hubUrl={HUB_URL} />
                    <a href={REPOSITORY_URL} target="_blank" rel="noopener noreferrer" className={linkClass}>
                        <Github className="h-4 w-4" aria-hidden="true" />
                        {t("footer.source")}
                    </a>
                    <LegalLinks language={language} className={linkClass} />
                </div>
            </div>
        </footer>
    );
}
