"use client";

import { AiAssistant } from "@mastery/account/AiAssistant";

import { useAccountDialog } from "~/components/account/AccountDialog";

/** The Pro AI tutor on devmastery.org itself, signing in through the hub's account dialog. */
export function HubAiAssistant() {
    const dialog = useAccountDialog();
    return <AiAssistant app="hub" onSignIn={dialog ? () => dialog.openAccount() : undefined} />;
}
