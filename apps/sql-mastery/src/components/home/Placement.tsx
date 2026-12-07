"use client";

import { ArrowRight, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { useI18n } from "~/contexts/LanguageContext";
import { courseLevels, findCourse, levelPath } from "~/content";
import { openCourseEarly, useHydrated, useProgress } from "~/lib/progress";
import type { TranslationKey } from "~/translations/en";

/** Set once a new visitor has picked a starting course or hidden the question: it is asked only once. */
export const PLACEMENT_KEY = "sql-mastery-placement";

const CHOICES: readonly {
    course: string;
    label: TranslationKey;
    hint: TranslationKey;
    /** Courses the choice opens early: claiming a course's skills skips the courses before it. */
    opens: readonly string[];
}[] = [
    { course: "beginner", label: "placement.beginner", hint: "placement.beginnerHint", opens: [] },
    { course: "sql-advanced", label: "placement.advanced", hint: "placement.advancedHint", opens: ["sql-advanced"] },
    { course: "sql-pro", label: "placement.pro", hint: "placement.proHint", opens: ["sql-advanced", "sql-pro"] },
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
 * The placement question for a first visit: how much SQL the visitor knows decides which course
 * they start in. It shows only before any progress and until it is answered or hidden.
 */
export function Placement() {
    const { t, pick } = useI18n();
    const hydrated = useHydrated();
    const progress = useProgress();
    const [hidden, setHidden] = useState(true);

    useEffect(() => setHidden(answered()), []);

    const fresh = Object.keys(progress.levels).length === 0 && !progress.openedCourses?.length;
    if (!hydrated || hidden || !fresh) return null;

    return (
        <section
            aria-labelledby="placement-title"
            className="border-gm-cyan-edge bg-gm-gutter mx-auto mt-8 max-w-[40rem] rounded-[8px] border-2 p-4 text-start sm:p-5 lg:mx-0">
            <div className="flex items-start justify-between gap-3">
                <div>
                    <h2 id="placement-title" className="font-display text-gm-ink text-xl">
                        {t("placement.title")}
                    </h2>
                    <p className="text-gm-ink-soft mt-1 text-sm">{t("placement.intro")}</p>
                </div>
                <button
                    type="button"
                    onClick={() => {
                        remember("hidden");
                        setHidden(true);
                    }}
                    className="text-gm-ink-dim hover:text-gm-ink focus-visible:outline-gm-cyan -m-1 shrink-0 rounded p-1 focus-visible:outline-2">
                    <X className="h-5 w-5" aria-hidden="true" />
                    <span className="sr-only">{t("placement.dismiss")}</span>
                </button>
            </div>
            <ul className="mt-4 grid gap-2.5">
                {CHOICES.map(choice => {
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
                                }}
                                className="border-gm-line hover:border-gm-cyan focus-visible:outline-gm-cyan group bg-gm-deep flex items-center gap-3 rounded-[6px] border-2 px-4 py-3 focus-visible:outline-2">
                                <span className="min-w-0 flex-1">
                                    <span className="text-gm-ink block font-semibold">{t(choice.label)}</span>
                                    <span className="text-gm-ink-dim block text-sm">{t(choice.hint)}</span>
                                </span>
                                <span className="text-gm-cyan shrink-0 text-sm font-semibold whitespace-nowrap">
                                    {t("placement.course", { course: pick(course.title) })}
                                </span>
                                <ArrowRight
                                    className="text-gm-cyan h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none rtl:rotate-180"
                                    aria-hidden="true"
                                />
                            </Link>
                        </li>
                    );
                })}
            </ul>
        </section>
    );
}
