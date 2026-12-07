import { cn } from "@mastery/ui/cn";
import { MenuItem } from "@mastery/ui/menu";
import { ChevronRight, Gamepad2 } from "lucide-react";

import { hubHref } from "../registry";
import { createAppTranslator, type AppStringKey } from "../strings";
import { NavTip } from "./NavTip";

/**
 * The hub's mark, the joypad keycap, in the quiet form an app's bar uses: it waits in the bar's
 * colours and lights up in the hub's grape on hover, so it never competes with the app's own logo.
 */
export function HubMark({ className }: { className?: string }) {
    return (
        <span
            aria-hidden="true"
            className={cn(
                "border-gm-line bg-gm-night text-gm-ink-soft group-hover:border-gm-grape-edge group-hover:bg-gm-grape group-hover:text-gm-ink flex h-9 w-9 shrink-0 items-center justify-center rounded-[0.7rem] border-2 transition-colors duration-150",
                className,
            )}>
            <Gamepad2 className="h-[1.125rem] w-[1.125rem]" />
        </span>
    );
}

/**
 * The first thing in every app's bar: the way home to devmastery.org, read as a breadcrumb,
 * "Dev Mastery › SQL Mastery". The app's own logo follows the chevron. Icon-only with a tooltip
 * until there is room for the name (`labelClassName`).
 */
export function HubButton({
    language,
    hubUrl,
    labelClassName = "hidden",
    className,
    messages,
}: {
    language: string;
    /** The app's `NEXT_PUBLIC_HUB_URL`: "/" under the hub, empty on its own domain. */
    hubUrl?: string | null;
    /** Show "Dev Mastery" next to the mark from this breakpoint on (a Tailwind class), or never. */
    labelClassName?: string;
    className?: string;
    messages?: Partial<Record<AppStringKey, string>>;
}) {
    const t = createAppTranslator(language, messages);
    return (
        <div className={cn("flex shrink-0 items-center gap-1", className)}>
            <NavTip label={t("hub.tip")} align="start">
                <a
                    href={hubHref(hubUrl)}
                    aria-label={t("hub.backHint")}
                    className="group text-gm-ink-soft hover:text-gm-ink focus-visible:outline-gm-cyan inline-flex h-10 items-center gap-2 rounded-[0.8rem] text-sm font-semibold whitespace-nowrap transition-colors duration-150 focus-visible:outline-3 focus-visible:outline-offset-2">
                    <HubMark />
                    <span className={labelClassName}>{t("hub.name")}</span>
                </a>
            </NavTip>
            <ChevronRight className="text-gm-ink-dim h-4 w-4 shrink-0 rtl:-scale-x-100" aria-hidden="true" />
        </div>
    );
}

/**
 * The hub as an entry of an app's own menu (a phone's menu, a drawer): the mark, "Dev Mastery hub"
 * and what is waiting there. The app switcher opens with the same entry.
 */
export function HubMenuItem({
    language,
    hubUrl,
    messages,
}: {
    language: string;
    hubUrl?: string | null;
    messages?: Partial<Record<AppStringKey, string>>;
}) {
    const t = createAppTranslator(language, messages);
    return (
        <MenuItem asChild>
            <a href={hubHref(hubUrl)}>
                <HubMark className="border-gm-grape-edge bg-gm-grape text-gm-ink" />
                <span className="flex min-w-0 flex-col">
                    <span className="text-gm-ink">{t("switcher.hub")}</span>
                    <span className="text-gm-ink-dim text-xs font-medium">{t("switcher.hubHint")}</span>
                </span>
            </a>
        </MenuItem>
    );
}
