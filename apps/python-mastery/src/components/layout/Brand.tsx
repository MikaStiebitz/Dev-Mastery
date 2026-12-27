import { AppIcon } from "@mastery/app/AppIcon";
import Link from "next/link";

/**
 * The keycap mark. Git Mastery's is grape with a branch, SQL Mastery's amber with a database;
 * Python Mastery's is sky blue with a code file, so the family reads as one at a glance.
 */
export function Brand({ compact = false, className = "" }: { compact?: boolean; className?: string }) {
    return (
        <Link
            href="/"
            className={`group focus-visible:outline-gm-cyan flex shrink-0 items-center gap-2 rounded-lg focus-visible:outline-3 focus-visible:outline-offset-4 ${className}`}>
            <BrandMark />
            {/* Compact (the phone navigation) shows only the mark, but the link keeps its name. */}
            <span lang="en" className={`font-display text-gm-ink text-lg ${compact ? "sr-only md:not-sr-only" : ""}`}>
                Python Mastery
            </span>
        </Link>
    );
}

/** The keycap alone; on a phone it is also the button of the app switcher. */
export function BrandMark() {
    return (
        <span className="border-gm-cyan-edge bg-gm-cyan text-gm-void group-hover:border-gm-lime-edge group-hover:bg-gm-lime flex h-9 w-9 shrink-0 items-center justify-center rounded-[0.7rem] border-2 transition-colors duration-150">
            <AppIcon name="python" className="h-5 w-5" />
        </span>
    );
}
