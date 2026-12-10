import { coreEn } from "./core";
import { examEn } from "./exam";
import { levelEn } from "./level";
import { widgetsEn } from "./widgets";

/** English UI strings. Course content lives with the courses (src/content). */
export const en = { ...coreEn, ...levelEn, ...examEn, ...widgetsEn } as const;

export type TranslationKey = keyof typeof en;
