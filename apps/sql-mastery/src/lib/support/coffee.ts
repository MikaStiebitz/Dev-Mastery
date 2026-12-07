import type { TranslationKey } from "~/translations/en";

import { readSupporter } from "./store";

type Translate = (key: TranslationKey) => string;

const CUP = ["      ( (", "       ) )", "    ........", "    |      |]", "    \\      /", "     `----'"];
const EMPTY_CUP = ["", "    ........", "    |      |]", "    \\      /", "     `----'"];
const JOKES = ["support.coffee.joke1", "support.coffee.joke2", "support.coffee.joke3"] as const;

let poured = 0;

/**
 * The lines of the secret `.coffee` command: a thank-you for supporters and nothing else, it teaches
 * nothing, grades nothing and changes no progress. Anyone else gets an empty cup and a pointer to
 * where the beans come from.
 */
export function coffeeLines(t: Translate): string[] {
    if (!readSupporter()) return ["", ...EMPTY_CUP, "", t("support.coffee.guest")];
    const joke = JOKES[poured % JOKES.length]!;
    poured += 1;
    return ["", ...CUP, "", t("support.coffee.supporter"), t(joke)];
}
