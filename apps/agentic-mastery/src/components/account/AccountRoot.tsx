"use client";

import { AuthProvider } from "@mastery/account/AuthProvider";
import { AccountDialogProvider } from "@mastery/account/AccountDialog";
import { useAccount } from "@mastery/account/AuthProvider";
import { createAccountClient } from "@mastery/account/client";
import { useExtrasSync } from "@mastery/account/useExtrasSync";
import { adoptHubSession } from "@mastery/app/hubSession";
import { useMemo, type ReactNode } from "react";

import { agenticApp } from "~/app.config";
import { useI18n } from "~/contexts/LanguageContext";
import { ACCOUNT_API_URL } from "~/env";
import { AGENTIC_EXTRAS_APP, agenticExtrasSource } from "~/lib/extrasSync";
import { progressStore } from "~/lib/progress";

// Under the hub (devmastery.org/agentic), a sign-in made on the hub carries over before the account
// engine starts; on any other origin there is no hub session and this does nothing.
if (typeof window !== "undefined" && agenticApp.accountApp)
    adoptHubSession(agenticApp.accountApp, progressStore.session);

/** Keeps the exam results in step with the account while signed in. Renders nothing. */
function ExtrasSync({ baseUrl }: { baseUrl: string }) {
    const { signedIn, authed } = useAccount();
    const { call } = useMemo(
        () => createAccountClient({ baseUrl, app: agenticApp.accountApp ?? agenticApp.id }),
        [baseUrl],
    );
    useExtrasSync({ app: AGENTIC_EXTRAS_APP, source: agenticExtrasSource, call, authed, signedIn });
    return null;
}

/**
 * The optional account around the whole app: the session, the background sync of levels and exam
 * results and the one account dialog. Without NEXT_PUBLIC_ACCOUNT_API_URL it renders its children and nothing else.
 */
export function AccountRoot({ children, baseUrl = ACCOUNT_API_URL }: { children: ReactNode; baseUrl?: string }) {
    const { language } = useI18n();
    return (
        <AuthProvider
            baseUrl={baseUrl}
            app={agenticApp.accountApp ?? agenticApp.id}
            appName={agenticApp.name}
            progress={progressStore.source}
            outbox={progressStore.outbox}
            language={language}>
            <AccountDialogProvider>
                <ExtrasSync baseUrl={baseUrl} />
                {children}
            </AccountDialogProvider>
        </AuthProvider>
    );
}
