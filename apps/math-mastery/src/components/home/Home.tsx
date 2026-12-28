"use client";

import { PlacementCard } from "@mastery/app/PlacementCard";
import { QuizDialogButton } from "@mastery/app/PlacementQuiz";
import { StillWorthIt } from "@mastery/app/StillWorthIt";
import Link from "next/link";

import { useI18n } from "~/contexts/LanguageContext";
import { levelPath } from "~/content/courses";
import { progressStore } from "~/lib/progress";

import { CourseMap } from "./CourseMap";
import { Features } from "./Features";
import { Hero } from "./Hero";

export function Home() {
    const { language } = useI18n();
    return (
        <>
            <Hero />
            <StillWorthIt app="math" language={language} href="#courses" className="container mx-auto px-4 pt-2 pb-8" />
            <div className="container mx-auto px-4 pb-12">
                <PlacementCard store={progressStore} language={language} levelHref={levelPath} Link={Link} />
                <QuizDialogButton
                    store={progressStore}
                    language={language}
                    levelHref={levelPath}
                    Link={Link}
                    className="mt-4"
                />
            </div>
            <CourseMap />
            <Features />
        </>
    );
}
