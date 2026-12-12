"use client";

import { MasteryNavbar, type NavDestination } from "@mastery/app/MasteryNavbar";
import { useAppProgress } from "@mastery/app/store";
import { summarize } from "@mastery/app/progress";
import { Component, FlaskConical, GraduationCap, Lightbulb, NotebookText, ScrollText, Swords, Trophy } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { frontendApp } from "~/app.config";
import { useI18n } from "~/contexts/LanguageContext";
import { LANGUAGES } from "~/lib/languages";
import { progressStore, useHydrated } from "~/lib/progress";
import { HUB_URL } from "~/lib/site";

import { AccountButton } from "./AccountButton";
import { Brand, BrandMark } from "./Brand";

/**
 * The bar: the logo, the app switcher (which holds the way back to the hub) and the destinations,
 * all in the family's shared, measured bar. Destinations are listed by priority; the bar moves the
 * last ones into "More" as it narrows and into one "Menu" on a phone.
 */
export function Navbar() {
    const { t, language, setLanguage } = useI18n();
    const pathname = usePathname() ?? "/";
    const progress = useAppProgress(progressStore);
    const hydrated = useHydrated();
    const xp = hydrated ? summarize(frontendApp, progress).xp : 0;

    const on = (prefix: string) => pathname.startsWith(prefix);
    const destinations: NavDestination[] = [
        {
            href: "/",
            label: t("nav.courses"),
            hint: t("nav.courses.hint"),
            group: t("nav.learn"),
            icon: GraduationCap,
            current: pathname === "/" || on("/levels") || on("/course") || on("/exam"),
        },
        {
            href: "/battles/",
            label: t("nav.battles"),
            hint: t("nav.battles.hint"),
            group: t("nav.learn"),
            icon: Swords,
            current: on("/battles"),
        },
        {
            href: "/playground/",
            label: t("nav.playground"),
            hint: t("nav.playground.hint"),
            group: t("nav.craft"),
            icon: FlaskConical,
            current: on("/playground"),
        },
        {
            href: "/components/",
            label: t("nav.components"),
            hint: t("nav.components.hint"),
            group: t("nav.craft"),
            icon: Component,
            current: on("/components"),
        },
        {
            href: "/inspiration/",
            label: t("nav.inspiration"),
            hint: t("nav.inspiration.hint"),
            group: t("nav.explore"),
            icon: Lightbulb,
            current: on("/inspiration"),
        },
        {
            href: "/rules/",
            label: t("nav.rules"),
            hint: t("nav.rules.hint"),
            group: t("nav.explore"),
            icon: ScrollText,
            current: on("/rules"),
        },
        {
            href: "/cheatsheet/",
            label: t("nav.cheatsheet"),
            hint: t("nav.cheatsheet.hint"),
            group: t("nav.explore"),
            icon: NotebookText,
            current: on("/cheatsheet"),
        },
        {
            href: "/achievements/",
            label: t("nav.achievements"),
            hint: t("nav.achievements.hint"),
            group: t("nav.explore"),
            icon: Trophy,
            current: on("/achievements"),
        },
    ];

    return (
        <MasteryNavbar
            appId="frontend"
            language={language}
            hubUrl={HUB_URL}
            label={t("nav.main")}
            brand={<Brand compact />}
            brandMark={<BrandMark />}
            destinations={destinations}
            maxInline={4}
            link={Link}
            xp={{ text: t("nav.xp", { xp }), title: t("nav.xp.title"), href: "/achievements/" }}
            languages={LANGUAGES}
            languageLabel={t("nav.language")}
            onLanguageChange={code => setLanguage(code as typeof language)}
            account={<AccountButton />}
            moreLabel={t("nav.more")}
            menuLabel={t("nav.menu")}
        />
    );
}
