import { cn } from "@mastery/ui/cn";
import type { ReactNode } from "react";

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
    return (
        <span className={cn("group/tip relative inline-flex shrink-0", className)}>
            {children}
            <span
                aria-hidden="true"
                className={cn(
                    "border-gm-line bg-gm-night text-gm-ink pointer-events-none absolute top-[calc(100%+0.5rem)] z-(--z-tooltip) rounded-[0.6rem] border-2 px-2.5 py-1 text-xs font-semibold whitespace-nowrap opacity-0 shadow-[0_3px_0_var(--color-gm-void)] transition-opacity duration-150",
                    "group-hover/tip:opacity-100 group-hover/tip:delay-300 group-has-[:focus-visible]/tip:opacity-100",
                    "group-has-[[aria-expanded=true]]/tip:hidden",
                    ALIGN[align],
                    tipClassName,
                )}>
                {label}
            </span>
        </span>
    );
}
