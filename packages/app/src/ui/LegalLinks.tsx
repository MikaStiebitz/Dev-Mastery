import { L, localize } from "@mastery/i18n/text";
import { FileText, Scale, ShieldCheck, Undo2 } from "lucide-react";

/**
 * The legal notice and the privacy policy, for every app's footer. One person runs every app, so
 * both live once on the hub (devmastery.org) and cover gitmastery.me and sqlmastery.app too.
 */

export const IMPRINT_URL = "https://devmastery.org/impressum/";
export const PRIVACY_URL = "https://devmastery.org/datenschutz/";
export const PRO_TERMS_URL = "https://devmastery.org/pro/bedingungen/";
/** The withdrawal function of § 356a BGB: every footer links it, set apart from the other legal links. */
export const WITHDRAW_URL = "https://devmastery.org/widerruf/";
/** The business behind every app, named in each footer next to the legal links. */
export const OPERATOR_NAME = "Mikkon Studios";

const LABELS = {
    imprint: L("Legal notice", "Impressum"),
    privacy: L("Privacy", "Datenschutz", "link to the privacy policy"),
    proTerms: L("Pro terms", "Pro-Bedingungen"),
    // The statute's own wording in German; keep translations as plain and as clear.
    withdraw: L("Withdraw from contract", "Vertrag widerrufen", "link to withdraw from a purchase"),
};

export function legalLabels(language: string): {
    imprint: string;
    privacy: string;
    proTerms: string;
    withdraw: string;
} {
    return {
        imprint: localize(LABELS.imprint, language),
        privacy: localize(LABELS.privacy, language),
        proTerms: localize(LABELS.proTerms, language),
        withdraw: localize(LABELS.withdraw, language),
    };
}

/** The legal links, each its own element, so a footer lays them out like its other links. */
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
            <a href={WITHDRAW_URL} className={`${className} underline underline-offset-4`}>
                <Undo2 className="text-gm-gold h-4 w-4" aria-hidden="true" />
                {labels.withdraw}
            </a>
            <span className="text-gm-ink-dim mt-1 text-xs">© {OPERATOR_NAME}</span>
        </>
    );
}
