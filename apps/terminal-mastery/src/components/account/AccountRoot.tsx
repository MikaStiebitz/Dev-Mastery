"use client";

import { AuthProvider, useAccount } from "@mastery/account/AuthProvider";
import { AccountDialogProvider } from "@mastery/account/AccountDialog";
import { createAccountClient } from "@mastery/account/client";
import { useExtrasSync } from "@mastery/account/useExtrasSync";
import { adoptHubSession } from "@mastery/app/hubSession";
import { useMemo, type ReactNode } from "react";

import { terminalApp } from "~/app.config";
import { useI18n } from "~/contexts/LanguageContext";
import { ACCOUNT_API_URL } from "~/env";
import { TERMINAL_EXTRAS_APP, terminalExtrasSource } from "~/lib/extrasSync";
import { progressStore } from "~/lib/progress";

// Under the hub (devmastery.org/terminal), a sign-in made on the hub carries over before the account
// engine starts. In development there is no hub session on this origin and this does nothing.
if (typeof window !== "undefined" && terminalApp.accountApp) adoptHubSession(terminalApp.accountApp, progressStore.session);

/** Keeps the exam results in step with the account while signed in. Renders nothing. */
function ExtrasSync({ baseUrl }: { baseUrl: string }) {
    const { signedIn, authed } = useAccount();
    const { call } = useMemo(() => createAccountClient({ baseUrl, app: terminalApp.accountApp ?? terminalApp.id }), [baseUrl]);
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
            </AccountDialogProvider>
        </AuthProvider>
    );
}
