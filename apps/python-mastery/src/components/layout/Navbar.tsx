"use client";

import { useOptionalAccount } from "@mastery/account/AuthProvider";
import { AppSwitcher } from "@mastery/app/AppSwitcher";
import { HubButton } from "@mastery/app/HubButton";
import { BookOpen, FlaskConical, GraduationCap, LayoutGrid, Trophy } from "lucide-react";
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
 * The same sticky void strip as the other Mastery apps: keycap, app switcher, a few labelled
 * destinations that shrink to icons on a phone, XP, language and account.
 */
export function Navbar() {
    const { t, language, setLanguage } = useI18n();
    const pathname = usePathname();
    const progress = useProgress();
    const hydrated = useHydrated();
    const xp = hydrated ? summarize(pythonApp, progress).xp : 0;
    useOptionalAccount();

    const links = [
        // No Home link: the logo leads home.
        {
            href: "/#courses",
            label: t("nav.courses"),
            icon: BookOpen,
            current: pathname.startsWith("/levels"),
        },
        { href: "/exam/", label: t("nav.exam"), icon: GraduationCap, current: pathname.startsWith("/exam") },
        {
            href: "/playground/",
            label: t("nav.playground"),
            icon: FlaskConical,
            current: pathname.startsWith("/playground"),
        },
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
                <HubButton language={language} hubUrl={HUB_URL} className="max-sm:hidden" />
                <Brand className="max-sm:hidden sm:me-1" compact />

                {/* A phone has no room for the chip next to the logo, so there the logo opens the
                    switcher, whose "Python Mastery" entry leads home. */}
                <AppSwitcher
                    current="python"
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
                    current="python"
                    language={language}
                    hubUrl={HUB_URL}
                    overrides={{ git: GIT_MASTERY_URL }}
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
                        className="text-gm-gold sm:border-gm-gold-edge sm:bg-gm-night flex shrink-0 items-center gap-1 px-1 text-xs font-bold tabular-nums sm:h-10 sm:rounded-full sm:border-2 sm:px-3"
                        title={t("nav.xpHint")}>
                        <span aria-hidden="true">{t("nav.xp", { xp })}</span>
                        <span className="sr-only" aria-live="polite">
                            {t("nav.xpReadout", { xp })}
                        </span>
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
                </div>
            </nav>
        </header>
    );
}
