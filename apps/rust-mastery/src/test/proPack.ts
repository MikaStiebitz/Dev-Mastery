/// <reference types="vite/client" />
/**
 * The paid levels, when the private content repository is checked out at `pro/` in the repository
 * root (docs/pro-content.md): they are installed into the app's stubs, so every content test also
 * checks them. Without it the tests run over the free levels alone.
 */
import { installProPack } from "@mastery/account/proPack";

import { ALL_LEVELS } from "~/content/courses";
import { PRO_PAID } from "~/content/proPaid";
import type { Level } from "~/content/types";

const found = import.meta.glob<{ levels: readonly Level[] }>("../../../../pro/packs/rust/pro/src/index.ts", {
    eager: true,
});

export const packLevels: readonly Level[] = Object.values(found).flatMap(module => module.levels);
export const hasProPack = packLevels.length > 0;

/** What the stubs said before the pack replaced them. */
export const stubTexts = PRO_PAID.map(level => ({ id: level.id, title: level.title.en, summary: level.summary.en }));

installProPack(PRO_PAID, { format: 1, app: "rust", course: "pro", levels: packLevels, texts: {} });

/** Every level that has a lesson and tasks here. */
export const PLAYABLE_LEVELS = hasProPack ? ALL_LEVELS : ALL_LEVELS.filter(entry => !PRO_PAID.includes(entry.level));
