"use client";

import type { Localized } from "@mastery/i18n/text";
import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";

import type { Engine, Files } from "~/content/types";
import { buildDocument, SANDBOX_ATTRIBUTE } from "~/lib/sandbox";

export interface PreviewHandle {
    /** The frame, once the latest code has been rendered into it. Resolves after the page has loaded. */
    ready(): Promise<HTMLIFrameElement | null>;
}

export interface PreviewProps {
    engine: Engine;
    files: Files;
    /** The width the page is laid out at, in px. The frame is scaled down when its panel is narrower. */
    width: number;
    /** The height of the panel in px (of the scaled frame). */
    height?: number;
    title: string;
    handle?: Ref<PreviewHandle>;
    onError?: (message: Localized | null) => void;
    /** Wait this long after the last keystroke before re-rendering. */
    delay?: number;
    className?: string;
}

/**
 * The live preview: the learner's page in a sandboxed iframe (no scripts, no network). The page is
 * laid out at `width` and scaled to fit its panel, so a 600 px page is graded at 600 px even in a
 * narrow column on a phone. Rendering is debounced; `handle.ready()` waits for the current code.
 */
export function Preview({
    engine,
    files,
    width,
    height = 320,
    title,
    handle,
    onError,
    delay = 180,
    className = "",
}: PreviewProps) {
    const frame = useRef<HTMLIFrameElement>(null);
    const box = useRef<HTMLDivElement>(null);
    const [scale, setScale] = useState(1);
    // What the frame currently shows, and the render still on its way.
    const shown = useRef<string>("");
    const pending = useRef<Promise<void> | null>(null);
    const latest = useRef({ engine, files });
    latest.current = { engine, files };
    const [srcdoc, setSrcdoc] = useState<string>("");

    useImperativeHandle(
        handle,
        () => ({
            async ready() {
                // Flush a debounced render so a check always grades what is in the editor.
                await render.current(true);
                await pending.current;
                return frame.current;
            },
        }),
        [],
    );

    const render = useRef<(now: boolean) => Promise<void>>(async () => {});
    const timer = useRef<number | null>(null);
    const key = `${engine}\u0000${files.html}\u0000${files.css}`;

    render.current = async (now: boolean) => {
        if (timer.current !== null) {
            window.clearTimeout(timer.current);
            timer.current = null;
        }
        const run = async () => {
            const { engine: e, files: f } = latest.current;
            const built = await buildDocument(e, f);
            onError?.(built.error);
            const loaded = new Promise<void>(resolve => {
                const element = frame.current;
                if (!element) return resolve();
                if (shown.current === built.srcdoc) return resolve();
                element.addEventListener("load", () => resolve(), { once: true });
            });
            shown.current = built.srcdoc;
            setSrcdoc(built.srcdoc);
            await loaded;
        };
        if (now) {
            pending.current = run();
            return pending.current;
        }
        timer.current = window.setTimeout(() => {
            timer.current = null;
            pending.current = run();
        }, delay);
    };

    useEffect(() => {
        void render.current(false);
        return () => {
            if (timer.current !== null) window.clearTimeout(timer.current);
        };
    }, [key]);

    useEffect(() => {
        const element = box.current;
        if (!element) return;
        const measure = () => setScale(Math.min(1, element.clientWidth / width));
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(element);
        return () => observer.disconnect();
    }, [width]);

    const shownHeight = Math.round(height);
    return (
        <div
            ref={box}
            // The page in it is scaled from its left edge, whichever way the app reads.
            dir="ltr"
            className={`fm-paper relative w-full overflow-hidden ${className}`}
            style={{ height: shownHeight }}>
            <iframe
                ref={frame}
                title={title}
                sandbox={SANDBOX_ATTRIBUTE}
                srcDoc={srcdoc}
                // The frame is as wide as the page it shows and as tall as the panel looks after scaling.
                style={{
                    width,
                    height: shownHeight / scale,
                    border: 0,
                    display: "block",
                    transform: `scale(${scale})`,
                    transformOrigin: "0 0",
                    background: "#fff",
                }}
            />
        </div>
    );
}
