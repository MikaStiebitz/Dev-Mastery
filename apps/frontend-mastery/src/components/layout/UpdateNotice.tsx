"use client";

import { useUpdateAvailable } from "@mastery/app/updateCheck";
import { RefreshCw } from "lucide-react";
import { useState } from "react";

import { useI18n } from "~/contexts/LanguageContext";
import { BASE_PATH } from "~/lib/site";

/** "New version available": shown once a newer deploy is live; reloading is the visitor's choice. */
export function UpdateNotice() {
    const { t } = useI18n();
    const available = useUpdateAvailable(process.env.NEXT_PUBLIC_BUILD_ID, `${BASE_PATH}/version.json`);
    const [dismissed, setDismissed] = useState(false);
    if (!available || dismissed) return null;

    return (
        <div
            role="status"
            className="gm-panel fixed inset-x-4 bottom-4 z-(--z-toast) flex flex-col gap-3 p-4 shadow-[0_6px_0_var(--color-gm-line)] sm:inset-x-auto sm:end-6 sm:bottom-6 sm:max-w-sm">
            <div className="flex items-start gap-3">
                <RefreshCw className="text-gm-cyan mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                <div>
                    <p className="text-gm-ink font-semibold">{t("update.title")}</p>
                    <p className="text-gm-ink-soft mt-1 text-sm leading-relaxed">{t("update.body")}</p>
                </div>
            </div>
            <div className="flex justify-end gap-3">
                <button
                    type="button"
                    onClick={() => setDismissed(true)}
                    className="btn-arcade btn-arcade-sm btn-arcade-night">
                    {t("update.dismiss")}
                </button>
                <button
                    type="button"
                    onClick={() => window.location.reload()}
                    className="btn-arcade btn-arcade-sm btn-arcade-lime">
                    {t("update.reload")}
                </button>
            </div>
        </div>
    );
}
