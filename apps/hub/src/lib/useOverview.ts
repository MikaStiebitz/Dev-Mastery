"use client";

import { LIVE_APPS } from "@mastery/app/registry";
import { useEffect, useMemo, useState } from "react";

import { useAccount } from "~/components/account/HubAccountProvider";

import {
    buildOverview,
    NO_EXTRAS,
    readDeviceSaves,
    readExtras,
    SQL_CERTIFICATES_KEY,
    type Extras,
    type Overview,
    type ParsedSaves,
} from "./overview";

/** Where each live app keeps its save on this origin, from the registry. */
const LOCATIONS: Readonly<Record<string, string>> = Object.fromEntries(
    LIVE_APPS.flatMap(app => (app.progress ? [[app.id, app.progress.key]] : [])),
);
const WATCHED = new Set([...Object.values(LOCATIONS), SQL_CERTIFICATES_KEY]);
const APP_IDS = LIVE_APPS.map(app => app.id);

interface DeviceRead {
    saves: ParsedSaves;
    extras: Extras;
    now: number;
}

/**
 * The visitor's whole record: this device's saves, joined by the account's when signed in, as one
 * `Overview`. Like the other readers the first render (and the static HTML) is "nothing played", so
 * the page hydrates cleanly; an effect then reads the device and keeps up with other tabs, with a
 * game reached by the back button, and with the day changing under an open tab.
 */
export function useOverview(): Overview {
    const account = useAccount();
    const [device, setDevice] = useState<DeviceRead>({ saves: {}, extras: NO_EXTRAS, now: 0 });

    useEffect(() => {
        const read = () => {
            let storage: Storage | null = null;
            try {
                storage = window.localStorage;
            } catch {
                storage = null;
            }
            setDevice({ saves: readDeviceSaves(storage, LOCATIONS), extras: readExtras(storage), now: Date.now() });
        };
        read();
        const onStorage = (event: StorageEvent) => {
            if (event.key === null || WATCHED.has(event.key)) read();
        };
        const onVisible = () => {
            if (document.visibilityState === "visible") read();
        };
        window.addEventListener("storage", onStorage);
        window.addEventListener("pageshow", read);
        document.addEventListener("visibilitychange", onVisible);
        return () => {
            window.removeEventListener("storage", onStorage);
            window.removeEventListener("pageshow", read);
            document.removeEventListener("visibilitychange", onVisible);
        };
    }, []);

    return useMemo(
        () =>
            buildOverview({
                device: device.saves,
                account: account.saves,
                extras: device.extras,
                now: device.now || 0,
                appIds: APP_IDS,
            }),
        [device, account.saves],
    );
}
