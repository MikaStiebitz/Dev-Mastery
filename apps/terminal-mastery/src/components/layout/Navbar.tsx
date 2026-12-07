"use client";

import { useOptionalAccount } from "@mastery/account/AuthProvider";
import { AppSwitcher } from "@mastery/app/AppSwitcher";
import { HubButton } from "@mastery/app/HubButton";
import { summarize } from "@mastery/app/progress";
import { Menu, MenuItem, MenuLabel, MenuSeparator } from "@mastery/ui/menu";
import { BookOpen, FlaskConical, LayoutGrid, Menu as MenuIcon, ScrollText, Trophy } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { useI18n } from "~/contexts/LanguageContext";
import { LANGUAGES } from "~/lib/languages";
import { terminalApp, useHydrated, useProgress } from "~/lib/progress";
import { HUB_URL } from "~/lib/site";

import { AccountButton } from "./AccountButton";
import { Brand, BrandMark } from "./Brand";

/**
 * One bar for every page: the logo, an "Apps" chip that leads back to the hub and to the other
 * apps, and four labelled destinations. Nothing is an unlabelled icon: on a phone the destinations
 * move into one labelled menu instead of shrinking to symbols.
 */
export function Navbar() {
    const { t, language, setLanguage } = useI18n();
    const pathname = usePathname();
    const progress = useProgress();
    const hydrated = useHydrated();
    const { xp } = summarize(terminalApp, progress);
    const accountsOn = useOptionalAccount()?.enabled === true;
    void accountsOn;

    const links = [
        { href: "/#courses", label: t("nav.courses"), icon: BookOpen, current: pathname.startsWith("/levels") || pathname.startsWith("/exam") },
        { href: "/playground/", label: t("nav.playground"), icon: FlaskConical, current: pathname.startsWith("/playground") },
        { href: "/cheatsheet/", label: t("nav.cheatsheet"), icon: ScrollText, current: pathname.startsWith("/cheatsheet") },
        { href: "/achievements/", label: t("nav.achievements"), icon: Trophy, current: pathname.startsWith("/achievements") },
    ];

    return (
        <header className="border-gm-line bg-gm-void sticky top-0 z-(--z-sticky) border-b-2">
            <nav className="container mx-auto flex min-h-16 items-center gap-2 px-4 sm:gap-3" aria-label={t("nav.main")}>
                <HubButton language={language} hubUrl={HUB_URL} className="max-sm:hidden" />
                <Brand className="max-sm:hidden sm:me-1" compact />

                {/* A phone has no room for the logo and the chip: there the logo opens the switcher. */}
                <AppSwitcher
                    current="terminal"
                    language={language}
                    hubUrl={HUB_URL}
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
                <AppSwitcher current="terminal" language={language} hubUrl={HUB_URL} className="max-sm:hidden" triggerClassName="sm:me-2" />

                <ul className="hidden min-w-0 items-center gap-1 lg:flex">
                    {links.map(({ href, label, icon: Icon, current }) => (
                        <li key={href}>
                            <Link
                                href={href}
                                aria-current={current ? "page" : undefined}
                                className={`focus-visible:outline-gm-cyan flex h-10 items-center gap-2 rounded-full px-3 whitespace-nowrap text-sm font-semibold transition-colors duration-150 focus-visible:outline-3 focus-visible:outline-offset-2 ${
                                    current ? "bg-gm-deep text-gm-ink" : "text-gm-ink-dim hover:bg-gm-night hover:text-gm-ink"
                                }`}>
                                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                                {label}
                            </Link>
                        </li>
                    ))}
                </ul>

                <div className="ms-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
                    <span
                        className="text-gm-gold border-gm-gold-edge bg-gm-night hidden h-10 items-center rounded-full border-2 px-3 text-xs font-bold tabular-nums sm:flex"
                        title={t("nav.xp", { xp: hydrated ? xp : 0 })}>
                        {t("nav.xp", { xp: hydrated ? xp : 0 })}
                    </span>

                    <div role="group" aria-label={t("nav.language")} className="gm-inset flex items-center gap-0.5 rounded-full p-0.5">
                        {LANGUAGES.map(option => (
                            <button
                                key={option.code}
                                type="button"
                                lang={option.code}
                                aria-pressed={language === option.code}
                                title={option.nativeName}
                                onClick={() => setLanguage(option.code)}
                                className={`focus-visible:outline-gm-cyan h-8 min-w-8 cursor-pointer rounded-full px-2 text-xs font-bold uppercase transition-colors duration-150 focus-visible:outline-3 focus-visible:outline-offset-2 ${
                                    language === option.code ? "bg-gm-grape text-gm-ink" : "text-gm-ink-dim hover:text-gm-ink"
                                }`}>
                                {option.code}
                            </button>
                        ))}
                    </div>

                    <AccountButton />

                    <Menu
                        label={t("nav.more")}
                        title={t("nav.more")}
                        className="lg:hidden"
                        triggerClassName="border-gm-line bg-gm-night text-gm-ink-soft hover:border-gm-grape-hi hover:text-gm-ink focus-visible:outline-gm-cyan inline-flex h-10 shrink-0 cursor-pointer items-center gap-2 rounded-full border-2 px-3 text-xs font-bold focus-visible:outline-3 focus-visible:outline-offset-2"
                        trigger={
                            <>
                                <MenuIcon className="h-4 w-4" aria-hidden="true" />
                                <span>{t("nav.more")}</span>
                            </>
                        }>
                        <MenuLabel>Terminal Mastery</MenuLabel>
                        {links.map(({ href, label, icon: Icon, current }) => (
                            <MenuItem key={href} asChild current={current}>
                                <Link href={href}>
                                    <Icon className="text-gm-cyan h-4 w-4 shrink-0" aria-hidden="true" />
                                    {label}
                                </Link>
                            </MenuItem>
                        ))}
                        <MenuSeparator />
                    </Menu>
                </div>
            </nav>
        </header>
    );
}
