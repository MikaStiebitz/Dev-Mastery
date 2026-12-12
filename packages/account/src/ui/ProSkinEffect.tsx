"use client";

import { useEffect, useState } from "react";

import { applyProSkin, PRO_SKIN_EVENT, PRO_SKIN_KEY, readProSkin } from "../skins";
import { useEntitlements } from "../useEntitlements";

/**
 * Puts the chosen Pro skin on the page while the signed-in account has Pro, and takes it off when
 * it does not (signed out, another account, a refund). Renders nothing. Mounted by the account
 * providers, so every app gets it without wiring.
 */
export function ProSkinEffect() {
    const { pro } = useEntitlements();
    const [skin, setSkin] = useState<string | null>(null);

    useEffect(() => {
        setSkin(readProSkin());
        const onChange = () => setSkin(readProSkin());
        const onStorage = (event: StorageEvent) => {
            if (event.key === null || event.key === PRO_SKIN_KEY) onChange();
        };
        window.addEventListener(PRO_SKIN_EVENT, onChange);
        window.addEventListener("storage", onStorage);
        return () => {
            window.removeEventListener(PRO_SKIN_EVENT, onChange);
            window.removeEventListener("storage", onStorage);
        };
    }, []);

    useEffect(() => {
        applyProSkin(pro ? skin : null);
    }, [pro, skin]);

    return null;
}
