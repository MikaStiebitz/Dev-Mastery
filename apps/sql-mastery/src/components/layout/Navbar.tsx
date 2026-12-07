"use client";

import { useOptionalAccount } from "@mastery/account/AuthProvider";
import { AppSwitcher } from "@mastery/app/AppSwitcher";
import {
    BookOpen,
    Coins,
    FlaskConical,
    Gamepad2,
    Github,
    GraduationCap,
    LayoutGrid,
    School,
    Star,
    Trophy,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { useI18n } from "~/contexts/LanguageContext";
import { coursePath, findLevel } from "~/content";
import { LANGUAGES } from "~/lib/languages";
import { summary, useHydrated, useProgress } from "~/lib/progress";
import { formatStars, useRepoStars } from "~/lib/repoStars";
import { useCoins } from "~/lib/shopStore";
import { GIT_MASTERY_URL, HUB_URL, REPOSITORY_URL } from "~/lib/site";

import { AccountButton } from "./AccountButton";
import { SupportButton } from "../support/SupportButton";
import { Brand, BrandMark } from "./Brand";

/**
 * A lean version of Git Mastery's bar: the same sticky void strip with a 2px rule, the keycap, the
 * pill-shaped chips. SQL Mastery has four destinations, so there is no drawer: on a phone they
 * shrink to icons and stay where they are.
 */
export function Navbar() {
    const { t, language, setLanguage } = useI18n();
    const pathname = usePathname();
    const progress = useProgress();
    const hydrated = useHydrated();
    const { xp } = summary(progress);
    const { balance: coins } = useCoins();
    const shownXp = hydrated ? xp : 0;
    const shownCoins = hydrated ? coins : 0;
    const repoStars = useRepoStars();

    // On a level page, "Courses" leads back to that level's course; elsewhere to the current one.
    const levelId = /^\/levels\/([^/]+)/.exec(pathname)?.[1];
    const levelCourse = levelId ? findLevel(levelId)?.course : undefined;
    const accountsOn = useOptionalAccount()?.enabled === true;

    const links = [
        // No Home link: the logo leads home, and the bar needs the room for everything else.
        {
            href: levelCourse ? coursePath(levelCourse.id) : "/#course",
            label: t("courses.nav"),
            icon: BookOpen,
            current: pathname.startsWith("/levels"),
        },
        { href: "/learn/", label: t("learn.nav"), icon: GraduationCap, current: pathname.startsWith("/learn") },
        {
            href: "/playground/",
            label: t("nav.playground"),
            icon: FlaskConical,
            current: pathname.startsWith("/playground"),
        },
        // On a phone the arcade is reached from the footer: a fifth icon does not fit there.
        {
            href: "/arcade/",
            label: t("arcade.nav"),
            icon: Gamepad2,
            current: pathname.startsWith("/arcade"),
            hiddenClass: "hidden md:block",
        },
        {
            href: "/achievements/",
            label: t("achievements.nav"),
            icon: Trophy,
            current: pathname.startsWith("/achievements") || pathname.startsWith("/leaderboard"),
        },
        // Classes need an account, so the link exists only in builds that have one.
        ...(accountsOn
            ? [
                  {
                      href: "/classroom/",
                      label: t("classroom.nav"),
                      icon: School,
                      current: pathname.startsWith("/classroom"),
                  },
              ]
            : []),
    ];

    return (
        <header className="border-gm-line bg-gm-void sticky top-0 z-(--z-sticky) border-b-2">
            <nav
                className="container mx-auto flex min-h-16 items-center gap-1.5 px-4 sm:gap-3"
                aria-label={t("nav.main")}>
                <Brand className="max-sm:hidden sm:me-1" compact />

                {/* The hub and the other Mastery apps, the same chip as in every app's bar. A phone has
                    no room for the chip next to the logo, so there the logo opens the switcher, whose
                    "SQL Mastery" entry leads home; a small grid badge says it is a menu. */}
                <AppSwitcher
                    current="sql"
                    language={language}
                    hubUrl={HUB_URL}
                    overrides={{ git: GIT_MASTERY_URL }}
                    className="sm:hidden"
                    trigger={
                        <span className="group relative">
                            <BrandMark />
                            <span className="border-gm-void bg-gm-night text-gm-lime absolute -end-1.5 -bottom-1 flex h-4 w-4 items-center justify-center rounded-full border">
                                <LayoutGrid className="h-2.5 w-2.5" aria-hidden="true" />
                            </span>
                        </span>
                    }
                />
                <AppSwitcher
                    current="sql"
                    language={language}
                    hubUrl={HUB_URL}
                    overrides={{ git: GIT_MASTERY_URL }}
                    className="max-sm:hidden"
                    labelClassName="hidden xl:inline"
                    triggerClassName="sm:me-2"
                />

                {/* With the Class link a phone needs every pixel, so the links lose their padding
                    there; a build without accounts keeps the roomier links it always had. */}
                <ul className={`flex min-w-0 items-center ${accountsOn ? "gap-0 sm:gap-1" : "gap-1"}`}>
                    {links.map(({ href, label, icon: Icon, current, hiddenClass }) => (
                        <li key={href} className={hiddenClass}>
                            <Link
                                href={href}
                                aria-current={current ? "page" : undefined}
                                title={label}
                                className={`focus-visible:outline-gm-cyan flex h-10 items-center gap-2 rounded-full text-sm font-semibold transition-colors duration-150 focus-visible:outline-3 focus-visible:outline-offset-2 ${
                                    accountsOn ? "min-w-7 justify-center px-0 sm:min-w-9 sm:px-2" : "px-3"
                                } ${
                                    current
                                        ? "bg-gm-deep text-gm-ink"
                                        : "text-gm-ink-dim hover:bg-gm-night hover:text-gm-ink"
                                }`}>
                                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                                <span className="sr-only 2xl:not-sr-only">{label}</span>
                            </Link>
                        </li>
                    ))}
                </ul>

                <div className="ms-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
                    {/* XP and coins in one link to the shop. On a phone it drops the pill and stacks
                        the numbers over small labels, so it fits next to the language switch. */}
                    <Link
                        href="/shop/"
                        aria-current={pathname.startsWith("/shop") ? "page" : undefined}
                        title={t("shop.nav")}
                        className="text-gm-gold sm:border-gm-gold-edge sm:bg-gm-night focus-visible:outline-gm-cyan hover:text-gm-ink flex shrink-0 items-center gap-2 px-1 text-xs font-bold tabular-nums focus-visible:outline-3 focus-visible:outline-offset-2 sm:h-10 sm:rounded-full sm:border-2 sm:px-3">
                        <span className="flex flex-col gap-0.5 text-[10px] leading-none sm:hidden" aria-hidden="true">
                            <span className="flex items-center justify-end gap-0.5">
                                <span>{shownXp.toLocaleString(language)}</span>
                                <span className="w-3 text-[8px]">XP</span>
                            </span>
                            <span className="flex items-center justify-end gap-0.5">
                                <span>{shownCoins.toLocaleString(language)}</span>
                                <Coins className="h-3 w-3" />
                            </span>
                        </span>
                        <span className="hidden items-center gap-2 sm:flex" aria-hidden="true">
                            <span>{t("nav.xp", { xp: shownXp })}</span>
                            <span className="bg-gm-line h-4 w-px" />
                            <Coins className="h-4 w-4" />
                            <span>{shownCoins.toLocaleString(language)}</span>
                        </span>
                        <span className="sr-only" aria-live="polite">
                            {t("shop.nav.readout", { xp: shownXp, coins: shownCoins })}
                        </span>
                    </Link>

                    <div
                        role="group"
                        aria-label={t("nav.language")}
                        className="gm-inset flex items-center gap-0.5 rounded-full p-0.5">
                        {LANGUAGES.map(option => (
                            <button
                                key={option.code}
                                type="button"
                                lang={option.code}
                                aria-pressed={language === option.code}
                                title={option.nativeName}
                                onClick={() => setLanguage(option.code)}
                                className={`focus-visible:outline-gm-cyan h-8 min-w-8 cursor-pointer rounded-full px-2 text-xs font-bold uppercase transition-colors duration-150 focus-visible:outline-3 focus-visible:outline-offset-2 sm:min-w-9 ${
                                    language === option.code
                                        ? "bg-gm-grape text-gm-ink"
                                        : "text-gm-ink-dim hover:text-gm-ink"
                                }`}>
                                {option.code}
                            </button>
                        ))}
                    </div>

                    <SupportButton />

                    <AccountButton />

                    <a
                        href={REPOSITORY_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={t("nav.starOnGithub")}
                        title={t("nav.starOnGithub")}
                        className="group border-gm-line bg-gm-night text-gm-ink hover:border-gm-grape-hi focus-visible:outline-gm-cyan hidden h-10 shrink-0 items-center gap-2 rounded-full border-2 px-3 transition-colors duration-150 focus-visible:outline-3 focus-visible:outline-offset-2 2xl:flex">
                        <Github
                            className="text-gm-ink-soft group-hover:text-gm-ink h-4 w-4 transition-colors duration-150"
                            aria-hidden="true"
                        />
                        <span className="flex items-center gap-1 text-xs font-bold tabular-nums">
                            {formatStars(repoStars)}
                            <Star className="fill-gm-gold text-gm-gold h-3.5 w-3.5" aria-hidden="true" />
                        </span>
                    </a>
                </div>
            </nav>
        </header>
    );
}
