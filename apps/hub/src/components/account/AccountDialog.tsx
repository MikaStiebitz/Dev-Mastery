"use client";

import { Dialog, DialogContent, DialogTitle } from "@mastery/ui/dialog";
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";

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
 * Sign in, register and manage the account without leaving the page: the same panel as on the
 * progress board, opened from the bar's account chip. Absent entirely in a build without accounts.
 */
export function AccountDialogProvider({ children }: { children: ReactNode }) {
    const { t } = useI18n();
    const account = useAccount();
    const [open, setOpen] = useState(false);
    const openAccount = useCallback(() => setOpen(true), []);
    const value = useMemo(() => ({ openAccount }), [openAccount]);

    return (
        <AccountDialogContext.Provider value={value}>
            {children}
            {account.enabled ? (
                <Dialog open={open} onOpenChange={setOpen}>
                    <DialogContent className="max-w-md" aria-describedby={undefined} closeLabel={t("account.close")}>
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
