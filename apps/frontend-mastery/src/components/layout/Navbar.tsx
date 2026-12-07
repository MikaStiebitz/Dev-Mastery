"use client";

import { AppSwitcher } from "@mastery/app/AppSwitcher";
import { HubButton } from "@mastery/app/HubButton";
import { useAppProgress } from "@mastery/app/store";
import { summarize } from "@mastery/app/progress";
import { Menu, MenuItem, MenuLabel, MenuSeparator } from "@mastery/ui/menu";
import {
    ChevronDown,
    Component,
    FlaskConical,
    GraduationCap,
    LayoutGrid,
    Lightbulb,
    Menu as MenuIcon,
    ScrollText,
    Swords,
    Trophy,
    type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { frontendApp } from "~/app.config";
import { useI18n } from "~/contexts/LanguageContext";
import { LANGUAGES } from "~/lib/languages";
import { progressStore, useHydrated } from "~/lib/progress";
import { HUB_URL } from "~/lib/site";

import { AccountButton } from "./AccountButton";
import { Brand, BrandMark } from "./Brand";

interface Destination {
    href: string;
    label: string;
    hint: string;
    icon: LucideIcon;
    current: boolean;
}

/**
 * The bar: the logo, the app switcher (which holds the way back to the hub), and a few destinations
 * that are always written out. On a phone the destinations live in one labelled "Menu", never in a
 * row of bare icons.
 */
export function Navbar() {
    const { t, language, setLanguage } = useI18n();
    const pathname = usePathname() ?? "/";
    const progress = useAppProgress(progressStore);
    const hydrated = useHydrated();
    const xp = hydrated ? summarize(frontendApp, progress).xp : 0;

    const on = (prefix: string) => pathname.startsWith(prefix);
    const primary: Destination[] = [
        {
            href: "/",
            label: t("nav.courses"),
            hint: t("nav.courses.hint"),
            icon: GraduationCap,
            current: pathname === "/" || on("/levels") || on("/course") || on("/exam"),
        },
        {
            href: "/battles/",
            label: t("nav.battles"),
            hint: t("nav.battles.hint"),
            icon: Swords,
            current: on("/battles"),
        },
        {
            href: "/playground/",
            label: t("nav.playground"),
            hint: t("nav.playground.hint"),
            icon: FlaskConical,
            current: on("/playground"),
        },
        {
            href: "/components/",
            label: t("nav.components"),
            hint: t("nav.components.hint"),
            icon: Component,
            current: on("/components"),
        },
    ];
    const more: Destination[] = [
        {
            href: "/inspiration/",
            label: t("nav.inspiration"),
            hint: t("nav.inspiration.hint"),
            icon: Lightbulb,
            current: on("/inspiration"),
        },
        { href: "/rules/", label: t("nav.rules"), hint: t("nav.rules.hint"), icon: ScrollText, current: on("/rules") },
        {
            href: "/achievements/",
            label: t("nav.achievements"),
            hint: t("nav.achievements.hint"),
            icon: Trophy,
            current: on("/achievements"),
        },
    ];
    const moreActive = more.some(item => item.current);

    return (
        <header className="border-gm-line bg-gm-void sticky top-0 z-(--z-sticky) border-b-2">
            <nav
                className="container mx-auto flex min-h-16 items-center gap-2 px-4 sm:gap-3"
                aria-label={t("nav.main")}>
                <HubButton language={language} hubUrl={HUB_URL} className="max-sm:hidden" />
                <Brand className="max-sm:hidden sm:me-1" compact />

                {/* The hub and the other apps. A phone has no room for the chip next to the logo, so there
                    the logo itself opens the switcher; the grid badge says it is a menu. */}
                <AppSwitcher
                    current="frontend"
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
                    current="frontend"
                    language={language}
                    hubUrl={HUB_URL}
                    className="max-sm:hidden"
                    labelClassName="hidden xl:inline"
                    triggerClassName="sm:me-2"
                />

                <ul className="hidden items-center gap-1 lg:flex">
                    {primary.map(({ href, label, icon: Icon, current }) => (
                        <li key={href}>
                            <Link
                                href={href}
                                aria-current={current ? "page" : undefined}
                                className={`focus-visible:outline-gm-cyan flex h-10 items-center gap-2 rounded-full px-3 text-sm font-semibold transition-colors duration-150 focus-visible:outline-3 focus-visible:outline-offset-2 ${
                                    current
                                        ? "bg-gm-deep text-gm-ink"
                                        : "text-gm-ink-soft hover:bg-gm-night hover:text-gm-ink"
                                }`}>
                                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                                {label}
                            </Link>
                        </li>
                    ))}
                    <li>
                        <Menu
                            align="start"
                            triggerClassName={`focus-visible:outline-gm-cyan flex h-10 cursor-pointer items-center gap-2 rounded-full px-3 text-sm font-semibold transition-colors duration-150 focus-visible:outline-3 focus-visible:outline-offset-2 ${
                                moreActive
                                    ? "bg-gm-deep text-gm-ink"
                                    : "text-gm-ink-soft hover:bg-gm-night hover:text-gm-ink"
                            }`}
                            trigger={
                                <>
                                    {t("nav.more")}
                                    <ChevronDown className="h-4 w-4" aria-hidden="true" />
                                </>
                            }>
                            {more.map(item => (
                                <DestinationItem key={item.href} item={item} />
                            ))}
                        </Menu>
                    </li>
                </ul>

                <div className="ms-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
                    <Link
                        href="/achievements/"
                        title={t("nav.xp.title")}
                        className="text-gm-gold sm:border-gm-gold-edge sm:bg-gm-night focus-visible:outline-gm-cyan hover:text-gm-ink hidden h-10 shrink-0 items-center gap-1.5 px-1 text-xs font-bold tabular-nums focus-visible:outline-3 focus-visible:outline-offset-2 sm:flex sm:rounded-full sm:border-2 sm:px-3">
                        {t("nav.xp", { xp })}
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

                    <AccountButton />

                    {/* Below lg every destination is in this one menu, each with its name written out. */}
                    <Menu
                        className="lg:hidden"
                        align="end"
                        triggerClassName="border-gm-line bg-gm-night text-gm-ink hover:border-gm-grape-hi focus-visible:outline-gm-cyan flex h-10 cursor-pointer items-center gap-2 rounded-full border-2 px-3 text-sm font-semibold transition-colors duration-150 focus-visible:outline-3 focus-visible:outline-offset-2"
                        trigger={
                            <>
                                <MenuIcon className="h-4 w-4" aria-hidden="true" />
                                {t("nav.menu")}
                            </>
                        }>
                        <MenuLabel>{t("nav.learn")}</MenuLabel>
                        {primary.slice(0, 2).map(item => (
                            <DestinationItem key={item.href} item={item} />
                        ))}
                        <MenuSeparator />
                        <MenuLabel>{t("nav.craft")}</MenuLabel>
                        {primary.slice(2).map(item => (
                            <DestinationItem key={item.href} item={item} />
                        ))}
                        <MenuSeparator />
                        <MenuLabel>{t("nav.explore")}</MenuLabel>
                        {more.map(item => (
                            <DestinationItem key={item.href} item={item} />
                        ))}
                    </Menu>
                </div>
            </nav>
        </header>
    );
}

function DestinationItem({ item }: { item: Destination }) {
    const Icon = item.icon;
    return (
        <MenuItem asChild current={item.current}>
            <Link href={item.href}>
                <span className="border-gm-line bg-gm-deep text-gm-cyan flex h-9 w-9 shrink-0 items-center justify-center rounded-[0.65rem] border-2">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="flex min-w-0 flex-col">
                    <span className="text-gm-ink">{item.label}</span>
                    <span className="text-gm-ink-dim text-xs font-medium">{item.hint}</span>
                </span>
            </Link>
        </MenuItem>
    );
}
