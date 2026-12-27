"use client";

import { HubLink } from "@mastery/app/HubLink";
import { BookOpen, ShieldCheck, Github } from "lucide-react";
import Link from "next/link";
import { LegalLinks } from "@mastery/app/LegalLinks";

import { useI18n } from "~/contexts/LanguageContext";
import { HUB_URL, REPOSITORY_URL } from "~/lib/site";

import { Brand } from "./Brand";

const linkClass =
    "text-gm-ink-soft hover:text-gm-cyan focus-visible:outline-gm-cyan -ms-2 inline-flex min-h-11 items-center gap-2.5 rounded-[0.7rem] px-2 text-sm font-semibold transition-colors duration-150 focus-visible:outline-3 focus-visible:-outline-offset-2";

export function Footer() {
    const { t, language } = useI18n();
    return (
        <footer className="bg-gm-void border-gm-line mt-auto border-t-2">
            <div className="container mx-auto grid gap-8 px-4 py-10 sm:grid-cols-2 lg:gap-12">
                <div className="max-w-md">
                    <Brand />
                    <p className="text-gm-ink-soft mt-4 text-sm leading-relaxed">{t("footer.tagline")}</p>
                    <p className="text-gm-ink-dim mt-3 flex items-start gap-2 text-xs leading-relaxed">
                        <ShieldCheck className="text-gm-lime mt-px h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{t("footer.privacy")}</span>
                    </p>
                </div>
                <div className="flex flex-col gap-1 sm:items-start">
                    <HubLink language={language} hubUrl={HUB_URL} className="-ms-2 px-2" />
                    <Link href="/guides/" lang="en" className={linkClass}>
                        <BookOpen className="text-gm-ink-dim h-4 w-4" aria-hidden="true" />
                        Guides
                    </Link>
                    <a href={REPOSITORY_URL} target="_blank" rel="noopener noreferrer" className={linkClass}>
                        <Github className="text-gm-ink-dim h-4 w-4" aria-hidden="true" />
                        {t("footer.source")}
                    </a>
                    <LegalLinks language={language} className={linkClass} />
                </div>
            </div>
        </footer>
    );
}
