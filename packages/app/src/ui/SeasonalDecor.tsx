"use client";

import { Flower2, Ghost, PartyPopper, Snowflake } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type ComponentType } from "react";
import { createPortal } from "react-dom";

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

/** The navbar the trim and the toggle hang off (every bar in the repo carries the marker). */
function findNav(): HTMLElement | null {
    return document.querySelector<HTMLElement>("[data-mastery-nav]");
}

export interface SeasonalDecorProps {
    /**
     * Draw the season's particles (falling snow) over the page. Only the hub's front door does: in
     * the apps the lessons stay calm and only the navbar trim shows.
     */
    particles?: boolean;
}

/**
 * The seasonal decoration layer: on by date (winter: snow on the navbar and a string of lights under
 * it, plus snowfall where `particles` is set), one small toggle to switch it off, remembered in
 * localStorage. Mount it once in a root layout; it renders nothing outside a season.
 *
 * The toggle hangs from the navbar like an ornament and steps aside once the page is scrolled, so it
 * never sits on top of text (without a navbar it falls back to a round button in the corner).
 * Purely visual otherwise: the canvas takes no clicks and stops when the tab is hidden, and with
 * `prefers-reduced-motion` nothing moves: only the still trim stays.
 */
export function SeasonalDecor({ particles = false }: SeasonalDecorProps = {}) {
    const [season, setSeason] = useState<Season | null>(null);
    const [enabled, setEnabled] = useState(true);
    const [reduced, setReduced] = useState(false);
    const [language, setLanguage] = useState("en");
    const [nav, setNav] = useState<HTMLElement | null>(null);
    const [scrolled, setScrolled] = useState(false);
    const canvasRef = useRef<HTMLCanvasElement>(null);

    // Date, preference, motion setting and the page's language: all known only in the browser.
    useEffect(() => {
        setSeason(resolveSeason(new Date(), window.location.search, storage("session")));
        setEnabled(readSeasonalEnabled(storage("local")));
        setNav(findNav());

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

    // Keep hold of the navbar if a page swaps it, and know whether the page is scrolled.
    useEffect(() => {
        if (!season) return;
        const observer = new MutationObserver(() => setNav(current => (current?.isConnected ? current : findNav())));
        observer.observe(document.body, { childList: true, subtree: true });
        const onScroll = () => setScrolled(window.scrollY > 24);
        onScroll();
        window.addEventListener("scroll", onScroll, { passive: true });
        return () => {
            observer.disconnect();
            window.removeEventListener("scroll", onScroll);
        };
    }, [season]);

    const animated = particles && season !== null && enabled && !reduced;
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

    const button = (
        <button
            type="button"
            className="mastery-decor-toggle"
            data-on={enabled}
            data-placement={nav ? "nav" : "corner"}
            data-scrolled={scrolled}
            aria-label={text}
            title={text}
            data-season={season.id}
            onClick={toggle}>
            <Icon aria-hidden />
        </button>
    );

    return (
        <>
            {animated && <canvas ref={canvasRef} className="mastery-decor-canvas" aria-hidden="true" />}
            {nav ? createPortal(button, nav) : button}
        </>
    );
}
