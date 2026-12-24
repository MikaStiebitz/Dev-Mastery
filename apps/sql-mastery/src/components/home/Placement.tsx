"use client";

import type { QuizResult } from "@mastery/app/quiz";
import { QuizRunner, QuizStartButton, QuizSummary, quizLength } from "@mastery/app/PlacementQuiz";
import { createAppTranslator } from "@mastery/app/strings";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@mastery/ui/dialog";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { useI18n } from "~/contexts/LanguageContext";
import { courseLevels, findCourse, levelPath } from "~/content";
import { SQL_PLACEMENT_QUIZ } from "~/content/placementQuiz";
import { openCourseEarly, useHydrated, useProgress } from "~/lib/progress";
import type { TranslationKey } from "~/translations/en";

/** Set once a new visitor has picked a starting course or hidden the question: it is asked only once. */
export const PLACEMENT_KEY = "sql-mastery-placement";

const CHOICES: readonly {
    tier: "beginner" | "advanced" | "pro";
    course: string;
    label: TranslationKey;
    hint: TranslationKey;
    /** Courses the choice opens early: claiming a course's skills skips the courses before it. */
    opens: readonly string[];
}[] = [
    { tier: "beginner", course: "beginner", label: "placement.beginner", hint: "placement.beginnerHint", opens: [] },
    {
        tier: "advanced",
        course: "sql-advanced",
        label: "placement.advanced",
        hint: "placement.advancedHint",
        opens: ["sql-advanced"],
    },
    {
        tier: "pro",
        course: "sql-pro",
        label: "placement.pro",
        hint: "placement.proHint",
        opens: ["sql-advanced", "sql-pro"],
    },
];

function answered(): boolean {
    try {
        return localStorage.getItem(PLACEMENT_KEY) !== null;
    } catch {
        return true;
    }
}

function remember(answer: string) {
    try {
        localStorage.setItem(PLACEMENT_KEY, answer);
    } catch {
        // Storage blocked: the question may come back next visit, nothing worse.
    }
}

/**
 * The placement question for a first visit, asked on whatever page a new learner lands on: how much
 * SQL the visitor knows decides which course they start in. It shows only before any progress and
 * until it is answered or hidden. Mounted once in the root layout. Not on the error finder: whoever
 * lands there has a failing query and wants the fix first.
 *
 * Next to the three choices sits the shared one-minute quiz (`@mastery/app/PlacementQuiz`): it shows
 * what the visitor already knows and puts the matching course first.
 */
export function Placement() {
    const { t, pick, language } = useI18n();
    const hydrated = useHydrated();
    const progress = useProgress();
    const [hidden, setHidden] = useState(true);
    const [mode, setMode] = useState<"pick" | "quiz">("pick");
    const [run, setRun] = useState(0);
    const [quiz, setQuiz] = useState<{ result: QuizResult; timedOut: boolean } | null>(null);
    const quizT = createAppTranslator(language);
    const emergency = usePathname()?.startsWith("/errors") === true;

    useEffect(() => setHidden(answered()), []);

    const fresh = Object.keys(progress.levels).length === 0 && !progress.openedCourses?.length;
    if (emergency || !hydrated || hidden || !fresh) return null;

    const dismiss = () => {
        remember("hidden");
        setHidden(true);
    };

    const choiceList = (
        <ul className={`grid gap-2.5 ${quiz ? "mt-3" : "mt-5"}`}>
            {[...CHOICES]
                // After the quiz, its recommendation comes first and stands out.
                .sort((a, b) => Number(b.tier === quiz?.result.tier) - Number(a.tier === quiz?.result.tier))
                .map(choice => {
                    const course = findCourse(choice.course);
                    const first = course && courseLevels(course)[0];
                    if (!course || !first) return null;
                    return (
                        <li key={choice.course}>
                            <Link
                                href={levelPath(first.level.id)}
                                onClick={() => {
                                    remember(choice.course);
                                    for (const id of choice.opens) openCourseEarly(id);
                                    setHidden(true);
                                }}
                                className={`focus-visible:outline-gm-cyan group bg-gm-deep flex items-center gap-3 rounded-[6px] border-2 px-4 py-3 focus-visible:outline-2 ${
                                    choice.tier === quiz?.result.tier
                                        ? "border-gm-lime-edge"
                                        : "border-gm-line hover:border-gm-cyan"
                                }`}>
                                {/* A phone has no room for the course beside the words: it goes underneath. */}
                                <span className="flex min-w-0 flex-1 flex-col gap-1 sm:flex-row sm:items-center sm:gap-3">
                                    <span className="min-w-0 flex-1">
                                        <span className="text-gm-ink block font-semibold">{t(choice.label)}</span>
                                        <span className="text-gm-ink-dim block text-sm">{t(choice.hint)}</span>
                                    </span>
                                    <span className="text-gm-cyan text-sm font-semibold sm:shrink-0 sm:whitespace-nowrap">
                                        {t("placement.course", { course: pick(course.title) })}
                                    </span>
                                </span>
                                <ArrowRight
                                    className="text-gm-cyan h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none rtl:rotate-180 rtl:group-hover:-translate-x-0.5"
                                    aria-hidden="true"
                                />
                            </Link>
                        </li>
                    );
                })}
        </ul>
    );

    return (
        <Dialog open onOpenChange={next => !next && dismiss()}>
            <DialogContent className="sm:max-w-xl" closeLabel={t("placement.dismiss")}>
                <DialogHeader>
                    <DialogTitle>{t("placement.title")}</DialogTitle>
                    <DialogDescription>{t("placement.intro")}</DialogDescription>
                </DialogHeader>
                {mode === "quiz" && !quiz && (
                    <QuizRunner
                        key={run}
                        bank={SQL_PLACEMENT_QUIZ}
                        language={language}
                        t={quizT}
                        onCancel={() => setMode("pick")}
                        onDone={(result, timedOut) => setQuiz({ result, timedOut })}
                    />
                )}
                {quiz && (
                    <QuizSummary
                        result={quiz.result}
                        language={language}
                        t={quizT}
                        timedOut={quiz.timedOut}
                        action={
                            <>
                                <p className="text-gm-lime mt-4 text-sm font-semibold">
                                    {quizT("placement.result", { tier: quizT(`tier.${quiz.result.tier}`) })}
                                </p>
                                {choiceList}
                            </>
                        }
                    />
                )}
                {mode === "pick" && !quiz && choiceList}
                {mode === "pick" && !quiz && (
                    <div className="mt-4">
                        <QuizStartButton
                            count={quizLength(SQL_PLACEMENT_QUIZ)}
                            t={quizT}
                            onClick={() => setMode("quiz")}
                        />
                    </div>
                )}
                {quiz && (
                    <button
                        type="button"
                        onClick={() => {
                            setQuiz(null);
                            setRun(current => current + 1);
                        }}
                        className="text-gm-cyan hover:text-gm-ink focus-visible:outline-gm-cyan mt-2 min-h-11 cursor-pointer self-start text-sm underline underline-offset-4 focus-visible:outline-2">
                        {quizT("quiz.retake")}
                    </button>
                )}
            </DialogContent>
        </Dialog>
    );
}
