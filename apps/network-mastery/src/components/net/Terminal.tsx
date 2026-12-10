"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";

import { useI18n } from "~/contexts/LanguageContext";
import { completeLine, expectsSecret, helpFor, newSession, promptOf, runTerminal, type Session } from "~/lib/net/cli";
import { isHostKind } from "~/lib/net/model";
import type { Network } from "~/lib/net/network";

export interface ConsoleLine {
    text: string;
    kind: "in" | "out" | "note";
}

/** One device's console: the CLI session, what is on the screen, and the lines typed before. */
export interface ConsoleState {
    session: Session;
    lines: ConsoleLine[];
    history: string[];
}

export function newConsole(network: Network, device: string, greeting: string): ConsoleState {
    return { session: newSession(network, device), lines: [{ text: greeting, kind: "note" }], history: [] };
}

const MAX_LINES = 600;

/**
 * A device console: type a line, Enter runs it. Like a real terminal: ↑/↓ walk the history, Tab
 * completes a keyword, `?` lists what may come next (on routers and switches), passwords are not
 * echoed, Ctrl+Z leaves configuration mode.
 */
export function Terminal({
    network,
    console: state,
    onRan,
    autoFocus,
    height = "h-[22rem]",
}: {
    network: Network;
    console: ConsoleState;
    /** Called after every line, so the page can re-read the network. */
    onRan: (input: string) => void;
    autoFocus?: boolean;
    height?: string;
}) {
    const { t } = useI18n();
    const [input, setInput] = useState("");
    const [, setTick] = useState(0);
    const [cursor, setCursor] = useState<number | null>(null);
    const screen = useRef<HTMLDivElement>(null);
    const field = useRef<HTMLInputElement>(null);

    const session = state.session;
    const active = session.remote ?? session;
    const onHost = isHostKind(network.spec(active.device).kind) && !session.remote;
    const secret = expectsSecret(session);
    const prompt = promptOf(network, session);

    useEffect(() => {
        const element = screen.current;
        if (element) element.scrollTop = element.scrollHeight;
    });

    useEffect(() => {
        if (autoFocus) field.current?.focus({ preventScroll: true });
    }, [autoFocus, state]);

    const push = (...lines: ConsoleLine[]) => {
        state.lines.push(...lines);
        if (state.lines.length > MAX_LINES) state.lines.splice(0, state.lines.length - MAX_LINES);
    };

    const run = (line: string) => {
        push({ text: `${prompt}${secret ? "" : line}`, kind: "in" });
        if (!secret && line.trim()) {
            if (state.history[state.history.length - 1] !== line) state.history.push(line);
        }
        if (onHost && /^\s*cls\s*$/i.test(line)) {
            state.lines.length = 0;
        } else {
            const output = runTerminal(network, session, line);
            push(...output.map(text => ({ text, kind: "out" as const })));
        }
        setInput("");
        setCursor(null);
        setTick(value => value + 1);
        onRan(line);
    };

    const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        if (event.key === "Enter") {
            event.preventDefault();
            run(input);
            return;
        }
        if (secret) return;
        if (event.key === "Tab") {
            event.preventDefault();
            setInput(completeLine(network, session, input));
            return;
        }
        if (event.key === "?" && !onHost) {
            event.preventDefault();
            push({ text: `${prompt}${input}?`, kind: "in" }, ...helpFor(network, session, input).map(text => ({ text, kind: "out" as const })));
            setTick(value => value + 1);
            return;
        }
        if ((event.key === "z" || event.key === "Z") && event.ctrlKey && !onHost) {
            event.preventDefault();
            run("end");
            return;
        }
        if (event.key === "ArrowUp" || event.key === "ArrowDown") {
            if (state.history.length === 0) return;
            event.preventDefault();
            const last = state.history.length - 1;
            const next =
                event.key === "ArrowUp"
                    ? cursor === null
                        ? last
                        : Math.max(0, cursor - 1)
                    : cursor === null || cursor >= last
                      ? null
                      : cursor + 1;
            setCursor(next);
            setInput(next === null ? "" : state.history[next]!);
        }
    };

    return (
        <div
            className="border-gm-line bg-gm-void overflow-hidden rounded-[0.9rem] border-2"
            onClick={() => {
                if (!window.getSelection()?.toString()) field.current?.focus({ preventScroll: true });
            }}>
            <div
                ref={screen}
                role="log"
                aria-label={t("term.output", { device: network.name(active.device) })}
                className={`gm-scroll overflow-y-auto px-3.5 pt-3 pb-1 font-[family-name:var(--font-code)] text-[0.84rem] leading-[1.45] ${height}`}>
                {state.lines.map((line, index) => (
                    <div
                        key={index}
                        className={`break-all whitespace-pre-wrap ${
                            line.kind === "in" ? "text-gm-ink" : line.kind === "note" ? "text-gm-ink-dim italic" : out(line.text)
                        }`}>
                        {line.text || " "}
                    </div>
                ))}
                <label className="flex items-baseline">
                    <span className="text-gm-cyan shrink-0 whitespace-pre">{prompt}</span>
                    <span className="sr-only">{t("term.input")}</span>
                    <input
                        ref={field}
                        type={secret ? "password" : "text"}
                        value={input}
                        onChange={event => {
                            setInput(event.target.value);
                            setCursor(null);
                        }}
                        onKeyDown={onKeyDown}
                        autoComplete="off"
                        autoCapitalize="off"
                        autoCorrect="off"
                        spellCheck={false}
                        enterKeyHint="send"
                        className="text-gm-ink caret-gm-cyan min-w-0 flex-1 bg-transparent p-0 text-[16px] outline-none sm:text-[0.84rem]"
                    />
                </label>
            </div>
            <p className="border-gm-line text-gm-ink-dim border-t px-3.5 py-1.5 text-xs">
                {onHost ? t("term.helpHost") : t("term.helpRouter")}
            </p>
        </div>
    );
}

/** Colour cues for the lines that matter: errors red, status messages amber, success green. */
function out(text: string): string {
    if (/^%(LINK|LINEPROTO|OSPF|SYS|SW_|PM-|PORT_SECURITY|SPANTREE|DUAL|SSH|DHCPD)/.test(text)) return "text-gm-gold";
    if (/^% |^\s+\^$|not recognized|Request timed out|Destination host unreachable|could not find|timed out|Connection refused|Unable to/.test(text))
        return "text-gm-coral";
    if (/^!!!!!|Success rate is 100|Reply from|^Trace complete/.test(text)) return "text-gm-lime";
    return "text-gm-ink-soft";
}
