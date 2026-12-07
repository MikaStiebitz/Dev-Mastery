"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

import { applyBarista, useBarista, useSupporter } from "~/lib/support/store";

import { SponsorDialog } from "./SponsorDialog";
import { SupportNudge } from "./SupportNudge";

interface SponsorContextValue {
    openSponsor: () => void;
}

const SponsorContext = createContext<SponsorContextValue | null>(null);

/** Opens the sponsor dialog from anywhere inside `<SupportRoot>`; null outside it (a test, a sandbox). */
export function useSponsor(): SponsorContextValue | null {
    return useContext(SponsorContext);
}

/**
 * Sponsoring around the whole app: the one sponsor dialog, the ask on the home page, and the
 * Barista look on <html> for a supporter who switched it on.
 */
export function SupportRoot({ children }: { children: ReactNode }) {
    const [open, setOpen] = useState(false);
    const supporter = useSupporter();
    const barista = useBarista();

    // The look needs both: the switch, and a supporter record (a forgotten supporter loses it).
    useEffect(() => {
        applyBarista(barista && supporter !== null);
    }, [barista, supporter]);

    return (
        <SponsorContext.Provider value={{ openSponsor: () => setOpen(true) }}>
            {children}
            <SponsorDialog open={open} onOpenChange={setOpen} />
            <SupportNudge />
        </SponsorContext.Provider>
    );
}
