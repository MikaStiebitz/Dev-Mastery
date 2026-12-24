"use client";

import { AppIcon } from "@mastery/app/AppIcon";
import { localize } from "@mastery/app/registry";
import { separator } from "@mastery/i18n/languages";
import { ArrowUpRight, ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";

import { useI18n } from "~/contexts/LanguageContext";
import { domainUrl, GAMES } from "~/lib/games";
import type { SavedProgress } from "~/lib/progress";

import { demoFor } from "./demos";
import type { SelectScreen } from "./useSelectScreen";

function DeckButton({
    label,
    onClick,
    className = "",
    children,
}: {
    label: string;
    onClick: () => void;
    className?: string;
    children: ReactNode;
}) {
    return (
        <button type="button" onClick={onClick} aria-label={label} title={label} className={`deck-button ${className}`}>
            {children}
        </button>
    );
}

/** The game's name on the lit sign, one flap per letter (read as one word). */
function Sign({ name }: { name: string }) {
    return (
        <h3
            lang="en"
            className="font-display min-w-0 text-[clamp(1.15rem,5.2vw,1.6rem)] leading-none whitespace-nowrap">
            <span className="sr-only">{name}</span>
            <span aria-hidden="true" dir="ltr" className="inline-flex whitespace-pre">
                {[...name].map((letter, index) => (
                    <span key={index} className="sign-flap" style={{ "--i": index } as CSSProperties}>
                        {letter}
                    </span>
                ))}
            </span>
        </h3>
    );
}

/**
 * The big cabinet: the game under the cursor, in its own colours, with its demo on the screen, what
 * you do in it and the button to start. All games are in the page on top of each other (so the
 * cabinet keeps one size and every pitch is in the HTML); only the active one is visible.
 */
export function Stage({ screen, progress }: { screen: SelectScreen; progress: SavedProgress }) {
    const { t, tn, language } = useI18n();
    const current = GAMES.find(game => game.id === screen.active) ?? GAMES[0]!;

    return (
        <section
            ref={screen.viewRef}
            aria-label={t("stage.label")}
            className={`${current.palette} stage`}
            data-rolling={screen.rolling || undefined}
            {...screen.hold}>
            <div className="grid *:[grid-area:1/1]">
                {GAMES.map(game => {
                    const active = game.id === current.id;
                    const saved = progress[game.id] ?? null;
                    const own = domainUrl(game);
                    const status = saved
                        ? [
                              tn("games.levels", saved.levels),
                              saved.points > 0
                                  ? tn(saved.pointsKind === "coins" ? "games.coins" : "games.stars", saved.points)
                                  : null,
                          ]
                              .filter(part => part !== null)
                              .join(separator(language))
                        : null;
                    return (
                        <div
                            key={game.id}
                            inert={!active}
                            aria-hidden={!active || undefined}
                            data-active={active || undefined}
                            className={`${game.palette} stage-panel flex min-w-0 flex-col`}>
                            <div className="stage-sign">
                                <AppIcon name={game.icon} className="h-7 w-7 shrink-0" />
                                <Sign key={active ? `on-${screen.run}` : "off"} name={game.name} />
                            </div>

                            <div
                                aria-hidden="true"
                                dir="ltr"
                                className="stage-screen"
                                data-demo-running={(active && screen.playing && !screen.rolling) || undefined}>
                                <div key={active ? screen.run : "off"} className="h-full">
                                    {demoFor(game)}
                                </div>
                            </div>

                            <div className="flex flex-1 flex-col gap-2 px-4 pt-3.5 pb-5 sm:px-5">
                                <p className="text-gm-ink-soft text-[0.95rem] leading-relaxed text-pretty">
                                    {game.pitch ? t(game.pitch) : localize(game.tagline, language)}
                                </p>
                                <p className="mb-2.5 flex flex-wrap items-center gap-x-4 text-xs font-semibold">
                                    {status ? (
                                        <span className="text-gm-lime">{status}</span>
                                    ) : game.facts ? (
                                        <span className="text-gm-ink-dim font-medium">{t(game.facts)}</span>
                                    ) : null}
                                    {own && game.domain ? (
                                        <a
                                            href={own}
                                            className="text-gm-ink-soft hover:text-gm-ink inline-flex min-h-6 items-center gap-0.5 underline underline-offset-4">
                                            {game.domain}
                                            <ArrowUpRight className="h-3.5 w-3.5 rtl:-scale-x-100" aria-hidden="true" />
                                        </a>
                                    ) : null}
                                </p>
                                <a
                                    href={game.path}
                                    data-stage-play={active || undefined}
                                    aria-label={t(saved ? "games.continue" : "games.play", { game: game.name })}
                                    className="btn-arcade btn-arcade-lime mt-auto self-start max-[380px]:px-4"
                                    data-rolled={screen.rolled === game.id || undefined}>
                                    <Play className="h-5 w-5 fill-current max-[359px]:hidden" aria-hidden="true" />
                                    {saved ? (
                                        <>
                                            <span className="max-sm:hidden">{t("stage.continue")}</span>
                                            <span className="sm:hidden">{t("stage.continue.short")}</span>
                                        </>
                                    ) : (
                                        t("stage.play")
                                    )}
                                </a>
                            </div>
                        </div>
                    );
                })}
            </div>

            <div className="absolute end-4 bottom-5 flex gap-2 sm:end-5">
                {/* A phone has room for two keys next to the way in; the tour goes round anyway. */}
                <DeckButton label={t("stage.prev")} onClick={() => screen.step(-1)} className="max-sm:hidden">
                    <ChevronLeft className="h-5 w-5 rtl:rotate-180" aria-hidden="true" />
                </DeckButton>
                <span className="contents motion-reduce:hidden">
                    <DeckButton label={t(screen.paused ? "stage.resume" : "stage.pause")} onClick={screen.togglePaused}>
                        {screen.paused ? (
                            <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                        ) : (
                            <Pause className="h-4 w-4 fill-current" aria-hidden="true" />
                        )}
                    </DeckButton>
                </span>
                <DeckButton label={t("stage.next")} onClick={() => screen.step(1)}>
                    <ChevronRight className="h-5 w-5 rtl:rotate-180" aria-hidden="true" />
                </DeckButton>
            </div>
        </section>
    );
}
