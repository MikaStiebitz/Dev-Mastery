"use client";

import { useEffect, useState } from "react";

import { formatPrice } from "./billing";
import { useOptionalAccountServices } from "./services";

/**
 * What Pro costs right now, ready to show ("€5"), for the places in the apps that offer it. Asks the
 * Worker's catalog only while `active`, and answers null until it knows (or when Pro is not on sale).
 */
export function useProPrice(active = true): string | null {
    const services = useOptionalAccountServices();
    const billing = services?.enabled ? services.billing : undefined;
    const language = services?.language ?? "en";
    const [offer, setOffer] = useState<{ amount: number; currency: string } | null>(null);

    useEffect(() => {
        if (!active || !billing) return;
        let live = true;
        void billing.catalog().then(result => {
            if (live && result.ok && result.enabled) {
                setOffer({ amount: result.pro.amount, currency: result.currency });
            }
        });
        return () => {
            live = false;
        };
    }, [active, billing]);

    return offer ? formatPrice(offer.amount, offer.currency, language) : null;
}
