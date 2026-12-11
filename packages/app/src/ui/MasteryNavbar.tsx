"use client";

import { Menu, MenuItem, MenuLabel, MenuSeparator } from "@mastery/ui/menu";
import { ChevronDown, LayoutGrid, Menu as MenuIcon } from "lucide-react";
import { Fragment, useEffect, useLayoutEffect, useRef, useState, type ComponentType, type ReactNode } from "react";

import { computeFit } from "../navFit";
import { createAppTranslator } from "../strings";
import { AppSwitcher, type AppSwitcherProps } from "./AppSwitcher";
import { HubButton } from "./HubButton";

export interface NavDestination {
    href: string;
    label: string;
    icon: ComponentType<{ className?: string }>;
    /** The page you are on. */
    current?: boolean;
    /** One line under the name in the menus. */
    hint?: string;
    /** A heading above this entry and the ones after it in the phone menu. */
    group?: string;
}

export interface NavLanguage {
    code: string;
    nativeName: string;
}

type LinkLike = ComponentType<{
    href: string;
    className?: string;
    title?: string;
    "aria-current"?: "page";
    children?: ReactNode;
}>;

export interface MasteryNavbarProps {
    /** The app this bar belongs to, by registry id. */
    appId: string;
    language: string;
    hubUrl?: string | null;
    overrides?: AppSwitcherProps["overrides"];
    /** The accessible name of the landmark. */
    label: string;
    /** The logo with the app's name, shown from `sm` up. */
    brand: ReactNode;
    /** The logo alone; on a phone it is the button that opens the app switcher. */
    brandMark: ReactNode;
    /** In priority order: the bar gives up the last one first. */
    destinations: readonly NavDestination[];
    /** At most this many stay in the bar however wide it is; the rest live in "More". */
    maxInline?: number;
    /** The router's link (`next/link`); a plain anchor by default. */
    link?: LinkLike;
    /** The experience points chip. */
    xp?: { text: string; title?: string; href?: string };
    languages: readonly NavLanguage[];
    languageLabel: string;
    onLanguageChange: (code: string) => void;
    /** The account button, or nothing. */
    account?: ReactNode;
    /** After the account button, e.g. a link to the source. It decides its own breakpoint. */
    trailing?: ReactNode;
    /** A "skip to content" link, the first thing a keyboard reaches. */
    skipLink?: ReactNode;
    /** Override the framework's "More" and "Menu" wording. */
    moreLabel?: string;
    menuLabel?: string;
}

const PlainLink: LinkLike = ({ children, ...props }) => <a {...props}>{children}</a>;

/** The space between two neighbours in the bar: `gap-1`. */
const GAP = 4;

const ITEM =
    "focus-visible:outline-gm-cyan flex h-10 shrink-0 items-center gap-2 rounded-full px-3 text-sm font-semibold whitespace-nowrap transition-colors duration-150 focus-visible:outline-3 focus-visible:outline-offset-2";
const ITEM_IDLE = "text-gm-ink-soft hover:bg-gm-night hover:text-gm-ink";
const ITEM_CURRENT = "bg-gm-deep text-gm-ink";
const MORE_TRIGGER = `${ITEM} cursor-pointer`;
const BURGER_TRIGGER =
    "border-gm-line bg-gm-night text-gm-ink hover:border-gm-grape-hi focus-visible:outline-gm-cyan flex h-10 shrink-0 cursor-pointer items-center gap-2 rounded-full border-2 px-3 text-sm font-semibold whitespace-nowrap transition-colors duration-150 focus-visible:outline-3 focus-visible:outline-offset-2";

const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * The bar every Mastery app shares: the logo, the app switcher (which holds the way back to the hub),
 * the app's own destinations, XP, language and the account.
 *
 * It never wraps and never clips. The destinations sit in the room between the switcher and the
 * right-hand controls, and that room is measured: when it runs short the last destination moves
 * into "More", then the next, until none is left and a single "Menu" button holds them all. A phone
 * always gets that "Menu" button. Names are measured, not guessed, so a longer German label simply
 * collapses one step earlier.
 */
export function MasteryNavbar({
    appId,
    language,
    hubUrl,
    overrides,
    label,
    brand,
    brandMark,
    destinations,
    maxInline,
    link: Link = PlainLink,
    xp,
    languages,
    languageLabel,
    onLanguageChange,
    account,
    trailing,
    skipLink,
    moreLabel,
    menuLabel,
}: MasteryNavbarProps) {
    const t = createAppTranslator(language);
    const more = moreLabel ?? t("nav.more");
    const menu = menuLabel ?? t("nav.menu");

    // null until the bar has measured itself: the server cannot know the width.
    const [fit, setFit] = useState<number | null>(null);

    return (
        <header data-mastery-nav className="border-gm-line bg-gm-void sticky top-0 z-(--z-sticky) border-b-2">
            {skipLink}
            <nav className="container mx-auto flex min-h-16 items-center gap-2 px-4 sm:gap-3" aria-label={label}>
                <HubButton language={language} hubUrl={hubUrl} className="max-sm:hidden" />
                <div className="flex shrink-0 max-sm:hidden sm:me-1">{brand}</div>

                {/* A phone has no room for the logo and the chip: there the logo itself opens the
                    switcher, and the grid badge says it is a menu. */}
                <AppSwitcher
                    current={appId}
                    language={language}
                    hubUrl={hubUrl}
                    overrides={overrides}
                    className="sm:hidden"
                    trigger={
                        <span className="group relative">
                            {brandMark}
                            <span className="border-gm-void bg-gm-night text-gm-lime absolute -end-1.5 -bottom-1 flex h-4 w-4 items-center justify-center rounded-full border">
                                <LayoutGrid className="h-2.5 w-2.5" aria-hidden="true" />
                            </span>
                        </span>
                    }
                />
                <AppSwitcher
                    current={appId}
                    language={language}
                    hubUrl={hubUrl}
                    overrides={overrides}
                    className="max-sm:hidden"
                    labelClassName="hidden xl:inline"
                    triggerClassName="sm:me-2"
                />

                <OverflowNav
                    destinations={destinations}
                    maxInline={maxInline}
                    moreLabel={more}
                    link={Link}
                    onFitChange={setFit}
                />

                <div className="ms-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
                    {xp && <XpChip {...xp} link={Link} />}

                    <div
                        role="group"
                        aria-label={languageLabel}
                        className="gm-inset flex items-center gap-0.5 rounded-full p-0.5">
                        {languages.map(option => (
                            <button
                                key={option.code}
                                type="button"
                                lang={option.code}
                                aria-pressed={language === option.code}
                                title={option.nativeName}
                                onClick={() => onLanguageChange(option.code)}
                                // The pseudo-element gives the 32px key the bar's full 40px to tap.
                                className={`focus-visible:outline-gm-cyan relative h-8 min-w-8 cursor-pointer rounded-full px-2 text-xs font-bold uppercase transition-colors duration-150 after:absolute after:inset-x-0 after:-inset-y-1 focus-visible:outline-3 focus-visible:outline-offset-2 sm:min-w-9 ${
                                    language === option.code
                                        ? "bg-gm-grape text-gm-ink"
                                        : "text-gm-ink-dim hover:text-gm-ink"
                                }`}>
                                {option.code}
                            </button>
                        ))}
                    </div>

                    {account}
                    {trailing}

                    <DestinationsMenu
                        destinations={destinations}
                        label={menu}
                        link={Link}
                        className={fit === 0 ? undefined : "md:hidden"}
                    />
                </div>
            </nav>
        </header>
    );
}

function XpChip({ text, title, href, link: Link }: { text: string; title?: string; href?: string; link: LinkLike }) {
    const className =
        "text-gm-gold sm:border-gm-gold-edge sm:bg-gm-night focus-visible:outline-gm-cyan flex shrink-0 items-center px-1 text-xs font-bold whitespace-nowrap tabular-nums focus-visible:outline-3 focus-visible:outline-offset-2 max-[359px]:hidden sm:h-10 sm:rounded-full sm:border-2 sm:px-3";
    return href ? (
        <Link href={href} title={title} className={`${className} hover:text-gm-ink`}>
            {text}
        </Link>
    ) : (
        <span title={title} className={className}>
            {text}
        </span>
    );
}

function DestinationItem({ item, link: Link }: { item: NavDestination; link: LinkLike }) {
    const Icon = item.icon;
    return (
        <MenuItem asChild current={item.current}>
            <Link href={item.href}>
                <span className="border-gm-line bg-gm-deep text-gm-cyan flex h-9 w-9 shrink-0 items-center justify-center rounded-[0.65rem] border-2">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="flex min-w-0 flex-col">
                    <span className="text-gm-ink">{item.label}</span>
                    {item.hint && <span className="text-gm-ink-dim text-xs font-medium">{item.hint}</span>}
                </span>
            </Link>
        </MenuItem>
    );
}

export interface OverflowNavProps {
    /** In priority order: the last one moves into "More" first. */
    destinations: readonly NavDestination[];
    maxInline?: number;
    moreLabel: string;
    link?: LinkLike;
    /** Called with how many destinations show inline; 0 means none (the caller shows a menu button). */
    onFitChange?: (fit: number) => void;
}

/**
 * The destinations in the room between a bar's left and right ends, measured: every name is laid out
 * unseen at its natural width and compared with the room, and the ones that do not fit go into a
 * "More" menu from the end of the list. Place it as a flex child; it fills the space that is left. It
 * is not shown below `md`, where the caller's menu button stands in.
 */
export function OverflowNav({
    destinations,
    maxInline,
    moreLabel,
    link: Link = PlainLink,
    onFitChange,
}: OverflowNavProps) {
    const areaRef = useRef<HTMLDivElement>(null);
    const measureRef = useRef<HTMLUListElement>(null);
    // null until measured: the server cannot know the width, so the area holds its place unseen.
    const [fit, setFit] = useState<number | null>(null);
    const signature = `${moreLabel}|${maxInline ?? ""}|${destinations.map(item => item.label).join("|")}`;

    useIsomorphicLayoutEffect(() => {
        const area = areaRef.current;
        const measure = measureRef.current;
        if (!area || !measure) return;
        const run = () => {
            const available = area.clientWidth;
            // Below `md` the area is not shown at all and the menu button stands in for it.
            if (available === 0) return;
            const widths = [...measure.children].map(cell => cell.getBoundingClientRect().width);
            const moreWidth = widths.pop() ?? 0;
            const next = computeFit(widths, moreWidth, available, GAP, maxInline);
            setFit(previous => (previous === next ? previous : next));
        };
        run();
        if (typeof ResizeObserver === "undefined") {
            window.addEventListener("resize", run);
            return () => window.removeEventListener("resize", run);
        }
        const observer = new ResizeObserver(run);
        observer.observe(area);
        observer.observe(measure);
        return () => observer.disconnect();
        // The names are what the measure list is made of.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [signature]);

    useEffect(() => {
        if (fit !== null) onFitChange?.(fit);
    }, [fit, onFitChange]);

    const shown = fit === null ? destinations : destinations.slice(0, fit);
    const hidden = fit === null ? [] : destinations.slice(fit);
    const moreActive = hidden.some(item => item.current);

    return (
        <div
            ref={areaRef}
            className={`relative min-w-0 flex-1 max-md:hidden ${fit === null ? "overflow-hidden opacity-0" : ""}`}>
            {fit !== 0 && (
                <ul className="flex items-center gap-1">
                    {shown.map(item => {
                        const Icon = item.icon;
                        return (
                            <li key={item.href} className="shrink-0">
                                <Link
                                    href={item.href}
                                    aria-current={item.current ? "page" : undefined}
                                    className={`${ITEM} ${item.current ? ITEM_CURRENT : ITEM_IDLE}`}>
                                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                                    {item.label}
                                </Link>
                            </li>
                        );
                    })}
                    {hidden.length > 0 && (
                        <li className="shrink-0">
                            <Menu
                                align="end"
                                triggerClassName={`${MORE_TRIGGER} ${moreActive ? ITEM_CURRENT : ITEM_IDLE}`}
                                trigger={
                                    <>
                                        {moreLabel}
                                        <ChevronDown className="h-4 w-4" aria-hidden="true" />
                                    </>
                                }>
                                {hidden.map(item => (
                                    <DestinationItem key={item.href} item={item} link={Link} />
                                ))}
                            </Menu>
                        </li>
                    )}
                </ul>
            )}

            {/* Every name at its natural width, unseen, so the room can be weighed against it. The last
                cell is the "More" button. Clipped, so that it can never widen the page. */}
            <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
                <ul ref={measureRef} inert className="invisible absolute start-0 top-0 flex items-center gap-1">
                    {destinations.map(item => {
                        const Icon = item.icon;
                        return (
                            <li key={item.href} className="shrink-0">
                                <span className={`${ITEM} ${ITEM_IDLE}`}>
                                    <Icon className="h-4 w-4 shrink-0" />
                                    {item.label}
                                </span>
                            </li>
                        );
                    })}
                    <li className="shrink-0">
                        <span className={`${MORE_TRIGGER} ${ITEM_IDLE}`}>
                            {moreLabel}
                            <ChevronDown className="h-4 w-4" />
                        </span>
                    </li>
                </ul>
            </div>
        </div>
    );
}

/**
 * Every destination, written out and grouped by `group`: the phone's menu, and the bar's menu
 * whenever not even one destination fits.
 */
export function DestinationsMenu({
    destinations,
    label,
    link: Link = PlainLink,
    className,
}: {
    destinations: readonly NavDestination[];
    label: string;
    link?: LinkLike;
    className?: string;
}) {
    return (
        <Menu
            className={className}
            align="end"
            triggerClassName={BURGER_TRIGGER}
            trigger={
                <>
                    <MenuIcon className="h-4 w-4" aria-hidden="true" />
                    {label}
                </>
            }>
            {destinations.map((item, index) => {
                const startsGroup = item.group !== undefined && item.group !== destinations[index - 1]?.group;
                return (
                    <Fragment key={item.href}>
                        {startsGroup && index > 0 && <MenuSeparator />}
                        {startsGroup && <MenuLabel>{item.group}</MenuLabel>}
                        <DestinationItem item={item} link={Link} />
                    </Fragment>
                );
            })}
        </Menu>
    );
}
