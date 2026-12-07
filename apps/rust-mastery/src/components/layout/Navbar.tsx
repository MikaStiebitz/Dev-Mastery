"use client";

import { AppSwitcher } from "@mastery/app/AppSwitcher";
import { Award, BookOpen, Github, LayoutGrid, Trophy } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { rustApp } from "~/app.config";
import { useI18n } from "~/contexts/LanguageContext";
import { LANGUAGES } from "~/lib/languages";
import { useHydrated, useProgress, xpOf } from "~/lib/progress";
import { HUB_URL, REPOSITORY_URL } from "~/lib/site";

import { AccountButton } from "./AccountButton";
import { Brand, BrandMark } from "./Brand";

/** The family's bar: logo, the app switcher, a few labelled destinations, XP, language and account. */
export function Navbar() {
    const { t, language, setLanguage } = useI18n();
    const pathname = usePathname();
    const progress = useProgress();
    const hydrated = useHydrated();
    const xp = hydrated ? xpOf(progress) : 0;

    const links = [
        { href: "/#courses", label: t("nav.courses"), icon: BookOpen, current: pathname.startsWith("/levels") },
        { href: "/exam/", label: t("nav.exam"), icon: Award, current: pathname.startsWith("/exam") },
        {
            href: "/achievements/",
            label: t("nav.achievements"),
            icon: Trophy,
            current: pathname.startsWith("/achievements"),
        },
    ];

    return (
        <header className="border-gm-line bg-gm-void sticky top-0 z-(--z-sticky) border-b-2">
            <nav
                className="container mx-auto flex min-h-16 items-center gap-1.5 px-4 sm:gap-3"
                aria-label={t("nav.main")}>
                <Brand className="max-sm:hidden sm:me-1" compact />

                {/* On a phone the logo opens the switcher; a small grid badge says it is a menu. */}
                <AppSwitcher
                    current={rustApp.id}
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
                <AppSwitcher
                    current={rustApp.id}
                    language={language}
                    hubUrl={HUB_URL}
                    className="max-sm:hidden"
                    labelClassName="hidden xl:inline"
                    triggerClassName="sm:me-2"
                />

                <ul className="flex min-w-0 items-center gap-0 sm:gap-1">
                    {links.map(({ href, label, icon: Icon, current }) => (
                        <li key={href}>
                            <Link
                                href={href}
                                aria-current={current ? "page" : undefined}
                                title={label}
                                className={`focus-visible:outline-gm-cyan flex h-10 min-w-9 items-center justify-center gap-2 rounded-full px-2 text-sm font-semibold transition-colors duration-150 focus-visible:outline-3 focus-visible:outline-offset-2 lg:px-3 ${
                                    current
                                        ? "bg-gm-deep text-gm-ink"
                                        : "text-gm-ink-dim hover:bg-gm-night hover:text-gm-ink"
                                }`}>
                                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                                <span className="sr-only lg:not-sr-only">{label}</span>
                            </Link>
                        </li>
                    ))}
                </ul>

                <div className="ms-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
                    <span
                        title={t("nav.xp", { xp })}
                        className="text-gm-gold sm:border-gm-gold-edge sm:bg-gm-night px-1 text-xs font-bold tabular-nums sm:flex sm:h-10 sm:items-center sm:rounded-full sm:border-2 sm:px-3">
                        {t("nav.xp", { xp: xp.toLocaleString(language) })}
                    </span>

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

                    <AccountButton />

                    <a
                        href={REPOSITORY_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={t("nav.source")}
                        title={t("nav.source")}
                        className="border-gm-line bg-gm-night text-gm-ink-soft hover:border-gm-grape-hi hover:text-gm-ink focus-visible:outline-gm-cyan hidden h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 transition-colors duration-150 focus-visible:outline-3 focus-visible:outline-offset-2 2xl:flex">
                        <Github className="h-4 w-4" aria-hidden="true" />
                    </a>
                </div>
            </nav>
        </header>
    );
}
