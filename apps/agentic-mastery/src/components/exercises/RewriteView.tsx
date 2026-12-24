"use client";

import { withoutMarks } from "@mastery/i18n/bidi";
import { Check, Eye, EyeOff, X } from "lucide-react";
import { useEffect, useId, useState } from "react";

import { RichText } from "~/components/RichText";
import type { RewriteExercise } from "~/content/types";
import { useI18n } from "~/contexts/LanguageContext";
import { clearDraft, readDraft, writeDraft } from "~/lib/draft";
import { gradeRewrite, type Grade } from "~/lib/rubric";

import { ExerciseFrame } from "./ExerciseFrame";

/**
 * Rewrite a weak prompt. The rubric (lib/rubric.ts) is deterministic: no model is called, so the same
 * text always gets the same verdict, offline. Passing it unlocks the self-check, the part a checklist
 * cannot judge; every box ticked finishes the level.
 *
 * With a `draftId` (the level id) the text is kept on the device while the level is open, so a reload
 * does not cost the learner a paragraph of typing.
 */
export function RewriteView({
    exercise,
    draftId,
    onSolved,
}: {
    exercise: RewriteExercise;
    draftId?: string;
    onSolved: (mistakes: number) => void;
}) {
    const { t, pick } = useI18n();
    const id = useId();
    const [text, setText] = useState("");
    const [grade, setGrade] = useState<Grade | null>(null);
    const [failed, setFailed] = useState(0);
    const [ticked, setTicked] = useState<readonly boolean[]>(() => exercise.selfCheck.map(() => false));
    const [showModel, setShowModel] = useState(false);
    const [empty, setEmpty] = useState(false);
    const [solved, setSolved] = useState(false);
    const [restored, setRestored] = useState(false);

    // The draft is only on the device, so it arrives after the first render (the static HTML has none).
    useEffect(() => {
        if (!draftId) return;
        const draft = readDraft(draftId);
        if (draft.length === 0) return;
        setText(current => (current.length === 0 ? draft : current));
        setRestored(true);
    }, [draftId]);

    const edit = (next: string) => {
        setText(next);
        setRestored(false);
        if (draftId) writeDraft(draftId, next);
    };

    const check = () => {
        if (text.trim().length === 0) {
            setEmpty(true);
            return;
        }
        setEmpty(false);
        const result = gradeRewrite(exercise, text);
        setGrade(result);
        if (!result.passed) setFailed(count => count + 1);
    };

    const allTicked = ticked.every(Boolean);
    const finish = () => {
        setSolved(true);
        if (draftId) clearDraft(draftId);
        onSolved(failed);
    };

    return (
        <ExerciseFrame
            heading={t("rewrite.scenario")}
            lead={exercise.scenario}
            solved={solved}
            explain={exercise.explain}>
            <figure className="bg-gm-deep border-gm-coral-edge rounded-[0.9rem] border-2 px-4 py-3">
                <figcaption className="text-gm-coral mb-1 text-xs font-bold tracking-wide uppercase">
                    {t("rewrite.weak")}
                </figcaption>
                <blockquote className="text-gm-ink leading-relaxed whitespace-pre-line">
                    <RichText text={pick(exercise.weak)} />
                </blockquote>
            </figure>

            <div>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <label htmlFor={`${id}-text`} className="text-gm-ink text-sm font-bold">
                        {t("rewrite.yours")}
                    </label>
                    <button
                        type="button"
                        onClick={() => edit(withoutMarks(pick(exercise.weak)))}
                        disabled={solved}
                        className="text-gm-ink-soft hover:text-gm-ink focus-visible:outline-gm-cyan min-h-9 cursor-pointer rounded-md px-1 text-sm underline underline-offset-4 focus-visible:outline-2">
                        {t("rewrite.useWeak")}
                    </button>
                </div>
                <textarea
                    id={`${id}-text`}
                    value={text}
                    onChange={event => edit(event.target.value)}
                    rows={9}
                    disabled={solved}
                    // Empty, it follows the page, so the placeholder does too
                    dir={text ? "auto" : undefined}
                    placeholder={t("rewrite.placeholder")}
                    className="gm-field min-h-44 resize-y leading-relaxed"
                    aria-describedby={empty ? `${id}-empty` : undefined}
                />
                {restored && !solved && (
                    <p role="status" className="text-gm-ink-dim mt-1 text-sm">
                        {t("rewrite.restored")}
                    </p>
                )}
                {empty && (
                    <p id={`${id}-empty`} role="alert" className="text-gm-coral mt-1 text-sm">
                        {t("rewrite.needText")}
                    </p>
                )}
            </div>

            {!solved && (
                <div className="flex flex-wrap items-center gap-3">
                    <button type="button" onClick={check} className="btn-arcade btn-arcade-cyan btn-arcade-sm">
                        {t("exercise.check")}
                    </button>
                    {grade && (
                        <button
                            type="button"
                            onClick={() => setShowModel(show => !show)}
                            aria-expanded={showModel}
                            className="text-gm-ink-soft hover:text-gm-ink focus-visible:outline-gm-cyan inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-md px-1 text-sm font-semibold focus-visible:outline-2">
                            {showModel ? (
                                <EyeOff className="h-4 w-4" aria-hidden="true" />
                            ) : (
                                <Eye className="h-4 w-4" aria-hidden="true" />
                            )}
                            {showModel ? t("rewrite.modelHide") : t("rewrite.model")}
                        </button>
                    )}
                    {failed > 0 && (
                        <span className="text-gm-ink-dim text-sm">{t("exercise.attempts", { count: failed })}</span>
                    )}
                </div>
            )}

            {showModel && !solved && (
                <figure className="bg-gm-deep border-gm-grape-hi rounded-[0.9rem] border-2 px-4 py-3">
                    <figcaption className="text-gm-grape-hi mb-1 text-xs font-bold tracking-wide uppercase">
                        {t("rewrite.model")}
                    </figcaption>
                    <blockquote className="text-gm-ink leading-relaxed whitespace-pre-line">
                        <RichText text={pick(exercise.model)} />
                    </blockquote>
                    <p className="text-gm-ink-dim mt-2 text-sm">{t("rewrite.modelNote")}</p>
                </figure>
            )}

            {grade && (
                <section aria-label={t("rewrite.checks")} aria-live="polite">
                    <h3 className="text-gm-ink-dim text-xs font-bold tracking-wide uppercase">{t("rewrite.checks")}</h3>
                    <p className={`mt-1 font-bold ${grade.passed ? "text-gm-lime" : "text-gm-coral"}`}>
                        {t("rewrite.met", { met: grade.met, total: exercise.checks.length, needed: grade.needed })}
                        {" · "}
                        {grade.passed
                            ? t("rewrite.passed")
                            : grade.keywordList
                              ? t("rewrite.keywordList")
                              : t("rewrite.failed")}
                    </p>
                    <ul className="mt-3 grid gap-2">
                        {grade.results.map(({ check, met }) => (
                            <li key={check.id} className="flex items-start gap-3">
                                <span
                                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${
                                        met
                                            ? "border-gm-lime-edge bg-gm-lime text-gm-void"
                                            : "border-gm-coral-edge bg-gm-deep text-gm-coral"
                                    }`}>
                                    {met ? (
                                        <Check className="h-3 w-3" strokeWidth={4} />
                                    ) : (
                                        <X className="h-3 w-3" strokeWidth={4} />
                                    )}
                                </span>
                                <span className="min-w-0 leading-snug">
                                    <span className="text-gm-ink font-semibold">
                                        <RichText text={pick(check.label)} />
                                        <span className="sr-only">
                                            {" "}
                                            ({met ? t("quiz.correct") : t("rewrite.hintLabel")})
                                        </span>
                                    </span>
                                    {!met && (
                                        <span className="text-gm-ink-soft mt-0.5 block text-sm">
                                            <span className="text-gm-coral font-semibold">
                                                {t("rewrite.hintLabel")}:{" "}
                                            </span>
                                            <RichText text={pick(check.hint)} />
                                        </span>
                                    )}
                                </span>
                            </li>
                        ))}
                    </ul>
                </section>
            )}

            {grade?.passed && !solved && (
                <section
                    aria-labelledby={`${id}-self`}
                    className="bg-gm-deep border-gm-cyan-edge rounded-[1rem] border-2 p-4">
                    <h3 id={`${id}-self`} className="font-display text-gm-cyan text-lg">
                        {t("rewrite.selfCheck")}
                    </h3>
                    <p className="text-gm-ink-dim text-sm">{t("rewrite.selfCheckHint")}</p>
                    <ul className="mt-3 grid gap-2">
                        {exercise.selfCheck.map((item, index) => (
                            <li key={index}>
                                <label className="flex min-h-11 cursor-pointer items-start gap-3">
                                    <input
                                        type="checkbox"
                                        checked={ticked[index]}
                                        onChange={() =>
                                            setTicked(current =>
                                                current.map((value, i) => (i === index ? !value : value)),
                                            )
                                        }
                                        className="accent-gm-cyan mt-1 h-5 w-5 shrink-0"
                                    />
                                    <span className="text-gm-ink leading-snug">
                                        <RichText text={pick(item)} />
                                    </span>
                                </label>
                            </li>
                        ))}
                    </ul>
                    <button
                        type="button"
                        onClick={finish}
                        disabled={!allTicked}
                        className="btn-arcade btn-arcade-lime btn-arcade-sm mt-4">
                        {t("exercise.complete")}
                    </button>
                </section>
            )}
        </ExerciseFrame>
    );
}
