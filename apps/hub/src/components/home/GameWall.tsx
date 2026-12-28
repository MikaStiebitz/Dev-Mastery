"use client";

import { AppIcon } from "@mastery/app/AppIcon";
import { groupAppsByCategory, localize } from "@mastery/app/registry";
import { Dices } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties } from "react";

import { useI18n } from "~/contexts/LanguageContext";
import { GAMES, shortName, UPCOMING, type Game } from "~/lib/games";
import type { AppOverview } from "~/lib/overview";

import type { SelectScreen } from "./useSelectScreen";

const GROUPS = groupAppsByCategory(GAMES);
/** The order on the wall, which is also the order of the tour. */
export const WALL_ORDER: readonly string[] = GROUPS.flatMap(group => group.apps.map(game => game.id));

/** The select cursor: one frame that travels from game to game, like player one's in a fighting game. */
function Cursor({ target }: { target: string }) {
    const ref = useRef<HTMLSpanElement>(null);
    const [box, setBox] = useState<{ x: number; y: number; w: number; h: number } | null>(null);

    useEffect(() => {
        const wall = ref.current?.parentElement;
        const tile = wall?.querySelector<HTMLElement>(`[data-tile="${target}"]`);
        if (!wall || !tile) return;
        const measure = () => {
            const outer = wall.getBoundingClientRect();
            const inner = tile.getBoundingClientRect();
            setBox({ x: inner.left - outer.left, y: inner.top - outer.top, w: inner.width, h: inner.height });
        };
        measure();
        if (typeof ResizeObserver === "undefined") return;
        const observer = new ResizeObserver(measure);
        observer.observe(wall);
        return () => observer.disconnect();
    }, [target]);

    return (
        <span
            ref={ref}
            aria-hidden="true"
            hidden={box === null}
            className="wall-cursor"
            style={
                box
                    ? ({
                          width: box.w,
                          height: box.h,
                          transform: `translate(${box.x}px, ${box.y}px)`,
                      } as CSSProperties)
                    : undefined
            }>
            <span className="wall-cursor-tag">P1</span>
        </span>
    );
}

function Tile({ game, app, screen }: { game: Game; app: AppOverview | undefined; screen: SelectScreen }) {
    const { t, tn } = useI18n();
    const active = screen.active === game.id;
    const total = app?.total ?? 0;
    const started = app?.started ?? false;
    const amount = started ? t("tile.done", { done: app?.done ?? 0, total }) : tn("progress.levels", total);
    return (
        <a
            href={game.path}
            data-tile={game.id}
            data-active={active || undefined}
            aria-label={`${t(started ? "games.continue" : "games.play", { game: game.name })}, ${amount}`}
            onPointerEnter={event => event.pointerType === "mouse" && screen.select(game.id)}
            onFocus={() => screen.select(game.id)}
            className={`${game.palette} tile`}>
            <span className="tile-icon">
                <AppIcon name={game.icon} className="h-6 w-6" />
            </span>
            <span className="flex min-w-0 flex-col gap-1 max-lg:items-center">
                <span
                    lang="en"
                    className="font-display max-w-full truncate text-[clamp(0.72rem,3.3vw,1rem)] leading-none lg:max-xl:text-[0.88rem]">
                    {shortName(game)}
                </span>
                <span className="tile-note text-[0.7rem] leading-none font-semibold tabular-nums">{amount}</span>
            </span>
            {started ? (
                <span className="tile-meter" aria-hidden="true">
                    <span style={{ width: `${Math.max(4, app?.percent ?? 0)}%` }} />
                </span>
            ) : null}
        </a>
    );
}

/**
 * Every game at a glance, on four labelled shelves, and a random slot at the end. Pointing at a game
 * puts it on the big screen; a click goes straight in. Each tile is a plain link, so it works before
 * (and without) any script.
 */
export function GameWall({ screen, apps }: { screen: SelectScreen; apps: readonly AppOverview[] }) {
    const { t, language } = useI18n();
    const byId = new Map(apps.map(app => [app.id, app]));
    const total = apps.reduce((sum, app) => sum + app.total, 0);

    const roll = () => {
        const fresh = apps.filter(app => !app.started).map(app => app.id);
        screen.roll(fresh.length > 0 ? fresh : WALL_ORDER);
    };
    const landed = GAMES.find(game => game.id === screen.rolled);

    // The random slot has chosen: the way in is one key away.
    useEffect(() => {
        if (screen.rolled) document.querySelector<HTMLElement>("[data-stage-play]")?.focus({ preventScroll: true });
    }, [screen.rolled]);

    return (
        <section id="games" aria-labelledby="games-title" className="scroll-mt-20" {...screen.hold}>
            <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                <h2 id="games-title" className="font-display text-gm-ink text-[clamp(1.3rem,5vw,1.7rem)] leading-tight">
                    {t("games.title")}
                </h2>
                <p className="text-gm-ink-dim text-sm font-semibold">
                    {t("games.count", { games: GAMES.length, levels: total })}
                </p>
            </div>

            <div className="relative mt-3 grid gap-x-6 gap-y-3.5 lg:grid-cols-2">
                {GROUPS.map(({ category, apps: games }, index) => (
                    <div key={category.id} role="group" aria-label={localize(category.label, language)}>
                        <p aria-hidden="true" className="text-gm-ink-dim mb-1.5 text-xs font-semibold">
                            {localize(category.label, language)}
                        </p>
                        <ul className="grid grid-cols-3 gap-2 sm:gap-2.5">
                            {games.map(game => (
                                <li key={game.id} className="min-w-0">
                                    <Tile game={game} app={byId.get(game.id)} screen={screen} />
                                </li>
                            ))}
                            {index === GROUPS.length - 1 ? (
                                <li className="min-w-0">
                                    <button
                                        type="button"
                                        onClick={roll}
                                        aria-label={t("random.label")}
                                        aria-disabled={screen.rolling || undefined}
                                        data-rolling={screen.rolling || undefined}
                                        className="tile tile-random">
                                        <span className="tile-icon">
                                            <Dices className="h-6 w-6" aria-hidden="true" />
                                        </span>
                                        <span className="flex min-w-0 flex-col gap-1 max-lg:items-center">
                                            <span className="font-display text-[clamp(0.72rem,3.3vw,1rem)] leading-none lg:max-xl:text-[0.88rem]">
                                                {t("random.name")}
                                            </span>
                                            <span className="tile-note text-[0.7rem] leading-none font-semibold">
                                                {t("random.note")}
                                            </span>
                                        </span>
                                    </button>
                                </li>
                            ) : null}
                        </ul>
                    </div>
                ))}
                <Cursor target={screen.active} />
            </div>
            <p role="status" className="sr-only">
                {landed ? t("random.landed", { game: landed.name }) : ""}
            </p>

            {UPCOMING.length > 0 ? (
                <div className="mt-4">
                    <p className="text-gm-ink-dim mb-1.5 text-xs font-semibold">{t("next.title")}</p>
                    {/* Empty slots: dashed, in the colours the cabinet will have, and nothing to click. */}
                    <ul className="grid gap-2 sm:gap-2.5">
                        {UPCOMING.map(app => (
                            <li
                                key={app.id}
                                className={`${app.palette} border-gm-line flex items-center gap-3 rounded-2xl border-2 border-dashed px-3 py-2.5`}>
                                <span className="bg-gm-deep text-gm-cyan flex h-10 w-10 shrink-0 items-center justify-center rounded-[0.7rem]">
                                    <AppIcon name={app.icon} className="h-5 w-5" />
                                </span>
                                <span className="flex min-w-0 flex-col gap-0.5">
                                    <span lang="en" className="font-display text-gm-ink text-base leading-tight">
                                        {app.name}
                                    </span>
                                    <span className="text-gm-ink-dim text-xs leading-snug font-medium text-pretty">
                                        {localize(app.tagline, language)}
                                    </span>
                                </span>
                            </li>
                        ))}
                    </ul>
                </div>
            ) : null}
        </section>
    );
}
