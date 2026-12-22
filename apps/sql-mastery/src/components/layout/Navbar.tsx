"use client";

import { useOptionalAccount } from "@mastery/account/AuthProvider";
import { AppSwitcher } from "@mastery/app/AppSwitcher";
import { GithubStarChip, RepoStarCount } from "@mastery/app/GithubStarChip";
import { HubButton, HubMenuItem } from "@mastery/app/HubButton";
import { NavTip } from "@mastery/app/NavTip";
import { Menu, MenuItem, MenuSeparator } from "@mastery/ui/menu";
import {
    BookOpen,
    Coins,
    FlaskConical,
    Github,
    GraduationCap,
    Heart,
    Joystick,
    LayoutGrid,
    Menu as MenuIcon,
    School,
    Trophy,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { useI18n } from "~/contexts/LanguageContext";
import { coursePath, findLevel } from "~/content";
import { LANGUAGES } from "~/lib/languages";
import { summary, useHydrated, useProgress } from "~/lib/progress";
import { useCoins } from "~/lib/shopStore";
import { GIT_MASTERY_URL, HUB_URL, REPOSITORY_URL } from "~/lib/site";

import { AccountButton } from "./AccountButton";
import { SupportButton } from "../support/SupportButton";
import { useSponsor } from "../support/SupportRoot";
import { Brand, BrandMark } from "./Brand";

/**
 * A lean version of Git Mastery's bar: the same sticky void strip with a 2px rule, the keycap, the
 * pill-shaped chips. It opens with the way home ("Dev Mastery ›") and the app switcher. Nothing is
 * an unexplained icon: from lg the destinations are icons with a tooltip, labelled once they fit, and
 * below lg they move into one labelled menu, where a phone also finds support and the repository.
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
    const sponsor = useSponsor();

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
        { href: "/arcade/", label: t("arcade.nav"), icon: Joystick, current: pathname.startsWith("/arcade") },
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
    const currentLink = links.find(link => link.current);

    return (
        <header data-mastery-nav className="border-gm-line bg-gm-void sticky top-0 z-(--z-sticky) border-b-2">
            <nav
                className="container mx-auto flex min-h-16 items-center gap-1.5 px-4 sm:gap-2.5"
                aria-label={t("nav.main")}>
                <HubButton language={language} hubUrl={HUB_URL} className="max-sm:hidden" />

                <Brand className="max-sm:hidden" compact />

                {/* The hub and the other Mastery apps, the same chip as in every app's bar. A phone has
                    no room for the chip next to the logo, so there the logo opens the switcher, whose
                    first entry leads to the hub; a small grid badge says it is a menu. */}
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
                    triggerClassName="lg:me-1"
                />

                {/* Below lg: one labelled menu, which names the page you are on where there is room. */}
                <Menu
                    label={t("nav.menu")}
                    align="start"
                    className="lg:hidden"
                    triggerClassName="text-gm-ink-soft hover:bg-gm-night hover:text-gm-ink focus-visible:outline-gm-cyan aria-expanded:bg-gm-deep aria-expanded:text-gm-ink inline-flex h-10 shrink-0 cursor-pointer items-center gap-2 rounded-full px-2.5 text-sm font-semibold transition-colors duration-150 focus-visible:outline-3 focus-visible:outline-offset-2"
                    trigger={
                        <>
                            <MenuIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
                            <span>{t("nav.menu")}</span>
                            {currentLink && (
                                <span className="text-gm-ink-dim hidden font-medium md:inline">
                                    · {currentLink.label}
                                </span>
                            )}
                        </>
                    }>
                    {links.map(({ href, label, icon: Icon, current }) => (
                        <MenuItem key={href} asChild current={current}>
                            <Link href={href}>
                                <Icon className="text-gm-cyan h-4 w-4 shrink-0" aria-hidden="true" />
                                {label}
                            </Link>
                        </MenuItem>
                    ))}
                    <MenuSeparator />
                    {sponsor && (
                        <MenuItem onClick={sponsor.openSponsor}>
                            <Heart className="text-gm-gold h-4 w-4 shrink-0" aria-hidden="true" />
                            {t("support.nav")}
                        </MenuItem>
                    )}
                    <MenuItem asChild>
                        <a href={REPOSITORY_URL} target="_blank" rel="noopener noreferrer">
                            <Github className="text-gm-ink-dim h-4 w-4 shrink-0" aria-hidden="true" />
                            <span className="flex-1">{t("nav.starOnGithub")}</span>
                            <RepoStarCount />
                        </a>
                    </MenuItem>
                    <HubMenuItem language={language} hubUrl={HUB_URL} />
                </Menu>

                {/* From lg: the destinations in the bar, as icons with a tooltip. They take their
                    labels once the room left in the bar holds them all (a container query, so the
                    language, the account's name and the classroom link can never push them out). */}
                <div className="@container hidden min-w-0 flex-1 lg:block">
                    <ul className="flex items-center gap-1">
                        {links.map(({ href, label, icon: Icon, current }) => (
                            <li key={href}>
                                <NavTip label={label} tipClassName="@[42.5rem]:hidden">
                                    <Link
                                        href={href}
                                        aria-current={current ? "page" : undefined}
                                        aria-label={label}
                                        className={`focus-visible:outline-gm-cyan flex h-10 min-w-10 items-center justify-center gap-2 rounded-full px-2 text-sm font-semibold whitespace-nowrap transition-colors duration-150 focus-visible:outline-3 focus-visible:outline-offset-2 @[42.5rem]:px-3 ${
                                            current
                                                ? "bg-gm-deep text-gm-ink"
                                                : "text-gm-ink-dim hover:bg-gm-night hover:text-gm-ink"
                                        }`}>
                                        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                                        <span className="hidden @[42.5rem]:inline" aria-hidden="true">
                                            {label}
                                        </span>
                                    </Link>
                                </NavTip>
                            </li>
                        ))}
                    </ul>
                </div>

                <div className="ms-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
                    {/* XP and coins in one link to the shop. On a phone it drops the pill and stacks
                        the numbers over small labels, so it fits next to the language switch. */}
                    <NavTip label={t("shop.nav")}>
                        <Link
                            href="/shop/"
                            aria-current={pathname.startsWith("/shop") ? "page" : undefined}
                            className="text-gm-gold sm:border-gm-gold-edge sm:bg-gm-night focus-visible:outline-gm-cyan hover:text-gm-ink flex min-h-10 shrink-0 items-center justify-center gap-2 px-1 text-xs font-bold tabular-nums focus-visible:outline-3 focus-visible:outline-offset-2 sm:h-10 sm:rounded-full sm:border-2 sm:px-3">
                            <span
                                className="flex flex-col gap-0.5 text-[10px] leading-none sm:hidden"
                                aria-hidden="true">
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
                    </NavTip>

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

                    <GithubStarChip language={language} className="hidden xl:inline-flex" />
                </div>
            </nav>
        </header>
    );
}
