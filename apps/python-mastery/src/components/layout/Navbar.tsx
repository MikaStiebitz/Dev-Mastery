"use client";

import { MasteryNavbar, type NavDestination } from "@mastery/app/MasteryNavbar";
import { BookOpen, FlaskConical, GraduationCap, NotebookText, Trophy } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { pythonApp } from "~/app.config";
import { useI18n } from "~/contexts/LanguageContext";
import { LANGUAGES } from "~/lib/languages";
import { summarize, useHydrated, useProgress } from "~/lib/progress";
import { GIT_MASTERY_URL, HUB_URL } from "~/lib/site";

import { AccountButton } from "./AccountButton";
import { Brand, BrandMark } from "./Brand";

/**
 * The same sticky void strip as the other Mastery apps, from the shared bar: keycap, app switcher,
 * the destinations, XP, language and account. It never wraps: destinations move into "More" as it
 * narrows, and into one "Menu" on a phone.
 */
export function Navbar() {
    const { t, language, setLanguage } = useI18n();
    const pathname = usePathname();
    const progress = useProgress();
    const hydrated = useHydrated();
    const xp = hydrated ? summarize(pythonApp, progress).xp : 0;

    const destinations: NavDestination[] = [
        // No Home link: the logo leads home.
        { href: "/#courses", label: t("nav.courses"), icon: BookOpen, current: pathname.startsWith("/levels") },
        { href: "/exam/", label: t("nav.exam"), icon: GraduationCap, current: pathname.startsWith("/exam") },
        {
            href: "/playground/",
            label: t("nav.playground"),
            icon: FlaskConical,
            current: pathname.startsWith("/playground"),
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
            appId="python"
            language={language}
            hubUrl={HUB_URL}
            overrides={{ git: GIT_MASTERY_URL }}
            label={t("nav.main")}
            brand={<Brand compact />}
            brandMark={<BrandMark />}
            destinations={destinations}
            link={Link}
            xp={{ text: t("nav.xp", { xp }), title: t("nav.xpHint") }}
            languages={LANGUAGES}
            languageLabel={t("nav.language")}
            onLanguageChange={code => setLanguage(code as typeof language)}
            account={<AccountButton />}
        />
    );
}
