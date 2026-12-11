"use client";

import { cn } from "@mastery/ui/cn";
import { useEffect, useState, type ReactNode } from "react";

const ALIGN = {
    center: "start-1/2 -translate-x-1/2 rtl:translate-x-1/2",
    start: "start-0",
    end: "end-0",
} as const;

/**
 * The name of an icon-only control in a bar, shown under it on hover (after a short pause) and on
 * keyboard focus. The child keeps its own accessible name (aria-label), so the tip is only for the
 * eye and stays out of the accessibility tree. It steps aside while the child is an open menu, so
 * it never covers the panel. Touch screens have no hover: there a bar shows labels or a menu instead.
 *
 * Escape hides it (WCAG 1.4.13: content on hover or focus can be dismissed without moving the pointer
 * or the focus) until the pointer leaves or the focus moves on.
 */
export function NavTip({
    label,
    children,
    align = "center",
    className,
    tipClassName,
}: {
    label: string;
    children: ReactNode;
    /** Which edge of the control the tip lines up with; "end" for controls at the end of the bar. */
    align?: keyof typeof ALIGN;
    className?: string;
    /** On the tip itself, e.g. `2xl:hidden` where the control shows its label from 2xl on. */
    tipClassName?: string;
}) {
    const [hovered, setHovered] = useState(false);
    const [dismissed, setDismissed] = useState(false);

    // A hovered tip has no focus to hear the key, so the page listens while the pointer is on it.
    useEffect(() => {
        if (!hovered || dismissed) return;
        const onKey = (event: KeyboardEvent) => {
            if (event.key === "Escape") setDismissed(true);
        };
        document.addEventListener("keydown", onKey);
        return () => document.removeEventListener("keydown", onKey);
    }, [hovered, dismissed]);

    return (
        <span
            className={cn("group/tip relative inline-flex shrink-0", className)}
            onPointerEnter={() => setHovered(true)}
            onPointerLeave={() => {
                setHovered(false);
                setDismissed(false);
            }}
            onKeyDown={event => {
                if (event.key === "Escape") setDismissed(true);
            }}
            onBlur={event => {
                if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDismissed(false);
            }}>
            {children}
            <span
                aria-hidden="true"
                className={cn(
                    "border-gm-line bg-gm-night text-gm-ink pointer-events-none absolute top-[calc(100%+0.5rem)] z-(--z-tooltip) rounded-[0.6rem] border-2 px-2.5 py-1 text-xs font-semibold whitespace-nowrap opacity-0 shadow-[0_3px_0_var(--color-gm-void)] transition-opacity duration-150",
                    "group-hover/tip:opacity-100 group-hover/tip:delay-300 group-has-[:focus-visible]/tip:opacity-100",
                    "group-has-[[aria-expanded=true]]/tip:hidden",
                    dismissed && "hidden",
                    ALIGN[align],
                    tipClassName,
                )}>
                {label}
            </span>
        </span>
    );
}
