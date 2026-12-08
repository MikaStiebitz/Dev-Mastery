"use client";

import { MasteryNavbar, type NavDestination } from "@mastery/app/MasteryNavbar";
import { summarize } from "@mastery/app/progress";
import { BookOpen, FlaskConical, ScrollText, Trophy } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { useI18n } from "~/contexts/LanguageContext";
import { LANGUAGES } from "~/lib/languages";
import { terminalApp, useHydrated, useProgress } from "~/lib/progress";
import { HUB_URL } from "~/lib/site";

import { AccountButton } from "./AccountButton";
import { Brand, BrandMark } from "./Brand";

/**
 * One bar for every page, from the family's shared bar: the logo, an "Apps" chip that leads back to
 * the hub and to the other apps, and the labelled destinations. It never wraps: destinations move
 * into "More" as it narrows, and into one labelled "Menu" on a phone.
 */
export function Navbar() {
    const { t, language, setLanguage } = useI18n();
    const pathname = usePathname();
    const progress = useProgress();
    const hydrated = useHydrated();
    const { xp } = summarize(terminalApp, progress);
    const shownXp = hydrated ? xp : 0;

    const destinations: NavDestination[] = [
        {
            href: "/#courses",
            label: t("nav.courses"),
            icon: BookOpen,
            current: pathname.startsWith("/levels") || pathname.startsWith("/exam"),
        },
        {
            href: "/playground/",
            label: t("nav.playground"),
            icon: FlaskConical,
            current: pathname.startsWith("/playground"),
        },
        {
            href: "/cheatsheet/",
            label: t("nav.cheatsheet"),
            icon: ScrollText,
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
            appId="terminal"
            language={language}
            hubUrl={HUB_URL}
            label={t("nav.main")}
            brand={<Brand compact />}
            brandMark={<BrandMark />}
            destinations={destinations}
            link={Link}
            xp={{ text: t("nav.xp", { xp: shownXp }), title: t("nav.xp", { xp: shownXp }) }}
            languages={LANGUAGES}
            languageLabel={t("nav.language")}
            onLanguageChange={code => setLanguage(code as typeof language)}
            account={<AccountButton />}
            moreLabel={t("nav.more")}
        />
    );
}
