"use client";

import { Menu, MenuItem, MenuLabel, MenuSeparator } from "@mastery/ui/menu";
import { LayoutGrid } from "lucide-react";
import type { ReactNode } from "react";

import { appHref, groupAppsByCategory, localize, MASTERY_APPS, type MasteryAppEntry } from "../registry";
import { createAppTranslator, type AppStringKey } from "../strings";
import { AppIcon } from "./AppIcon";
import { HubMenuItem } from "./HubButton";

export interface AppSwitcherProps {
    /** The app this bar belongs to, by registry id. */
    current: string;
    language: string;
    /** The app's `NEXT_PUBLIC_HUB_URL`: "/" under the hub, empty on its own domain. */
    hubUrl?: string | null;
    /** Explicit addresses for some apps, e.g. Git Mastery's `NEXT_PUBLIC_SQL_MASTERY_URL`. */
    overrides?: Readonly<Partial<Record<string, string>>>;
    /** Show "Apps" next to the icon from this breakpoint on (a Tailwind class), or never. */
    labelClassName?: string;
    /** On the wrapper, e.g. to show this switcher only from a breakpoint on. */
    className?: string;
    triggerClassName?: string;
    /**
     * Own content for the button instead of the "Apps" chip, such as the app's logo where a phone bar
     * has no room for both. The button then has no chip styling of its own.
     */
    trigger?: ReactNode;
    messages?: Partial<Record<AppStringKey, string>>;
    apps?: readonly MasteryAppEntry[];
}

const TRIGGER =
    "border-gm-line bg-gm-night text-gm-ink-soft hover:border-gm-grape-hi hover:bg-gm-deep hover:text-gm-ink focus-visible:outline-gm-cyan aria-expanded:border-gm-grape-hi aria-expanded:bg-gm-deep aria-expanded:text-gm-ink inline-flex h-10 shrink-0 cursor-pointer items-center gap-2 rounded-full border-2 px-2.5 text-xs font-bold transition-colors duration-150 focus-visible:outline-3 focus-visible:outline-offset-2";
const BARE_TRIGGER =
    "focus-visible:outline-gm-cyan relative inline-flex h-10 shrink-0 cursor-pointer items-center rounded-[0.8rem] focus-visible:outline-3 focus-visible:outline-offset-2";

/**
 * The way between the Mastery apps and back to the hub, the same in every app's bar: a labelled
 * "Apps" chip that opens the hub first, then every app with its icon, name and one line on what it
 * teaches. Announced apps are listed greyed out, so the family is visible without dead links.
 */
export function AppSwitcher({
    current,
    language,
    hubUrl,
    overrides,
    labelClassName = "hidden sm:inline",
    className,
    triggerClassName = "",
    trigger,
    messages,
    apps = MASTERY_APPS,
}: AppSwitcherProps) {
    const t = createAppTranslator(language, messages);
    const live = apps.filter(app => app.status === "live");
    const soon = apps.filter(app => app.status === "soon");

    return (
        <Menu
            label={t("switcher.label")}
            title={t("switcher.label")}
            align="start"
            className={className}
            triggerClassName={`${trigger ? BARE_TRIGGER : TRIGGER} ${triggerClassName}`}
            trigger={
                trigger ?? (
                    <>
                        <LayoutGrid className="text-gm-lime h-4 w-4 shrink-0" aria-hidden="true" />
                        <span className={labelClassName}>{t("switcher.apps")}</span>
                    </>
                )
            }>
            <HubMenuItem language={language} hubUrl={hubUrl} messages={messages} />
            <MenuSeparator />
            {groupAppsByCategory(live).map(({ category, apps: group }, index) => {
                const heading = localize(category.label, language);
                return (
                    <div key={category.id} role="group" aria-label={heading} className="flex flex-col gap-0.5">
                        {index > 0 && <MenuSeparator />}
                        <MenuLabel>{heading}</MenuLabel>
                        {group.map(app => {
                            const isCurrent = app.id === current;
                            return (
                                <MenuItem key={app.id} asChild current={isCurrent}>
                                    <a href={appHref(app, { hubUrl, override: overrides?.[app.id] })}>
                                        <span className="border-gm-line bg-gm-deep text-gm-lime flex h-9 w-9 shrink-0 items-center justify-center rounded-[0.65rem] border-2">
                                            <AppIcon name={app.icon} className="h-4 w-4" />
                                        </span>
                                        <span className="flex min-w-0 flex-1 flex-col">
                                            <span className="text-gm-ink">{app.name}</span>
                                            <span className="text-gm-ink-dim line-clamp-2 text-xs font-medium">
                                                {isCurrent ? t("switcher.current") : localize(app.tagline, language)}
                                            </span>
                                        </span>
                                    </a>
                                </MenuItem>
                            );
                        })}
                    </div>
                );
            })}
            {soon.length > 0 && <MenuSeparator />}
            {soon.map(app => (
                <MenuItem key={app.id} disabled>
                    <span className="border-gm-line text-gm-ink-dim flex h-9 w-9 shrink-0 items-center justify-center rounded-[0.65rem] border-2 border-dashed">
                        <AppIcon name={app.icon} className="h-4 w-4" />
                    </span>
                    <span className="text-gm-ink-soft min-w-0 flex-1">{app.name}</span>
                    <span className="border-gm-line text-gm-ink-dim rounded-full border px-2 py-0.5 text-[0.7rem]">
                        {t("switcher.soon")}
                    </span>
                </MenuItem>
            ))}
        </Menu>
    );
}
