import type { Localized } from "./types";

/** `{ en, de }` in one short call, for the content files. */
export const l = (en: string, de: string): Localized => ({ en, de });
