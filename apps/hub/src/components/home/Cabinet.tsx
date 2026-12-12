"use client";

import { AppIcon } from "@mastery/app/AppIcon";
import { localize } from "@mastery/app/registry";
import { ArrowUpRight, CheckCircle2, Play } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";

import { useI18n } from "~/contexts/LanguageContext";
import { domainUrl, type Game } from "~/lib/games";
import type { GameProgress } from "~/lib/progress";

const DEMO_TILTS = ["-1.4deg", "1.2deg"] as const;

/**
 * One game's cabinet: painted in the game's own colours (palettes.css), with its attract-mode screen,
 * a sentence on what you do there, your progress on this device and the way in.
 */
export function Cabinet({
    game,
    progress,
    screen,
    index = 0,
}: {
    game: Game;
    progress: GameProgress | null;
    screen: ReactNode;
    index?: number;
}) {
    const { t, tn, language } = useI18n();
    const own = domainUrl(game);
    const headingId = `cabinet-${game.id}`;

    // "1 level cleared · 3 stars": each part counted on its own, and no "0 coins" on a first Git level.
    const progressText = progress
        ? [
              tn("games.levels", progress.levels),
              progress.points > 0
                  ? tn(progress.pointsKind === "coins" ? "games.coins" : "games.stars", progress.points)
                  : null,
          ]
              .filter(part => part !== null)
              .join(" · ")
        : null;

    return (
        <article
            aria-labelledby={headingId}
            className={`${game.palette} cabinet flex flex-col overflow-hidden`}
            style={{ "--tilt": DEMO_TILTS[index % DEMO_TILTS.length] } as CSSProperties}>
            <header className="border-gm-line bg-gm-deep flex items-center gap-3 border-b-2 px-5 py-4">
                <span className="border-gm-grape-edge bg-gm-grape text-gm-ink flex h-11 w-11 shrink-0 items-center justify-center rounded-[0.8rem] border-2 shadow-[0_4px_0_var(--color-gm-grape-edge)]">
                    <AppIcon name={game.icon} className="h-6 w-6" />
                </span>
                <h3
                    id={headingId}
                    className="font-display text-gm-ink min-w-0 text-[clamp(1.3rem,4.2vw,1.75rem)] leading-tight">
                    {game.name}
                </h3>
                <span className="font-code border-gm-line text-gm-ink-soft ms-auto shrink-0 rounded-full border-2 px-2.5 py-0.5 text-xs whitespace-nowrap">
                    {game.path.replace(/\/$/, "")}
                </span>
            </header>

            <div className="p-4 sm:p-5">{screen}</div>

            <div className="flex flex-1 flex-col gap-4 px-5 pb-6 sm:px-6">
                <p className="text-gm-ink-soft leading-relaxed text-pretty">
                    {game.pitch ? t(game.pitch) : localize(game.tagline, language)}
                </p>
                {game.facts ? (
                    <p className="font-code text-gm-ink-dim text-xs leading-relaxed">{t(game.facts)}</p>
                ) : null}

                <p className="flex items-center gap-2 text-sm font-semibold">
                    {progressText ? (
                        <>
                            <CheckCircle2 className="text-gm-lime h-4 w-4 shrink-0" aria-hidden="true" />
                            <span className="text-gm-ink">{progressText}</span>
                        </>
                    ) : (
                        <span className="text-gm-ink-dim font-normal">{t("games.fresh")}</span>
                    )}
                </p>

                <div className="mt-auto flex flex-wrap items-center gap-x-5 gap-y-3 pt-2">
                    <a href={game.path} className="btn-arcade btn-arcade-lime">
                        <Play className="h-5 w-5" aria-hidden="true" />
                        {t(progress ? "games.continue" : "games.play", { game: game.name })}
                    </a>
                    {own && game.domain ? (
                        <a
                            href={own}
                            className="text-gm-ink-soft hover:text-gm-ink inline-flex min-h-11 items-center gap-1 text-sm underline decoration-[color-mix(in_oklab,var(--color-gm-line)_100%,transparent)] decoration-2 underline-offset-4 transition-colors duration-150">
                            {t("games.ownDomain", { domain: game.domain })}
                            <ArrowUpRight className="h-4 w-4 rtl:-scale-x-100" aria-hidden="true" />
                        </a>
                    ) : null}
                </div>
            </div>
        </article>
    );
}
