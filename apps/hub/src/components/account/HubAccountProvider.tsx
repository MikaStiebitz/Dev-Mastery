"use client";

import { createContext, useContext, type ReactNode } from "react";

import { useHubAccount, type HubAccount } from "~/lib/account";

const HubAccountContext = createContext<HubAccount | null>(null);

/** One account state for the whole hub page: the bar's chip and the progress board read the same one. */
export function HubAccountProvider({ children, baseUrl }: { children: ReactNode; baseUrl?: string }) {
    const account = useHubAccount(baseUrl);
    return <HubAccountContext.Provider value={account}>{children}</HubAccountContext.Provider>;
}

export function useAccount(): HubAccount {
    const account = useContext(HubAccountContext);
    if (!account) throw new Error("useAccount must be used inside <HubAccountProvider>");
    return account;
}
