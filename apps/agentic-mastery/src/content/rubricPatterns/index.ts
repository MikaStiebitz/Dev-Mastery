import type { Language } from "~/lib/languages";

import { es } from "./es";
import { fa } from "./fa";
import { hi } from "./hi";
import { ptBR } from "./pt-BR";
import { tr } from "./tr";
import type { RubricPatterns } from "./types";

/**
 * The patterns of every language but English and German. Only the grader (`lib/rubric.ts`) imports them:
 * it arrives with the rewrite exercise, while the course content is part of the first page.
 */
export const RUBRIC_PATTERNS = {
    es,
    "pt-BR": ptBR,
    tr,
    fa,
    hi,
} satisfies Record<Exclude<Language, "en" | "de">, RubricPatterns>;
