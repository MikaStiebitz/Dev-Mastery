import { AtSign, Cloud, Codepen, Github, Gitlab, Globe, Instagram, Linkedin, Twitch, Youtube } from "lucide-react";

import type { LinkKind } from "~/lib/profile";

const ICONS = {
    github: Github,
    website: Globe,
    linkedin: Linkedin,
    bluesky: Cloud,
    mastodon: AtSign,
    youtube: Youtube,
    twitch: Twitch,
    instagram: Instagram,
    gitlab: Gitlab,
    codepen: Codepen,
} as const;

/** X and DEV have no icon in the set: their letters stand in. */
export function LinkIcon({ kind, className = "h-4 w-4" }: { kind: LinkKind; className?: string }) {
    if (kind === "x" || kind === "devto") {
        return (
            <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
                <text
                    x="12"
                    y="17.5"
                    textAnchor="middle"
                    fill="currentColor"
                    fontSize={kind === "x" ? 17 : 10}
                    fontWeight="800">
                    {kind === "x" ? "X" : "DEV"}
                </text>
            </svg>
        );
    }
    const Icon = ICONS[kind];
    return <Icon className={className} aria-hidden="true" />;
}
