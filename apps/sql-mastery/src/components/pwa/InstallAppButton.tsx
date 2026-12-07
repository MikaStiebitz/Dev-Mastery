"use client";

import { MonitorSmartphone } from "lucide-react";

import { useI18n } from "~/contexts/LanguageContext";
import { useInstall } from "~/lib/pwa/hooks";
import { cn } from "@mastery/ui/cn";

/**
 * "Install app" as a footer row: there when this browser can install the app, never there when it
 * cannot or when the app already runs installed. An invisible 44px hit area (`after:`) makes it easy
 * to tap without pushing its neighbours apart.
 */
export function InstallAppButton({ className }: { className?: string }) {
    const { t } = useI18n();
    const { mode, install } = useInstall();
    if (!mode) return null;

    return (
        <button
            type="button"
            onClick={install}
            className={cn("relative after:absolute after:inset-x-0 after:-inset-y-1 after:content-['']", className)}>
            <MonitorSmartphone className="text-gm-ink-dim h-4 w-4" aria-hidden="true" />
            {t("pwa.install.action")}
        </button>
    );
}
