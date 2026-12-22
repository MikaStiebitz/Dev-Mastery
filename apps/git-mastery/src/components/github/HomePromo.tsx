"use client";

import Link from "next/link";
import { ArrowRight, GitPullRequest } from "lucide-react";
import { useLanguage } from "~/contexts/LanguageContext";

/** The home page's door to the GitHub and Actions course. */
export function GitHubPromo() {
    const { t } = useLanguage();
    return (
        <section className="container mx-auto px-4 pt-20 pb-4" aria-labelledby="github-promo-title">
            <div className="border-gm-line bg-gm-night flex flex-col gap-6 rounded-[1.4rem] border-2 p-6 shadow-[10px_10px_0_0_var(--color-gm-grape)] sm:p-10 lg:flex-row lg:items-center lg:justify-between">
                <div className="max-w-2xl space-y-3">
                    <p className="text-gm-grape-hi flex items-center gap-2 text-sm font-semibold">
                        <GitPullRequest className="h-5 w-5" aria-hidden="true" />
                        {t("home.github.kicker")}
                    </p>
                    <h2 id="github-promo-title" className="font-display text-gm-ink text-2xl sm:text-3xl">
                        {t("home.github.title")}
                    </h2>
                    <p className="text-gm-ink-soft leading-relaxed">{t("home.github.text")}</p>
                </div>
                <Link href="/github" className="btn-arcade btn-arcade-lime shrink-0 self-start lg:self-auto">
                    {t("home.github.cta")}
                    <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                </Link>
            </div>
        </section>
    );
}
