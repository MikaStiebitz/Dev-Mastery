"use client";

import { continueLevel, isFresh } from "@mastery/app";
import { ArrowRight, Check } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { mathApp } from "~/app.config";
import { SliderGraph } from "~/components/tasks/TaskWidget";
import { useI18n } from "~/contexts/LanguageContext";
import { COURSES, levelPath } from "~/content/courses";
import { useHydrated, useProgress } from "~/lib/progress";

const TARGET = { a: 0.5, d: 2, e: -3 } as const;

/** The first screen: the promise on the left, a parabola to steer on the right. */
export function Hero() {
    const { t, pick } = useI18n();
    const progress = useProgress();
    const hydrated = useHydrated();
    const fresh = !hydrated || isFresh(progress);
    const next = hydrated ? continueLevel(mathApp, progress) : null;
    const first = mathApp.levels[0]!;
    const target = next ?? first;
    const [values, setValues] = useState<Record<string, number>>({ a: 1, d: 0, e: 0 });
    const hit = values.a === TARGET.a && values.d === TARGET.d && values.e === TARGET.e;

    return (
        <section className="container mx-auto grid items-center gap-10 px-4 pt-12 pb-6 lg:grid-cols-[1.05fr_1fr]">
            <div className="flex min-w-0 flex-col gap-5">
                <h1 className="font-display text-gm-ink text-[clamp(2.25rem,6vw,3.75rem)] leading-[1.05]">
                    {t("home.title.before")} <span className="text-gm-cyan">{t("home.title.accent")}</span>
                </h1>
                <p className="text-gm-ink-soft max-w-xl text-lg leading-relaxed">{t("home.subtitle")}</p>
                <div className="flex flex-wrap items-center gap-3">
                    <Link href={levelPath(target.level.id)} className="btn-arcade btn-arcade-lime py-2">
                        {fresh ? t("home.start") : t("home.continue", { title: pick(target.level.title) })}
                        <ArrowRight className="h-4 w-4 shrink-0 rtl:rotate-180" aria-hidden="true" />
                    </Link>
                    <Link href="/#courses" className="btn-arcade btn-arcade-night">
                        {t("home.seeCourses", { n: COURSES.length })}
                    </Link>
                </div>
                <p className="text-gm-ink-dim max-w-xl text-sm">{t("home.note")}</p>
            </div>
            <div className="gm-panel flex w-full max-w-[30rem] min-w-0 flex-col gap-3 justify-self-center rounded-[1rem] p-4 lg:justify-self-end">
                <p className="text-gm-ink-soft text-sm font-semibold">{hit ? "" : t("home.demo")}</p>
                <SliderGraph
                    expr="a*(x-d)^2+e"
                    sliders={[
                        { name: "a", min: -2, max: 2, step: 0.5, value: 1 },
                        { name: "d", min: -4, max: 4, step: 1, value: 0 },
                        { name: "e", min: -5, max: 5, step: 1, value: 0 },
                    ]}
                    values={values}
                    onChange={setValues}
                    view={[-6, 6, -6, 6]}
                    items={[
                        { kind: "point", at: [TARGET.d, TARGET.e], tone: "gold", label: "S" },
                        { kind: "point", at: [TARGET.d + 2, TARGET.e + 2], tone: "gold", hollow: true },
                    ]}
                    tone={hit ? "lime" : "cyan"}
                    label={t("home.demo")}
                />
                {hit && (
                    <p className="text-gm-lime flex items-center gap-2 text-sm font-bold" aria-live="polite">
                        <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                        {t("home.demo.solved")}
                    </p>
                )}
            </div>
        </section>
    );
}
