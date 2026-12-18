"use client";

import { AccountServicesProvider } from "@mastery/account/services";
import { createContext, useContext, type ReactNode } from "react";

import { useI18n } from "~/contexts/LanguageContext";
import { ACCOUNT_API_URL, useHubAccount, type HubAccount } from "~/lib/account";

const HubAccountContext = createContext<HubAccount | null>(null);

/**
 * One account state for the whole hub page: the bar's chip and the progress board read the same one.
 * The shared account services (Google, password reset, email, Pro) run on the same session.
 */
export function HubAccountProvider({ children, baseUrl }: { children: ReactNode; baseUrl?: string }) {
    const account = useHubAccount(baseUrl);
    const { language } = useI18n();
    return (
        <HubAccountContext.Provider value={account}>
            <AccountServicesProvider
                baseUrl={baseUrl ?? ACCOUNT_API_URL}
                language={language}
                session={account.session}
                onSession={account.acceptSession}
                onExpired={account.expire}>
                {children}
            </AccountServicesProvider>
        </HubAccountContext.Provider>
    );
}

export function useAccount(): HubAccount {
    const account = useContext(HubAccountContext);
    if (!account) throw new Error("useAccount must be used inside <HubAccountProvider>");
    return account;
}
