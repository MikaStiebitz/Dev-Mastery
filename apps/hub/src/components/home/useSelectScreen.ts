"use client";

import { useCallback, useEffect, useRef, useState, type FocusEvent, type PointerEvent } from "react";

import { LOOP_MS } from "./demos/parts";

/** After the pointer or the focus has left, how long the choice stands before the tour goes on. */
const RELEASE_MS = 4000;

/** The random slot's run: how many games it passes, and how the steps between them get longer. */
const ROLL_STEPS = 16;
const rollDelay = (step: number) => 60 + step * step * 1.3;

export interface SelectScreen {
    /** The game on the big screen. */
    active: string;
    /** Counts up with every (re)start of a demo, to play it from the beginning. */
    run: number;
    /** Demos move: the screen is in view, nothing is paused, motion is welcome. */
    playing: boolean;
    paused: boolean;
    rolling: boolean;
    /** What the random slot landed on, until something else is chosen. */
    rolled: string | null;
    select(id: string): void;
    step(direction: 1 | -1): void;
    togglePaused(): void;
    roll(from: readonly string[]): void;
    /** Goes on everything that, while pointed at or focused, keeps the tour from moving on. */
    hold: {
        onPointerEnter(event: PointerEvent): void;
        onPointerLeave(event: PointerEvent): void;
        onFocus(event: FocusEvent): void;
        onBlur(event: FocusEvent): void;
    };
    /** The element that has to be in view for anything to move. */
    viewRef(element: HTMLElement | null): void;
}

/**
 * The state of the game select screen. Left alone it is an arcade machine in attract mode: each
 * game's demo plays once, then the next one's. Pointing at a game (or tabbing to it) puts that game on
 * the screen and holds it there. The pause button stops everything for good, and with reduced motion
 * nothing starts by itself.
 */
export function useSelectScreen(ids: readonly string[], preferred: string | undefined): SelectScreen {
    const [active, setActive] = useState(ids[0] ?? "");
    const [run, setRun] = useState(0);
    const [paused, setPaused] = useState(false);
    const [held, setHeld] = useState(false);
    const [rolling, setRolling] = useState(false);
    const [rolled, setRolled] = useState<string | null>(null);
    const [inView, setInView] = useState(false);
    const [calm, setCalm] = useState(true);
    const touched = useRef(false);
    const release = useRef<number | undefined>(undefined);
    const rollTimer = useRef<number | undefined>(undefined);
    const observer = useRef<IntersectionObserver | null>(null);

    const show = useCallback((id: string) => {
        setActive(id);
        setRun(count => count + 1);
    }, []);

    // Whoever has played before finds their game on the screen first.
    useEffect(() => {
        if (preferred && !touched.current) show(preferred);
    }, [preferred, show]);

    useEffect(() => {
        const query = window.matchMedia("(prefers-reduced-motion: reduce)");
        const read = () => setCalm(query.matches);
        read();
        query.addEventListener("change", read);
        return () => query.removeEventListener("change", read);
    }, []);

    useEffect(
        () => () => {
            window.clearTimeout(release.current);
            window.clearTimeout(rollTimer.current);
        },
        [],
    );

    const viewRef = useCallback((element: HTMLElement | null) => {
        observer.current?.disconnect();
        observer.current = null;
        if (!element) return;
        observer.current = new IntersectionObserver(entries => setInView(entries.some(entry => entry.isIntersecting)), {
            threshold: 0.3,
        });
        observer.current.observe(element);
    }, []);

    const playing = inView && !paused && !calm;

    // One demo is over: the next game, or the same one again while it is held.
    useEffect(() => {
        if (!playing || rolling) return;
        const timer = window.setTimeout(() => {
            show(held ? active : (ids[(ids.indexOf(active) + 1) % ids.length] ?? active));
        }, LOOP_MS);
        return () => window.clearTimeout(timer);
    }, [playing, rolling, held, active, run, ids, show]);

    const select = useCallback(
        (id: string) => {
            if (rolling) return;
            touched.current = true;
            setRolled(null);
            if (id !== active) show(id);
        },
        [active, rolling, show],
    );

    const step = useCallback(
        (direction: 1 | -1) => select(ids[(ids.indexOf(active) + direction + ids.length) % ids.length] ?? active),
        [active, ids, select],
    );

    const roll = useCallback(
        (from: readonly string[]) => {
            if (rolling || from.length === 0) return;
            touched.current = true;
            const others = from.filter(id => id !== active);
            const pool = others.length > 0 ? others : from;
            const winner = pool[Math.floor(Math.random() * pool.length)]!;
            const land = () => {
                show(winner);
                setRolled(winner);
                setRolling(false);
            };
            if (calm) return land();
            setRolling(true);
            setRolled(null);
            // Runs along the wall and arrives at the winner on the last step.
            const end = ids.indexOf(winner);
            const next = (at: number) => {
                if (at === ROLL_STEPS) return land();
                setActive(ids[(((end - ROLL_STEPS + at) % ids.length) + ids.length) % ids.length]!);
                rollTimer.current = window.setTimeout(() => next(at + 1), rollDelay(at));
            };
            next(0);
        },
        [active, calm, ids, rolling, show],
    );

    const grab = useCallback(() => {
        window.clearTimeout(release.current);
        setHeld(true);
    }, []);
    const letGo = useCallback(() => {
        window.clearTimeout(release.current);
        release.current = window.setTimeout(() => setHeld(false), RELEASE_MS);
    }, []);

    return {
        active,
        run,
        playing,
        paused,
        rolling,
        rolled,
        select,
        step,
        togglePaused: useCallback(() => setPaused(value => !value), []),
        roll,
        hold: {
            // A finger has no hover: a tap that scrolls past must not freeze the tour.
            onPointerEnter: event => event.pointerType === "mouse" && grab(),
            onPointerLeave: event => event.pointerType === "mouse" && letGo(),
            onFocus: grab,
            onBlur: letGo,
        },
        viewRef,
    };
}
