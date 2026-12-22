"use client";

import { MasteryNavbar, type NavDestination } from "@mastery/app/MasteryNavbar";
import { summarize } from "@mastery/app/progress";
import { useAppProgress } from "@mastery/app/store";
import { BookOpen, Github, FileCode2, LibraryBig, Newspaper, NotebookText, Trophy } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { agenticApp } from "~/app.config";
import { useI18n } from "~/contexts/LanguageContext";
import { HUB_URL, REPOSITORY_URL } from "~/env";
import { LANGUAGES } from "~/lib/languages";
import { progressStore, useHydrated } from "~/lib/progress";

import { AccountButton } from "./AccountButton";
import { Brand, BrandMark } from "./Brand";

/**
 * The bar: logo, app switcher, the destinations, XP, language and the optional account, in the
 * family's shared bar. It never wraps: destinations move into "More" as it narrows, and into one
 * "Menu" on a phone.
 */
export function Navbar() {
    const { t, language, setLanguage } = useI18n();
    const pathname = usePathname();
    const progress = useAppProgress(progressStore);
    const hydrated = useHydrated();
    const xp = hydrated ? summarize(agenticApp, progress).xp : 0;

    const destinations: NavDestination[] = [
        {
            href: "/#course",
            label: t("nav.courses"),
            icon: BookOpen,
            current: pathname.startsWith("/levels") || pathname.startsWith("/exam"),
        },
        {
            href: "/cheatsheet/",
            label: t("nav.cheatsheet"),
            icon: NotebookText,
            current: pathname.startsWith("/cheatsheet"),
        },
        {
            href: "/directory/",
            label: t("nav.directory"),
            icon: LibraryBig,
            current: pathname.startsWith("/directory"),
        },
        {
            href: "/presets/",
            label: t("nav.presets"),
            icon: FileCode2,
            current: pathname.startsWith("/presets"),
        },
        {
            href: "/news/",
            label: t("nav.news"),
            icon: Newspaper,
            current: pathname.startsWith("/news"),
        },
        {
            href: "/achievements/",
            label: t("nav.achievements"),
            icon: Trophy,
            current: pathname.startsWith("/achievements") || pathname.startsWith("/certificate"),
        },
    ];

    return (
        <MasteryNavbar
            appId="agentic"
            language={language}
            hubUrl={HUB_URL}
            label={t("nav.main")}
            brand={<Brand compact />}
            brandMark={<BrandMark />}
            destinations={destinations}
            link={Link}
            xp={{ text: t("nav.xp", { xp: xp.toLocaleString(language) }), title: t("nav.xp", { xp }) }}
            languages={LANGUAGES}
            languageLabel={t("nav.language")}
            onLanguageChange={code => setLanguage(code as typeof language)}
            skipLink={
                <a
                    href="#main"
                    className="bg-gm-lime text-gm-void sr-only rounded-b-lg px-4 py-2 font-semibold focus:not-sr-only focus:absolute focus:start-4 focus:top-0">
                    {t("nav.skip")}
                </a>
            }
            account={<AccountButton />}
            trailing={
                <a
                    href={REPOSITORY_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={t("nav.starOnGithub")}
                    title={t("nav.starOnGithub")}
                    className="border-gm-line bg-gm-night text-gm-ink-soft hover:border-gm-grape-hi hover:text-gm-ink focus-visible:outline-gm-cyan hidden h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 transition-colors duration-150 focus-visible:outline-3 focus-visible:outline-offset-2 xl:flex">
                    <Github className="h-4 w-4" aria-hidden="true" />
                </a>
            }
        />
    );
}
