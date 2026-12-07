"use client";

import { useCallback } from "react";

import { findLevel } from "~/content";
import { useI18n } from "~/contexts/LanguageContext";
import { PageLayout } from "~/components/layout/PageLayout";

import { ChallengeBody } from "./ChallengeBody";
import { LevelShell, useCompletion } from "./LevelShell";
import { QuizBody } from "./QuizBody";

export function LevelView({ levelId }: { levelId: string }) {
    const { t } = useI18n();
    const level = findLevel(levelId);
    if (!level) {
        return (
            <PageLayout>
                <p className="container mx-auto px-4 py-20 text-center">{t("level.notFound")}</p>
            </PageLayout>
        );
    }
    return <LevelContent key={level.id} levelId={level.id} />;
}

function LevelContent({ levelId }: { levelId: string }) {
    const level = findLevel(levelId)!;
    const { completion, finish } = useCompletion(level);
    const onSolved = useCallback((mistakes: number, solutionUsed: boolean) => finish(mistakes, solutionUsed), [finish]);
    return (
        <LevelShell level={level} completion={completion}>
            {level.kind === "quiz" ? (
                <QuizBody level={level} done={completion !== null} onFinish={mistakes => finish(mistakes)} />
            ) : (
                <ChallengeBody level={level} solved={completion !== null} onSolved={onSolved} />
            )}
        </LevelShell>
    );
}
