"use client";

import { createAccountClient, type LevelProgressSource } from "@mastery/account";
import { AuthProvider, useAccount } from "@mastery/account/AuthProvider";
import { AccountDialogProvider } from "@mastery/account/AccountDialog";
import { useExtrasSync } from "@mastery/account/useExtrasSync";
import { AiAssistant } from "@mastery/account/AiAssistant";
import { useAiLearner } from "@mastery/account/aiContext";
import { useMemo, type ReactNode } from "react";

import { useI18n } from "~/contexts/LanguageContext";
import { ACCOUNT_API_URL } from "~/env";
import { ACCOUNT_APP, ACCOUNT_APP_NAME, accountOutbox, accountSession } from "~/lib/accountSync";
import { sqlLearnerSource } from "~/lib/aiLearner";
import { SQL_EXTRAS_APP, sqlExtrasSource } from "~/lib/extrasSync";
import { currentCourse, nextOpenLevel, readProgress, replaceLevels, subscribeProgress } from "~/lib/progress";

/** SQL Mastery's progress as the account sync sees it: level records, and the next open level. */
export const sqlProgressSource: LevelProgressSource = {
    read: () => readProgress().levels,
    write: replaceLevels,
    subscribe: subscribeProgress,
    cursor: () => {
        const progress = readProgress();
        return nextOpenLevel(progress, currentCourse(progress))?.level.id ?? null;
    },
};

/**
 * Keeps exam results, certificates, the shop and the arcade in step with the account while signed in
 * (`lib/extrasSync.ts`). Renders nothing.
 */
function ExtrasSync({ baseUrl }: { baseUrl: string }) {
    const { signedIn, authed } = useAccount();
    const { call } = useMemo(() => createAccountClient({ baseUrl, app: ACCOUNT_APP }), [baseUrl]);
    useExtrasSync({ app: SQL_EXTRAS_APP, source: sqlExtrasSource, call, authed, signedIn });
    return null;
}

/**
 * The optional account around the whole app: the session, the background sync and the one account
 * dialog. Without NEXT_PUBLIC_ACCOUNT_API_URL it renders its children and nothing else.
 */
export function AccountRoot({ children, baseUrl = ACCOUNT_API_URL }: { children: ReactNode; baseUrl?: string }) {
    const { language } = useI18n();
    const learner = useMemo(() => sqlLearnerSource(language, process.env.NEXT_PUBLIC_BASE_PATH ?? ""), [language]);
    useAiLearner(learner);
    return (
        <AuthProvider
            baseUrl={baseUrl}
            app={ACCOUNT_APP}
            appName={ACCOUNT_APP_NAME}
            progress={sqlProgressSource}
            outbox={accountOutbox}
            language={language}>
            <AccountDialogProvider>
                <ExtrasSync baseUrl={baseUrl} />
                {children}
                <AiAssistant app="sql" />
            </AccountDialogProvider>
        </AuthProvider>
    );
}
