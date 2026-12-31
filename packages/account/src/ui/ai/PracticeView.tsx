"use client";

import { useEffect, useRef, useState } from "react";
import {
    ArrowLeft,
    ArrowRight,
    Briefcase,
    Check,
    Code2,
    Dumbbell,
    History,
    Loader2,
    Lock,
    MessageCircleQuestion,
    Presentation,
    RotateCcw,
    X,
} from "lucide-react";

import { Button } from "@mastery/ui/button";
import { cn } from "@mastery/ui/cn";

import { AI_MODE_COST, AI_ROUND_VARIANTS, type AiSessionKind, type InterviewSetup as Setup } from "../../ai";
import { learnerProgress, pageContext, useAiPageState } from "../../aiContext";
import {
    countRound,
    dueCards,
    parseRound,
    recordAnswer,
    shuffled,
    useReviewDeck,
    type PracticeQuestion,
} from "../../aiPractice";
import type { AiTranslate } from "../../aiStrings";
import { snippetSize } from "../../code/snippet";
import { InterviewSetup } from "./InterviewSetup";
import { AiInline, AiMarkdown } from "./markdown";
import { SnippetEditor } from "./SnippetEditor";
import { ProTag, type Icon } from "./parts";
import type { Tutor } from "./useTutor";

/** Questions in a round, as the Worker asks the model for. */
const ROUND_LENGTH = 5;

/**
 * Practice: rounds of questions, the ones that went wrong last time, and the exercises that are a
 * conversation (those open in the chat). All Pro, except looking at them.
 */
export function PracticeView({
    tutor,
    inLevel,
    active,
    sessionBusy,
    onSession,
    onReview,
    onAsk,
    onPro,
}: {
    tutor: Tutor;
    inLevel: boolean;
    active: boolean;
    sessionBusy: boolean;
    onSession(kind: AiSessionKind, setup?: Setup): void;
    onReview(code: string): void;
    /** Ask about a question in the chat. */
    onAsk(text: string): void;
    onPro(): void;
}) {
    const { app, t, trial } = tutor;
    const { level, learner } = useAiPageState();
    const [view, setView] = useState<"home" | "quiz" | "code" | "interview">("home");
    const [questions, setQuestions] = useState<readonly PracticeQuestion[]>([]);
    const [source, setSource] = useState<"round" | "deck">("round");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    /** Tells one round's question view from the next one's. */
    const [run, setRun] = useState(0);
    const abort = useRef<AbortController | null>(null);
    const deck = useReviewDeck(app);
    const due = dueCards(deck);
    useEffect(() => () => abort.current?.abort(), []);

    const startRound = async () => {
        abort.current?.abort();
        const controller = new AbortController();
        abort.current = controller;
        setSource("round");
        setQuestions([]);
        setError(null);
        setLoading(true);
        setRun(current => current + 1);
        setView("quiz");
        // The round is about the level's idea, not about the attempt: without it everybody shares the round.
        const page = { ...pageContext(level, learner), attempt: "", feedback: undefined, location: undefined };
        const progress = inLevel ? "" : learnerProgress(learner);
        const played = inLevel ? countRound(app, window.location.pathname + window.location.search) : 0;
        const mixed: PracticeQuestion[] = [];
        let text = "";
        const take = () => {
            const all = parseRound(text);
            if (all.length <= mixed.length) return;
            mixed.push(...all.slice(mixed.length).map(question => shuffled(question)));
            setQuestions([...mixed]);
        };
        const result = await tutor.ask(
            {
                mode: "round",
                page,
                messages: [],
                variant: played % AI_ROUND_VARIANTS,
                ...(progress ? { progress } : {}),
            },
            delta => {
                text += delta;
                take();
            },
            controller.signal,
        );
        if (controller.signal.aborted) return;
        setLoading(false);
        if (result.ok) {
            text = result.text;
            take();
        }
        if (!mixed.length) setError(result.ok ? t("errorGeneric") : tutor.errorText(result.code));
    };

    const startDeck = () => {
        abort.current?.abort();
        setSource("deck");
        setError(null);
        setLoading(false);
        setQuestions(due.slice(0, 10).map(card => shuffled(card)));
        setRun(current => current + 1);
        setView("quiz");
    };

    const home = () => {
        abort.current?.abort();
        setLoading(false);
        setView("home");
    };

    if (view === "interview") {
        return (
            <>
                <BackRow t={t} onBack={home}>
                    <h3 className="text-gm-ink text-sm font-semibold">{t("interview")}</h3>
                </BackRow>
                <div className="gm-scroll flex-1 overflow-y-auto px-4 py-4">
                    <InterviewSetup
                        t={t}
                        language={tutor.language}
                        disabled={trial || sessionBusy || !tutor.affordable("session")}
                        onStart={setup => {
                            home();
                            onSession("interview", setup);
                        }}
                    />
                </div>
            </>
        );
    }
    if (view === "quiz") {
        return (
            <Quiz
                key={run}
                t={t}
                active={active}
                questions={questions}
                total={source === "round" && loading ? ROUND_LENGTH : questions.length}
                loading={loading}
                error={error}
                onAnswer={(question, correct) => recordAnswer(app, question, correct)}
                onAsk={onAsk}
                onAgain={source === "round" ? () => void startRound() : due.length ? startDeck : null}
                againDisabled={source === "round" && !tutor.affordable("round")}
                onBack={home}
            />
        );
    }
    if (view === "code") {
        return (
            <OwnCode
                language={tutor.language}
                t={t}
                disabled={!tutor.affordable("review")}
                onBack={home}
                onSend={code => {
                    setView("home");
                    onReview(code);
                }}
            />
        );
    }

    const pro = (start: () => void) => (trial ? onPro : start);
    return (
        <div className="gm-scroll flex-1 space-y-5 overflow-y-auto px-4 py-4">
            <section className="group bg-gm-deep overflow-hidden rounded-2xl px-4 py-5">
                <div className="mb-3 flex items-center gap-4" aria-hidden="true">
                    <Briefcase className="text-gm-lime size-5 shrink-0" />
                    <div className="flex h-6 flex-1 items-center justify-end gap-1 overflow-hidden">
                        {[
                            5, 9, 14, 9, 5, 9, 6, 13, 22, 17, 8, 4, 8, 12, 16, 24, 16, 11, 7, 5, 9, 14, 20, 16, 9, 5, 8,
                            6,
                        ].map((height, index) => (
                            <span
                                key={index}
                                className={cn(
                                    "w-1 shrink rounded-full motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-focus-within:scale-y-50 motion-safe:group-hover:scale-y-50 motion-safe:starting:scale-y-0",
                                    index < 12 ? "bg-gm-grape-hi" : "bg-gm-lime",
                                )}
                                style={{ height, transitionDelay: index * 14 + "ms" }}
                            />
                        ))}
                    </div>
                </div>
                <h3 className="text-gm-ink text-xl leading-snug font-semibold">{t("interview")}</h3>
                <p className="text-gm-ink-soft mt-1 text-sm leading-relaxed">{t("interviewIntro")}</p>
                <Button
                    type="button"
                    className="mt-4"
                    disabled={!trial && (sessionBusy || !tutor.affordable("session"))}
                    onClick={pro(() => setView("interview"))}>
                    {t("interviewStart")}
                    {trial ? (
                        <Lock className="size-4" aria-hidden="true" />
                    ) : (
                        <ArrowRight className="size-4 rtl:-scale-x-100" aria-hidden="true" />
                    )}
                </Button>
            </section>
            <div className="divide-gm-line divide-y">
                <Exercise
                    icon={Dumbbell}
                    title={t("round")}
                    text={inLevel ? t("roundLevel") : t("roundProgress")}
                    note={t("costs", { count: AI_MODE_COST.round })}
                    locked={trial}
                    disabled={!trial && !tutor.affordable("round")}
                    onClick={pro(() => void startRound())}
                />
                <Exercise
                    icon={History}
                    title={t("deck")}
                    text={
                        due.length
                            ? t(due.length === 1 ? "deckDueOne" : "deckDue", { count: due.length })
                            : deck.length
                              ? t("deckLater")
                              : t("deckEmpty")
                    }
                    note={t("costsNothing")}
                    locked={trial && !deck.length}
                    disabled={!due.length && !(trial && !deck.length)}
                    onClick={trial && !deck.length ? onPro : startDeck}
                />
                <Exercise
                    icon={Presentation}
                    title={t("teach")}
                    text={t("teachText")}
                    locked={trial}
                    disabled={!trial && (sessionBusy || !tutor.affordable("session"))}
                    onClick={pro(() => onSession("teach"))}
                />
                <Exercise
                    icon={Code2}
                    title={t("review")}
                    text={t("reviewText")}
                    note={t("costs", { count: AI_MODE_COST.review })}
                    locked={trial}
                    disabled={!trial && !tutor.affordable("review")}
                    onClick={pro(() => setView("code"))}
                />
            </div>
        </div>
    );
}

function Exercise({
    icon: Icon,
    title,
    text,
    note,
    locked,
    disabled,
    onClick,
}: {
    icon: Icon;
    title: string;
    text: string;
    /** What it costs. */
    note?: string;
    locked: boolean;
    disabled: boolean;
    onClick(): void;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            disabled={disabled}
            className="enabled:hover:bg-gm-deep focus-visible:outline-gm-cyan flex w-full cursor-pointer items-start gap-3 px-2 py-3 text-start transition-colors focus-visible:outline-3 focus-visible:outline-offset-2 disabled:cursor-default motion-reduce:transition-none">
            <span className="grid h-8 w-8 shrink-0 place-items-center">
                <Icon className="text-gm-gold h-4 w-4" aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="text-gm-ink text-sm leading-snug font-semibold">{title}</span>
                    {locked ? <ProTag /> : note && <span className="text-gm-ink-dim text-[0.7rem]">{note}</span>}
                </span>
                <span className="text-gm-ink-dim mt-0.5 block text-xs leading-relaxed">{text}</span>
            </span>
            {locked && <Lock className="text-gm-ink-dim mt-1 h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
        </button>
    );
}

function BackRow({ t, onBack, children }: { t: AiTranslate; onBack(): void; children?: React.ReactNode }) {
    return (
        <div className="border-gm-line flex min-h-12 items-center gap-2 border-b-2 px-2 py-1.5">
            <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-9 w-9"
                title={t("back")}
                aria-label={t("back")}
                onClick={onBack}>
                <ArrowLeft className="h-4 w-4 rtl:-scale-x-100" aria-hidden="true" />
            </Button>
            {children}
        </div>
    );
}

const LETTERS = ["A", "B", "C", "D", "E", "F"];

function Quiz({
    t,
    active,
    questions,
    total,
    loading,
    error,
    onAnswer,
    onAsk,
    onAgain,
    againDisabled,
    onBack,
}: {
    t: AiTranslate;
    active: boolean;
    questions: readonly PracticeQuestion[];
    total: number;
    /** More questions are on their way. */
    loading: boolean;
    error: string | null;
    onAnswer(question: PracticeQuestion, correct: boolean): void;
    onAsk(text: string): void;
    onAgain: (() => void) | null;
    againDisabled: boolean;
    onBack(): void;
}) {
    const [index, setIndex] = useState(0);
    const [picked, setPicked] = useState<number | null>(null);
    const [results, setResults] = useState<readonly boolean[]>([]);
    const next = useRef<HTMLButtonElement>(null);
    const heading = useRef<HTMLDivElement>(null);
    const question = questions[index];
    const over = !question && !loading;
    const right = results.filter(Boolean).length;

    useEffect(() => {
        if (active && picked !== null) next.current?.focus();
    }, [active, picked]);

    const answer = (option: number) => {
        if (!question || picked !== null) return;
        const correct = option === question.answer;
        setPicked(option);
        setResults(all => [...all, correct]);
        onAnswer(question, correct);
    };
    const goOn = () => {
        setPicked(null);
        setIndex(current => current + 1);
        heading.current?.focus();
    };

    return (
        <>
            <BackRow t={t} onBack={onBack}>
                {!over && (
                    <div
                        ref={heading}
                        tabIndex={-1}
                        className="flex min-w-0 flex-1 items-center gap-3 pe-2 outline-none"
                        aria-label={t("sessionStep", { count: index + 1, total })}>
                        <span className="text-gm-ink-dim shrink-0 text-xs font-semibold" aria-hidden="true">
                            {t("sessionStep", { count: Math.min(index + 1, total), total })}
                        </span>
                        <span className="flex flex-1 gap-1" aria-hidden="true">
                            {Array.from({ length: total }, (_, n) => (
                                <span
                                    key={n}
                                    className={cn(
                                        "h-1.5 flex-1 rounded-full transition-colors duration-200",
                                        results[n] === true
                                            ? "bg-gm-lime"
                                            : results[n] === false
                                              ? "bg-gm-coral"
                                              : n === index
                                                ? "bg-gm-grape-hi"
                                                : "bg-gm-line",
                                    )}
                                />
                            ))}
                        </span>
                    </div>
                )}
            </BackRow>
            <div className="gm-scroll flex-1 overflow-y-auto px-4 py-4">
                {error ? (
                    <p className="text-gm-coral text-sm leading-relaxed" role="alert">
                        {error}
                    </p>
                ) : over ? (
                    <div className="space-y-4">
                        <h3 className="text-gm-ink text-lg leading-snug font-semibold">
                            {t("roundScore", { count: right, total: questions.length })}
                        </h3>
                        <p className="text-gm-ink-soft text-sm leading-relaxed">
                            {right === questions.length ? t("roundPerfect") : t("roundKept")}
                        </p>
                        {right < questions.length && (
                            <ul className="space-y-1.5">
                                {questions.map((missed, n) =>
                                    results[n] === false ? (
                                        <li key={n} className="text-gm-ink-soft flex items-start gap-2 text-sm">
                                            <X className="text-gm-coral mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                                            <span>{missed.topic || <AiInline text={missed.q} />}</span>
                                        </li>
                                    ) : null,
                                )}
                            </ul>
                        )}
                        <div className="flex flex-wrap gap-2 pt-1">
                            {onAgain && (
                                <Button type="button" onClick={onAgain} disabled={againDisabled}>
                                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                                    {t("roundAgain")}
                                </Button>
                            )}
                            <Button type="button" variant="outline" onClick={onBack}>
                                {t("roundDone")}
                            </Button>
                        </div>
                    </div>
                ) : question ? (
                    <div className="space-y-4">
                        {question.topic && (
                            <p className="text-gm-ink-dim text-xs font-semibold">
                                <AiInline text={question.topic} />
                            </p>
                        )}
                        <div className="text-gm-ink text-[0.95rem] leading-relaxed font-semibold" dir="auto">
                            <AiMarkdown text={question.q} t={t} />
                        </div>
                        <ul className="space-y-2">
                            {question.options.map((option, n) => {
                                const correct = n === question.answer;
                                const shown = picked !== null;
                                return (
                                    <li key={n}>
                                        <button
                                            type="button"
                                            disabled={shown}
                                            onClick={() => answer(n)}
                                            className={cn(
                                                "border-gm-line bg-gm-void text-gm-ink-soft focus-visible:outline-gm-cyan flex w-full items-start gap-3 rounded-xl border-2 px-3 py-2.5 text-start text-sm leading-relaxed transition-colors duration-200 focus-visible:outline-3 focus-visible:outline-offset-2",
                                                !shown && "hover:border-gm-grape-hi hover:text-gm-ink cursor-pointer",
                                                shown && correct && "border-gm-lime-edge bg-gm-deep text-gm-ink",
                                                shown &&
                                                    n === picked &&
                                                    !correct &&
                                                    "border-gm-coral-edge bg-gm-deep text-gm-ink",
                                            )}>
                                            <span className="text-gm-ink-dim w-4 shrink-0 font-mono font-semibold">
                                                {shown && correct ? (
                                                    <Check className="text-gm-lime mt-1 h-4 w-4" aria-hidden="true" />
                                                ) : shown && n === picked ? (
                                                    <X className="text-gm-coral mt-1 h-4 w-4" aria-hidden="true" />
                                                ) : (
                                                    LETTERS[n]
                                                )}
                                            </span>
                                            <span className="min-w-0 flex-1 [overflow-wrap:anywhere]" dir="auto">
                                                <AiInline text={option} />
                                            </span>
                                            {shown && correct && <span className="sr-only">{t("answerRight")}</span>}
                                        </button>
                                    </li>
                                );
                            })}
                        </ul>
                        {picked !== null && (
                            <div className="space-y-3" role="status">
                                <div className="gm-inset text-gm-ink-soft px-3.5 py-2.5 text-sm leading-relaxed">
                                    <p
                                        className={cn(
                                            "mb-1 font-semibold",
                                            picked === question.answer ? "text-gm-lime" : "text-gm-coral",
                                        )}>
                                        {picked === question.answer ? t("answerCorrect") : t("answerWrong")}
                                    </p>
                                    {question.why && (
                                        <div dir="auto">
                                            <AiMarkdown text={question.why} t={t} />
                                        </div>
                                    )}
                                </div>
                                <div className="flex flex-wrap items-center gap-2">
                                    <Button ref={next} type="button" onClick={goOn}>
                                        {index + 1 < total ? t("nextQuestion") : t("showResult")}
                                    </Button>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        onClick={() =>
                                            onAsk(
                                                t("askAboutText", {
                                                    question: question.q,
                                                    answer: question.options[question.answer]!,
                                                }),
                                            )
                                        }>
                                        <MessageCircleQuestion className="h-4 w-4" aria-hidden="true" />
                                        {t("askAbout")}
                                    </Button>
                                </div>
                            </div>
                        )}
                    </div>
                ) : (
                    <p className="text-gm-ink-dim flex items-center gap-2 text-sm" role="status">
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        {index === 0 ? t("roundWriting") : t("roundNext")}
                    </p>
                )}
            </div>
        </>
    );
}

/** Code or an error message from the learner's own project. */
function OwnCode({
    language,
    t,
    disabled,
    onSend,
    onBack,
}: {
    language: string;
    t: AiTranslate;
    disabled: boolean;
    onSend(code: string): void;
    onBack(): void;
}) {
    const [code, setCode] = useState("");
    const { lines, tooLong } = snippetSize(code);
    const ready = lines > 0 && !tooLong;
    return (
        <>
            <BackRow t={t} onBack={onBack}>
                <h3 className="text-gm-ink text-sm font-semibold">{t("review")}</h3>
            </BackRow>
            <form
                className="flex flex-1 flex-col gap-3 overflow-y-auto px-4 py-4"
                onSubmit={event => {
                    event.preventDefault();
                    if (ready) onSend(code);
                }}>
                <p className="text-gm-ink-soft text-sm leading-relaxed">{t("reviewIntro")}</p>
                <SnippetEditor
                    code={code}
                    onChange={setCode}
                    cost={AI_MODE_COST.review}
                    affordable={!disabled}
                    language={language}
                    t={t}
                    className="h-64"
                />
                <Button type="submit" className="self-start" disabled={disabled || !ready}>
                    {t("reviewSend")}
                </Button>
            </form>
        </>
    );
}
