import { TIERS, type AppOverview } from "~/lib/overview";

/** The squares of one run of levels (a tier, or a whole app). */
export function PipRow({ cells, size = "md" }: { cells: readonly boolean[]; size?: "sm" | "md" }) {
    const side = size === "sm" ? "h-2 w-2" : "h-2.5 w-2.5 sm:h-3 sm:w-3";
    return (
        <span className="flex flex-wrap gap-[3px]">
            {cells.map((done, index) => (
                <span
                    key={index}
                    className={`${side} rounded-[3px] ${
                        done
                            ? "bg-gm-lime shadow-[0_2px_0_var(--color-gm-lime-edge)]"
                            : "bg-gm-deep border-gm-line border"
                    }`}
                />
            ))}
        </span>
    );
}

/**
 * One small square per level, grouped by tier: lime when cleared, a dark well when not. It is the
 * level grid of the games shrunk to a single glance, and it is exact: the number of squares is the
 * number of levels there are to clear. The strip is decoration for the numbers beside it, so it is
 * hidden from assistive technology (the label says the same in words).
 */
export function Pips({ app, size = "md" }: { app: AppOverview; size?: "sm" | "md" }) {
    return (
        <div aria-hidden="true" className="flex flex-wrap gap-x-3 gap-y-1.5">
            {TIERS.map(tier => {
                const cells = app.courses.filter(course => course.tier === tier).flatMap(course => course.cells);
                return cells.length === 0 ? null : <PipRow key={tier} cells={cells} size={size} />;
            })}
        </div>
    );
}
