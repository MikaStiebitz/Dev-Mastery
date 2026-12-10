import { coreEn } from "./core";
import { directoryEn } from "./directory";
import { examEn } from "./exam";
import { levelEn } from "./level";

/** English UI strings. Course content lives with the courses (src/content). */
export const en = { ...coreEn, ...levelEn, ...examEn, ...directoryEn } as const;

export type TranslationKey = keyof typeof en;
