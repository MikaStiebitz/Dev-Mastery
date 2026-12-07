import { Database } from "lucide-react";

import { cn } from "@mastery/ui/cn";

/**
 * The app's mark as a keycap, the same amber tile and database as the navbar logo, sized up for the
 * iPhone instructions. Decorative; the text next to it carries the meaning.
 */
export function AppKeycap({ className }: { className?: string }) {
    return (
        <span
            className={cn(
                "border-gm-cyan-edge bg-gm-cyan text-gm-void flex h-14 w-14 shrink-0 items-center justify-center rounded-[1rem] border-2",
                className,
            )}
            aria-hidden="true">
            <Database className="h-7 w-7" />
        </span>
    );
}
