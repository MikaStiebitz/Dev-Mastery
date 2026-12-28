"use client";

import { Bot, Play, RotateCcw, User } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type RefObject } from "react";

import { findMasteryApp, localize, MASTERY_APPS } from "../registry";
import {
    buildYear,
    currentYear,
    hubQuestion,
    STILL_WORTH_IT,
    STILL_WORTH_IT_WORDS as WORDS,
    type StillWorthItScene,
} from "../stillWorthIt";
import { AppIcon } from "./AppIcon";
import { STILL_WORTH_IT_PICTURES, type SceneState } from "./StillWorthItScenes";

const BUILT = buildYear(process.env.NEXT_PUBLIC_BUILD_YEAR);

export interface StillWorthItProps {
    /** An app id of the registry, or `hub`. */
    app: string;
    language: string;
    /** Where "Play now" leads: the list of levels on this page. */
    href: string;
    /** The outer box; every app has its own page width. */
    className?: string;
}

/**
 * The question a visitor brings along, "is learning this yourself still a thing?", answered by
 * playing: an agent breaks something, the visitor picks the move that saves it. The question is part
 * of the static HTML with the year of the build; in the browser the year is the visitor's, so the
 * page turns to the next year on New Year without a deploy.
 */
export function StillWorthIt({ app, language, href, className = "container mx-auto px-4" }: StillWorthItProps) {
    const [year, setYear] = useState(BUILT);
    useEffect(() => setYear(currentYear(BUILT)), []);

    const hub = app === "hub";
    const scenes = hub ? MASTERY_APPS.filter(entry => entry.status === "live" && STILL_WORTH_IT[entry.id]) : [];
    const [picked, setPicked] = useState("git");
    const [run, setRun] = useState(0);
    const id = hub ? picked : app;
    const scene = STILL_WORTH_IT[id];

    const section = useRef<HTMLElement>(null);
    const seen = useSeen(section);

    if (!scene) return null;
    const headingId = `still-worth-it-${app}`;
    const question = hub ? hubQuestion(year) : scene.question(year);
    const show = (next: string) => {
        setPicked(next);
        setRun(value => value + 1);
    };
    const after = scenes[(scenes.findIndex(entry => entry.id === id) + 1) % (scenes.length || 1)];

    return (
        <section ref={section} aria-labelledby={headingId} className={className}>
            <div className="gm-panel grid overflow-hidden text-start lg:grid-cols-2 lg:grid-rows-[1fr_auto]">
                <div className="self-end px-5 pt-6 pb-4 sm:px-8 lg:col-start-1 lg:row-start-1">
                    <h2
                        id={headingId}
                        className="font-display text-gm-ink text-[clamp(1.4rem,4vw,2rem)] leading-[1.12] text-balance [overflow-wrap:anywhere] sm:[overflow-wrap:normal]">
                        {localize(question, language)}
                    </h2>
                    <p className="text-gm-ink mt-4 text-lg leading-snug font-semibold text-pretty sm:text-xl">
                        <strong
                            className={`bg-gm-lime text-gm-void font-display me-2 inline-block -rotate-6 rounded-[0.35em] px-[0.4em] text-[1.5em] leading-tight font-normal ${
                                seen ? "motion-safe:animate-[swi-stamp_0.45s_var(--ease-out-expo)_0.2s_both]" : ""
                            }`}>
                            {localize(WORDS.yes, language)}
                        </strong>
                        {localize(scene.because, language)}
                    </p>
                </div>
                <Scene
                    key={`${id}-${run}`}
                    id={id}
                    scene={scene}
                    language={language}
                    seen={seen}
                    href={href}
                    onAgain={() => setRun(value => value + 1)}
                    onNext={hub && after ? () => show(after.id) : undefined}
                    chips={
                        hub ? (
                            <div className="flex flex-wrap justify-center gap-1.5 px-3 pt-3">
                                {scenes.map(entry => (
                                    <button
                                        key={entry.id}
                                        type="button"
                                        aria-label={entry.name}
                                        aria-pressed={entry.id === id}
                                        title={entry.name}
                                        onClick={() => show(entry.id)}
                                        className={`grid h-9 w-9 cursor-pointer place-items-center rounded-xl border-2 transition-colors ${
                                            entry.id === id
                                                ? "border-gm-lime bg-gm-lime text-gm-void"
                                                : "border-gm-line bg-gm-night text-gm-ink-soft hover:border-gm-grape-hi"
                                        }`}>
                                        <AppIcon name={entry.icon} className="h-4 w-4" />
                                    </button>
                                ))}
                            </div>
                        ) : null
                    }
                />
            </div>
        </section>
    );
}

/** True once the element has been on screen; without an IntersectionObserver at once. */
function useSeen(ref: RefObject<HTMLElement | null>) {
    const [seen, setSeen] = useState(false);
    useEffect(() => {
        const element = ref.current;
        if (!element || typeof IntersectionObserver !== "function") return setSeen(true);
        const observer = new IntersectionObserver(
            entries => {
                if (!entries.some(entry => entry.isIntersecting)) return;
                setSeen(true);
                observer.disconnect();
            },
            { threshold: 0.35 },
        );
        observer.observe(element);
        return () => observer.disconnect();
    }, [ref]);
    return seen;
}

const reducedMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

/** How long a line of code takes to type. */
const typing = (line: string) => Math.min(1200, Math.max(350, line.length * 40));

type Phase = "idle" | "attack" | "broken" | "fixing" | "fixed";

const PICTURE: Record<Phase, SceneState> = {
    idle: "ok",
    attack: "ok",
    broken: "broken",
    fixing: "broken",
    fixed: "fixed",
};

/** One round: the stage with the agent's command and the picture, and the two moves. */
function Scene({
    id,
    scene,
    language,
    seen,
    href,
    onAgain,
    onNext,
    chips,
}: {
    id: string;
    scene: StillWorthItScene;
    language: string;
    seen: boolean;
    href: string;
    onAgain: () => void;
    onNext?: () => void;
    chips: React.ReactNode;
}) {
    const [phase, setPhase] = useState<Phase>("idle");
    const [wrong, setWrong] = useState(false);
    const play = useRef<HTMLAnchorElement>(null);
    const chose = useRef(false);
    const text = useCallback((value: Parameters<typeof localize>[0]) => localize(value, language), [language]);

    useEffect(() => {
        if (seen && phase === "idle") setPhase(reducedMotion() ? "broken" : "attack");
    }, [seen, phase]);

    useEffect(() => {
        if (phase !== "attack" && phase !== "fixing") return;
        const wait =
            phase === "attack" ? typing(scene.agent) + 450 : scene.fix.reduce((sum, line) => sum + typing(line), 300);
        const timer = setTimeout(() => setPhase(phase === "attack" ? "broken" : "fixed"), wait);
        return () => clearTimeout(timer);
    }, [phase, scene]);

    useEffect(() => {
        if (phase === "fixed" && chose.current) play.current?.focus({ preventScroll: true });
    }, [phase]);

    const choose = (right: boolean) => {
        if (right) {
            chose.current = true;
            setPhase(reducedMotion() ? "fixed" : "fixing");
        } else {
            setWrong(true);
            setPhase("broken");
        }
    };

    const fixed = phase === "fixed";
    const Picture = STILL_WORTH_IT_PICTURES[id];
    const palette = chips ? (findMasteryApp(id)?.palette ?? "") : "";
    let before = 0;

    return (
        <>
            <div
                className={`bg-gm-void border-gm-line flex min-w-0 flex-col border-y-2 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:border-y-0 lg:border-s-2 ${palette}`}>
                {chips}
                <div dir="ltr" className="font-code min-h-[5.5rem] px-4 pt-3 text-xs leading-relaxed sm:text-sm">
                    <p className="flex items-start gap-2">
                        <Bot aria-hidden="true" className="text-gm-cyan mt-0.5 h-4 w-4 shrink-0" />
                        <span className="sr-only">{text(WORDS.agent)}: </span>
                        {phase === "idle" ? (
                            <code className="text-gm-ink invisible">{scene.agent}</code>
                        ) : (
                            <Typed line={scene.agent} className="text-gm-ink" />
                        )}
                    </p>
                    {phase === "fixing" || fixed
                        ? scene.fix.map(line => {
                              const delay = before;
                              before += typing(line);
                              return (
                                  <p key={line} className="flex items-start gap-2">
                                      <User aria-hidden="true" className="text-gm-lime mt-0.5 h-4 w-4 shrink-0" />
                                      <Typed line={line} delay={delay} className="text-gm-lime" />
                                  </p>
                              );
                          })
                        : null}
                </div>
                <div dir="ltr" className="h-40 px-3 sm:h-52 lg:h-60">
                    {Picture ? <Picture state={PICTURE[phase]} /> : null}
                </div>
                <div role="status" className="flex min-h-12 items-center justify-center gap-2 px-4 pb-3">
                    {phase === "broken" || phase === "fixing" || fixed ? (
                        <span
                            key={phase === "fixed" ? "fixed" : wrong ? "wrong" : "broken"}
                            className={`rounded-full px-3.5 py-1 text-center text-sm font-semibold motion-safe:animate-[swi-pop_0.35s_var(--ease-out-expo)] ${
                                fixed ? "bg-gm-lime text-gm-void" : "bg-gm-coral text-gm-void"
                            }`}>
                            {text(fixed ? scene.fixed : wrong && phase === "broken" ? WORDS.wrong : scene.broken)}
                        </span>
                    ) : null}
                </div>
            </div>

            <div className="flex flex-col gap-3 self-start px-5 pt-2 pb-5 sm:px-8 lg:col-start-1 lg:row-start-2">
                <div className="min-h-[5.5rem]">
                    {fixed ? (
                        <button
                            type="button"
                            onClick={onNext ?? onAgain}
                            className="btn-arcade btn-arcade-sm btn-arcade-night mt-8">
                            <RotateCcw aria-hidden="true" className="h-4 w-4" />
                            {text(onNext ? WORDS.next : WORDS.again)}
                        </button>
                    ) : (
                        <>
                            <p className="text-gm-ink-soft mb-3 text-sm font-semibold">{text(WORDS.move)}</p>
                            <div className="flex flex-wrap gap-3">
                                {scene.choices.map(choice => {
                                    const dead = wrong && !choice.right;
                                    return (
                                        <button
                                            key={choice.label.en}
                                            type="button"
                                            disabled={dead || phase === "fixing"}
                                            onClick={() => choose(choice.right === true)}
                                            className={`btn-arcade btn-arcade-sm btn-arcade-night max-w-full ${
                                                dead
                                                    ? "line-through motion-safe:animate-[swi-nope_0.4s_ease-in-out]"
                                                    : ""
                                            }`}>
                                            <span
                                                dir="auto"
                                                className="[font-family:var(--font-code)] [overflow-wrap:anywhere]">
                                                {text(choice.label)}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                        </>
                    )}
                </div>
                <div className="border-gm-line flex flex-wrap items-center justify-between gap-3 border-t-2 pt-4">
                    <p className="text-gm-ink-soft min-w-48 flex-1 text-sm text-pretty">{text(scene.course)}</p>
                    <a ref={play} href={href} className="btn-arcade btn-arcade-sm btn-arcade-lime">
                        <Play aria-hidden="true" className="h-4 w-4 rtl:-scale-x-100" />
                        {text(WORDS.play)}
                    </a>
                </div>
            </div>
        </>
    );
}

/** Code that appears letter by letter. */
function Typed({ line, delay = 0, className }: { line: string; delay?: number; className: string }) {
    const style: CSSProperties = {
        animationDuration: `${typing(line)}ms`,
        animationDelay: `${delay}ms`,
        animationTimingFunction: `steps(${line.length})`,
    };
    return (
        <code
            style={style}
            className={`min-w-0 [overflow-wrap:anywhere] whitespace-pre-wrap motion-safe:[animation-fill-mode:both] motion-safe:[animation-name:swi-type] ${className}`}>
            {line}
        </code>
    );
}
