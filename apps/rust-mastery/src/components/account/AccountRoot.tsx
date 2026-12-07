"use client";

import { createAccountClient } from "@mastery/account";
import { AccountDialogProvider } from "@mastery/account/AccountDialog";
import { AuthProvider, useAccount } from "@mastery/account/AuthProvider";
import { useExtrasSync } from "@mastery/account/useExtrasSync";
import { adoptHubSession } from "@mastery/app/hubSession";
import { useMemo, type ReactNode } from "react";

import { rustApp } from "~/app.config";
import { useI18n } from "~/contexts/LanguageContext";
import { ACCOUNT_API_URL } from "~/env";
import { RUST_EXTRAS_APP, rustExtrasSource } from "~/lib/extrasSync";
import { progressStore } from "~/lib/progress";

const ACCOUNT_APP = rustApp.accountApp ?? rustApp.id;

// Under the hub (devmastery.org/rust), a sign-in made on the hub carries over before the account
// engine starts; elsewhere there is no hub session on this origin and this does nothing.
if (typeof window !== "undefined") adoptHubSession(ACCOUNT_APP, progressStore.session);

/** Keeps the exam results in step with the account while signed in. Renders nothing. */
function ExtrasSync({ baseUrl }: { baseUrl: string }) {
    const { signedIn, authed } = useAccount();
    const { call } = useMemo(() => createAccountClient({ baseUrl, app: ACCOUNT_APP }), [baseUrl]);
    useExtrasSync({ app: RUST_EXTRAS_APP, source: rustExtrasSource, call, authed, signedIn });
    return null;
}

/**
 * The optional account around the whole app: the session, the background sync and the one account
 * dialog. Without NEXT_PUBLIC_ACCOUNT_API_URL it renders its children and nothing else.
 */
export function AccountRoot({ children, baseUrl = ACCOUNT_API_URL }: { children: ReactNode; baseUrl?: string }) {
    const { language } = useI18n();
    return (
        <AuthProvider
            baseUrl={baseUrl}
            app={ACCOUNT_APP}
            appName={rustApp.name}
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
