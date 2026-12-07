import { coreEn } from "./core";
import { examEn } from "./exam";
import { levelEn } from "./level";

/** English UI strings. Course content lives with the courses (src/content). */
export const en = { ...coreEn, ...levelEn, ...examEn } as const;

export type TranslationKey = keyof typeof en;
