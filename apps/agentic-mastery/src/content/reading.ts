/**
 * Where to read on, shown under the news (/news/). Short on purpose and first-party only; every
 * address was opened on 2026-12-22.
 */

import type { Localized } from "./types";

export interface ReadingEntry {
    name: string;
    url: string;
    /** One sentence: what you read it for. */
    why: Localized;
}

export const READING_LIST: readonly ReadingEntry[] = [
    {
        name: "Anthropic Engineering",
        url: "https://www.anthropic.com/engineering",
        why: {
            en: "How the makers of Claude build and test agents, with the reasoning behind it.",
            de: "Wie die Macher von Claude Agenten bauen und testen, samt Begründung.",
        },
    },
    {
        name: "Codex changelog",
        url: "https://learn.chatgpt.com/docs/changelog",
        why: {
            en: "What changed in Codex CLI and the Codex app, release by release.",
            de: "Was sich in Codex CLI und der Codex-App geändert hat, Version für Version.",
        },
    },
    {
        name: "MCP specification",
        url: "https://modelcontextprotocol.io/specification/latest",
        why: {
            en: "What a server and a client really have to do, when a tutorial and your tool disagree.",
            de: "Was Server und Client wirklich tun müssen, wenn Tutorial und Werkzeug sich widersprechen.",
        },
    },
    {
        name: "MCP blog",
        url: "https://blog.modelcontextprotocol.io/",
        why: {
            en: "Where changes to the protocol are announced and explained before you meet them.",
            de: "Hier werden Änderungen am Protokoll angekündigt und erklärt, bevor sie dich treffen.",
        },
    },
    {
        name: "GitHub Changelog",
        url: "https://github.blog/changelog/",
        why: {
            en: "New and retired features of Copilot, Actions and the rest of GitHub.",
            de: "Neue und abgeschaltete Funktionen von Copilot, Actions und dem übrigen GitHub.",
        },
    },
    {
        name: "Cloudflare changelog",
        url: "https://developers.cloudflare.com/changelog/",
        why: {
            en: "Changes to Workers and the platform around it, where many agent tools run.",
            de: "Änderungen an Workers und der Plattform darum, auf der viele Agenten-Werkzeuge laufen.",
        },
    },
];
