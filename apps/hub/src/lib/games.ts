import type { TranslationKey } from "~/translations/en";

/**
 * The games in the cabinet. Each one is its own app in this repository and its own deploy: under the
 * hub at `path` (a Cloudflare route on devmastery.org) and, for the first two, on its own domain.
 *
 * A new game that lives only under the hub gets an entry here with `domain: null`, a route of its own
 * (see apps/hub/DEPLOY.md) and a palette in src/styles/palettes.css.
 */
export interface Game {
    id: "git" | "sql";
    name: string;
    /** Where it is served under the hub. Same origin, so a plain link, not a Next route. */
    path: string;
    /** Its own domain, or null for a game that lives only under the hub. */
    domain: string | null;
    pitch: TranslationKey;
    facts: TranslationKey;
}

export const GAMES: readonly Game[] = [
    { id: "git", name: "Git Mastery", path: "/git/", domain: "gitmastery.me", pitch: "git.pitch", facts: "git.facts" },
    { id: "sql", name: "SQL Mastery", path: "/sql/", domain: "sqlmastery.app", pitch: "sql.pitch", facts: "sql.facts" },
];

/** Ideas for later games: shown as empty slots, never as links. */
export interface UpcomingGame {
    id: string;
    name: string;
    /** The command its slot shows, as a hint of what it teaches. */
    prompt: string;
    blurb: TranslationKey;
}

export const UPCOMING: readonly UpcomingGame[] = [
    { id: "terminal", name: "Terminal Mastery", prompt: "ls -la | grep .md", blurb: "next.terminal" },
    { id: "regex", name: "Regex Mastery", prompt: "/^\\d{4}-\\d{2}$/", blurb: "next.regex" },
];

export function domainUrl(game: Game): string | null {
    return game.domain ? `https://${game.domain}/` : null;
}
