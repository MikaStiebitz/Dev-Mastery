"use client";

import { AiAssistant } from "@mastery/account/AiAssistant";
import { useAiLearner } from "@mastery/account/aiContext";
import { useMemo } from "react";

import { useAccountDialog } from "~/components/account/AccountDialog";
import { useGameContext } from "~/contexts/GameContext";
import { useLanguage } from "~/contexts/LanguageContext";
import { gitLearnerSource } from "~/lib/aiLearner";

/** The Pro AI tutor in Git Mastery, signing in through Git's own account dialog. */
export function GitAiAssistant() {
    const { openAccount } = useAccountDialog();
    const { progressManager } = useGameContext();
    const { t } = useLanguage();
    const learner = useMemo(
        () => gitLearnerSource(t, () => progressManager.getProgress(), process.env.NEXT_PUBLIC_BASE_PATH ?? ""),
        [t, progressManager],
    );
    useAiLearner(learner);
    return <AiAssistant app="git" onSignIn={() => openAccount()} />;
}
