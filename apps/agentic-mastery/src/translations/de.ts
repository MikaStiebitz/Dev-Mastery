import { coreDe } from "./core";
import { directoryDe } from "./directory";
import { examDe } from "./exam";
import { levelDe } from "./level";
import { newsDe } from "./news";
import { presetsDe } from "./presets";
import type { TranslationKey } from "./en";

/** German UI strings: every key of the English dictionary, enforced by the type. */
export const de: Record<TranslationKey, string> = { ...coreDe, ...levelDe, ...examDe, ...directoryDe, ...presetsDe, ...newsDe };
