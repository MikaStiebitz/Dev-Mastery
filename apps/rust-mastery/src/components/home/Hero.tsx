"use client";

import { continueLevel, isFresh } from "@mastery/app";
import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { rustApp } from "~/app.config";
import { Diagnostic } from "~/components/code/Diagnostic";
import { CodeBlock } from "~/components/code/CodeBlock";
import { useI18n } from "~/contexts/LanguageContext";
import { levelPath } from "~/content/courses";
import { useHydrated, useProgress } from "~/lib/progress";

const SAMPLE = `fn main() {
    let name = String::from("Ferris");
    let moved = name;
    println!("{name}");
}`;

const MESSAGE = `error[E0382]: borrow of moved value: \`name\`
 --> src/main.rs:4:16
  |
2 |     let name = String::from("Ferris");
  |         ---- move occurs because \`name\` has type \`String\`, which does not implement the \`Copy\` trait
3 |     let moved = name;
  |                 ---- value moved here
4 |     println!("{name}");
  |                ^^^^ value borrowed here after move`;

export function Hero() {
    const { t, pick } = useI18n();
    const progress = useProgress();
    const hydrated = useHydrated();
    const fresh = !hydrated || isFresh(progress);
    const next = hydrated ? continueLevel(rustApp, progress) : null;
    const first = rustApp.levels[0]!;
    const target = next ?? first;

    return (
        <section className="container mx-auto grid items-center gap-10 px-4 pt-12 pb-6 lg:grid-cols-2 lg:pt-16">
            <div className="flex min-w-0 flex-col gap-5">
                <h1 className="font-display text-gm-ink text-[clamp(2.25rem,6vw,3.75rem)] leading-[1.05]">
                    {/* **…** marks the words in the accent colour. */}
                    {t("home.title")
                        .split("**")
                        .map((part, index) =>
                            index % 2 === 1 ? (
                                <span key={index} className="text-gm-cyan">
                                    {part}
                                </span>
                            ) : (
                                part
                            ),
                        )}
                </h1>
                <p className="text-gm-ink-soft max-w-xl text-lg leading-relaxed">{t("home.subtitle")}</p>
                <div className="flex flex-wrap items-center gap-3">
                    <Link href={levelPath(target.level.id)} className="btn-arcade btn-arcade-lime">
                        {fresh ? t("home.start") : t("home.continue", { title: pick(target.level.title) })}
                        <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                    </Link>
                    <Link href="/#courses" className="btn-arcade btn-arcade-night">
                        {t("home.seeCourses")}
                    </Link>
                </div>
                <p className="text-gm-ink-dim text-sm">{t("home.noCompiler")}</p>
            </div>
            <div className="flex min-w-0 flex-col gap-3">
                <CodeBlock code={SAMPLE} label={t("home.sample")} />
                <Diagnostic message={MESSAGE} />
            </div>
        </section>
    );
}
