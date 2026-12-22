"use client";

import { AuthProvider } from "@mastery/account/AuthProvider";
import { AccountDialogProvider } from "@mastery/account/AccountDialog";
import { useAccount } from "@mastery/account/AuthProvider";
import { createAccountClient } from "@mastery/account/client";
import { useExtrasSync } from "@mastery/account/useExtrasSync";
import { AiAssistant } from "@mastery/account/AiAssistant";
import { useAppAiLearner } from "@mastery/app/aiLearner";
import { useMemo, type ReactNode } from "react";

import { apiApp } from "~/app.config";
import { useI18n } from "~/contexts/LanguageContext";
import { ACCOUNT_API_URL } from "~/env";
import { API_EXTRAS_APP, apiExtrasSource } from "~/lib/extrasSync";
import { progressStore } from "~/lib/progress";

/** Keeps the exam results in step with the account while signed in. Renders nothing. */
function ExtrasSync({ baseUrl }: { baseUrl: string }) {
    const { signedIn, authed } = useAccount();
    const { call } = useMemo(() => createAccountClient({ baseUrl, app: apiApp.accountApp ?? apiApp.id }), [baseUrl]);
    useExtrasSync({ app: API_EXTRAS_APP, source: apiExtrasSource, call, authed, signedIn });
    return null;
}

/**
 * The optional account around the whole app: the session, the background sync of levels and exam
 * results and the one account dialog. Without NEXT_PUBLIC_ACCOUNT_API_URL it renders its children and nothing else.
 */
export function AccountRoot({ children, baseUrl = ACCOUNT_API_URL }: { children: ReactNode; baseUrl?: string }) {
    const { language } = useI18n();
    useAppAiLearner(progressStore, language, process.env.NEXT_PUBLIC_BASE_PATH ?? "");
    return (
        <AuthProvider
            baseUrl={baseUrl}
            app={apiApp.accountApp ?? apiApp.id}
            appName={apiApp.name}
            progress={progressStore.source}
            outbox={progressStore.outbox}
            language={language}>
            <AccountDialogProvider>
                <ExtrasSync baseUrl={baseUrl} />
                {children}
                <AiAssistant app="api" />
            </AccountDialogProvider>
        </AuthProvider>
    );
}
