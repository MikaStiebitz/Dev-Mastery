"use client";

import { isCourseComplete } from "@mastery/app/progress";
import { Clock, Lock, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { terminalApp } from "~/app.config";
import { PageLayout } from "~/components/layout/PageLayout";
import { RichText } from "~/components/RichText";
import { FileTree } from "~/components/terminal/FileTree";
import { ScriptEditor } from "~/components/terminal/ScriptEditor";
import { TerminalView } from "~/components/terminal/TerminalView";
import { useI18n } from "~/contexts/LanguageContext";
import { EXAM_MINUTES, EXAM_TASKS } from "~/content/exams";
import type { Level } from "~/content";
import { check, newSession } from "~/engine/grade";
import { progressStore, useHydrated, useProgress } from "~/lib/progress";
import type { RunResult } from "~/shell/session";

type Phase = "intro" | "running" | "done";

/** "4:05", in the digits of the language. */
function formatTime(seconds: number, language: string): string {
    const show = (value: number, minimumIntegerDigits: number) =>
        new Intl.NumberFormat(language, { minimumIntegerDigits, useGrouping: false }).format(value);
    return `${show(Math.floor(seconds / 60), 1)}:${show(seconds % 60, 2)}`;
}

export function ExamPage({ courseId }: { courseId: string }) {
    const { t, pick, num, language } = useI18n();
    const progress = useProgress();
    const hydrated = useHydrated();
    const course = terminalApp.courses.find(entry => entry.id === courseId)!;
    const config = terminalApp.exams?.find(entry => entry.course === courseId);
    const tasks = useMemo<readonly Level[]>(() => EXAM_TASKS[courseId] ?? [], [courseId]);
    const minutes = EXAM_MINUTES[courseId] ?? 15;
    const passPercent = config?.passPercent ?? 70;

    const [phase, setPhase] = useState<Phase>("intro");
    const [index, setIndex] = useState(0);
    const [solved, setSolved] = useState<ReadonlySet<string>>(new Set());
    const [secondsLeft, setSecondsLeft] = useState(minutes * 60);
    const [timeUp, setTimeUp] = useState(false);
    const [attempt, setAttempt] = useState(0);
    const [percent, setPercent] = useState(0);
    const solvedRef = useRef(solved);
    solvedRef.current = solved;

    const finish = useCallback(
        (byClock: boolean) => {
            const score = tasks.length === 0 ? 0 : Math.round((solvedRef.current.size / tasks.length) * 100);
            setPercent(score);
            setTimeUp(byClock);
            progressStore.recordExam(courseId, score);
            setPhase("done");
        },
        [courseId, tasks.length],
    );

    useEffect(() => {
        if (phase !== "running") return;
        const timer = window.setInterval(() => {
            setSecondsLeft(left => {
                if (left <= 1) {
                    window.clearInterval(timer);
                    window.setTimeout(() => finish(true), 0);
                    return 0;
                }
                return left - 1;
            });
        }, 1000);
        return () => window.clearInterval(timer);
    }, [phase, finish]);

    function start() {
        setSolved(new Set());
        setIndex(0);
        setSecondsLeft(minutes * 60);
        setTimeUp(false);
        setAttempt(count => count + 1);
        setPhase("running");
    }

    const unlocked = !hydrated || isCourseComplete(terminalApp, progress, course);
    const best = progress.exams?.[courseId]?.percent;

    if (!unlocked) {
        return (
            <PageLayout>
                <section className="container mx-auto flex max-w-xl flex-col items-center gap-4 px-4 py-20 text-center">
                    <Lock className="text-gm-gold h-10 w-10" aria-hidden="true" />
                    <h1 className="font-display text-gm-ink text-2xl">{t("exam.title", { course: pick(course.title) })}</h1>
                    <p className="text-gm-ink-soft">{t("exam.locked")}</p>
                    <Link href="/#courses" className="btn-arcade btn-arcade-lime">
                        {t("exam.locked.go")}
                    </Link>
                </section>
            </PageLayout>
        );
    }

    return (
        <PageLayout>
            <div className="container mx-auto px-4 py-8">
                <h1 className="font-display text-gm-ink text-3xl">{t("exam.title", { course: pick(course.title) })}</h1>

                {phase === "intro" ? (
                    <section className="gm-panel mt-6 max-w-2xl p-6">
                        <p className="text-gm-ink-soft">{t("exam.intro", { count: tasks.length, minutes, pass: passPercent })}</p>
                        <ul className="text-gm-ink-soft mt-3 list-disc ps-5 text-sm">
                            <li>{t("exam.rules.free")}</li>
                            <li>{t("exam.rules.hidden")}</li>
                        </ul>
                        {best !== undefined ? <p className="text-gm-gold mt-4 text-sm font-semibold">{t("exam.result.best", { percent: best })}</p> : null}
                        <div className="mt-5 flex flex-wrap gap-3">
                            <button type="button" onClick={start} className="btn-arcade btn-arcade-lime">
                                {t("exam.start")}
                            </button>
                            <Link href="/#courses" className="btn-arcade btn-arcade-night">
                                {t("exam.back")}
                            </Link>
                        </div>
                    </section>
                ) : null}

                {phase === "running" ? (
                    <div className="mt-4">
                        <div className="mb-4 flex flex-wrap items-center gap-3">
                            <nav className="flex flex-wrap gap-1.5" aria-label={t("exam.title", { course: pick(course.title) })}>
                                {tasks.map((task, i) => (
                                    <button
                                        key={task.id}
                                        type="button"
                                        onClick={() => setIndex(i)}
                                        aria-current={i === index ? "step" : undefined}
                                        aria-label={`${t("exam.task", { n: i + 1, total: tasks.length })}: ${solved.has(task.id) ? t("exam.solved") : t("exam.open")}`}
                                        className={`focus-visible:outline-gm-cyan h-10 w-10 cursor-pointer rounded-lg border-2 text-sm font-bold focus-visible:outline-3 focus-visible:outline-offset-2 ${
                                            solved.has(task.id) ? "border-gm-lime-edge bg-gm-lime text-gm-void" : i === index ? "border-gm-cyan bg-gm-deep text-gm-ink" : "border-gm-line bg-gm-deep text-gm-ink-soft"
                                        }`}>
                                        {num(i + 1)}
                                    </button>
                                ))}
                            </nav>
                            <span className={`ms-auto inline-flex items-center gap-1.5 text-sm font-bold ${secondsLeft < 60 ? "text-gm-coral" : "text-gm-ink-soft"}`} role="timer">
                                <Clock className="h-4 w-4" aria-hidden="true" />
                                {t("exam.time", { time: formatTime(secondsLeft, language) })}
                            </span>
                            <button
                                type="button"
                                onClick={() => {
                                    if (solved.size === tasks.length || window.confirm(t("exam.finishConfirm"))) finish(false);
                                }}
                                className="btn-arcade btn-arcade-coral btn-arcade-sm">
                                {t("exam.finish")}
                            </button>
                        </div>
                        {tasks[index] ? (
                            <ExamTask
                                key={`${attempt}-${tasks[index]!.id}`}
                                task={tasks[index]!}
                                position={t("exam.task", { n: index + 1, total: tasks.length })}
                                done={solved.has(tasks[index]!.id)}
                                allDone={solved.size === tasks.length}
                                onSolved={() => setSolved(previous => new Set(previous).add(tasks[index]!.id))}
                                onNext={() => {
                                    // On to the next open task (wrapping round); with none left, hand in.
                                    const open = (from: number) => tasks.findIndex((task, i) => i > from && !solvedRef.current.has(task.id));
                                    const target = open(index) >= 0 ? open(index) : open(-1);
                                    if (target < 0) finish(false);
                                    else setIndex(target);
                                }}
                            />
                        ) : null}
                    </div>
                ) : null}

                {phase === "done" ? (
                    <section className="gm-panel mt-6 max-w-2xl p-6" role="status">
                        {timeUp ? <p className="text-gm-coral mb-2 font-semibold">{t("exam.result.timeUp")}</p> : null}
                        <h2 className={`font-display text-3xl ${percent >= passPercent ? "text-gm-lime" : "text-gm-coral"}`}>
                            {percent >= passPercent ? t("exam.result.pass") : t("exam.result.fail")}
                        </h2>
                        <p className="text-gm-ink-soft mt-2">{t("exam.result.score", { solved: solved.size, total: tasks.length, percent })}</p>
                        {best !== undefined ? <p className="text-gm-gold mt-1 text-sm">{t("exam.result.best", { percent: best })}</p> : null}
                        <div className="mt-5 flex flex-wrap gap-3">
                            {percent >= passPercent ? (
                                <Link href="/achievements/#certificates" className="btn-arcade btn-arcade-lime">
                                    {t("exam.result.certificate")}
                                </Link>
                            ) : null}
                            <button type="button" onClick={start} className="btn-arcade btn-arcade-night">
                                {t("exam.result.again")}
                            </button>
                            <Link href="/#courses" className="btn-arcade btn-arcade-night">
                                {t("exam.back")}
                            </Link>
                        </div>
                    </section>
                ) : null}
            </div>
        </PageLayout>
    );
}

function ExamTask({
    task,
    position,
    done,
    allDone,
    onSolved,
    onNext,
}: {
    task: Level;
    position: string;
    done: boolean;
    allDone: boolean;
    onSolved: () => void;
    onNext: () => void;
}) {
    const { t, pick } = useI18n();
    const nextButton = useRef<HTMLButtonElement>(null);
    // A solved task has nothing left to type: the way on gets the focus, so Enter moves along.
    useEffect(() => {
        if (done) nextButton.current?.focus();
    }, [done]);
    const [session, setSession] = useState(() => newSession(task));
    const [resets, setResets] = useState(0);
    const [version, setVersion] = useState(0);
    const [editing, setEditing] = useState<string | null>(null);
    const [note, setNote] = useState<string | null>(null);

    const evaluate = useCallback(
        (result: RunResult) => {
            if (done) return;
            const verdict = check(task, session, result);
            if (verdict.ok) {
                setNote(null);
                onSolved();
            } else if (verdict.reason === "must-use") setNote(t("level.verdict.mustUse", { command: verdict.missing ?? "" }));
            else if (verdict.reason === "hidden") setNote(t("level.verdict.hidden"));
            else if (verdict.reason === "script" && verdict.detail === "mode" && task.goal?.kind === "script") setNote(t("level.verdict.scriptMode", { file: task.goal.path }));
            else setNote(null);
        },
        [done, task, session, onSolved, t],
    );

    return (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,27rem)_minmax(0,1fr)]">
            <section className="gm-panel flex flex-col gap-3 p-5">
                <p className="text-gm-ink-dim text-xs font-bold tracking-wide uppercase">{position}</p>
                <p className="text-gm-ink leading-relaxed">
                    <RichText text={pick(task.task)} />
                </p>
                {task.goal?.kind === "script" ? (
                    <p className="text-gm-ink-dim text-xs leading-relaxed">
                        <RichText text={t("level.script.hint", { file: task.goal.path })} />
                    </p>
                ) : null}
                {done ? <p className="text-gm-lime font-semibold">{allDone ? t("exam.allSolved") : t("exam.solved")}</p> : null}
                {note ? (
                    <p role="status" className="border-gm-gold-edge bg-gm-gold/10 rounded-[0.85rem] border-2 px-3 py-2 text-sm">
                        <RichText text={note} />
                    </p>
                ) : null}
                <div className="mt-auto flex flex-wrap justify-between gap-x-2 gap-y-3">
                    <button ref={nextButton} type="button" onClick={onNext} className={`btn-arcade btn-arcade-sm ${done ? "btn-arcade-lime" : "btn-arcade-night"}`}>
                        {done ? (allDone ? t("exam.finish") : t("exam.next")) : t("exam.skip")}
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            setSession(newSession(task));
                            setResets(count => count + 1);
                            setVersion(v => v + 1);
                            setNote(null);
                        }}
                        className="btn-arcade btn-arcade-night btn-arcade-sm">
                        <RotateCcw className="h-4 w-4" aria-hidden="true" />
                        {t("exam.reset")}
                    </button>
                </div>
            </section>
            <section className="flex min-w-0 flex-col gap-4">
                <TerminalView
                    key={resets}
                    session={session}
                    onRun={result => {
                        setVersion(v => v + 1);
                        evaluate(result);
                    }}
                    onEdit={path => setEditing(path)}
                    label={t("terminal.label")}
                    className="crt h-[24rem]"
                    welcome={t("level.welcome")}
                />
                <FileTree session={session} version={version} label={t("level.files")} className="max-h-56" />
            </section>
            {editing ? (
                <ScriptEditor
                    path={editing}
                    initial={session.readForEditor(editing)}
                    onCancel={() => setEditing(null)}
                    onSave={content => {
                        const problem = session.saveFromEditor(editing, content);
                        if (problem === null) {
                            setVersion(v => v + 1);
                            if (task.goal?.kind === "script") evaluate({ line: "", chunks: [], stdout: "", stderr: "", status: 0, mistake: false, editor: null, clear: false, pager: null });
                        }
                        return problem;
                    }}
                />
            ) : null}
        </div>
    );
}
