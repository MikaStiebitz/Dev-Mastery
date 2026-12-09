"use client";

import { Flower2, Ghost, PartyPopper, Snowflake } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type ComponentType } from "react";

import { SEASONAL_STYLE_ID, seasonalCss } from "../seasonalCss";
import { createParticleField } from "../seasonalField";
import {
    readSeasonalEnabled,
    resolveSeason,
    SEASONAL_STORAGE_KEY,
    writeSeasonalEnabled,
    type Season,
    type SeasonId,
} from "../seasons";

const ICONS: Record<SeasonId, ComponentType<{ "aria-hidden"?: boolean }>> = {
    christmas: Snowflake,
    newyear: PartyPopper,
    halloween: Ghost,
    spring: Flower2,
};

function storage(kind: "local" | "session"): Storage | null {
    try {
        return kind === "local" ? window.localStorage : window.sessionStorage;
    } catch {
        return null;
    }
}

function label(season: Season, enabled: boolean, language: string): string {
    const de = language.startsWith("de");
    const name = season.name[de ? "de" : "en"];
    if (de) return enabled ? `${name} ausschalten` : `${name} einschalten`;
    return enabled ? `Turn off ${name}` : `Turn on ${name}`;
}

/**
 * The seasonal decoration layer: on by date (Christmas snow, New Year confetti, Halloween embers,
 * spring petals), one round button to switch it off, remembered in localStorage. Mount it once in a
 * root layout; it renders nothing outside a season.
 *
 * Purely visual: a fixed canvas that takes no clicks, and a trim on every navbar marked
 * `data-mastery-nav` (snow on the bar, a string of lights). It stops when the tab is hidden, and
 * with `prefers-reduced-motion` nothing moves: only the still trim stays.
 */
export function SeasonalDecor() {
    const [season, setSeason] = useState<Season | null>(null);
    const [enabled, setEnabled] = useState(true);
    const [reduced, setReduced] = useState(false);
    const [language, setLanguage] = useState("en");
    const canvasRef = useRef<HTMLCanvasElement>(null);

    // Date, preference, motion setting and the page's language: all known only in the browser.
    useEffect(() => {
        setSeason(resolveSeason(new Date(), window.location.search, storage("session")));
        setEnabled(readSeasonalEnabled(storage("local")));

        const query = window.matchMedia("(prefers-reduced-motion: reduce)");
        const onMotion = () => setReduced(query.matches);
        onMotion();
        query.addEventListener("change", onMotion);

        const html = document.documentElement;
        const onLang = () => setLanguage(html.lang || "en");
        onLang();
        const observer = new MutationObserver(onLang);
        observer.observe(html, { attributes: true, attributeFilter: ["lang"] });

        // Another tab switched it.
        const onStorage = (event: StorageEvent) => {
            if (event.key === SEASONAL_STORAGE_KEY || event.key === null) {
                setEnabled(readSeasonalEnabled(storage("local")));
            }
        };
        window.addEventListener("storage", onStorage);

        return () => {
            query.removeEventListener("change", onMotion);
            observer.disconnect();
            window.removeEventListener("storage", onStorage);
        };
    }, []);

    // The styles (the toggle needs them even while the layer is off) and the marker the trim hangs off.
    useEffect(() => {
        if (!season) return;
        if (!document.getElementById(SEASONAL_STYLE_ID)) {
            const style = document.createElement("style");
            style.id = SEASONAL_STYLE_ID;
            style.textContent = seasonalCss();
            document.head.appendChild(style);
        }
        const html = document.documentElement;
        if (!enabled) {
            html.removeAttribute("data-season-decor");
            return;
        }
        html.setAttribute("data-season-decor", season.id);
        return () => html.removeAttribute("data-season-decor");
    }, [season, enabled]);

    const animated = season !== null && enabled && !reduced;
    const kind = season?.particles;
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!animated || !canvas || !kind) return;
        const field = createParticleField(canvas, kind);
        if (!field) return;
        field.start();
        const onResize = () => field.resize();
        window.addEventListener("resize", onResize);
        return () => {
            window.removeEventListener("resize", onResize);
            field.stop();
        };
    }, [animated, kind]);

    const toggle = useCallback(() => {
        setEnabled(current => {
            writeSeasonalEnabled(storage("local"), !current);
            return !current;
        });
    }, []);

    if (!season) return null;
    const Icon = ICONS[season.id];
    const text = label(season, enabled, language);

    return (
        <>
            {animated && <canvas ref={canvasRef} className="mastery-decor-canvas" aria-hidden="true" />}
            <button
                type="button"
                className="mastery-decor-toggle"
                data-on={enabled}
                aria-label={text}
                title={text}
                data-season={season.id}
                onClick={toggle}>
                <Icon aria-hidden />
            </button>
        </>
    );
}
