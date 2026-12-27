"use client";

import { PlacementDialog } from "@mastery/app/PlacementDialog";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { useI18n } from "~/contexts/LanguageContext";
import { levelPath } from "~/content/courses";
import { GUIDES_PATH } from "~/lib/guides";
import { progressStore } from "~/lib/progress";

/** The first-visit question, asked on whatever page a new learner lands on: what is your level? */
export function PlacementRoot() {
    const { language } = useI18n();
    // Guides are read first: a visitor from a search result gets no dialog over the article.
    const reading = usePathname().startsWith(GUIDES_PATH);
    return (
        <PlacementDialog store={progressStore} language={language} levelHref={levelPath} Link={Link} hidden={reading} />
    );
}
