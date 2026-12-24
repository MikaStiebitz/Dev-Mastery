"use client";

import { ArrowRight, X } from "lucide-react";
import { useState, useSyncExternalStore, type ComponentType, type ReactNode } from "react";

import { TIERS, type Tier } from "../defineApp";
import { coursesToOpen, recommendTier, startCourse } from "../placement";
import { isFresh } from "../progress";
import { localize } from "../registry";
import { useAppProgress, type ProgressStore } from "../store";
import { createAppTranslator, type AppStringKey } from "../strings";
import { PlacementQuestions } from "./PlacementQuestions";

type LinkLike = ComponentType<{ href: string; className?: string; onClick?: () => void; children: ReactNode }>;

export interface PlacementCardProps {
    store: ProgressStore;
    language: string;
    /** The address of a level, e.g. `id => \`/levels/${id}/\``. */
    levelHref: (levelId: string) => string;
    /** The app's link component (next/link), so the base path is applied. Defaults to a plain link. */
    Link?: LinkLike;
    messages?: Partial<Record<AppStringKey, string>>;
    className?: string;
}

const DefaultLink: LinkLike = ({ href, className, onClick, children }) => (
    <a href={href} className={className} onClick={onClick}>
        {children}
    </a>
);

const noSubscription = () => () => {};

/** False in the static HTML and while it hydrates, true from the first client render on. */
function useHydrated(): boolean {
    return useSyncExternalStore(
        noSubscription,
        () => true,
        () => false,
    );
}

/**
 * The first-visit question: where to start. Shown only to a new learner (nothing done, nothing
 * answered) and answered once; skipping it counts as an answer. With questions in the app's config it
 * asks them and recommends a tier; without, it offers the three tiers directly.
 *
 * It is not part of the static HTML: the server cannot know the save, and a card that is drawn for
 * everyone and then taken away again makes the page jump for every returning learner.
 */
export function PlacementCard({
    store,
    language,
    levelHref,
    Link = DefaultLink,
    messages,
    className = "",
}: PlacementCardProps) {
    const t = createAppTranslator(language, messages);
    const progress = useAppProgress(store);
    const { app } = store;
    const questions = app.placement?.questions ?? [];
    const [answers, setAnswers] = useState<Record<string, number>>({});

    const hydrated = useHydrated();

    if (!hydrated || !isFresh(progress)) return null;

    const tiers = TIERS.filter(tier => app.coursesOfTier(tier).length > 0);
    const allAnswered = questions.length > 0 && questions.every(question => answers[question.id] !== undefined);
    const recommended: Tier | null =
        questions.length === 0 ? null : allAnswered ? recommendTier(questions, answers) : null;

    const choose = (tier: Tier) => {
        for (const id of coursesToOpen(app, tier)) store.openCourse(id);
        store.setPlacement(tier);
    };

    const startLink = (tier: Tier, emphasis: boolean) => {
        const course = startCourse(app, tier);
        const first = app.courseLevels(course)[0];
        if (!first) return null;
        return (
            <Link
                key={tier}
                href={levelHref(first.level.id)}
                onClick={() => choose(tier)}
                className={`group focus-visible:outline-gm-cyan flex items-center gap-3 rounded-[0.85rem] border-2 px-4 py-3 focus-visible:outline-2 ${
                    emphasis ? "border-gm-lime-edge bg-gm-deep" : "border-gm-line bg-gm-deep hover:border-gm-cyan"
                }`}>
                <span className="min-w-0 flex-1 break-words">
                    <span className="text-gm-ink block font-semibold">{t(`tier.${tier}`)}</span>
                    <span className="text-gm-ink-dim block text-sm">{localize(course.title, language)}</span>
                </span>
                <span className="text-gm-cyan max-w-1/2 text-end text-sm font-semibold break-words">
                    {t("placement.start", { course: localize(course.title, language) })}
                </span>
                <ArrowRight
                    className="text-gm-cyan h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none rtl:rotate-180 rtl:group-hover:-translate-x-0.5"
                    aria-hidden="true"
                />
            </Link>
        );
    };

    return (
        <section
            aria-labelledby={`${app.id}-placement-title`}
            className={`border-gm-cyan-edge bg-gm-night rounded-[1rem] border-2 p-4 text-start sm:p-5 ${className}`}>
            <div className="flex items-start justify-between gap-3">
                <div>
                    <h2 id={`${app.id}-placement-title`} className="font-display text-gm-ink text-xl">
                        {t("placement.title")}
                    </h2>
                    <p className="text-gm-ink-soft mt-1 text-sm">{t("placement.intro")}</p>
                </div>
                <button
                    type="button"
                    onClick={() => store.setPlacement(null)}
                    className="text-gm-ink-dim hover:text-gm-ink focus-visible:outline-gm-cyan -m-2 inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg focus-visible:outline-2">
                    <X className="h-5 w-5" aria-hidden="true" />
                    <span className="sr-only">{t("placement.dismiss")}</span>
                </button>
            </div>

            {questions.length > 0 && (
                <PlacementQuestions
                    questions={questions}
                    answers={answers}
                    onAnswer={(id, index) => setAnswers(current => ({ ...current, [id]: index }))}
                    language={language}
                    t={t}
                />
            )}

            <div className="mt-4 grid gap-2.5" aria-live="polite">
                {recommended ? (
                    <>
                        <p className="text-gm-lime text-sm font-semibold">
                            {t("placement.result", { tier: t(`tier.${recommended}`) })}
                        </p>
                        {startLink(recommended, true)}
                    </>
                ) : questions.length === 0 ? (
                    tiers.map(tier => startLink(tier, false))
                ) : null}
            </div>

            <button
                type="button"
                onClick={() => store.setPlacement("beginner")}
                className="text-gm-ink-dim hover:text-gm-ink focus-visible:outline-gm-cyan mt-3 min-h-11 cursor-pointer rounded text-sm underline underline-offset-4 focus-visible:outline-2">
                {t("placement.skip")}
            </button>
        </section>
    );
}
