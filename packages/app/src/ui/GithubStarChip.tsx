"use client";

import { cn } from "@mastery/ui/cn";
import { Github, Star } from "lucide-react";

import { formatStars, REPOSITORY_URL, useRepoStars } from "../repoStars";
import { createAppTranslator, type AppStringKey } from "../strings";
import { NavTip } from "./NavTip";

/**
 * The repository chip every bar carries: the GitHub mark and the live star count, with "Star on
 * GitHub" as its tooltip. Opens the repository in a new tab.
 */
export function GithubStarChip({
    language,
    className,
    tipAlign = "end",
    messages,
}: {
    language: string;
    /** On the wrapper, e.g. to show the chip only from a breakpoint on. */
    className?: string;
    tipAlign?: "center" | "start" | "end";
    messages?: Partial<Record<AppStringKey, string>>;
}) {
    const t = createAppTranslator(language, messages);
    const stars = useRepoStars();
    const label =
        stars === null ? t("github.star") : `${t("github.star")} (${t("github.stars", { count: formatStars(stars) })})`;
    return (
        <NavTip label={t("github.star")} align={tipAlign} className={className}>
            <a
                href={REPOSITORY_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={label}
                className="group border-gm-line bg-gm-night text-gm-ink hover:border-gm-grape-hi focus-visible:outline-gm-cyan inline-flex h-10 shrink-0 items-center gap-2 rounded-full border-2 px-3 transition-colors duration-150 focus-visible:outline-3 focus-visible:outline-offset-2">
                <Github
                    className="text-gm-ink-soft group-hover:text-gm-ink h-4 w-4 transition-colors duration-150"
                    aria-hidden="true"
                />
                <span className="flex items-center gap-1 text-xs font-bold tabular-nums" aria-hidden="true">
                    {formatStars(stars)}
                    <Star className="fill-gm-gold text-gm-gold h-3.5 w-3.5" />
                </span>
            </a>
        </NavTip>
    );
}

/** The star count alone, for a menu entry that names the repository itself. */
export function RepoStarCount({ className }: { className?: string }) {
    const stars = useRepoStars();
    return (
        <span className={cn("flex items-center gap-1 text-xs font-bold tabular-nums", className)}>
            {formatStars(stars)}
            <Star className="fill-gm-gold text-gm-gold h-3.5 w-3.5" aria-hidden="true" />
        </span>
    );
}
