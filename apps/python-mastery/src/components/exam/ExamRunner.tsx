"use client";

import { courseCertificate } from "@mastery/app/certificate";
import { isCourseComplete, newlyEarned } from "@mastery/app";
import { localize } from "@mastery/app/registry";
import { isRightToLeft } from "@mastery/i18n/languages";
import type { GradeOutcome } from "@mastery/python-engine";
import { Check, Lock, Play, RotateCcw, Send } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";

import { pythonApp } from "~/app.config";
import { programText } from "~/content/program";
import { useI18n } from "~/contexts/LanguageContext";
import { inputLines, useDraft } from "~/lib/drafts";
import { usePython, warmUpPython } from "~/lib/engine";
import { examFor, examPercent, passPercent, taskScore } from "~/lib/exam";
import { progressStore, useHydrated, useProgress } from "~/lib/progress";
import { showResults } from "~/lib/scroll";
import { useGrading } from "~/lib/useGrading";

import { Console } from "../Console";
import { Editor } from "../Editor";
import { PageLayout } from "../layout/PageLayout";
import { RichText } from "../RichText";
import { TestResults } from "../TestResults";
import { CertificatePanel } from "./CertificatePanel";

type Phase = "briefing" | "running" | "results";

/**
 * One course exam: new tasks that mix what the course taught, graded by the same tests as the levels
 * (hidden ones included) with partial credit per task. No hints. Submit as often as you like; the best
 * grade of each task counts when you finish. The best result of all attempts is what is kept.
 */
export function ExamRunner({ courseId }: { courseId: string }) {
    const { t, pick, language } = useI18n();
    const progress = useProgress();
    const hydrated = useHydrated();
    const course = pythonApp.findCourse(courseId);
    const tasks = examFor(courseId);
    const needed = passPercent(courseId);

    const [phase, setPhase] = useState<Phase>("briefing");
    const [index, setIndex] = useState(0);
    const [grades, setGrades] = useState<Record<string, GradeOutcome | undefined>>({});
    const [percent, setPercent] = useState(0);
    const [earned, setEarned] = useState<readonly string[]>([]);
    const [confirming, setConfirming] = useState(false);
    const headingRef = useRef<HTMLHeadingElement>(null);
    const shownPhase = useRef<Phase>("briefing");

    useEffect(() => warmUpPython(), []);

    // The button that changed the screen is gone: put keyboard and screen reader users at its top.
    useEffect(() => {
        if (shownPhase.current === phase) return;
        shownPhase.current = phase;
        headingRef.current?.focus();
    }, [phase]);

    if (!course || tasks.length === 0) return null;
    const title = localize(course.title, language);
    const complete = hydrated && isCourseComplete(pythonApp, progress, course);

    if (hydrated && !complete) {
        return (
            <PageLayout>
                <section className="container mx-auto flex max-w-2xl flex-col items-center gap-4 px-4 py-20 text-center">
                    <Lock className="text-gm-gold h-10 w-10" aria-hidden="true" />
                    <h1 className="font-display text-gm-ink text-2xl">{t("exam.heading", { course: title })}</h1>
                    <p className="text-gm-ink-soft">{t("exam.lockedCourse")}</p>
                    <Link href="/#courses" className="btn-arcade btn-arcade-lime">
                        {t("level.backToCourses")}
                    </Link>
                </section>
            </PageLayout>
        );
    }

    const start = () => {
        setGrades({});
        setIndex(0);
        setConfirming(false);
        setPhase("running");
    };

    /** The numbers of the tasks nobody submitted yet: finishing now gives them no points. */
    const unanswered = tasks.flatMap((entry, position) => (grades[entry.id] ? [] : [position + 1]));

    const finish = () => {
        if (unanswered.length > 0 && !confirming) {
            setConfirming(true);
            return;
        }
        const result = examPercent(tasks, grades);
        const before = progressStore.read();
        const after = progressStore.recordExam(courseId, result);
        setPercent(result);
        setEarned(newlyEarned(pythonApp, before, after));
        setPhase("results");
    };

    if (phase === "briefing") {
        return (
            <PageLayout>
                <section className="container mx-auto max-w-2xl px-4 py-10">
                    <h1
                        ref={headingRef}
                        tabIndex={-1}
                        className="font-display text-gm-ink scroll-mt-24 text-2xl outline-none sm:text-3xl">
                        {t("exam.heading", { course: title })}
                    </h1>
                    <ul className="text-gm-ink-soft mt-4 grid list-disc gap-2 ps-5 text-sm leading-relaxed">
                        <li>{t("exam.rule.tasks", { count: tasks.length })}</li>
                        <li>{t("exam.rule.pass", { needed })}</li>
                        <li>{t("exam.rule.hidden")}</li>
                        <li>{t("exam.rule.noHints")}</li>
                        <li>{t("exam.rule.retry")}</li>
                    </ul>
                    <button type="button" onClick={start} className="btn-arcade btn-arcade-lime mt-6">
                        {t("exam.begin")}
                    </button>
                </section>
            </PageLayout>
        );
    }

    if (phase === "results") {
        const passed = percent >= needed;
        const certificate = courseCertificate(pythonApp, progressStore.read(), course);
        return (
            <PageLayout>
                <section className="container mx-auto max-w-3xl px-4 py-10">
                    <div
                        role="status"
                        className={`rounded-[1rem] border-2 p-5 ${
                            passed
                                ? "border-gm-lime-edge bg-gm-lime text-gm-void"
                                : "border-gm-coral-edge bg-gm-night text-gm-ink"
                        }`}>
                        <h1
                            ref={headingRef}
                            tabIndex={-1}
                            className="font-display scroll-mt-24 text-2xl outline-none sm:text-3xl">
                            {passed ? t("exam.passed") : t("exam.failed")}
                        </h1>
                        <p className="mt-1 text-lg font-bold tabular-nums">{t("exam.score", { percent, needed })}</p>
                        {earned.length > 0 && (
                            <ul className="mt-2 text-sm font-semibold">
                                {earned.map(id => {
                                    const achievement = pythonApp.achievements?.find(entry => entry.id === id);
                                    return achievement ? (
                                        <li key={id}>{t("level.achievement", { title: pick(achievement.title) })}</li>
                                    ) : null;
                                })}
                            </ul>
                        )}
                    </div>
                    <table className="mt-5 w-full text-sm">
                        <caption className="sr-only">{t("exam.breakdown")}</caption>
                        <thead>
                            <tr className="text-gm-ink-dim text-start text-xs uppercase">
                                <th className="py-1.5 text-start">{t("exam.task")}</th>
                                <th className="py-1.5 text-end">{t("exam.points")}</th>
                            </tr>
                        </thead>
                        <tbody>
                            {tasks.map(task => (
                                <tr key={task.id} className="border-gm-line border-t">
                                    <td className="text-gm-ink py-2">{pick(task.title)}</td>
                                    <td className="text-gm-ink-soft py-2 text-end tabular-nums">
                                        <bdi dir="ltr">
                                            {Math.round(taskScore(task, grades[task.id])).toLocaleString(language)} /{" "}
                                            {task.points.toLocaleString(language)}
                                        </bdi>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    <div className="mt-5 flex flex-wrap gap-2">
                        <button type="button" onClick={start} className="btn-arcade btn-arcade-night btn-arcade-sm">
                            <RotateCcw className="h-4 w-4" aria-hidden="true" />
                            {t("exam.again")}
                        </button>
                        <Link href="/exam/" className="btn-arcade btn-arcade-night btn-arcade-sm">
                            {t("exam.allExams")}
                        </Link>
                    </div>
                    {certificate && (
                        <div className="mt-6">
                            <CertificatePanel certificate={certificate} />
                        </div>
                    )}
                </section>
            </PageLayout>
        );
    }

    const task = tasks[index]!;
    return (
        <PageLayout>
            <section className="container mx-auto px-4 py-6 sm:py-8">
                <header className="mb-4 flex flex-wrap items-center gap-3">
                    <h1
                        ref={headingRef}
                        tabIndex={-1}
                        className="font-display text-gm-ink scroll-mt-24 text-xl outline-none sm:text-2xl">
                        {t("exam.heading", { course: title })}
                    </h1>
                    <p className="text-gm-ink-dim ms-auto text-sm tabular-nums">
                        {t("exam.current", { percent: examPercent(tasks, grades), needed })}
                    </p>
                </header>
                <nav aria-label={t("exam.tasks")} className="mb-4 flex flex-wrap gap-2">
                    {tasks.map((entry, position) => {
                        const grade = grades[entry.id];
                        const full = grade?.passed;
                        const score = Math.round(taskScore(entry, grade));
                        return (
                            <button
                                key={entry.id}
                                type="button"
                                aria-current={position === index ? "step" : undefined}
                                aria-label={t(grade ? "exam.taskNavScored" : "exam.taskNavOpen", {
                                    number: position + 1,
                                    title: pick(entry.title),
                                    score,
                                    points: entry.points,
                                })}
                                onClick={() => setIndex(position)}
                                className={`focus-visible:outline-gm-cyan inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full border-2 px-4 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 ${
                                    position === index
                                        ? "border-gm-cyan-edge bg-gm-deep text-gm-ink"
                                        : "border-gm-line text-gm-ink-dim hover:text-gm-ink"
                                }`}>
                                {full && <Check className="text-gm-lime h-4 w-4" strokeWidth={3} aria-hidden="true" />}
                                {(position + 1).toLocaleString(language)}
                                <span className="text-gm-ink-dim text-xs tabular-nums">
                                    {grade
                                        ? t("exam.navScore", { score, points: entry.points })
                                        : t("exam.navPoints", { points: entry.points })}
                                </span>
                            </button>
                        );
                    })}
                </nav>
                <ExamTaskPanel
                    key={task.id}
                    task={task}
                    grade={grades[task.id]}
                    onGrade={grade => {
                        setConfirming(false);
                        setGrades(current => {
                            const previous = current[task.id];
                            const better =
                                !previous || taskScore(task, grade) >= taskScore(task, previous) ? grade : previous;
                            return { ...current, [task.id]: better };
                        });
                    }}
                />
                <div className="mt-5 flex flex-wrap items-center justify-end gap-3">
                    {confirming && unanswered.length > 0 && (
                        <p role="alert" className="text-gm-gold text-sm font-semibold">
                            {unanswered.length === 1
                                ? t("exam.unanswered.one", { number: unanswered[0]! })
                                : t("exam.unanswered.other", {
                                      numbers: unanswered
                                          .map(number => number.toLocaleString(language))
                                          .join(isRightToLeft(language) ? "، " : ", "),
                                  })}
                        </p>
                    )}
                    <button type="button" onClick={finish} className="btn-arcade btn-arcade-lime btn-arcade-sm">
                        <Send className="h-4 w-4" aria-hidden="true" />
                        {confirming && unanswered.length > 0 ? t("exam.finishAnyway") : t("exam.finish")}
                    </button>
                </div>
            </section>
        </PageLayout>
    );
}

function ExamTaskPanel({
    task,
    grade: best,
    onGrade,
}: {
    task: ReturnType<typeof examFor>[number];
    grade: GradeOutcome | undefined;
    onGrade: (grade: GradeOutcome) => void;
}) {
    const { t, pick, language } = useI18n();
    const grading = useGrading();
    const python = usePython();
    const editorHelp = useId();
    const { code, setCode, reset } = useDraft(`exam:${task.id}`, programText(task.starter, language));
    const firstVisible = task.tests.find(test => !test.hidden);
    const [stdin, setStdin] = useState(firstVisible?.stdin?.join("\n") ?? "");
    const resultsRef = useRef<HTMLDivElement>(null);

    const run = () =>
        void grading.execute({ code, stdin: inputLines(stdin), setup: firstVisible?.setup, call: firstVisible?.call });
    const submit = async () => {
        const result = await grading.check(task, code);
        if (!result) return;
        onGrade(result);
        // On a phone the tests sit above the editor: bring the answer into view.
        requestAnimationFrame(() => showResults(resultsRef.current));
    };

    const shown = grading.grade ?? best ?? null;

    return (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
            <section className="border-gm-cyan-edge bg-gm-night content-start rounded-[1rem] border-2 p-4 sm:p-5">
                <h2 className="font-display text-gm-cyan text-lg">{pick(task.title)}</h2>
                <p className="text-gm-ink-dim mt-0.5 text-xs">{t("exam.worth", { points: task.points })}</p>
                <RichText text={pick(task.task)} className="text-gm-ink mt-3 text-sm leading-relaxed" />
                <div ref={resultsRef} className="mt-4 scroll-mt-20">
                    <TestResults tests={task.tests} grade={shown} checking={grading.checking} />
                </div>
            </section>
            <div className="grid content-start gap-3">
                <div className="border-gm-line bg-gm-void h-72 overflow-hidden rounded-[0.8rem] border-2 sm:h-80">
                    <Editor
                        value={code}
                        onChange={setCode}
                        onRun={run}
                        label={t("editor.label")}
                        describedBy={editorHelp}
                    />
                </div>
                <p id={editorHelp} className="text-gm-ink-dim -mt-1 text-xs">
                    <span className="pointer-coarse:hidden">{t("editor.keys")}</span>
                    <span className="pointer-fine:hidden">{t("editor.keysTouch")}</span>
                </p>
                <div className="flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        onClick={run}
                        disabled={grading.busy}
                        className="btn-arcade btn-arcade-night btn-arcade-sm">
                        <Play className="h-4 w-4" aria-hidden="true" />
                        {t("editor.run")}
                    </button>
                    <button
                        type="button"
                        onClick={() => void submit()}
                        disabled={grading.busy}
                        className="btn-arcade btn-arcade-lime btn-arcade-sm">
                        <Check className="h-4 w-4" aria-hidden="true" />
                        {t("exam.submit")}
                    </button>
                    <button
                        type="button"
                        onClick={reset}
                        disabled={grading.busy}
                        className="text-gm-ink-dim hover:text-gm-ink focus-visible:outline-gm-cyan ms-auto inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full px-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50">
                        <RotateCcw className="h-4 w-4" aria-hidden="true" />
                        {t("editor.reset")}
                    </button>
                </div>
                <label className="text-gm-ink-soft grid gap-1 text-xs font-semibold">
                    {t("editor.stdin")}
                    <textarea
                        value={stdin}
                        onChange={event => setStdin(event.target.value)}
                        rows={2}
                        spellCheck={false}
                        className="border-gm-line bg-gm-void text-gm-ink focus-visible:outline-gm-cyan rounded-[0.5rem] border-2 p-2 [font-family:var(--font-code)] text-xs focus-visible:outline-2"
                    />
                </label>
                <Console outcome={grading.outcome} running={grading.running} python={python} />
                {grading.failure?.kind === "engine" && (
                    <p role="alert" className="text-gm-coral text-sm">
                        {t("level.engineFailure", { message: grading.failure.message })}
                    </p>
                )}
            </div>
        </div>
    );
}
