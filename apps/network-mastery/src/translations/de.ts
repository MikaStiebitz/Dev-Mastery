import { coreDe } from "./core";
import { examDe } from "./exam";
import { levelDe } from "./level";
import { widgetsDe } from "./widgets";
import type { TranslationKey } from "./en";

/** German UI strings: every key of the English dictionary, enforced by the type. */
export const de: Record<TranslationKey, string> = { ...coreDe, ...levelDe, ...examDe, ...widgetsDe };
