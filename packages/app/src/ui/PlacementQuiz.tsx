"use client";

import { separator } from "@mastery/i18n/languages";
import { latinDigits } from "@mastery/i18n/numbers";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@mastery/ui/dialog";
import { ArrowRight, Check, Gauge, Timer, X } from "lucide-react";
import {
    useCallback,
    useEffect,
    useId,
    useRef,
    useState,
    type ComponentType,
    type KeyboardEvent,
    type MouseEvent,
    type ReactNode,
} from "react";

import type { CourseConfig, Tier } from "../defineApp";
import { coursesToOpenFor } from "../placement";
import {
    QUIZ_PER_TIER,
    QUIZ_SECONDS,
    quizStartCourse,
    quizTopics,
    sampleQuiz,
    scoreQuiz,
    type QuizItem,
    type QuizQuestion,
    type QuizResult,
} from "../quiz";
import { localize, type Localized } from "../registry";
import type { ProgressStore } from "../store";
import { createAppTranslator, type AppStringKey, type AppTranslate } from "../strings";
import { InlineText } from "./InlineText";

type LinkLike = ComponentType<{ href: string; className?: string; onClick?: () => void; children: ReactNode }>;

const DefaultLink: LinkLike = ({ href, className, onClick, children }) => (
    <a href={href} className={className} onClick={onClick}>
        {children}
    </a>
);

const LETTERS = ["A", "B", "C", "D"];

/** Seconds left at which a screen reader is told the time, so the clock is heard without reading every tick. */
const TIME_CALLS = [30, 10];

/** How many questions one run asks from this bank. */
export function quizLength(bank: readonly QuizQuestion[]): number {
    return (Object.keys(QUIZ_PER_TIER) as Tier[]).reduce(
        (sum, tier) => sum + Math.min(QUIZ_PER_TIER[tier], bank.filter(question => question.tier === tier).length),
        0,
    );
}

export interface QuizRunnerProps {
    bank: readonly QuizQuestion[];
    language: string;
    t: AppTranslate;
    /** `timedOut`: the clock ran out before every question was answered. */
    onDone: (result: QuizResult, timedOut: boolean) => void;
    onCancel?: () => void;
    /** Injected in tests. */
    random?: () => number;
    seconds?: number;
}

/**
 * One run of the quiz: sampled questions, one at a time, against a one-minute clock. A click answers
 * and moves on (no feedback in between, the clock is short); "I don't know" skips. When the time is up
 * the rest counts as not known. Keys 1 to 4 pick an option.
 *
 * The next question appears under the pointer the moment one is answered, so the second click of a
 * double click and a held-down key are ignored: they would answer a question nobody has read yet.
 */
export function QuizRunner({ bank, language, t, onDone, onCancel, random, seconds = QUIZ_SECONDS }: QuizRunnerProps) {
    // Sampled once per mount: a new run is a new mount.
    const [items] = useState<QuizItem[]>(() => sampleQuiz(bank, random));
    const [answers, setAnswers] = useState<(number | null)[]>([]);
    const [deadline] = useState(() => Date.now() + seconds * 1000);
    const [left, setLeft] = useState(seconds * 1000);
    const finished = useRef(false);
    const promptRef = useRef<HTMLParagraphElement>(null);

    const index = answers.length;
    const item = items[index];

    const finish = useCallback(
        (final: readonly (number | null)[], timedOut: boolean) => {
            if (finished.current) return;
            finished.current = true;
            onDone(scoreQuiz(items, final), timedOut);
        },
        [items, onDone],
    );

    const answer = (picked: number | null) => {
        if (finished.current) return;
        const next = [...answers, picked];
        setAnswers(next);
        if (next.length >= items.length) finish(next, false);
    };

    /** A click answers; the later clicks of a double or triple click (`detail` counts them) do not. */
    const answerOnClick = (picked: number | null) => (event: MouseEvent) => {
        if (event.detail > 1) return;
        answer(picked);
    };

    useEffect(() => {
        const tick = () => {
            const remaining = Math.max(0, deadline - Date.now());
            setLeft(remaining);
            if (remaining === 0) finish(answers, true);
        };
        const timer = window.setInterval(tick, 250);
        return () => window.clearInterval(timer);
    }, [deadline, answers, finish]);

    // Each question takes the focus, the first one too (the button that started the run is gone by
    // then), so a screen reader reads it and the keys 1 to 4 work at once.
    useEffect(() => {
        promptRef.current?.focus({ preventScroll: index === 0 });
    }, [index]);

    if (!item) return null;
    const { question, order } = item;
    const secondsLeft = Math.ceil(left / 1000);
    const share = left / (seconds * 1000);
    const urgent = secondsLeft <= 10;
    // The latest mark the clock has passed, said once each (the text only changes at a mark).
    const timeCall = TIME_CALLS.filter(mark => mark < seconds && secondsLeft <= mark).pop();

    const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
        // A held key repeats, and Ctrl+1 or Alt+1 belong to the browser.
        if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
        // A Persian or Hindi keyboard types its own digits.
        const position = Number(latinDigits(event.key)) - 1;
        if (!Number.isInteger(position) || position < 0 || position >= order.length) return;
        if (event.target instanceof HTMLElement && event.target.closest("input, textarea")) return;
        event.preventDefault();
        answer(order[position]!);
    };

    return (
        <div className="mt-4" onKeyDown={onKeyDown}>
            <div className="flex items-center justify-between gap-3 text-xs font-bold">
                <span className="text-gm-ink-dim">{t("quiz.progress", { index: index + 1, count: items.length })}</span>
                <span
                    role="timer"
                    aria-label={t("quiz.timeLabel")}
                    className={`inline-flex items-center gap-1 tabular-nums ${urgent ? "text-gm-coral" : "text-gm-ink-soft"}`}>
                    <Timer className="h-3.5 w-3.5" aria-hidden="true" />
                    {t("quiz.timeLeft", { seconds: secondsLeft })}
                </span>
                {/* A timer is silent by default (a tick a second would drown the question); these two
                    calls are not. */}
                <span role="status" className="sr-only">
                    {timeCall === undefined ? "" : t("quiz.timeCall", { seconds: timeCall })}
                </span>
            </div>
            <div className="bg-gm-void border-gm-line mt-2 h-2 overflow-hidden rounded-full border" aria-hidden="true">
                <div
                    className={`h-full origin-left transition-transform duration-300 ease-linear motion-reduce:transition-none rtl:origin-right ${
                        urgent ? "bg-gm-coral" : "bg-gm-cyan"
                    }`}
                    style={{ transform: `scaleX(${share})` }}
                />
            </div>

            <fieldset className="mt-4 min-w-0" key={question.id}>
                <legend className="sr-only">{t("quiz.progress", { index: index + 1, count: items.length })}</legend>
                <p ref={promptRef} tabIndex={-1} className="text-gm-ink font-semibold outline-none">
                    <InlineText text={question.prompt} language={language} />
                </p>
                {question.code && (
                    <pre
                        dir="ltr"
                        className="bg-gm-void border-gm-line text-gm-ink mt-2 overflow-x-auto rounded-[0.75rem] border px-3 py-2 font-mono text-sm [overflow-wrap:anywhere] whitespace-pre-wrap">
                        <code>{question.code}</code>
                    </pre>
                )}
                <div className="mt-3 grid gap-2">
                    {order.map((optionIndex, position) => (
                        <button
                            key={optionIndex}
                            type="button"
                            onClick={answerOnClick(optionIndex)}
                            className="group border-gm-line bg-gm-deep text-gm-ink hover:border-gm-cyan focus-visible:outline-gm-cyan flex min-h-11 cursor-pointer items-center gap-3 rounded-[0.85rem] border-2 px-3 py-2 text-start text-sm transition-colors duration-150 focus-visible:outline-2">
                            <span
                                className="border-gm-line text-gm-ink-dim group-hover:text-gm-cyan inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border text-xs font-bold"
                                aria-hidden="true">
                                {LETTERS[position]}
                            </span>
                            <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                                <InlineText text={question.options[optionIndex]!} language={language} />
                            </span>
                        </button>
                    ))}
                </div>
            </fieldset>

            <div className="mt-3 flex flex-wrap items-center gap-x-5">
                <button
                    type="button"
                    onClick={answerOnClick(null)}
                    className="text-gm-cyan hover:text-gm-ink focus-visible:outline-gm-cyan min-h-11 cursor-pointer text-sm underline underline-offset-4 focus-visible:outline-2">
                    {t("quiz.skip")}
                </button>
                {onCancel && (
                    <button
                        type="button"
                        onClick={() => {
                            finished.current = true;
                            onCancel();
                        }}
                        className="text-gm-ink-dim hover:text-gm-ink focus-visible:outline-gm-cyan min-h-11 cursor-pointer text-sm underline underline-offset-4 focus-visible:outline-2">
                        {t("quiz.cancel")}
                    </button>
                )}
            </div>
        </div>
    );
}

export interface QuizSummaryProps {
    result: QuizResult;
    language: string;
    t: AppTranslate;
    /** Whether the clock ran out before every question was answered. */
    timedOut?: boolean;
    /** What to do next (the recommendation and its start link), shown above the answer review. */
    action?: ReactNode;
}

function TopicList({
    items,
    tone,
    language,
}: {
    items: readonly Localized[];
    tone: "known" | "missed";
    language: string;
}) {
    return (
        <ul className="mt-1.5 flex flex-wrap gap-1.5">
            {items.map(topic => (
                <li
                    key={topic.en}
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                        tone === "known" ? "border-gm-lime-edge text-gm-lime" : "border-gm-line text-gm-ink-soft"
                    }`}>
                    {tone === "known" ? (
                        <Check className="h-3 w-3" aria-hidden="true" />
                    ) : (
                        <ArrowRight className="h-3 w-3 rtl:rotate-180" aria-hidden="true" />
                    )}
                    <InlineText text={topic} language={language} />
                </li>
            ))}
        </ul>
    );
}

/** What a run showed: the score, the topics known and still to learn, and every answer to look up. */
export function QuizSummary({ result, language, t, timedOut = false, action }: QuizSummaryProps) {
    const { known, missed } = quizTopics(result);
    const scoreRef = useRef<HTMLParagraphElement>(null);
    const timeUpId = useId();

    // The question that had the focus is gone. Where nothing else took it (it fell back to the page
    // or to the dialog around this), the score takes it, so a screen reader reads the result and Tab
    // goes on to the start link. A live region that arrives together with its text is often not read.
    useEffect(() => {
        const score = scoreRef.current;
        const active = document.activeElement;
        if (score && (!active || active === document.body || active.contains(score))) {
            score.focus({ preventScroll: true });
        }
    }, []);

    return (
        <div className="mt-4">
            <p
                ref={scoreRef}
                tabIndex={-1}
                aria-describedby={timedOut ? timeUpId : undefined}
                className="text-gm-ink flex items-center gap-2 text-lg font-bold outline-none">
                <Gauge className="text-gm-cyan h-5 w-5" aria-hidden="true" />
                {t("quiz.score", { correct: result.correct, total: result.total })}
            </p>
            {timedOut && (
                <p id={timeUpId} className="text-gm-ink-dim mt-1 text-sm">
                    {t("quiz.timeUp")}
                </p>
            )}

            <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div>
                    <h3 className="text-gm-ink text-sm font-semibold">{t("quiz.known")}</h3>
                    {known.length > 0 ? (
                        <TopicList items={known} tone="known" language={language} />
                    ) : (
                        <p className="text-gm-ink-dim mt-1 text-sm">{t("quiz.noneKnown")}</p>
                    )}
                </div>
                <div>
                    <h3 className="text-gm-ink text-sm font-semibold">{t("quiz.missed")}</h3>
                    {missed.length > 0 ? (
                        <TopicList items={missed} tone="missed" language={language} />
                    ) : (
                        <p className="text-gm-ink-dim mt-1 text-sm">{t("quiz.allKnown")}</p>
                    )}
                </div>
            </div>

            {action}

            <details className="group mt-3">
                <summary className="text-gm-cyan hover:text-gm-ink focus-visible:outline-gm-cyan min-h-11 cursor-pointer rounded py-2 text-sm underline underline-offset-4 focus-visible:outline-2">
                    {t("quiz.review")}
                </summary>
                <ol className="mt-1 grid gap-2.5">
                    {result.outcomes.map(({ question, picked, correct }) => (
                        <li key={question.id} className="border-gm-line rounded-[0.75rem] border px-3 py-2 text-sm">
                            <p className="text-gm-ink flex items-start gap-2 font-semibold">
                                {correct ? (
                                    <Check className="text-gm-lime mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                                ) : (
                                    <X className="text-gm-coral mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                                )}
                                <span className="min-w-0 [overflow-wrap:anywhere]">
                                    <InlineText text={question.prompt} language={language} />
                                </span>
                            </p>
                            {question.code && (
                                <code
                                    dir="ltr"
                                    className="text-gm-ink-soft mt-1 block font-mono text-xs [overflow-wrap:anywhere] whitespace-pre-wrap">
                                    {question.code}
                                </code>
                            )}
                            {!correct && (
                                <p className="text-gm-ink-dim mt-1">
                                    {t("quiz.yourAnswer")}:{" "}
                                    {picked === null ? (
                                        t("quiz.noAnswer")
                                    ) : (
                                        <InlineText text={question.options[picked]!} language={language} />
                                    )}
                                </p>
                            )}
                            <p className="text-gm-ink-soft mt-0.5">
                                {t("quiz.rightAnswer")}:{" "}
                                <InlineText text={question.options[question.answer]!} language={language} />
                            </p>
                        </li>
                    ))}
                </ol>
            </details>
        </div>
    );
}

/** The button that starts a run, with how many questions it asks. */
export function QuizStartButton({ count, t, onClick }: { count: number; t: AppTranslate; onClick: () => void }) {
    return (
        <button
            type="button"
            onClick={onClick}
            className="group border-gm-cyan-edge bg-gm-deep hover:border-gm-cyan focus-visible:outline-gm-cyan flex w-full cursor-pointer items-center gap-3 rounded-[0.85rem] border-2 px-4 py-3 text-start focus-visible:outline-2">
            <Timer className="text-gm-cyan h-5 w-5 shrink-0" aria-hidden="true" />
            <span className="min-w-0 flex-1">
                <span className="text-gm-ink block font-semibold">{t("quiz.start")}</span>
                <span className="text-gm-ink-soft block text-sm">{t("quiz.startHint", { count })}</span>
            </span>
            <ArrowRight
                className="text-gm-cyan h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none rtl:rotate-180 rtl:group-hover:-translate-x-0.5"
                aria-hidden="true"
            />
        </button>
    );
}

export interface QuizFlowProps {
    store: ProgressStore;
    language: string;
    t: AppTranslate;
    levelHref: (levelId: string) => string;
    Link?: LinkLike;
    /** Leaves the quiz (cancel, or "choose yourself" on the result). */
    onLeave: () => void;
    /** Called after the learner followed the start link and the result was saved. */
    onApplied?: () => void;
    random?: () => number;
}

/**
 * The quiz for an app built with `defineApp`: the run, then the result with a link into the course it
 * recommends. Following that link opens the courses on the way there and saves the tier (and the
 * score) as the placement answer. Progress already made is never touched.
 */
export function QuizFlow({
    store,
    language,
    t,
    levelHref,
    Link = DefaultLink,
    onLeave,
    onApplied,
    random,
}: QuizFlowProps) {
    const { app } = store;
    const bank = app.placement?.quiz ?? [];
    const [run, setRun] = useState(0);
    const [result, setResult] = useState<{ result: QuizResult; timedOut: boolean } | null>(null);

    if (!result) {
        return (
            <QuizRunner
                key={run}
                bank={bank}
                language={language}
                t={t}
                random={random}
                onCancel={onLeave}
                onDone={(done, timedOut) => setResult({ result: done, timedOut })}
            />
        );
    }

    const start: CourseConfig = quizStartCourse(app, result.result);
    const first = app.courseLevels(start)[0];
    const apply = () => {
        for (const id of coursesToOpenFor(app, start)) store.openCourse(id);
        store.setPlacement(result.result.tier, { correct: result.result.correct, total: result.result.total });
        onApplied?.();
    };

    const action = (
        <div className="mt-4 grid gap-2.5">
            <p className="text-gm-lime text-sm font-semibold">
                {t("placement.result", { tier: t(`tier.${result.result.tier}`) })}
            </p>
            {first && (
                <Link
                    href={levelHref(first.level.id)}
                    onClick={apply}
                    className="group border-gm-lime-edge bg-gm-deep focus-visible:outline-gm-cyan flex items-center gap-3 rounded-[0.85rem] border-2 px-4 py-3 focus-visible:outline-2">
                    <span className="min-w-0 flex-1">
                        <span className="text-gm-ink block font-semibold">
                            {t("quiz.startCourse", { course: localize(start.title, language) })}
                        </span>
                        <span className="text-gm-ink-soft block text-sm">
                            {t(`tier.${start.tier}`)}
                            {separator(language)}
                            {t("placement.levels", { count: app.courseLevels(start).length })}
                        </span>
                    </span>
                    <ArrowRight
                        className="text-gm-cyan h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none rtl:rotate-180 rtl:group-hover:-translate-x-0.5"
                        aria-hidden="true"
                    />
                </Link>
            )}
        </div>
    );

    return (
        <>
            <QuizSummary result={result.result} language={language} t={t} timedOut={result.timedOut} action={action} />
            <div className="mt-2 flex flex-wrap items-center gap-x-5">
                <button
                    type="button"
                    onClick={() => {
                        setResult(null);
                        setRun(current => current + 1);
                    }}
                    className="text-gm-cyan hover:text-gm-ink focus-visible:outline-gm-cyan min-h-11 cursor-pointer text-sm underline underline-offset-4 focus-visible:outline-2">
                    {t("quiz.retake")}
                </button>
                <button
                    type="button"
                    onClick={onLeave}
                    className="text-gm-ink-dim hover:text-gm-ink focus-visible:outline-gm-cyan min-h-11 cursor-pointer text-sm underline underline-offset-4 focus-visible:outline-2">
                    {t("quiz.choose")}
                </button>
            </div>
        </>
    );
}

export interface QuizDialogButtonProps {
    store: ProgressStore;
    language: string;
    levelHref: (levelId: string) => string;
    Link?: LinkLike;
    messages?: Partial<Record<AppStringKey, string>>;
    className?: string;
}

/**
 * The quiz any time later, e.g. on the home page next to the course map: a button that opens it in a
 * dialog. Renders nothing for an app without a quiz bank.
 */
export function QuizDialogButton({
    store,
    language,
    levelHref,
    Link,
    messages,
    className = "",
}: QuizDialogButtonProps) {
    const t = createAppTranslator(language, messages);
    const [open, setOpen] = useState(false);
    const [session, setSession] = useState(0);
    if (!store.app.placement?.quiz?.length) return null;
    return (
        <>
            <button
                type="button"
                onClick={() => {
                    setSession(current => current + 1);
                    setOpen(true);
                }}
                className={`border-gm-line bg-gm-deep text-gm-ink hover:border-gm-cyan focus-visible:outline-gm-cyan inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-[0.85rem] border-2 px-4 text-sm font-semibold focus-visible:outline-2 ${className}`}>
                <Timer className="text-gm-cyan h-4 w-4" aria-hidden="true" />
                {t("quiz.button")}
            </button>
            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent className="sm:max-w-xl" closeLabel={t("placement.dismiss")}>
                    <DialogHeader>
                        <DialogTitle>{t("quiz.dialogTitle")}</DialogTitle>
                        <DialogDescription>{t("quiz.dialogIntro")}</DialogDescription>
                    </DialogHeader>
                    <QuizFlow
                        key={session}
                        store={store}
                        language={language}
                        t={t}
                        levelHref={levelHref}
                        Link={Link}
                        onLeave={() => setOpen(false)}
                        onApplied={() => setOpen(false)}
                    />
                </DialogContent>
            </Dialog>
        </>
    );
}
