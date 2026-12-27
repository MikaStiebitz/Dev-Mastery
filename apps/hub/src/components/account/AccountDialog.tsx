"use client";

import { useOptionalAccountServices } from "@mastery/account/services";
import { Dialog, DialogContent, DialogTitle } from "@mastery/ui/dialog";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import { useI18n } from "~/contexts/LanguageContext";

import { AccountPanel } from "./AccountPanel";
import { useAccount } from "./HubAccountProvider";

interface AccountDialogContextValue {
    openAccount: () => void;
}

const AccountDialogContext = createContext<AccountDialogContextValue | null>(null);

/** Opens the account dialog from anywhere inside `<AccountDialogProvider>`; null outside it (a test). */
export function useAccountDialog(): AccountDialogContextValue | null {
    return useContext(AccountDialogContext);
}

/**
 * Sign in, register and manage the account without leaving the page, opened from the bar's account
 * chip or anything else on a page. Absent entirely in a build without accounts.
 *
 * Coming back from a provider with news for the reader (it failed, or the accounts are linked now), it
 * opens by itself: the message is part of the panel.
 */
export function AccountDialogProvider({ children }: { children: ReactNode }) {
    const { t } = useI18n();
    const account = useAccount();
    const [open, setOpen] = useState(false);
    const openAccount = useCallback(() => setOpen(true), []);
    const returned = useOptionalAccountServices()?.returnSignal?.kind;
    useEffect(() => {
        if (returned === "auth-error" || returned === "linked") setOpen(true);
    }, [returned]);
    const value = useMemo(() => ({ openAccount }), [openAccount]);

    return (
        <AccountDialogContext.Provider value={value}>
            {children}
            {account.enabled ? (
                <Dialog open={open} onOpenChange={setOpen}>
                    <DialogContent className="max-w-3xl" aria-describedby={undefined} closeLabel={t("account.close")}>
                        <DialogTitle className="font-display text-gm-ink pe-10 text-xl">
                            {t("account.title")}
                        </DialogTitle>
                        <AccountPanel embedded />
                    </DialogContent>
                </Dialog>
            ) : null}
        </AccountDialogContext.Provider>
    );
}
