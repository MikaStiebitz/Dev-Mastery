import type { Language } from "~/lib/languages";
import de from "~/translations/de/github";
import en from "~/translations/en/github";
import es from "~/translations/es/github";
import fa from "~/translations/fa/github";
import hi from "~/translations/hi/github";
import ptBR from "~/translations/pt-BR/github";
import tr from "~/translations/tr/github";

/**
 * The GitHub and Actions course's text in every language. Kept out of the global dictionary, which
 * every page loads: only /github reads this. Read it with `useGhT()`.
 */
export const GITHUB_STRINGS: Record<Language, Record<string, string>> = {
    en,
    de,
    es,
    fa,
    hi,
    "pt-BR": ptBR,
    tr,
};
