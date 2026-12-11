import type { CSSProperties } from "react";

/**
 * A chunky progress bar in the cabinet's style: a dark well with a pressable lime fill. The fill's
 * width animates when the value arrives (the page first renders "nothing played", then fills in), so
 * the bar visibly climbs to where the player is; with reduced motion it simply is there.
 */
export function Meter({
    percent,
    label,
    size = "md",
    className = "",
    started = percent > 0,
}: {
    percent: number;
    label: string;
    /** Something is done, even if it still rounds down to 0%: the bar shows its first sliver. */
    started?: boolean;
    size?: "sm" | "md" | "lg";
    className?: string;
}) {
    const height = size === "lg" ? "h-5" : size === "md" ? "h-3.5" : "h-2.5";
    return (
        <div
            role="progressbar"
            aria-label={label}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
            className={`border-gm-line bg-gm-void ${height} w-full overflow-hidden rounded-full border-2 ${className}`}>
            <div
                className="bg-gm-lime h-full rounded-full shadow-[inset_0_-3px_0_var(--color-gm-lime-edge)] motion-safe:transition-[width] motion-safe:duration-[900ms] motion-safe:ease-(--ease-out-expo)"
                style={{ width: `${percent}%`, minWidth: started ? "0.5rem" : 0 } as CSSProperties}
            />
        </div>
    );
}
