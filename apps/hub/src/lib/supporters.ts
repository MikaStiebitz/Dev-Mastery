"use client";

import { createAccountClient, type ApiResult, type Empty } from "@mastery/account";
import { HALL_OF_FAME_EVENT } from "@mastery/account/hallOfFame";
import { useEffect, useMemo, useState } from "react";

import { useAccount } from "~/components/account/HubAccountProvider";
import { readLinks, type ProfileLink } from "~/lib/profile";

/** The supporter board (`worker/src/supporterRoutes.ts`): names their owners entered, in the order they came. */
export interface SupporterEntry {
    name: string;
    kind: "pro" | "supporter";
    /** What the person added to their profile. */
    links?: ProfileLink[];
    /** The username of their published profile page. */
    profile?: string;
}

interface OwnEntry {
    /** False while the server has no board yet. */
    available: boolean;
    pro: boolean;
    name: string | null;
}

export interface SupporterBoard {
    entries: readonly SupporterEntry[];
    /** The signed-in account's own entry; null while signed out or not known yet. */
    me: OwnEntry | null;
    enter(name: string, code?: string): Promise<ApiResult<SupporterEntry>>;
    leave(): Promise<ApiResult<Empty>>;
}

function readEntries(raw: unknown): SupporterEntry[] {
    if (!Array.isArray(raw)) return [];
    return raw
        .filter(
            (entry: Partial<SupporterEntry> | null): entry is SupporterEntry =>
                typeof entry?.name === "string" && (entry.kind === "pro" || entry.kind === "supporter"),
        )
        .map(({ name, kind, links, profile }) => ({
            name,
            kind,
            links: readLinks(links),
            profile: typeof profile === "string" ? profile : undefined,
        }));
}

/** The list with the first entry of this name swapped for `by` (or gone). */
function replaceFirst(
    list: readonly SupporterEntry[],
    name: string | null,
    by: readonly SupporterEntry[],
): readonly SupporterEntry[] {
    const index = list.findIndex(entry => entry.name === name);
    return index === -1 ? list : [...list.slice(0, index), ...by, ...list.slice(index + 1)];
}

export function useSupporterBoard(): SupporterBoard {
    const { baseUrl, session } = useAccount();
    const client = useMemo(() => createAccountClient({ baseUrl, app: "hub" }), [baseUrl]);
    const token = session?.token;
    const [entries, setEntries] = useState<readonly SupporterEntry[]>([]);
    const [me, setMe] = useState<OwnEntry | null>(null);
    const own = me?.name ?? null;

    useEffect(() => {
        if (!client.enabled) return;
        let current = true;
        void client.call<{ entries: unknown }>("/v1/supporters").then(result => {
            if (current && result.ok) setEntries(readEntries(result.entries));
        });
        return () => {
            current = false;
        };
    }, [client]);

    useEffect(() => {
        setMe(null);
        if (!client.enabled || !token) return;
        let current = true;
        void client.call<OwnEntry>("/v1/supporters/me", { token }).then(result => {
            if (current && result.ok) setMe({ available: result.available, pro: result.pro, name: result.name });
        });
        return () => {
            current = false;
        };
    }, [client, token]);

    // Entered through the question asked after buying, which is not this board's form.
    useEffect(() => {
        const added = (event: Event) => {
            const entry = (event as CustomEvent<SupporterEntry>).detail;
            setEntries(list => (list.some(one => one.name === entry.name) ? list : [...list, entry]));
            setMe(current => (current ? { ...current, name: entry.name } : current));
        };
        window.addEventListener(HALL_OF_FAME_EVENT, added);
        return () => window.removeEventListener(HALL_OF_FAME_EVENT, added);
    }, []);

    return {
        entries,
        me,
        enter: async (name, code) => {
            const result = await client.call<SupporterEntry>("/v1/supporters/me", {
                method: "POST",
                token,
                body: code ? { name, code } : { name },
            });
            if (result.ok) {
                // The board everyone gets may be a minute old, so the own entry is put in by hand.
                const entry = { name: result.name, kind: result.kind };
                setEntries(list =>
                    list.some(one => one.name === own)
                        ? replaceFirst(list, own, [{ ...list.find(one => one.name === own), ...entry }])
                        : [...list, entry],
                );
                setMe(current => (current ? { ...current, name: result.name } : current));
            }
            return result;
        },
        leave: async () => {
            const result = await client.call<Empty>("/v1/supporters/me", { method: "DELETE", token });
            if (result.ok) {
                setEntries(list => replaceFirst(list, own, []));
                setMe(current => (current ? { ...current, name: null } : current));
            }
            return result;
        },
    };
}
