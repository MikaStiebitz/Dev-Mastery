import { LIVE_APPS, UPCOMING_APPS, type MasteryAppEntry } from "@mastery/app/registry";

import type { TranslationKey } from "~/translations/en";

/**
 * The games in the cabinet, from the framework's registry (`packages/app/src/registry.ts`): an app
 * marked "live" there gets a cabinet here, an app marked "soon" an empty slot. Each one is its own
 * app in this repository and its own deploy under the hub at `path` (see apps/hub/DEPLOY.md).
 *
 * The hub adds only its own copy: the longer pitch and the facts line. A live app without them shows
 * its registry tagline instead.
 */
export interface Game extends MasteryAppEntry {
    pitch: TranslationKey | null;
    facts: TranslationKey | null;
}

const COPY: Readonly<Record<string, { pitch: TranslationKey; facts: TranslationKey }>> = {
    git: { pitch: "git.pitch", facts: "git.facts" },
    sql: { pitch: "sql.pitch", facts: "sql.facts" },
    frontend: { pitch: "frontend.pitch", facts: "frontend.facts" },
    terminal: { pitch: "terminal.pitch", facts: "terminal.facts" },
    rust: { pitch: "rust.pitch", facts: "rust.facts" },
    math: { pitch: "math.pitch", facts: "math.facts" },
    python: { pitch: "python.pitch", facts: "python.facts" },
    agentic: { pitch: "agentic.pitch", facts: "agentic.facts" },
    api: { pitch: "api.pitch", facts: "api.facts" },
    robotics: { pitch: "robotics.pitch", facts: "robotics.facts" },
    network: { pitch: "network.pitch", facts: "network.facts" },
};

export const GAMES: readonly Game[] = LIVE_APPS.map(app => ({
    ...app,
    pitch: COPY[app.id]?.pitch ?? null,
    facts: COPY[app.id]?.facts ?? null,
}));

/** "Git Mastery" is "Git" where there is little room and every name would end the same. */
export const shortName = (game: MasteryAppEntry): string => game.name.replace(/ Mastery$/, "");

/** Announced apps: shown as empty slots, never as links. */
export const UPCOMING: readonly MasteryAppEntry[] = UPCOMING_APPS;

export function domainUrl(game: MasteryAppEntry): string | null {
    return game.domain ? `https://${game.domain}/` : null;
}
