"use client";

import { createAccountClient, type ApiResult, type Empty } from "@mastery/account";
import { useCallback, useEffect, useMemo, useState } from "react";

import { useAccount } from "~/components/account/HubAccountProvider";

/**
 * Public profiles (`worker/src/profileRoutes.ts`): the account's own one, and the one a visitor of
 * /u?name=… sees. The Worker builds every address; this side only shows them.
 */

/** The same list as `worker/src/profileLinks.ts` (test/profile.test.tsx holds the two together). */
export const LINK_KINDS = [
    "github",
    "website",
    "linkedin",
    "x",
    "bluesky",
    "mastodon",
    "youtube",
    "twitch",
    "instagram",
    "gitlab",
    "devto",
    "codepen",
] as const;

export type LinkKind = (typeof LINK_KINDS)[number];

/** The sites' own names, the same in every language. "website" has a translated one. */
export const SITE_NAMES: Readonly<Record<Exclude<LinkKind, "website">, string>> = {
    github: "GitHub",
    linkedin: "LinkedIn",
    x: "X",
    bluesky: "Bluesky",
    mastodon: "Mastodon",
    youtube: "YouTube",
    twitch: "Twitch",
    instagram: "Instagram",
    gitlab: "GitLab",
    devto: "DEV",
    codepen: "CodePen",
};

/** What the field expects, as an example. */
export const LINK_EXAMPLES: Readonly<Record<LinkKind, string>> = {
    github: "octocat",
    website: "example.dev",
    linkedin: "your-name",
    x: "handle",
    bluesky: "name.bsky.social",
    mastodon: "@name@mastodon.social",
    youtube: "@channel",
    twitch: "channel",
    instagram: "handle",
    gitlab: "username",
    devto: "username",
    codepen: "username",
};

export const MAX_LINKS = 8;
export const MAX_BIO_LENGTH = 160;
export const MAX_NAME_LENGTH = 32;
export const ACCENTS = ["lime", "cyan", "gold", "coral", "grape"] as const;
export type Accent = (typeof ACCENTS)[number];

/** Fixed values, not the theme's: the hub paints its own "cyan" and "grape" pink. */
export const ACCENT_COLORS: Readonly<Record<Accent, string>> = {
    lime: "oklch(0.9 0.2 128)",
    cyan: "oklch(0.83 0.13 214)",
    gold: "oklch(0.86 0.15 86)",
    coral: "oklch(0.72 0.18 30)",
    grape: "oklch(0.72 0.17 300)",
};

export interface ProfileLink {
    kind: LinkKind;
    url: string;
}

export interface PlayerProfile {
    name: string | null;
    bio: string;
    accent: Accent;
    links: ProfileLink[];
}

export interface OwnProfile extends PlayerProfile {
    published: boolean;
    showCertificates: boolean;
    showProgress: boolean;
    /** Taken offline by hand. */
    hidden: boolean;
}

export interface ProfileCertificate {
    app: string;
    course: string;
    issuedAt: string | null;
}

export interface SolvedLevels {
    app: string;
    levels: number;
}

export interface PublicProfile extends PlayerProfile {
    username: string;
    /** Null when the owner does not show them. */
    certificates: ProfileCertificate[] | null;
    progress: SolvedLevels[] | null;
}

export interface ProfileDraft {
    name: string;
    bio: string;
    accent: Accent;
    links: { kind: LinkKind; value: string }[];
    published: boolean;
    showCertificates: boolean;
    showProgress: boolean;
}

export interface OwnProfileState {
    available: boolean;
    pro: boolean;
    /** On the Hall of Fame by supporter code: may save links without Pro. */
    supporter: boolean;
    username: string;
    profile: OwnProfile | null;
}

export function isLinkKind(value: unknown): value is LinkKind {
    return typeof value === "string" && (LINK_KINDS as readonly string[]).includes(value);
}

/** Only what may go into an `href`: an https address of a kind this build knows. */
export function readLinks(raw: unknown): ProfileLink[] {
    if (!Array.isArray(raw)) return [];
    return raw.filter(
        (link: Partial<ProfileLink> | null): link is ProfileLink =>
            isLinkKind(link?.kind) && typeof link?.url === "string" && link.url.startsWith("https://"),
    );
}

/** The short form of an address or of what was typed for it: the handle, or a website's domain. */
export function linkLabel(kind: LinkKind, value: string): string {
    const bare = value
        .trim()
        .replace(/^https?:\/\//i, "")
        .replace(/^www\./i, "")
        .replace(/[?#].*$/, "")
        .replace(/\/+$/, "");
    if (kind === "website") return bare.split("/")[0] ?? bare;
    const segments = bare.split("/");
    let last = segments[segments.length - 1] ?? bare;
    try {
        last = decodeURIComponent(last);
    } catch {
        // A stray "%" typed into the field: shown as it is.
    }
    // A Mastodon name includes its server.
    if (kind === "mastodon" && segments.length > 1) return `${last}@${segments[0]}`;
    return last.replace(/^@(?=[^@]*$)/, "");
}

/** What a field shows for a stored address: the short form, which builds the same address again. */
export function linkField({ kind, url }: ProfileLink): string {
    return kind === "website" ? url : linkLabel(kind, url);
}

export function profilePath(username: string): string {
    return `/u/?name=${encodeURIComponent(username)}`;
}

export interface ProfileAccount {
    state: OwnProfileState | "signedOut" | "loading" | "failed";
    save(draft: ProfileDraft): Promise<ApiResult<{ profile: OwnProfile }>>;
    remove(): Promise<ApiResult<Empty>>;
}

export function useOwnProfile(): ProfileAccount {
    const { baseUrl, session, enabled } = useAccount();
    const client = useMemo(() => createAccountClient({ baseUrl, app: "hub" }), [baseUrl]);
    const token = session?.token;
    const [loaded, setLoaded] = useState<OwnProfileState | "loading" | "failed">("loading");

    useEffect(() => {
        setLoaded("loading");
        if (!token) return;
        let current = true;
        void client.call<OwnProfileState>("/v1/profile/me", { token }).then(result => {
            if (!current) return;
            setLoaded(result.ok ? result : "failed");
        });
        return () => {
            current = false;
        };
    }, [client, token]);

    const save = useCallback(
        async (draft: ProfileDraft) => {
            const result = await client.call<{ profile: OwnProfile }>("/v1/profile/me", {
                method: "POST",
                token,
                body: draft,
            });
            if (result.ok) {
                setLoaded(state => (typeof state === "string" ? state : { ...state, profile: result.profile }));
            }
            return result;
        },
        [client, token],
    );

    const remove = useCallback(async () => {
        const result = await client.call<Empty>("/v1/profile/me", { method: "DELETE", token });
        if (result.ok) setLoaded(state => (typeof state === "string" ? state : { ...state, profile: null }));
        return result;
    }, [client, token]);

    return { state: !enabled ? "failed" : !token ? "signedOut" : loaded, save, remove };
}
