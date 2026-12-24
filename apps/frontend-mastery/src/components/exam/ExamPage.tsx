"use client";

import { courseCertificate } from "@mastery/app/certificate";
import { isCourseComplete } from "@mastery/app";
import { useAppProgress } from "@mastery/app/store";
import { Award, ChevronLeft, ChevronRight, ClipboardCheck, Flag, GraduationCap, Play } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { frontendApp } from "~/app.config";
import { Workspace, type Tab } from "~/components/editor/Workspace";
import type { PreviewHandle } from "~/components/editor/Preview";
import { LessonBlocks } from "~/components/level/LessonBlocks";
import { CheckSummary } from "~/components/level/CheckSummary";
import { TaskList } from "~/components/level/TaskList";
import { useI18n } from "~/contexts/LanguageContext";
import { findCourseContent, type LevelContent } from "~/content";
import { DEFAULT_PREVIEW_WIDTH, type Files } from "~/content/types";
import { drawExam, examPercent, isExamCourse, taskCount, type ExamCourse } from "~/lib/exam";
import { passPercent } from "~/lib/extrasSync";
import { gradeTasks, type TaskResult } from "~/lib/grade";
import { progressStore, useHydrated } from "~/lib/progress";
import { revealFirst } from "~/lib/reveal";

import { PageLayout } from "../layout/PageLayout";
import { CertificatePanel } from "./CertificatePanel";

export function ExamPage({ courseId }: { courseId: string }) {
    const { t, pick } = useI18n();
    const progress = useAppProgress(progressStore);
    const hydrated = useHydrated();
    const course = frontendApp.findCourse(courseId);
    const content = findCourseContent(courseId);
    const [items, setItems] = useState<LevelContent[] | null>(null);
    const [finished, setFinished] = useState<number | null>(null);

    if (!course || !content || !isExamCourse(courseId)) return null;
    const needed = passPercent(courseId);
    const best = hydrated ? progress.exams?.[courseId] : undefined;
    const complete = hydrated && isCourseComplete(frontendApp, progress, course);
    const certificate = hydrated ? courseCertificate(frontendApp, progress, course) : null;

    return (
        <PageLayout>
            <div className="container mx-auto grid gap-6 px-4 py-8">
                <header>
                    <p className="text-gm-cyan text-xs font-bold tracking-widest uppercase">{t("exam.eyebrow")}</p>
                    <h1 className="font-display text-gm-ink mt-1 text-3xl sm:text-4xl">
                        {t("exam.heading", { course: pick(course.title) })}
                    </h1>
                </header>

                {items === null ? (
                    <section className="gm-panel grid gap-4 p-4 sm:p-5">
                        <p className="text-gm-ink-soft max-w-[68ch] leading-relaxed">{t("exam.rules", { needed })}</p>
                        <ul className="text-gm-ink-soft grid list-disc gap-1 ps-5 text-sm">
                            <li>{t("exam.rule.items")}</li>
                            <li>{t("exam.rule.hints")}</li>
                            <li>{t("exam.rule.retry")}</li>
                        </ul>
                        {best && (
                            <p className="text-gm-ink text-sm font-semibold">
                                {t("exam.best", { percent: best.percent, needed })}
                            </p>
                        )}
                        {!complete && hydrated && <p className="text-gm-gold text-sm">{t("exam.courseOpen")}</p>}
                        <div className="flex flex-wrap gap-3">
                            <button
                                type="button"
                                className="btn-arcade btn-arcade-lime"
                                onClick={() => {
                                    setFinished(null);
                                    setItems(drawExam(courseId as ExamCourse));
                                }}>
                                <GraduationCap className="h-4 w-4" aria-hidden="true" />
                                {best ? t("exam.again") : t("exam.start")}
                            </button>
                            <Link href="/exam/" className="btn-arcade btn-arcade-night">
                                {t("exam.all")}
                            </Link>
                        </div>
                    </section>
                ) : (
                    <ExamRunner
                        key={items.map(item => item.id).join()}
                        courseId={courseId}
                        items={items}
                        needed={needed}
                        onFinish={percent => {
                            progressStore.recordExam(courseId, percent);
                            setFinished(percent);
                        }}
                        finished={finished}
                        onLeave={() => setItems(null)}
                    />
                )}

                {certificate && (
                    <section className="grid gap-3" aria-label={t("cert.title")}>
                        <p className="text-gm-gold flex items-center gap-2 text-sm font-semibold">
                            <Award className="h-4 w-4" aria-hidden="true" />
                            {t("course.certified")}
                        </p>
                        <CertificatePanel certificate={certificate} />
                    </section>
                )}
            </div>
        </PageLayout>
    );
}

interface RunnerProps {
    courseId: string;
    items: readonly LevelContent[];
    needed: number;
    finished: number | null;
    onFinish: (percent: number) => void;
    onLeave: () => void;
}

/** One paper: the items one by one, each with its editor and tasks, checked as often as the learner likes. */
function ExamRunner({ items, needed, finished, onFinish, onLeave }: RunnerProps) {
    const { t, pick, language, num } = useI18n();
    const [index, setIndex] = useState(0);
    const [drafts, setDrafts] = useState<Record<string, Files>>({});
    const [passed, setPassed] = useState<ReadonlySet<string>>(new Set());
    const [results, setResults] = useState<Record<string, Record<string, TaskResult>>>({});
    const preview = useRef<PreviewHandle>(null);
    const [checking, setChecking] = useState(false);
    /** Counts the checks, so the answer to each one can be scrolled into view. */
    const [checks, setChecks] = useState(0);
    const runner = useRef<HTMLDivElement>(null);
    const item = items[index]!;
    const engine = item.engine ?? "css";
    const editable: readonly Tab[] = item.editable ?? (engine === "tailwind" ? ["html"] : ["css"]);
    const width = item.previewWidth ?? DEFAULT_PREVIEW_WIDTH;
    const files = drafts[item.id] ?? item.starter;
    const total = taskCount(items);
    const done = passed.size;

    // The next item, and the result after the last one, start at the top of the page.
    useEffect(() => {
        window.scrollTo({ top: 0 });
    }, [index, finished]);

    useEffect(() => {
        if (checks === 0) return;
        const find = (selector: string) => runner.current?.querySelector(selector);
        revealFirst(find("[data-check-summary]"), find('[data-task="open"]'));
    }, [checks]);

    // A paper lives in this page only: warn before a reload or a closed tab throws the work away.
    const started = finished === null && (done > 0 || Object.keys(drafts).length > 0);
    useEffect(() => {
        if (!started) return;
        const warn = (event: BeforeUnloadEvent) => {
            event.preventDefault();
            event.returnValue = "";
        };
        window.addEventListener("beforeunload", warn);
        return () => window.removeEventListener("beforeunload", warn);
    }, [started]);

    const finish = () => {
        const open = total - done;
        if (open > 0 && !window.confirm(t("exam.finishConfirm", { open, total }))) return;
        onFinish(examPercent(items, passed));
    };

    const check = async () => {
        if (checking || finished !== null) return;
        setChecking(true);
        try {
            const frame = await preview.current?.ready();
            if (!frame) return;
            const graded = gradeTasks(frame, item.tasks, { width });
            setResults(current => ({
                ...current,
                [item.id]: Object.fromEntries(graded.map(result => [result.id, result])),
            }));
            setPassed(current => {
                const next = new Set(current);
                for (const result of graded) if (result.passed) next.add(`${item.id}/${result.id}`);
                return next;
            });
            setChecks(count => count + 1);
        } finally {
            setChecking(false);
        }
    };

    if (finished !== null) {
        const pass = finished >= needed;
        return (
            <section role="status" className={`gm-panel grid gap-3 p-5 ${pass ? "border-gm-lime-edge" : ""}`}>
                <p className="font-display text-gm-ink text-3xl">
                    {t(pass ? "exam.passed" : "exam.failed", { percent: finished })}
                </p>
                <p className="text-gm-ink-soft">{t(pass ? "exam.passedBody" : "exam.failedBody", { needed })}</p>
                <div className="flex flex-wrap gap-3">
                    <button type="button" className="btn-arcade btn-arcade-lime" onClick={onLeave}>
                        {t(pass ? "exam.done" : "exam.again")}
                    </button>
                    <Link href="/" className="btn-arcade btn-arcade-night">
                        {t("level.allCourses")}
                    </Link>
                </div>
            </section>
        );
    }

    return (
        <div ref={runner} className="grid gap-5">
            <nav aria-label={t("exam.items")} className="flex flex-wrap items-center gap-2">
                {items.map((candidate, position) => {
                    const mine = candidate.tasks.filter(task => passed.has(`${candidate.id}/${task.id}`)).length;
                    const full = mine === candidate.tasks.length;
                    return (
                        <button
                            key={candidate.id}
                            type="button"
                            aria-current={position === index ? "step" : undefined}
                            aria-label={t("exam.itemLabel", {
                                number: position + 1,
                                done: mine,
                                total: candidate.tasks.length,
                            })}
                            onClick={() => setIndex(position)}
                            className={`focus-visible:outline-gm-cyan h-10 min-w-10 cursor-pointer rounded-full border-2 px-3 text-sm font-bold tabular-nums focus-visible:outline-2 ${
                                position === index
                                    ? "border-gm-grape-hi bg-gm-grape text-gm-ink"
                                    : full
                                      ? "border-gm-lime-edge bg-gm-night text-gm-lime"
                                      : "border-gm-line bg-gm-night text-gm-ink-soft hover:text-gm-ink"
                            }`}>
                            {num(position + 1)}
                        </button>
                    );
                })}
                <p className="text-gm-ink-dim ms-auto text-sm tabular-nums">{t("exam.score", { done, total })}</p>
            </nav>

            <div className="grid gap-6 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:items-start">
                <div className="grid min-w-0 gap-4">
                    <h2 className="font-display text-gm-ink text-2xl">
                        {t("exam.item", { number: index + 1, count: items.length })}: {pick(item.title)}
                    </h2>
                    <LessonBlocks blocks={item.lesson} language={language} />
                    <TaskList tasks={item.tasks} results={results[item.id] ?? {}} />
                </div>
                <div className="grid min-w-0 gap-4 lg:sticky lg:top-20">
                    <Workspace
                        key={item.id}
                        engine={engine}
                        files={files}
                        onFiles={next => setDrafts(current => ({ ...current, [item.id]: next }))}
                        editable={editable}
                        previewWidth={width}
                        responsive={item.responsive}
                        previewRef={preview}
                        onSubmit={() => void check()}
                    />
                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            type="button"
                            onClick={() => void check()}
                            disabled={checking}
                            className="btn-arcade btn-arcade-lime">
                            <Play className="h-4 w-4" aria-hidden="true" />
                            {t("level.check")}
                        </button>
                        <button
                            type="button"
                            disabled={index === 0}
                            onClick={() => setIndex(index - 1)}
                            className="btn-arcade btn-arcade-sm btn-arcade-night">
                            <ChevronLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                            {t("level.previous")}
                        </button>
                        <button
                            type="button"
                            disabled={index === items.length - 1}
                            onClick={() => setIndex(index + 1)}
                            className="btn-arcade btn-arcade-sm btn-arcade-night">
                            {t("level.next")}
                            <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                        </button>
                        <button
                            type="button"
                            onClick={finish}
                            className="btn-arcade btn-arcade-sm btn-arcade-gold ms-auto">
                            <Flag className="h-4 w-4" aria-hidden="true" />
                            {t("exam.finish")}
                        </button>
                    </div>
                    <CheckSummary tasks={item.tasks} results={results[item.id] ?? {}} showDone countKey="exam.score" />
                    <p className="text-gm-ink-dim flex items-center gap-2 text-xs">
                        <ClipboardCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                        {t("exam.finishNote")}
                    </p>
                </div>
            </div>
        </div>
    );
}
