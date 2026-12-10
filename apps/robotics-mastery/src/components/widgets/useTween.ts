"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * A 0 → 1 progress over `duration` ms, started on demand, for moving an arm or driving a robot.
 * With reduced motion it jumps straight to 1. `onDone` runs once the tween ends.
 */
export function useTween(duration: number) {
    const [progress, setProgress] = useState(1);
    const frame = useRef<number | null>(null);
    const done = useRef<(() => void) | null>(null);

    useEffect(
        () => () => {
            if (frame.current !== null) cancelAnimationFrame(frame.current);
        },
        [],
    );

    const start = useCallback(
        (onDone?: () => void) => {
            if (frame.current !== null) cancelAnimationFrame(frame.current);
            done.current = onDone ?? null;
            const reduced =
                typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
            if (reduced || typeof requestAnimationFrame === "undefined") {
                setProgress(1);
                done.current?.();
                return;
            }
            const began = performance.now();
            setProgress(0);
            const tick = (now: number) => {
                const p = Math.min(1, (now - began) / duration);
                setProgress(p);
                if (p < 1) frame.current = requestAnimationFrame(tick);
                else {
                    frame.current = null;
                    done.current?.();
                }
            };
            frame.current = requestAnimationFrame(tick);
        },
        [duration],
    );

    return { progress, start, running: progress < 1 };
}

/** Ease in and out, for movement that starts and stops softly. */
export function ease(p: number): number {
    return p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2;
}
