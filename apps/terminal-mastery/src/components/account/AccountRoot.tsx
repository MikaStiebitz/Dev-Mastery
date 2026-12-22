"use client";

import { AuthProvider, useAccount } from "@mastery/account/AuthProvider";
import { AccountDialogProvider } from "@mastery/account/AccountDialog";
import { createAccountClient } from "@mastery/account/client";
import { useExtrasSync } from "@mastery/account/useExtrasSync";
import { AiAssistant } from "@mastery/account/AiAssistant";
import { useAppAiLearner } from "@mastery/app/aiLearner";
import { useMemo, type ReactNode } from "react";

import { terminalApp } from "~/app.config";
import { useI18n } from "~/contexts/LanguageContext";
import { ACCOUNT_API_URL } from "~/env";
import { TERMINAL_EXTRAS_APP, terminalExtrasSource } from "~/lib/extrasSync";
import { progressStore } from "~/lib/progress";

/** Keeps the exam results in step with the account while signed in. Renders nothing. */
function ExtrasSync({ baseUrl }: { baseUrl: string }) {
    const { signedIn, authed } = useAccount();
    const { call } = useMemo(
        () => createAccountClient({ baseUrl, app: terminalApp.accountApp ?? terminalApp.id }),
        [baseUrl],
    );
    useExtrasSync({ app: TERMINAL_EXTRAS_APP, source: terminalExtrasSource, call, authed, signedIn });
    return null;
}

/**
 * The optional account around the whole app: the session, the background sync of levels and exam
 * results and the one account dialog. Without NEXT_PUBLIC_ACCOUNT_API_URL it renders its children and
 * nothing else.
 */
export function AccountRoot({ children, baseUrl = ACCOUNT_API_URL }: { children: ReactNode; baseUrl?: string }) {
    const { language } = useI18n();
    useAppAiLearner(progressStore, language, process.env.NEXT_PUBLIC_BASE_PATH ?? "");
    return (
        <AuthProvider
            baseUrl={baseUrl}
            app={terminalApp.accountApp ?? terminalApp.id}
            appName={terminalApp.name}
            progress={progressStore.source}
            outbox={progressStore.outbox}
            language={language}>
            <AccountDialogProvider>
                <ExtrasSync baseUrl={baseUrl} />
                {children}
                <AiAssistant app="terminal" />
            </AccountDialogProvider>
        </AuthProvider>
    );
}
