"use client";

import { HubLink } from "@mastery/app/HubLink";
import { useUpdateAvailable } from "@mastery/app/updateCheck";
import { Github, Scale, ShieldCheck } from "lucide-react";

import { useI18n } from "~/contexts/LanguageContext";
import { BASE_PATH, HUB_URL, IMPRINT_URL, REPOSITORY_URL } from "~/env";

import { Brand } from "./Brand";

const linkClass =
    "text-gm-ink-soft hover:text-gm-cyan focus-visible:outline-gm-cyan -ms-2 inline-flex min-h-11 items-center gap-2.5 rounded-[0.7rem] px-2 text-sm font-semibold transition-colors duration-150 focus-visible:outline-3 focus-visible:-outline-offset-2";

export function Footer() {
    const { t, language } = useI18n();
    const updateAvailable = useUpdateAvailable(process.env.NEXT_PUBLIC_BUILD_ID, `${BASE_PATH}/version.json`);

    return (
        <footer className="bg-gm-void border-gm-line mt-auto border-t-2">
            {updateAvailable && (
                <div
                    role="status"
                    className="bg-gm-deep text-gm-ink flex items-center justify-center gap-3 px-4 py-2 text-sm">
                    <span>{t("footer.update")}</span>
                    <button
                        type="button"
                        onClick={() => window.location.reload()}
                        className="btn-arcade btn-arcade-cyan btn-arcade-sm">
                        {t("footer.reload")}
                    </button>
                </div>
            )}
            <div className="container mx-auto grid gap-8 px-4 py-10 sm:grid-cols-2 lg:gap-12">
                <div className="max-w-sm">
                    <Brand />
                    <p className="text-gm-ink-soft mt-4 text-sm leading-relaxed">{t("footer.tagline")}</p>
                    <p className="text-gm-ink-dim mt-3 flex items-start gap-2 text-xs leading-relaxed">
                        <ShieldCheck className="text-gm-lime mt-px h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{t("footer.privacy")}</span>
                    </p>
                </div>
                <nav aria-label={t("footer.nav")} className="flex flex-col gap-1">
                    <HubLink language={language} hubUrl={HUB_URL} />
                    <a href={REPOSITORY_URL} target="_blank" rel="noopener noreferrer" className={linkClass}>
                        <Github className="text-gm-ink-dim h-4 w-4" aria-hidden="true" />
                        {t("footer.source")}
                    </a>
                    <a href={IMPRINT_URL} className={linkClass}>
                        <Scale className="text-gm-ink-dim h-4 w-4" aria-hidden="true" />
                        {t("footer.imprint")}
                    </a>
                </nav>
            </div>
        </footer>
    );
}
