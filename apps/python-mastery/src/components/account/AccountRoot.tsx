"use client";

import { AuthProvider } from "@mastery/account/AuthProvider";
import { AccountDialogProvider } from "@mastery/account/AccountDialog";
import { useAccount } from "@mastery/account/AuthProvider";
import { createAccountClient } from "@mastery/account/client";
import { useExtrasSync } from "@mastery/account/useExtrasSync";
import { AiAssistant } from "@mastery/account/AiAssistant";
import { useMemo, type ReactNode } from "react";

import { pythonApp } from "~/app.config";
import { useI18n } from "~/contexts/LanguageContext";
import { ACCOUNT_API_URL } from "~/env";
import { PYTHON_EXTRAS_APP, pythonExtrasSource } from "~/lib/extrasSync";
import { progressStore } from "~/lib/progress";

/** Keeps the exam results in step with the account while signed in. Renders nothing. */
function ExtrasSync({ baseUrl }: { baseUrl: string }) {
    const { signedIn, authed } = useAccount();
    const { call } = useMemo(
        () => createAccountClient({ baseUrl, app: pythonApp.accountApp ?? pythonApp.id }),
        [baseUrl],
    );
    useExtrasSync({ app: PYTHON_EXTRAS_APP, source: pythonExtrasSource, call, authed, signedIn });
    return null;
}

/**
 * The optional account around the whole app: the session, the background sync of level progress
 * and the one account dialog. Without NEXT_PUBLIC_ACCOUNT_API_URL it renders its children and
 * nothing else.
 */
export function AccountRoot({ children, baseUrl = ACCOUNT_API_URL }: { children: ReactNode; baseUrl?: string }) {
    const { language } = useI18n();
    return (
        <AuthProvider
            baseUrl={baseUrl}
            app={pythonApp.accountApp ?? pythonApp.id}
            appName={pythonApp.name}
            progress={progressStore.source}
            outbox={progressStore.outbox}
            language={language}>
            <AccountDialogProvider>
                <ExtrasSync baseUrl={baseUrl} />
                {children}
                <AiAssistant app="python" />
            </AccountDialogProvider>
        </AuthProvider>
    );
}
