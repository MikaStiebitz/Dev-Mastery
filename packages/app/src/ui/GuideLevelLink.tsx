import { BookOpen } from "lucide-react";
import type { ComponentType, ReactNode } from "react";

import type { Guide } from "../guide";

type LinkComponent = ComponentType<{ href: string; className?: string; children: ReactNode }>;

/**
 * "Guide: <title>" under a level's goal: the way from the interactive page to the long-form one that
 * answers the same search. English text, so it carries its own `lang`.
 */
export function GuideLevelLink({ guide, href, Link }: { guide: Guide; href: string; Link: LinkComponent }) {
    return (
        <p lang="en" dir="ltr" className="mt-2 text-sm">
            <Link
                href={href}
                className="text-gm-ink-soft hover:text-gm-lime focus-visible:outline-gm-cyan inline-flex items-center gap-2 rounded-lg font-semibold underline-offset-4 hover:underline focus-visible:outline-3 focus-visible:outline-offset-2">
                <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
                Guide: {guide.title}
            </Link>
        </p>
    );
}
