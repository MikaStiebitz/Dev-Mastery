"use client";

import { PlacementDialog } from "@mastery/app/PlacementDialog";
import Link from "next/link";

import { useI18n } from "~/contexts/LanguageContext";
import { levelPath } from "~/content/courses";
import { progressStore } from "~/lib/progress";

/** The first-visit question, asked on whatever page a new learner lands on: what is your level? */
export function PlacementRoot() {
    const { language } = useI18n();
    return <PlacementDialog store={progressStore} language={language} levelHref={levelPath} Link={Link} />;
}
