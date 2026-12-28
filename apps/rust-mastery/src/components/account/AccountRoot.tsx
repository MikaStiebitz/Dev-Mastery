"use client";

import { createAccountClient } from "@mastery/account";
import { AccountDialogProvider } from "@mastery/account/AccountDialog";
import { AuthProvider, useAccount } from "@mastery/account/AuthProvider";
import { useExtrasSync } from "@mastery/account/useExtrasSync";
import { AiAssistant } from "@mastery/account/AiAssistant";
import { useAppAiLearner } from "@mastery/app/aiLearner";
import { useMemo, type ReactNode } from "react";

import { rustApp } from "~/app.config";
import { ProPackPrefetch } from "~/components/ProPack";
import { useI18n } from "~/contexts/LanguageContext";
import { ACCOUNT_API_URL } from "~/env";
import { RUST_EXTRAS_APP, rustExtrasSource } from "~/lib/extrasSync";
import { progressStore } from "~/lib/progress";

const ACCOUNT_APP = rustApp.accountApp ?? rustApp.id;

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
    useAppAiLearner(progressStore, language, process.env.NEXT_PUBLIC_BASE_PATH ?? "");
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
                <ProPackPrefetch />
                {children}
                <AiAssistant app="rust" />
            </AccountDialogProvider>
        </AuthProvider>
    );
}
