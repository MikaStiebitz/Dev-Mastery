import { same, type Localized } from "@mastery/i18n/text";

import { isolate } from "~/lib/bidi";

/**
 * Code in a text that is shown as plain characters (a title, a placement question): the same in every
 * language, and in its own order inside a right-to-left sentence. Alone or as a value,
 * `` L(m`What does ${codeText("v.get(10)")} return?`, …) ``.
 */
export const codeText = (code: string): Localized => ({ ...same(code), fa: isolate(code, "fa") });
