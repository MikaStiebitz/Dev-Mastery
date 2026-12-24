"use client";

import { CheatSheet } from "@mastery/app/CheatSheet";
import { useMemo } from "react";

import { CHEAT_GROUPS } from "~/content/cheatsheet";
import { useI18n } from "~/contexts/LanguageContext";
import { cheatSheetIn } from "~/lib/cheatsheet";

import { PageLayout } from "../layout/PageLayout";

/** The cheat sheet page: the shared body from the app framework, around this app's own entries. */
export function CheatSheetPage() {
    const { t, language } = useI18n();
    const groups = useMemo(() => cheatSheetIn(CHEAT_GROUPS, language), [language]);
    return (
        <PageLayout>
            <CheatSheet
                groups={groups}
                language={language}
                title={t("cheatsheet.title")}
                intro={t("cheatsheet.intro")}
            />
        </PageLayout>
    );
}
