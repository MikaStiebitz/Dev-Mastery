"use client";

import { AppName } from "~/components/Fill";
import { useI18n } from "~/contexts/LanguageContext";
import { courseParts } from "~/lib/certificates";

/** "Git Mastery: Beginner", with the app's name as it is written in every language. */
export function CourseName({ app, course }: { app: string; course: string }) {
    const { t } = useI18n();
    const { game, title } = courseParts(app, course, t);
    return (
        <>
            <AppName>{game}</AppName>
            {title === null ? null : `: ${title}`}
        </>
    );
}
