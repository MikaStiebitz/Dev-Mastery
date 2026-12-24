import { L, localize } from "@mastery/i18n/text";
import { FileText, Scale, ShieldCheck } from "lucide-react";

/**
 * The legal notice and the privacy policy, for every app's footer. One person runs every app, so
 * both live once on the hub (devmastery.org) and cover gitmastery.me and sqlmastery.app too.
 */

export const IMPRINT_URL = "https://devmastery.org/impressum/";
export const PRIVACY_URL = "https://devmastery.org/datenschutz/";
export const PRO_TERMS_URL = "https://devmastery.org/pro/bedingungen/";
/** The business behind every app, named in each footer next to the legal links. */
export const OPERATOR_NAME = "Mikkon Studios";

const LABELS = {
    imprint: L("Legal notice", "Impressum"),
    privacy: L("Privacy", "Datenschutz", "link to the privacy policy"),
    proTerms: L("Pro terms", "Pro-Bedingungen"),
};

export function legalLabels(language: string): { imprint: string; privacy: string; proTerms: string } {
    return {
        imprint: localize(LABELS.imprint, language),
        privacy: localize(LABELS.privacy, language),
        proTerms: localize(LABELS.proTerms, language),
    };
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
            <a href={PRO_TERMS_URL} className={className}>
                <FileText className="text-gm-ink-dim h-4 w-4" aria-hidden="true" />
                {labels.proTerms}
            </a>
            <span className="text-gm-ink-dim mt-1 text-xs">© {OPERATOR_NAME}</span>
        </>
    );
}
