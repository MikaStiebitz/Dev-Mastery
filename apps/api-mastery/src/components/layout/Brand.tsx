import { Plug } from "lucide-react";
import Link from "next/link";

/** The keycap mark: a vermilion key with a plug, the family's shape in this app's tones. */
export function Brand({ compact = false, className = "" }: { compact?: boolean; className?: string }) {
    return (
        <Link
            href="/"
            className={`group focus-visible:outline-gm-cyan flex shrink-0 items-center gap-2 rounded-lg focus-visible:outline-3 focus-visible:outline-offset-4 ${className}`}>
            <BrandMark />
            <span lang="en" className={`font-display text-gm-ink text-lg ${compact ? "sr-only md:not-sr-only" : ""}`}>
                API Mastery
            </span>
        </Link>
    );
}

/** The keycap alone; on a phone it is also the button of the app switcher. */
export function BrandMark() {
    return (
        <span className="border-gm-cyan-edge bg-gm-cyan text-gm-void group-hover:border-gm-lime-edge group-hover:bg-gm-lime flex h-9 w-9 shrink-0 items-center justify-center rounded-[0.7rem] border-2 transition-colors duration-150">
            <Plug className="h-5 w-5" aria-hidden="true" />
        </span>
    );
}
