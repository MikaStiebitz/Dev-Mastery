"use client";

import { newlyEarned } from "@mastery/app/achievements";
import { useAppProgress } from "@mastery/app/store";
import { percentText } from "@mastery/i18n/numbers";
import { ArrowRight, CheckCircle2, Eye, Lightbulb, RotateCcw, Send, Trophy } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

import { frontendApp } from "~/app.config";
import { CodeEditor } from "~/components/editor/CodeEditor";
import { LevelCrumbs } from "~/components/level/LevelNav";
import { RichText } from "~/components/RichText";
import { StarRow } from "~/components/StarRow";
import { useI18n } from "~/contexts/LanguageContext";
import { BATTLE_COURSE, BATTLES, nextEntry } from "~/content";
import { BATTLE_STARS, SCENE, type BattleContent, type Files } from "~/content/types";
import { useDraft } from "~/lib/drafts";
import { levelPath } from "~/lib/levels";
import { progressStore } from "~/lib/progress";
import { battleStars, differenceDataUrl, matchPercent, rasterise, sizeOf } from "~/lib/scene";
import { useSceneUrl } from "~/lib/useScene";

import { PageLayout } from "../layout/PageLayout";

const SOLUTION_AFTER = 2;

/** One decimal, but a full match is "100%": its box is narrow on a phone. */
const matchText = (match: number, language: string): string => percentText(match, language, match >= 99.95 ? 0 : 1);

/** One scene as a picture: the real page drawn by the browser, 400 × 300, scaled to fit. */
function SceneImage({ src, alt }: { src: string; alt: string }) {
    return (
        // eslint-disable-next-line @next/next/no-img-element -- a data URL made on this device
        <img
            src={src || undefined}
            alt={alt}
            width={SCENE.width}
            height={SCENE.height}
            className="gm-inset block h-auto w-full"
            style={{ aspectRatio: `${SCENE.width} / ${SCENE.height}`, background: "#fff" }}
        />
    );
}

export function BattleView({ battle, number }: { battle: BattleContent; number: number }) {
    const { t, pick, language, num } = useI18n();
    const progress = useAppProgress(progressStore);
    const { files, setFiles, reset } = useDraft(battle.id, battle.starter);
    const [tab, setTab] = useState<"html" | "css">("css");
    const [match, setMatch] = useState<number | null>(null);
    const [unavailable, setUnavailable] = useState(false);
    const [diff, setDiff] = useState("");
    const [showDiff, setShowDiff] = useState(false);
    const [hints, setHints] = useState(0);
    const [misses, setMisses] = useState(0);
    const [solutionShown, setSolutionShown] = useState(false);
    const [solved, setSolved] = useState<{ stars: number; achievements: readonly string[] } | null>(null);

    const targetUrl = useSceneUrl(battle.target);
    const attemptUrl = useSceneUrl(files);
    const size = sizeOf(files);
    const record = progress.levels[battle.id];
    const next = nextEntry(battle.id);
    const nextId = next ? (next.type === "battle" ? next.battle.id : next.level.id) : undefined;
    const previousIndex = BATTLES.findIndex(candidate => candidate.id === battle.id) - 1;
    const previous = previousIndex >= 0 ? BATTLES[previousIndex] : undefined;

    /** The code the shown match belongs to: a Submit right after typing must not judge the old code. */
    const scoredFor = useRef<Files | null>(null);

    /** Draws both pictures and compares them; null when this browser can not read its own drawing. */
    const score = useCallback(
        async (attempt: Files): Promise<number | null> => {
            const [a, b] = await Promise.all([rasterise(battle.target), rasterise(attempt)]);
            if (!a || !b) return null;
            const percent = matchPercent(a, b);
            scoredFor.current = attempt;
            setMatch(percent);
            setDiff(differenceDataUrl(a, b));
            return percent;
        },
        [battle],
    );

    // The match follows the code, a moment after typing stops.
    useEffect(() => {
        let cancelled = false;
        const timer = window.setTimeout(async () => {
            const [a, b] = await Promise.all([rasterise(battle.target), rasterise(files)]);
            if (cancelled) return;
            if (!a || !b) {
                setUnavailable(true);
                return;
            }
            setUnavailable(false);
            scoredFor.current = files;
            setMatch(matchPercent(a, b));
            setDiff(differenceDataUrl(a, b));
        }, 350);
        return () => {
            cancelled = true;
            window.clearTimeout(timer);
        };
    }, [battle, files]);

    const stars = match === null ? 0 : battleStars(match, size, battle.par, BATTLE_STARS);

    const submit = async () => {
        if (match === null) return;
        // Typed (or shown the solution) a moment ago: score this code now, not the last one.
        const current = scoredFor.current === files ? match : await score(files);
        if (current === null) return;
        const earnedStars = battleStars(current, size, battle.par, BATTLE_STARS);
        if (earnedStars === 0) {
            setSolved(null);
            setMisses(count => count + 1);
            return;
        }
        const earned = solutionShown ? 1 : earnedStars;
        const before = progressStore.read();
        const after = progressStore.complete(battle.id, earned as 1 | 2 | 3);
        setSolved({
            stars: after.levels[battle.id]?.stars ?? earned,
            achievements: newlyEarned(frontendApp, before, after),
        });
    };

    const restart = () => {
        reset();
        setSolved(null);
        setMatch(null);
    };

    const showSolution = () => {
        setSolutionShown(true);
        setSolved(null);
        setFiles(battle.solution);
    };

    const overPar = size > battle.par;

    return (
        <PageLayout>
            <div className="container mx-auto grid gap-5 px-4 py-6">
                <LevelCrumbs
                    course={pick(BATTLE_COURSE.title)}
                    number={number}
                    total={BATTLES.length}
                    nextTitle={next ? pick(next.type === "battle" ? next.battle.title : next.level.title) : ""}
                    previousId={previous?.id}
                    nextId={nextId}
                />
                <>
                    <header>
                        <h1 className="font-display text-gm-ink text-3xl leading-tight sm:text-4xl">
                            {pick(battle.title)}
                        </h1>
                        <p className="text-gm-cyan mt-2 text-sm font-semibold">{pick(battle.goal)}</p>
                        {record && (
                            <p className="text-gm-ink-dim mt-2 flex items-center gap-2 text-xs font-semibold">
                                <StarRow stars={record.stars} />
                                {t("level.best", { stars: record.stars })}
                            </p>
                        )}
                    </header>

                    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start">
                        <div className="grid min-w-0 gap-4">
                            <section aria-label={t("battle.brief")} className="grid gap-2">
                                {battle.brief.map((line, index) => (
                                    <p key={index} className="text-gm-ink-soft max-w-[68ch] leading-relaxed">
                                        <RichText text={pick(line)} />
                                    </p>
                                ))}
                                <p className="text-gm-ink-dim text-xs">
                                    {t("battle.rules", {
                                        stars: 1,
                                        one: BATTLE_STARS.one,
                                        two: BATTLE_STARS.two,
                                        three: BATTLE_STARS.three,
                                    })}
                                </p>
                            </section>

                            <div className="gm-inset overflow-hidden">
                                <div
                                    role="tablist"
                                    aria-label={t("ws.files")}
                                    className="border-gm-line bg-gm-night flex items-center gap-1 border-b-2 px-2 py-1.5">
                                    {(["css", "html"] as const).map(name => (
                                        <button
                                            key={name}
                                            type="button"
                                            role="tab"
                                            aria-selected={tab === name}
                                            onClick={() => setTab(name)}
                                            className={`font-code focus-visible:outline-gm-cyan min-h-9 cursor-pointer rounded-lg px-3 text-sm font-semibold focus-visible:outline-2 ${
                                                tab === name
                                                    ? "bg-gm-deep text-gm-ink"
                                                    : "text-gm-ink-dim hover:text-gm-ink"
                                            }`}>
                                            {name === "css" ? "style.css" : "index.html"}
                                        </button>
                                    ))}
                                </div>
                                <div style={{ height: 300 }}>
                                    <CodeEditor
                                        key={tab}
                                        language={tab}
                                        value={files[tab]}
                                        label={tab === "html" ? t("ws.htmlEditor") : t("ws.cssEditor")}
                                        onChange={value => setFiles({ ...files, [tab]: value })}
                                        onSubmit={submit}
                                        className="h-full"
                                    />
                                </div>
                            </div>

                            {hints > 0 && (
                                <ol className="grid gap-2" aria-label={t("level.hints")}>
                                    {battle.hints.slice(0, hints).map((hint, index) => (
                                        <li
                                            key={index}
                                            className="border-gm-cyan-edge bg-gm-night text-gm-ink-soft flex gap-2 rounded-[0.7rem] border-2 p-3 text-sm leading-relaxed">
                                            <Lightbulb
                                                className="text-gm-cyan mt-0.5 h-4 w-4 shrink-0"
                                                aria-hidden="true"
                                            />
                                            <span>
                                                <RichText text={pick(hint)} />
                                            </span>
                                        </li>
                                    ))}
                                </ol>
                            )}
                        </div>

                        <div className="grid min-w-0 gap-4 lg:sticky lg:top-20">
                            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                                <figure className="grid gap-1.5">
                                    <figcaption className="text-gm-ink-soft text-xs font-bold tracking-wide uppercase">
                                        {t("battle.target")}
                                    </figcaption>
                                    <SceneImage src={targetUrl} alt={t("battle.targetAlt")} />
                                </figure>
                                <figure className="grid gap-1.5">
                                    <figcaption className="text-gm-ink-soft flex flex-wrap items-center justify-between gap-2 text-xs font-bold tracking-wide uppercase">
                                        <span>{showDiff && diff ? t("battle.difference") : t("battle.yours")}</span>
                                        {/* Without a score (Safari) there is no difference picture to show either. */}
                                        {!unavailable && (
                                            <label className="flex cursor-pointer items-center gap-1.5 font-semibold tracking-normal normal-case">
                                                <input
                                                    type="checkbox"
                                                    checked={showDiff}
                                                    onChange={event => setShowDiff(event.target.checked)}
                                                    className="accent-gm-cyan h-4 w-4"
                                                />
                                                {t("battle.showDifference")}
                                            </label>
                                        )}
                                    </figcaption>
                                    <SceneImage
                                        src={showDiff && diff ? diff : attemptUrl}
                                        alt={showDiff && diff ? t("battle.differenceAlt") : t("battle.yoursAlt")}
                                    />
                                </figure>
                            </div>

                            <dl className="grid grid-cols-3 gap-2 text-center" aria-live="polite">
                                <div className="gm-inset min-w-0 p-2">
                                    <dt className="text-gm-ink-dim text-xs font-bold break-words hyphens-auto uppercase">
                                        {t("battle.match")}
                                    </dt>
                                    <dd className="font-display text-gm-ink text-2xl tabular-nums">
                                        {match === null ? "–" : matchText(match, language)}
                                    </dd>
                                </div>
                                <div className="gm-inset min-w-0 p-2">
                                    <dt className="text-gm-ink-dim text-xs font-bold break-words hyphens-auto uppercase">
                                        {t("battle.size")}
                                    </dt>
                                    <dd
                                        className={`font-display text-2xl tabular-nums ${overPar ? "text-gm-coral" : "text-gm-lime"}`}>
                                        {num(size)}
                                    </dd>
                                    <dd className="text-gm-ink-dim text-xs">{t("battle.par", { par: battle.par })}</dd>
                                </div>
                                <div className="gm-inset min-w-0 p-2">
                                    <dt className="text-gm-ink-dim text-xs font-bold break-words hyphens-auto uppercase">
                                        {t("battle.stars")}
                                    </dt>
                                    <dd className="mt-1.5 flex justify-center">
                                        <StarRow stars={stars} size="h-6 w-6" />
                                        <span className="sr-only">{t("level.stars", { stars })}</span>
                                    </dd>
                                </div>
                            </dl>
                            {unavailable && <p className="text-gm-gold text-sm">{t("battle.unavailable")}</p>}

                            <div className="flex flex-wrap items-center gap-2">
                                <button
                                    type="button"
                                    onClick={submit}
                                    disabled={match === null}
                                    className="btn-arcade btn-arcade-lime">
                                    <Send className="h-4 w-4" aria-hidden="true" />
                                    {t("battle.submit")}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setHints(count => Math.min(battle.hints.length, count + 1))}
                                    disabled={hints >= battle.hints.length}
                                    className="btn-arcade btn-arcade-sm btn-arcade-night">
                                    <Lightbulb className="h-4 w-4" aria-hidden="true" />
                                    {t("level.hint", { shown: hints, total: battle.hints.length })}
                                </button>
                                {(misses >= SOLUTION_AFTER || hints >= battle.hints.length) && !solutionShown && (
                                    <button
                                        type="button"
                                        onClick={showSolution}
                                        className="btn-arcade btn-arcade-sm btn-arcade-night">
                                        <Eye className="h-4 w-4" aria-hidden="true" />
                                        {t("level.solution")}
                                    </button>
                                )}
                                <button
                                    type="button"
                                    onClick={restart}
                                    className="btn-arcade btn-arcade-sm btn-arcade-night ms-auto">
                                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                                    {t("level.reset")}
                                </button>
                            </div>
                            {misses > 0 && !solved && (
                                <p role="status" className="text-gm-coral text-sm">
                                    {t("battle.notYet", { need: BATTLE_STARS.one })}
                                </p>
                            )}
                            {solutionShown && (
                                <p className="text-gm-gold text-xs font-semibold">{t("level.solutionNote")}</p>
                            )}

                            {solved && (
                                <section
                                    role="status"
                                    aria-live="polite"
                                    className="border-gm-lime-edge bg-gm-night grid gap-3 rounded-[1rem] border-2 p-4">
                                    <div className="flex flex-wrap items-center gap-3">
                                        <CheckCircle2 className="text-gm-lime h-6 w-6" aria-hidden="true" />
                                        <p className="font-display text-gm-ink text-xl">{t("battle.won")}</p>
                                        <StarRow stars={solved.stars} size="h-5 w-5" />
                                    </div>
                                    {solved.stars < 3 && !solutionShown && (
                                        <p className="text-gm-ink-soft text-sm">
                                            {t("battle.threeStarTip", { three: BATTLE_STARS.three, par: battle.par })}
                                        </p>
                                    )}
                                    {solved.achievements.map(id => {
                                        const achievement = frontendApp.achievements?.find(item => item.id === id);
                                        return achievement ? (
                                            <p
                                                key={id}
                                                className="text-gm-gold flex items-center gap-2 text-sm font-semibold">
                                                <Trophy className="h-4 w-4" aria-hidden="true" />
                                                {t("level.achievement", { title: pick(achievement.title) })}
                                            </p>
                                        ) : null;
                                    })}
                                    <div className="flex flex-wrap gap-2">
                                        {nextId && (
                                            <Link href={levelPath(nextId)} className="btn-arcade btn-arcade-lime">
                                                {t("battle.next")}
                                                <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                                            </Link>
                                        )}
                                        <Link href="/battles/" className="btn-arcade btn-arcade-night">
                                            {t("battle.all")}
                                        </Link>
                                    </div>
                                </section>
                            )}
                        </div>
                    </div>
                </>
            </div>
        </PageLayout>
    );
}
