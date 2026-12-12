"use client";

import Link from "next/link";
import { ArrowRight, Home, LifeBuoy } from "lucide-react";
import { PageLayout } from "~/components/layout/PageLayout";
import { useLanguage } from "~/contexts/LanguageContext";

/**
 * The 404 page. The static export writes it to `404.html`, which the host serves for every
 * unknown path, so it is where old and mistyped links land: it keeps the navigation and says
 * what happened in the visitor's language, instead of Next's bare English "404" line.
 */
export default function NotFound() {
    const { t } = useLanguage();

    return (
        <PageLayout>
            <div className="container mx-auto flex min-h-[60svh] flex-col items-center justify-center gap-6 px-4 py-16 text-center">
                {/* What real Git says about a path it does not know. */}
                <pre
                    dir="ltr"
                    aria-hidden="true"
                    className="gm-inset gm-scroll max-w-full overflow-x-auto px-4 py-3 text-start [font-family:var(--font-code)] text-xs leading-relaxed sm:text-sm">
                    <span className="text-gm-lime">$ </span>
                    <span className="text-gm-ink">git checkout 404</span>
                    {"\n"}
                    <span className="text-gm-coral">
                        error: pathspec &apos;404&apos; did not match any file(s) known to git
                    </span>
                </pre>
                <h1 className="font-display text-gm-ink text-3xl leading-[1.05] [text-wrap:balance] [overflow-wrap:anywhere] sm:text-4xl sm:[overflow-wrap:normal]">
                    {t("notFound.title")}
                </h1>
                <p className="text-gm-ink-soft max-w-[52ch] text-base leading-relaxed [text-wrap:pretty] sm:text-lg">
                    {t("notFound.text")}
                </p>
                <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
                    <Link href="/" className="btn-arcade btn-arcade-lime">
                        <Home className="h-4 w-4" aria-hidden="true" />
                        {t("notFound.home")}
                        <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                    </Link>
                    <Link href="/rescue" className="btn-arcade btn-arcade-sm btn-arcade-night">
                        <LifeBuoy className="text-gm-coral h-4 w-4" aria-hidden="true" />
                        {t("nav.rescue")}
                    </Link>
                </div>
            </div>
        </PageLayout>
    );
}
