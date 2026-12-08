"use client";

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@mastery/ui/dialog";
import { ArrowRight } from "lucide-react";
import { useEffect, useState, type ComponentType, type ReactNode } from "react";

import { TIERS, type Tier } from "../defineApp";
import { coursesToOpen, recommendTier, startCourse } from "../placement";
import { isFresh } from "../progress";
import { localize } from "../registry";
import { useAppProgress, type ProgressStore } from "../store";
import { createAppTranslator, type AppStringKey } from "../strings";
import { PlacementQuestions } from "./PlacementQuestions";

type LinkLike = ComponentType<{ href: string; className?: string; onClick?: () => void; children: ReactNode }>;

export interface PlacementDialogProps {
    store: ProgressStore;
    language: string;
    /** The address of a level, e.g. `id => \`/levels/${id}/\``. */
    levelHref: (levelId: string) => string;
    /** The app's link component (next/link), so the base path is applied. Defaults to a plain link. */
    Link?: LinkLike;
    messages?: Partial<Record<AppStringKey, string>>;
}

const DefaultLink: LinkLike = ({ href, className, onClick, children }) => (
    <a href={href} className={className} onClick={onClick}>
        {children}
    </a>
);

/**
 * The first-visit question, asked on whatever page a new learner lands on: what is your level?
 * Beginner, advanced or pro starts the matching course (and opens the ones before it); "not sure"
 * asks the app's placement questions and recommends a tier. Closing it counts as an answer
 * ("decide later"), so it is asked once and never nags. Mount it once in the app's root layout.
 */
export function PlacementDialog({ store, language, levelHref, Link = DefaultLink, messages }: PlacementDialogProps) {
    const t = createAppTranslator(language, messages);
    const progress = useAppProgress(store);
    const { app } = store;
    const questions = app.placement?.questions ?? [];
    const [ready, setReady] = useState(false);
    const [quiz, setQuiz] = useState(false);
    const [answers, setAnswers] = useState<Record<string, number>>({});

    // Server and first client render see an empty progress; wait for the real one before asking.
    useEffect(() => setReady(true), []);

    const open = ready && isFresh(progress);
    const tiers = TIERS.filter(tier => app.coursesOfTier(tier).length > 0);
    const allAnswered = questions.length > 0 && questions.every(question => answers[question.id] !== undefined);
    const recommended: Tier | null = allAnswered ? recommendTier(questions, answers) : null;

    const choose = (tier: Tier) => {
        for (const id of coursesToOpen(app, tier)) store.openCourse(id);
        store.setPlacement(tier);
    };

    const startLink = (tier: Tier, emphasis: boolean) => {
        const course = startCourse(app, tier);
        const levels = app.courseLevels(course);
        const first = levels[0];
        if (!first) return null;
        return (
            <Link
                key={tier}
                href={levelHref(first.level.id)}
                onClick={() => choose(tier)}
                className={`group focus-visible:outline-gm-cyan flex items-center gap-3 rounded-[0.85rem] border-2 px-4 py-3 focus-visible:outline-2 ${
                    emphasis ? "border-gm-lime-edge bg-gm-deep" : "border-gm-line bg-gm-deep hover:border-gm-cyan"
                }`}>
                <span className="min-w-0 flex-1">
                    <span className="text-gm-ink block font-semibold">
                        {t(`tier.${tier}`)}
                        <span className="text-gm-ink-dim ms-2 text-sm font-normal">{t(`placement.hint.${tier}`)}</span>
                    </span>
                    <span className="text-gm-ink-soft block text-sm">
                        {localize(course.title, language)} · {t("placement.levels", { count: levels.length })}
                    </span>
                </span>
                <ArrowRight
                    className="text-gm-cyan h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none rtl:rotate-180"
                    aria-hidden="true"
                />
            </Link>
        );
    };

    return (
        <Dialog open={open} onOpenChange={next => !next && store.setPlacement(null)}>
            <DialogContent className="sm:max-w-xl" closeLabel={t("placement.dismiss")}>
                <DialogHeader>
                    <DialogTitle>{t("placement.dialog.title")}</DialogTitle>
                    <DialogDescription>{t("placement.dialog.intro")}</DialogDescription>
                </DialogHeader>

                {!quiz ? (
                    <div className="mt-5 grid gap-2.5">{tiers.map(tier => startLink(tier, false))}</div>
                ) : (
                    <>
                        <PlacementQuestions
                            questions={questions}
                            answers={answers}
                            onAnswer={(id, index) => setAnswers(current => ({ ...current, [id]: index }))}
                            language={language}
                            t={t}
                        />
                        <div className="mt-4 grid gap-2.5" aria-live="polite">
                            {recommended && (
                                <>
                                    <p className="text-gm-lime text-sm font-semibold">
                                        {t("placement.result", { tier: t(`tier.${recommended}`) })}
                                    </p>
                                    {startLink(recommended, true)}
                                </>
                            )}
                        </div>
                    </>
                )}

                <div className="mt-4 flex flex-wrap items-center gap-x-5">
                    {questions.length > 0 && (
                        <button
                            type="button"
                            onClick={() => setQuiz(current => !current)}
                            className="text-gm-cyan hover:text-gm-ink focus-visible:outline-gm-cyan min-h-11 cursor-pointer text-sm underline underline-offset-4 focus-visible:outline-2">
                            {quiz ? t("placement.back") : t("placement.unsure")}
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={() => store.setPlacement(null)}
                        className="text-gm-ink-dim hover:text-gm-ink focus-visible:outline-gm-cyan min-h-11 cursor-pointer text-sm underline underline-offset-4 focus-visible:outline-2">
                        {t("placement.later")}
                    </button>
                </div>
            </DialogContent>
        </Dialog>
    );
}
