"use client";

import { Github } from "lucide-react";

import { useI18n } from "~/contexts/LanguageContext";
import { REPOSITORY_URL } from "~/lib/site";

const RULES = ["rules.1", "rules.2", "rules.3", "rules.4"] as const;

/** What holds for every game, printed like a receipt from the cabinet. */
export function HouseRules() {
    const { t } = useI18n();
    return (
        <section aria-labelledby="rules-title" className="border-gm-line bg-gm-grape border-y-2">
            <div className="mx-auto grid max-w-6xl gap-12 px-4 py-20 sm:px-6 lg:grid-cols-2 lg:items-center">
                <div>
                    <h2
                        id="rules-title"
                        className="font-display text-gm-ink text-[clamp(1.8rem,4.6vw,3.2rem)] leading-[1.02] text-balance max-sm:[overflow-wrap:anywhere]">
                        {t("rules.title")}
                    </h2>
                    <p className="text-gm-ink mt-5 max-w-[30rem] text-lg leading-relaxed text-pretty">
                        {t("rules.intro")}
                    </p>
                    <a
                        href={REPOSITORY_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-arcade btn-arcade-sm btn-arcade-night mt-8">
                        <Github className="text-gm-cyan h-4 w-4" aria-hidden="true" />
                        {t("rules.repo")}
                    </a>
                </div>

                <div className="bg-gm-night receipt-edge rotate-[1.2deg] rounded-t-[1.4rem] pb-6 shadow-none motion-reduce:rotate-0">
                    <div className="border-gm-line bg-gm-deep flex items-center gap-2 rounded-t-[1.4rem] border-b-2 px-5 py-3">
                        <span className="bg-gm-cyan h-2 w-2 rounded-full" aria-hidden="true" />
                        <span className="font-code text-gm-ink-dim text-xs">~/dev-mastery $ cat {t("rules.file")}</span>
                    </div>
                    <ol className="flex flex-col gap-4 px-5 pt-5 sm:px-6">
                        {RULES.map((key, index) => (
                            <li key={key} className="flex gap-4">
                                <span className="font-code text-gm-cyan pt-0.5 text-sm">
                                    {String(index + 1).padStart(2, "0")}
                                </span>
                                <span className="text-gm-ink leading-relaxed">{t(key)}</span>
                            </li>
                        ))}
                    </ol>
                    <p className="font-code text-gm-ink-dim border-gm-line mx-5 mt-6 border-t-2 border-dashed pt-4 text-xs sm:mx-6">
                        <span className="text-gm-lime">✓</span> exit 0
                    </p>
                </div>
            </div>
        </section>
    );
}
