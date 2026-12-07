import { ArrowLeft } from "lucide-react";

import { hubHref } from "../registry";
import { createAppTranslator, type AppStringKey } from "../strings";

/**
 * The plain way home: "← All apps", to devmastery.org (or "/" in the copy served under the hub). For
 * footers, drawers and an app's own home page; the bar has the app switcher.
 */
export function HubLink({
    language,
    hubUrl,
    className = "",
    messages,
}: {
    language: string;
    /** The app's `NEXT_PUBLIC_HUB_URL`; empty means the public hub. */
    hubUrl?: string | null;
    className?: string;
    messages?: Partial<Record<AppStringKey, string>>;
}) {
    const t = createAppTranslator(language, messages);
    return (
        <a
            href={hubHref(hubUrl)}
            title={t("hub.backHint")}
            className={`text-gm-ink-soft hover:text-gm-ink focus-visible:outline-gm-cyan inline-flex min-h-11 items-center gap-2 rounded-lg text-sm font-semibold transition-colors duration-150 focus-visible:outline-3 focus-visible:outline-offset-2 ${className}`}>
            <ArrowLeft className="h-4 w-4 shrink-0 rtl:-scale-x-100" aria-hidden="true" />
            <span>
                {t("hub.back")} <span className="text-gm-ink-dim font-normal">· {t("hub.name")}</span>
            </span>
        </a>
    );
}
