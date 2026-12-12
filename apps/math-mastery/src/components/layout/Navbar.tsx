"use client";

import { GithubStarChip } from "@mastery/app/GithubStarChip";
import { MasteryNavbar, type NavDestination } from "@mastery/app/MasteryNavbar";
import { Award, BookOpen, LineChart, NotebookText, Trophy } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { mathApp } from "~/app.config";
import { useI18n } from "~/contexts/LanguageContext";
import { LANGUAGES } from "~/lib/languages";
import { useHydrated, useProgress, xpOf } from "~/lib/progress";
import { HUB_URL } from "~/lib/site";

import { AccountButton } from "./AccountButton";
import { Brand, BrandMark } from "./Brand";

/**
 * The family's bar: logo, the app switcher, the destinations, XP, language and account, in the
 * shared bar that never wraps: destinations move into "More" as it narrows, and into one "Menu" on
 * a phone.
 */
export function Navbar() {
    const { t, language, setLanguage } = useI18n();
    const pathname = usePathname();
    const progress = useProgress();
    const hydrated = useHydrated();
    const xp = hydrated ? xpOf(progress) : 0;

    const destinations: NavDestination[] = [
        { href: "/#courses", label: t("nav.courses"), icon: BookOpen, current: pathname.startsWith("/levels") },
        { href: "/exam/", label: t("nav.exam"), icon: Award, current: pathname.startsWith("/exam") },
        {
            href: "/plotter/",
            label: t("nav.plotter"),
            icon: LineChart,
            current: pathname.startsWith("/plotter"),
        },
        {
            href: "/cheatsheet/",
            label: t("nav.cheatsheet"),
            icon: NotebookText,
            current: pathname.startsWith("/cheatsheet"),
        },
        {
            href: "/achievements/",
            label: t("nav.achievements"),
            icon: Trophy,
            current: pathname.startsWith("/achievements"),
        },
    ];

    return (
        <MasteryNavbar
            appId={mathApp.id}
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
            account={<AccountButton />}
            trailing={<GithubStarChip language={language} className="hidden 2xl:inline-flex" />}
        />
    );
}
