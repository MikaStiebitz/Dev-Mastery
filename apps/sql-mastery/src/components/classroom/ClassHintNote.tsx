"use client";

import { HINTS_AFTER_ATTEMPTS } from "@mastery/account";
import { HelpCircle } from "lucide-react";

import { useI18n } from "~/contexts/LanguageContext";
import type { LevelPolicy } from "~/lib/classPolicy";

/**
 * Where the hint button would be when the learner's class holds the hints back: switched off for this
 * level, or opening after a few failed tries (with how many are left). Says whose rule it is, so a
 * missing button never looks like a bug.
 */
export function ClassHintNote({ policy, tries }: { policy: Pick<LevelPolicy, "hints" | "teacher">; tries: number }) {
    const { t } = useI18n();
    const left = Math.max(1, HINTS_AFTER_ATTEMPTS - tries);
    const text =
        policy.hints === "off"
            ? t("classRules.hints.offNote", { teacher: policy.teacher })
            : left === 1
              ? t("classRules.hints.afterNoteOne")
              : t("classRules.hints.afterNote", { count: left });
    return (
        <p
            role="status"
            className="border-gm-line text-gm-ink-soft flex min-h-11 items-center gap-2 rounded-[8px] border-2 border-dashed px-3 py-2 text-sm sm:min-w-[10rem] sm:flex-1">
            <HelpCircle className="text-gm-ink-dim h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{text}</span>
        </p>
    );
}
