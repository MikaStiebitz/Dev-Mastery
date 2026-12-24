"use client";

import { AppIcon } from "@mastery/app/AppIcon";
import { useEffect, useState, type CSSProperties } from "react";

import { GAMES } from "~/lib/games";

// A little tilt per key as it drops, so the word lands like a handful of real keycaps.
const TILTS = [-7, 5, -4, 6, -5, 3, -6, 4, -3, 7];
const DEV = [..."DEV"];
const MASTERY = [..."MASTERY"];
/** The keys that fill DEV's row up to MASTERY's seven: what you learn here, as icons. */
const ICON_KEYS = GAMES.slice(0, MASTERY.length - DEV.length);

/**
 * "DEV MASTERY" as two rows of keycaps. They drop in once, a light runs along the lower row, and
 * typing one of the letters on a real keyboard presses its cap here.
 */
export function Marquee() {
    const [pressed, setPressed] = useState<string | null>(null);

    useEffect(() => {
        const down = (event: KeyboardEvent) => {
            const target = event.target as HTMLElement | null;
            if (event.metaKey || event.ctrlKey || event.altKey || target?.closest?.("input, textarea, [role=dialog]"))
                return;
            const key = event.key.toUpperCase();
            if (DEV.includes(key) || MASTERY.includes(key)) setPressed(key);
        };
        const up = () => setPressed(null);
        window.addEventListener("keydown", down);
        window.addEventListener("keyup", up);
        window.addEventListener("blur", up);
        return () => {
            window.removeEventListener("keydown", down);
            window.removeEventListener("keyup", up);
            window.removeEventListener("blur", up);
        };
    }, []);

    const drop = (index: number) =>
        ({ "--i": index, "--cap-tilt": `${TILTS[index % TILTS.length]}deg` }) as CSSProperties;

    return (
        <h1 aria-label="Dev Mastery" lang="en" dir="ltr" className="marquee">
            <span className="marquee-row">
                {DEV.map((letter, index) => (
                    <span key={index} className="keycap-enter" style={drop(index)}>
                        <span className="keycap keycap-magenta" data-pressed={pressed === letter || undefined}>
                            {letter}
                        </span>
                    </span>
                ))}
                {ICON_KEYS.map((game, index) => (
                    <span
                        key={game.id}
                        aria-hidden="true"
                        className={`keycap-enter ${game.palette}`}
                        style={drop(DEV.length + index)}>
                        <span className="keycap keycap-icon">
                            <AppIcon name={game.icon} className="h-[1em] w-[1em]" />
                        </span>
                    </span>
                ))}
            </span>
            <span className="marquee-row">
                {MASTERY.map((letter, index) => (
                    <span key={index} className="keycap-enter" style={drop(MASTERY.length + index)}>
                        <span
                            className="keycap keycap-chase"
                            data-pressed={pressed === letter || undefined}
                            style={{ "--j": index } as CSSProperties}>
                            {letter}
                        </span>
                    </span>
                ))}
            </span>
        </h1>
    );
}
