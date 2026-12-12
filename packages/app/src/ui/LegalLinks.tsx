import { Scale, ShieldCheck } from "lucide-react";

/**
 * The legal notice and the privacy policy, for every app's footer. One person runs every app, so
 * both live once on the hub (devmastery.org) and cover gitmastery.me and sqlmastery.app too.
 */

export const IMPRINT_URL = "https://devmastery.org/impressum/";
export const PRIVACY_URL = "https://devmastery.org/datenschutz/";
export const PRO_TERMS_URL = "https://devmastery.org/pro/bedingungen/";

const LABELS = {
    en: { imprint: "Legal notice", privacy: "Privacy" },
    de: { imprint: "Impressum", privacy: "Datenschutz" },
} as const;

export function legalLabels(language: string): { imprint: string; privacy: string } {
    return language === "de" ? LABELS.de : LABELS.en;
}

/** Two links, each its own element, so a footer lays them out like its other links. */
export function LegalLinks({
    language,
    className = "",
    imprintHref = IMPRINT_URL,
}: {
    language: string;
    className?: string;
    /** Git Mastery keeps its own /impressum page on gitmastery.me. */
    imprintHref?: string;
}) {
    const labels = legalLabels(language);
    return (
        <>
            <a href={imprintHref} className={className}>
                <Scale className="text-gm-ink-dim h-4 w-4" aria-hidden="true" />
                {labels.imprint}
            </a>
            <a href={PRIVACY_URL} className={className}>
                <ShieldCheck className="text-gm-ink-dim h-4 w-4" aria-hidden="true" />
                {labels.privacy}
            </a>
        </>
    );
}
