"use client";

import { ArrowUpRight, CheckCircle2, Database, GitBranch, Play } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";

import { useI18n } from "~/contexts/LanguageContext";
import { domainUrl, type Game } from "~/lib/games";
import type { GameProgress } from "~/lib/progress";

const ICONS = { git: GitBranch, sql: Database } as const;
const DEMO_TILT = { git: "-1.4deg", sql: "1.2deg" } as const;

/**
 * One game's cabinet: painted in the game's own colours (palettes.css), with its attract-mode screen,
 * a sentence on what you do there, your progress on this device and the way in.
 */
export function Cabinet({ game, progress, screen }: { game: Game; progress: GameProgress | null; screen: ReactNode }) {
    const { t } = useI18n();
    const Icon = ICONS[game.id];
    const own = domainUrl(game);
    const headingId = `cabinet-${game.id}`;

    const progressText = progress
        ? progress.levels === 1 && progress.points === 0
            ? t("games.progressOne")
            : t(game.id === "git" ? "games.progressGit" : "games.progressSql", {
                  count: progress.levels,
                  coins: progress.points,
                  stars: progress.points,
              })
        : null;

    return (
        <article
            aria-labelledby={headingId}
            className={`palette-${game.id} cabinet flex flex-col overflow-hidden`}
            style={{ "--tilt": DEMO_TILT[game.id] } as CSSProperties}>
            <header className="border-gm-line bg-gm-deep flex items-center gap-3 border-b-2 px-5 py-4">
                <span className="border-gm-grape-edge bg-gm-grape text-gm-ink flex h-11 w-11 shrink-0 items-center justify-center rounded-[0.8rem] border-2 shadow-[0_4px_0_var(--color-gm-grape-edge)]">
                    <Icon className="h-6 w-6" aria-hidden="true" />
                </span>
                <h3
                    id={headingId}
                    className="font-display text-gm-ink text-[clamp(1.3rem,4.2vw,1.75rem)] leading-tight">
                    {game.name}
                </h3>
                <span className="font-code border-gm-line text-gm-ink-soft ms-auto rounded-full border-2 px-2.5 py-0.5 text-xs">
                    {game.path.replace(/\/$/, "")}
                </span>
            </header>

            <div className="p-4 sm:p-5">{screen}</div>

            <div className="flex flex-1 flex-col gap-4 px-5 pb-6 sm:px-6">
                <p className="text-gm-ink-soft leading-relaxed text-pretty">{t(game.pitch)}</p>
                <p className="font-code text-gm-ink-dim text-xs leading-relaxed">{t(game.facts)}</p>

                <p className="flex items-center gap-2 text-sm font-semibold" aria-live="polite">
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
