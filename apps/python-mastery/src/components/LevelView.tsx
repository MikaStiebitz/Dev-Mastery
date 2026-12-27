"use client";

import { isLevelUnlocked, nextOpenLevel, newlyEarned, starsFor } from "@mastery/app";
import { GuideLevelLink } from "@mastery/app/GuideLevelLink";
import { Names } from "@mastery/app/Names";
import { localize } from "@mastery/app/registry";
import { separator } from "@mastery/i18n/languages";
import { ArrowRight, CheckCircle2, Lightbulb, Lock, Play, RotateCcw, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useMemo, useRef, useState } from "react";

import { pythonApp } from "~/app.config";
import { findLevel } from "~/content";
import { guideForLevel } from "~/content/guides";
import { programText } from "~/content/program";
import { useI18n } from "~/contexts/LanguageContext";
import { inputLines, typedExpression, useDraft } from "~/lib/drafts";
import { guidePath } from "~/lib/guides";
import { usePython, warmUpPython } from "~/lib/engine";
import { levelPath, levelPosition } from "~/lib/levels";
import { progressStore, useHydrated, useProgress } from "~/lib/progress";
import { showResults } from "~/lib/scroll";
import { useGrading } from "~/lib/useGrading";
import { useLevelFunnel } from "~/lib/useLevelFunnel";

import { Console } from "./Console";
import { Editor } from "./Editor";
import { PageLayout } from "./layout/PageLayout";
import { Inline, RichText } from "./RichText";
import { StarRow } from "./StarRow";
import { TestResults } from "./TestResults";

/**
 * One level: the lesson and the task on the left, the editor, the console and the tests on the right
 * (stacked on a phone). "Run" tries the code with your own input; "Check" grades it against every
 * test, hidden ones included. Stars come from how many checks failed before the one that passed.
 */
export function LevelView({ levelId }: { levelId: string }) {
    const content = findLevel(levelId);
    const position = levelPosition(levelId);
    const { t, pick, language } = useI18n();
    const progress = useProgress();
    const hydrated = useHydrated();
    const grading = useGrading();
    const python = usePython();
    const editorHelp = useId();

    const { code, setCode, reset } = useDraft(
        `level:${levelId}`,
        content ? programText(content.starter, language) : "",
    );
    const firstVisible = content?.tests.find(test => !test.hidden);
    const [stdin, setStdin] = useState("");
    const [expression, setExpression] = useState("");
    const [tryItOpen, setTryItOpen] = useState(false);
    const [hintShown, setHintShown] = useState(false);
    const [mistakes, setMistakes] = useState(0);
    const [solved, setSolved] = useState<{ stars: 1 | 2 | 3; earned: readonly string[] } | null>(null);
    const resultRef = useRef<HTMLDivElement>(null);
    const solvedRef = useRef<HTMLElement>(null);

    const { noteAttempt, noteReset } = useLevelFunnel({
        level: position ? { id: levelId, course: position.course.id, number: position.number } : undefined,
        hintShown,
        solvedStars: solved?.stars,
    });

    // The first visible test's inputs are what Run starts with; the learner can change both.
    useEffect(() => {
        setStdin(firstVisible?.stdin?.join("\n") ?? "");
        setExpression(firstVisible?.call ?? "");
        setTryItOpen(
            Boolean(firstVisible?.stdin?.length) ||
                Boolean(content?.tests.some(test => !test.hidden && test.call !== undefined)),
        );
        setHintShown(false);
        setMistakes(0);
        setSolved(null);
        grading.clear();
        // eslint-disable-next-line react-hooks/exhaustive-deps -- reset only when the level changes
    }, [levelId]);

    // Python takes a moment to load the first time: start now, so Run is quick by the time it is pressed.
    useEffect(() => warmUpPython(), []);

    const done = hydrated ? progress.levels[levelId] : undefined;
    // A level that a guide ends in is always open: its reader comes from a search result with nothing solved.
    const unlocked = !hydrated || Boolean(guideForLevel(levelId)) || isLevelUnlocked(pythonApp, progress, levelId);

    const visibleTests = useMemo(() => content?.tests ?? [], [content]);
    const usesCall = visibleTests.some(test => !test.hidden && test.call !== undefined);

    if (!content || !position) return null;
    const { course, number, total, next } = position;
    const nextLevel = next ?? undefined;
    const open = nextOpenLevel(pythonApp, progress, course);

    const onRun = async () => {
        const outcome = await grading.execute({
            code,
            stdin: inputLines(stdin),
            setup: firstVisible?.setup,
            call: usesCall && expression.trim() !== "" ? typedExpression(expression) : undefined,
        });
        if (!outcome || outcome.unavailable) return;
        noteAttempt(!outcome.ok);
        // input() ran out of lines: the box to put them in must not stay folded away.
        if (outcome.error?.type === "EOFError") setTryItOpen(true);
    };

    const guide = guideForLevel(levelId);

    const onCheck = async () => {
        const result = await grading.check(content, code);
        if (!result) return;
        noteAttempt(!result.passed);
        if (result.passed) {
            const stars = starsFor(mistakes);
            const before = progressStore.read();
            const after = progressStore.complete(levelId, stars);
            setSolved({ stars: after.levels[levelId]?.stars ?? stars, earned: newlyEarned(pythonApp, before, after) });
        } else {
            setMistakes(count => count + 1);
        }
        // The tests sit below the console: bring the answer (or the solved panel) into view.
        requestAnimationFrame(() => showResults(result.passed ? solvedRef.current : resultRef.current));
    };

    const onReset = () => {
        noteReset();
        reset();
        grading.clear();
        setSolved(null);
    };

    if (!unlocked) {
        return (
            <PageLayout>
                <section className="container mx-auto flex max-w-2xl flex-col items-center gap-4 px-4 py-20 text-center">
                    <Lock className="text-gm-gold h-10 w-10" aria-hidden="true" />
                    <h1 className="font-display text-gm-ink text-2xl [overflow-wrap:anywhere]">
                        <Names text={pick(content.title)} language={language} />
                    </h1>
                    <p className="text-gm-ink-soft">{t("level.locked")}</p>
                    {open && (
                        <Link href={levelPath(open.level.id)} className="btn-arcade btn-arcade-lime">
                            {t("level.goToOpen", { title: pick(open.level.title) })}
                            <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                        </Link>
                    )}
                </section>
            </PageLayout>
        );
    }

    const busy = grading.busy;

    return (
        <PageLayout>
            <article className="container mx-auto px-4 py-6 sm:py-8">
                <header className="mb-5">
                    <p className="text-gm-cyan text-xs font-bold tracking-widest uppercase">
                        <Link
                            href="/#courses"
                            className="focus-visible:outline-gm-cyan hover:underline focus-visible:outline-2">
                            {localize(course.title, language)}
                        </Link>
                        {separator(language)}
                        {t("level.number", { number, total })}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-3">
                        <h1 className="font-display text-gm-ink text-2xl [overflow-wrap:anywhere] sm:text-3xl">
                            <Names text={pick(content.title)} language={language} />
                        </h1>
                        {done && <StarRow stars={done.stars} label={t("level.stars", { stars: done.stars })} />}
                    </div>
                    {guide && <GuideLevelLink guide={guide} href={guidePath(guide.slug)} Link={Link} />}
                </header>

                <div className="grid gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
                    <div className="grid content-start gap-4">
                        <section className="gm-panel p-4 sm:p-5" aria-label={t("level.lesson")}>
                            <h2 className="font-display text-gm-ink mb-2 text-lg">{t("level.lesson")}</h2>
                            <RichText
                                text={pick(content.lesson)}
                                className="text-gm-ink-soft text-sm leading-relaxed"
                            />
                        </section>
                        <section
                            className="border-gm-cyan-edge bg-gm-night rounded-[1rem] border-2 p-4 sm:p-5"
                            aria-label={t("level.task")}>
                            <h2 className="font-display text-gm-cyan mb-2 text-lg">{t("level.task")}</h2>
                            <RichText text={pick(content.task)} className="text-gm-ink text-sm leading-relaxed" />
                            {hintShown ? (
                                <p className="border-gm-gold-edge text-gm-ink-soft mt-3 flex items-start gap-2 rounded-[0.6rem] border-2 px-3 py-2 text-sm">
                                    <Lightbulb className="text-gm-gold mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                                    <span className="min-w-0">
                                        <Inline text={pick(content.hint)} />
                                    </span>
                                </p>
                            ) : (
                                <button
                                    type="button"
                                    onClick={() => setHintShown(true)}
                                    className="text-gm-gold hover:text-gm-ink focus-visible:outline-gm-cyan mt-3 inline-flex cursor-pointer items-center gap-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2">
                                    <Lightbulb className="h-4 w-4" aria-hidden="true" />
                                    {t("level.showHint")}
                                </button>
                            )}
                        </section>
                    </div>

                    <div className="grid content-start gap-4">
                        <section aria-label={t("editor.title")}>
                            <div className="border-gm-line bg-gm-void h-72 overflow-hidden rounded-[0.8rem] border-2 sm:h-80">
                                <Editor
                                    value={code}
                                    onChange={setCode}
                                    onRun={() => void onRun()}
                                    label={t("editor.label")}
                                    describedBy={editorHelp}
                                    autoFocus
                                />
                            </div>
                            <p id={editorHelp} className="text-gm-ink-dim mt-1.5 text-xs">
                                <span className="pointer-coarse:hidden">{t("editor.keys")}</span>
                                <span className="pointer-fine:hidden">{t("editor.keysTouch")}</span>
                            </p>

                            <div className="mt-3 flex flex-wrap items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => void onRun()}
                                    disabled={busy}
                                    className="btn-arcade btn-arcade-night btn-arcade-sm">
                                    <Play className="h-4 w-4" aria-hidden="true" />
                                    {t("editor.run")}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => void onCheck()}
                                    disabled={busy}
                                    className="btn-arcade btn-arcade-lime btn-arcade-sm">
                                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                                    {t("editor.check")}
                                </button>
                                <button
                                    type="button"
                                    onClick={onReset}
                                    disabled={busy}
                                    className="text-gm-ink-dim hover:text-gm-ink focus-visible:outline-gm-cyan ms-auto inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full px-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50">
                                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                                    {t("editor.reset")}
                                </button>
                            </div>

                            {firstVisible?.setup && (
                                <p className="text-gm-ink-dim mt-3 text-xs">{t("editor.runGiven")}</p>
                            )}

                            <details
                                className="mt-3"
                                open={tryItOpen}
                                onToggle={event => setTryItOpen(event.currentTarget.open)}>
                                <summary className="text-gm-ink-soft hover:text-gm-ink focus-visible:outline-gm-cyan cursor-pointer text-sm font-semibold focus-visible:outline-2">
                                    {t("editor.tryIt")}
                                </summary>
                                <div className="mt-2 grid gap-3 sm:grid-cols-2">
                                    <label className="text-gm-ink-soft grid gap-1 text-xs font-semibold">
                                        {t("editor.stdin")}
                                        <textarea
                                            value={stdin}
                                            onChange={event => setStdin(event.target.value)}
                                            rows={3}
                                            spellCheck={false}
                                            className="border-gm-line bg-gm-void text-gm-ink focus-visible:outline-gm-cyan rounded-[0.5rem] border-2 p-2 [font-family:var(--font-code)] text-xs focus-visible:outline-2"
                                        />
                                        <span className="text-gm-ink-dim font-normal">{t("editor.stdinHelp")}</span>
                                    </label>
                                    {usesCall && (
                                        <label className="text-gm-ink-soft grid content-start gap-1 text-xs font-semibold">
                                            {t("editor.expression")}
                                            <input
                                                value={expression}
                                                onChange={event => setExpression(event.target.value)}
                                                dir="ltr"
                                                spellCheck={false}
                                                className="border-gm-line bg-gm-void text-gm-ink focus-visible:outline-gm-cyan min-h-10 rounded-[0.5rem] border-2 px-2 [font-family:var(--font-code)] text-xs focus-visible:outline-2"
                                            />
                                            <span className="text-gm-ink-dim font-normal">
                                                {t("editor.expressionHelp")}
                                            </span>
                                        </label>
                                    )}
                                </div>
                            </details>
                        </section>

                        <Console outcome={grading.outcome} running={grading.running} python={python} />

                        <div ref={resultRef} className="grid scroll-mt-20 gap-3">
                            {grading.failure?.kind === "engine" && (
                                <p role="alert" className="text-gm-coral text-sm">
                                    {t("level.engineFailure", { message: grading.failure.message })}
                                </p>
                            )}
                            {grading.checking !== null && python.loading && (
                                <p className="text-gm-ink-dim text-sm">
                                    {python.restarting ? t("console.restarting") : t("console.loading")}
                                </p>
                            )}
                            <TestResults tests={visibleTests} grade={grading.grade} checking={grading.checking} />
                            <p className="text-gm-ink-dim text-xs">{t("tests.hiddenNote")}</p>
                        </div>

                        {solved && (
                            <section
                                ref={solvedRef}
                                role="status"
                                className="border-gm-lime-edge bg-gm-lime text-gm-void scroll-mt-20 rounded-[1rem] border-2 p-4 sm:p-5">
                                <div className="flex flex-wrap items-center gap-3">
                                    <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
                                    <h2 className="font-display text-xl">{t("level.solved")}</h2>
                                    <StarRow
                                        stars={solved.stars}
                                        tone="onLime"
                                        label={t("level.stars", { stars: solved.stars })}
                                        className="ms-auto"
                                    />
                                </div>
                                <p className="mt-1 text-sm font-semibold">
                                    {t("level.xp", { xp: pythonApp.xpPerLevel })}
                                    {mistakes > 0
                                        ? `${separator(language)}${mistakes === 1 ? t("level.mistakes.one") : t("level.mistakes.other", { count: mistakes })}`
                                        : ""}
                                </p>
                                {solved.earned.length > 0 && (
                                    <ul className="mt-2 grid gap-1 text-sm font-semibold">
                                        {solved.earned.map(id => {
                                            const achievement = pythonApp.achievements?.find(entry => entry.id === id);
                                            return achievement ? (
                                                <li key={id}>
                                                    {t("level.achievement", { title: pick(achievement.title) })}
                                                </li>
                                            ) : null;
                                        })}
                                    </ul>
                                )}
                                <div className="mt-3 flex flex-wrap gap-2">
                                    {nextLevel ? (
                                        <Link
                                            href={levelPath(nextLevel.level.id)}
                                            className="btn-arcade btn-arcade-night btn-arcade-sm">
                                            {t("level.next")}
                                            <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                                        </Link>
                                    ) : (
                                        <Link
                                            href={`/exam/${course.id}/`}
                                            className="btn-arcade btn-arcade-night btn-arcade-sm">
                                            {t("level.toExam")}
                                            <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                                        </Link>
                                    )}
                                    <Link href="/#courses" className="btn-arcade btn-arcade-night btn-arcade-sm">
                                        {t("level.backToCourses")}
                                    </Link>
                                </div>
                            </section>
                        )}
                        {!solved && done && nextLevel && (
                            <Link
                                href={levelPath(nextLevel.level.id)}
                                className="text-gm-cyan inline-flex items-center gap-2 text-sm font-semibold hover:underline">
                                {t("level.next")}
                                <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                            </Link>
                        )}
                    </div>
                </div>
            </article>
        </PageLayout>
    );
}
