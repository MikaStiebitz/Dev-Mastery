/**
 * The links a profile may carry. Pure, so the hub's tests can hold its list against this one.
 *
 * Every link ends up on a public page, so nothing a person types is used as an address as it is: for
 * the known sites only a handle is taken out of what they typed and the address is built here, and a
 * website has to be a plain https address with a real domain. That leaves no room for `javascript:`,
 * for credentials in front of the host, or for a "GitHub" link that leads somewhere else.
 */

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

export interface ProfileLink {
    kind: LinkKind;
    url: string;
}

export const MAX_LINKS = 8;
export const MAX_LINK_LENGTH = 200;

interface Site {
    /** Hosts a pasted address may have, without "www.". */
    hosts: readonly string[];
    /** Path segments in front of the handle: "in" for linkedin.com/in/name. */
    prefix?: string;
    handle: RegExp;
    url(handle: string): string;
}

const SITES: Readonly<Record<Exclude<LinkKind, "website" | "mastodon">, Site>> = {
    github: {
        hosts: ["github.com"],
        handle: /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/,
        url: handle => `https://github.com/${handle}`,
    },
    linkedin: {
        hosts: ["linkedin.com"],
        prefix: "in",
        handle: /^[\p{L}\p{N}_-]{3,100}$/u,
        url: handle => `https://www.linkedin.com/in/${encodeURIComponent(handle)}`,
    },
    x: {
        hosts: ["x.com", "twitter.com"],
        handle: /^[A-Za-z0-9_]{1,15}$/,
        url: handle => `https://x.com/${handle}`,
    },
    bluesky: {
        hosts: ["bsky.app"],
        prefix: "profile",
        handle: /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/i,
        url: handle => `https://bsky.app/profile/${handle.toLowerCase()}`,
    },
    youtube: {
        hosts: ["youtube.com"],
        handle: /^[\p{L}\p{N}_.-]{3,30}$/u,
        url: handle => `https://www.youtube.com/@${encodeURIComponent(handle)}`,
    },
    twitch: {
        hosts: ["twitch.tv"],
        handle: /^[A-Za-z0-9_]{3,25}$/,
        url: handle => `https://www.twitch.tv/${handle}`,
    },
    instagram: {
        hosts: ["instagram.com"],
        handle: /^[A-Za-z0-9_.]{1,30}$/,
        url: handle => `https://www.instagram.com/${handle}`,
    },
    gitlab: {
        hosts: ["gitlab.com"],
        handle: /^[A-Za-z0-9_](?:[A-Za-z0-9_.-]{0,62}[A-Za-z0-9_])?$/,
        url: handle => `https://gitlab.com/${handle}`,
    },
    devto: {
        hosts: ["dev.to"],
        handle: /^[A-Za-z0-9_]{2,30}$/,
        url: handle => `https://dev.to/${handle}`,
    },
    codepen: {
        hosts: ["codepen.io"],
        handle: /^[A-Za-z0-9_-]{2,40}$/,
        url: handle => `https://codepen.io/${handle}`,
    },
};

export function isLinkKind(value: unknown): value is LinkKind {
    return typeof value === "string" && (LINK_KINDS as readonly string[]).includes(value);
}

function parseUrl(raw: string): URL | null {
    try {
        return new URL(raw);
    } catch {
        return null;
    }
}

/** A public https address with a domain name: no IP, no port, no user, no single-label host. */
function webAddress(raw: string): URL | null {
    const url = parseUrl(/^[a-z][a-z0-9+.-]*:/i.test(raw) ? raw : `https://${raw}`);
    if (!url || url.protocol !== "https:" || url.username || url.password || url.port) return null;
    // `hostname` is already lowercased and in punycode, so a look-alike domain shows as "xn--…".
    const labels = url.hostname.split(".");
    const top = labels[labels.length - 1] ?? "";
    if (labels.length < 2 || labels.some(label => label === "")) return null;
    if (/^\d+$/.test(top) || top === "local" || top === "localhost" || top === "internal") return null;
    return url;
}

function decoded(segment: string): string | null {
    try {
        return decodeURIComponent(segment);
    } catch {
        return null;
    }
}

/** The handle in a pasted address of this site, or null when the address is something else. */
function handleFrom(site: Site, raw: string): string | null {
    const url = webAddress(raw.replace(/^http:\/\//i, "https://"));
    if (!url || !site.hosts.includes(url.hostname.replace(/^www\./, ""))) return null;
    const segments = url.pathname.split("/").filter(Boolean);
    if (site.prefix !== undefined && segments.shift() !== site.prefix) return null;
    // A repository or a single video is not the profile the field asks for.
    return segments.length === 1 ? (decoded(segments[0] ?? "")?.replace(/^@/, "") ?? null) : null;
}

/** "@name@instance.social", or the address of that page. Any instance, so its host is checked like a website's. */
function mastodonUrl(raw: string): string | null {
    const address = /^@?([A-Za-z0-9_]{1,30})@([^@/\s]+)$/.exec(raw);
    const url = webAddress(address ? `https://${address[2]}/@${address[1]}` : raw);
    return url && /^\/@[A-Za-z0-9_]{1,30}\/?$/.test(url.pathname)
        ? `https://${url.hostname}${url.pathname.replace(/\/$/, "")}`
        : null;
}

/**
 * The address for what was typed into the field of `kind`: a handle, "@handle" or the full address.
 * Null when it is none of those. Running it over its own answer gives the same answer.
 */
export function profileLinkUrl(kind: LinkKind, input: string): string | null {
    const raw = input.trim();
    if (raw === "" || raw.length > MAX_LINK_LENGTH || /[\s\p{Cc}\p{Cf}\\]/u.test(raw)) return null;

    let url: string | null;
    if (kind === "website") url = webAddress(raw)?.href ?? null;
    else if (kind === "mastodon") url = mastodonUrl(raw);
    else {
        const site = SITES[kind];
        const pasted = raw.includes("/") || /^(?:www\.)?[a-z]+\.[a-z]{2,3}$/i.test(raw);
        // A Bluesky handle is itself a domain, so a dot alone does not make it an address.
        let handle =
            pasted && (kind !== "bluesky" || raw.includes("/")) ? handleFrom(site, raw) : raw.replace(/^@/, "");
        if (kind === "bluesky" && handle !== null && !handle.includes(".")) handle = `${handle}.bsky.social`;
        url = handle !== null && site.handle.test(handle) ? site.url(handle) : null;
    }
    return url !== null && url.length <= MAX_LINK_LENGTH ? url : null;
}

/** What is stored, read back: anything that no longer passes the rules above is left out. */
export function storedLinks(json: string): ProfileLink[] {
    let list: unknown;
    try {
        list = JSON.parse(json);
    } catch {
        return [];
    }
    if (!Array.isArray(list)) return [];
    return list.flatMap((entry: { kind?: unknown; url?: unknown } | null) => {
        const kind = entry?.kind;
        if (!isLinkKind(kind) || typeof entry?.url !== "string") return [];
        const url = profileLinkUrl(kind, entry.url);
        return url === null ? [] : [{ kind, url }];
    });
}
