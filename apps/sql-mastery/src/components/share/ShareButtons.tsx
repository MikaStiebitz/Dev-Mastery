"use client";

import type { ResultSet } from "@mastery/sql-engine";
import { ShareTrigger, type ShareTriggerProps } from "@mastery/ui/share/ShareTrigger";

import type { LevelEntry } from "~/content";
import { useI18n, useLanguage } from "~/contexts/LanguageContext";
import { sqlShareAdapter } from "~/lib/share/adapter";
import { buildLevelCard, buildProgressCard } from "~/lib/share/buildCards";
import type { SqlShareCard } from "~/lib/share/kinds";
import { readProgress } from "~/lib/progress";

/**
 * Share entry points. Each one builds its card at the moment it is pressed, a snapshot of the
 * progress right then, and owns its dialog, so a screen only places the button. A new kind of card
 * gets a small button here that calls its own builder.
 */
type ButtonProps = Omit<ShareTriggerProps<SqlShareCard>, "adapter" | "t" | "language" | "label" | "build">;

/** The shared trigger with SQL Mastery's adapter and language already in. */
export function SqlShareTrigger(props: Omit<ShareTriggerProps<SqlShareCard>, "adapter" | "t" | "language">) {
    const { t, language } = useLanguage();
    return <ShareTrigger {...props} adapter={sqlShareAdapter} t={t} language={language} />;
}

/** "Share this level", for a level the learner has just solved. */
export function ShareLevelButton({
    entry,
    stars,
    query,
    result,
    ...props
}: ButtonProps & { entry: LevelEntry; stars: number; query: string; result: ResultSet | undefined }) {
    const { t, pick } = useI18n();
    return (
        <SqlShareTrigger
            {...props}
            label={t("share.button.level")}
            build={() => buildLevelCard({ entry, stars, query, result, pick })}
        />
    );
}

/** "Share progress": rank, levels, stars and the chapters of the current course. */
export function ShareProgressButton(props: ButtonProps) {
    const { t, pick } = useI18n();
    const { t: rawT } = useLanguage();
    return (
        <SqlShareTrigger
            {...props}
            label={t("share.button.progress")}
            build={() => buildProgressCard({ progress: readProgress(), pick, t: rawT })}
        />
    );
}
