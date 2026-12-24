import type { CSSProperties, ReactNode } from "react";

/**
 * What every attract-mode screen is built from. A demo is plain markup showing its finished state;
 * `data-demo-running` on an element around it (set by the stage) plays it from the start through the
 * `demo-*` rules in globals.css. So without JavaScript or with reduced motion the end result stands there.
 *
 * Every demo has to be over well before LOOP_MS, so its result can be read before the next game.
 */
export const LOOP_MS = 8000;

/** Starts an element's animation `ms` into the loop. */
export const at = (ms: number, extra: Record<string, string | number> = {}) =>
    ({ "--at": `${ms}ms`, ...extra }) as CSSProperties;

/** How long `chars` characters take to type. */
export const typing = (chars: number) => Math.max(450, chars * 34);

/** The screen's frame: a title bar with a lamp and a path, then what the game looks like. */
export function Screen({ label, chip, children }: { label: string; chip?: ReactNode; children: ReactNode }) {
    return (
        <div className="flex h-full flex-col">
            <div className="border-gm-line bg-gm-deep flex min-h-8 items-center gap-2 border-b-2 px-3">
                <span className="bg-gm-lime h-2 w-2 rounded-full" />
                <span className="font-code text-gm-ink-dim truncate text-[0.7rem]">{label}</span>
                {chip ? <span className="ms-auto">{chip}</span> : null}
            </div>
            <div className="grid flex-1 content-center gap-3 px-3.5 py-3 sm:grid-cols-[1.2fr_1fr] sm:items-center sm:gap-4">
                {children}
            </div>
        </div>
    );
}

/** The side you type into. */
export function Code({ children }: { children: ReactNode }) {
    return <div className="font-code min-w-0 text-[0.75rem] leading-[1.7] whitespace-nowrap">{children}</div>;
}

/** A line that types itself. `chars` is its length, `mark` the prompt in front of it. */
export function Type({
    start,
    chars,
    mark,
    className = "text-gm-ink",
    children,
}: {
    start: number;
    chars: number;
    mark?: string;
    className?: string;
    children: ReactNode;
}) {
    return (
        <div className="flex gap-2">
            {mark ? (
                <span className="demo-show text-gm-lime shrink-0" style={at(start)}>
                    {mark}
                </span>
            ) : null}
            <span
                className={`demo-type inline-block whitespace-pre ${className}`}
                style={at(start, { "--steps": chars, "--dur": `${typing(chars)}ms` })}>
                {children}
            </span>
        </div>
    );
}

/** A line that is suddenly there: output. */
export function Show({
    start,
    className = "text-gm-ink-dim",
    children,
}: {
    start: number;
    className?: string;
    children: ReactNode;
}) {
    return (
        <div className={`demo-show whitespace-pre ${className}`} style={at(start)}>
            {children}
        </div>
    );
}

/** The drawing next to the code. Scales with its column, capped so it never towers over a phone. */
export function Drawing({ viewBox, children }: { viewBox: string; children: ReactNode }) {
    return (
        <svg
            viewBox={viewBox}
            role="presentation"
            className="font-code h-auto max-h-24 w-full max-w-[15rem] justify-self-center sm:max-h-32">
            {children}
        </svg>
    );
}
