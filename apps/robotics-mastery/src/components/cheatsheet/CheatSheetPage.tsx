"use client";

import { CheatSheet } from "@mastery/app/CheatSheet";

import { CHEAT_GROUPS } from "~/content/cheatsheet";
import { useI18n } from "~/contexts/LanguageContext";

import { PageLayout } from "../layout/PageLayout";

/** The cheat sheet page: the shared body from the app framework, around this app's own entries. */
export function CheatSheetPage() {
    const { t, language } = useI18n();
    return (
        <PageLayout>
            <CheatSheet
                groups={CHEAT_GROUPS}
                language={language}
                title={t("cheatsheet.title")}
                intro={t("cheatsheet.intro")}
            />
        </PageLayout>
    );
}
