"use client";

import { AiAssistant } from "@mastery/account/AiAssistant";

import { useAccountDialog } from "~/components/account/AccountDialog";

/** The Pro AI tutor in Git Mastery, signing in through Git's own account dialog. */
export function GitAiAssistant() {
    const { openAccount } = useAccountDialog();
    return <AiAssistant app="git" onSignIn={() => openAccount()} />;
}
