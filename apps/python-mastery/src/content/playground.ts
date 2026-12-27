import { L, m } from "@mastery/i18n/text";

import type { Program } from "./program";

/** The first program in the playground: a prompt, a loop and an f-string whose words are texts. */
export const PLAYGROUND_STARTER: Program = m`# ${L(
    "A free Python sandbox. Press Run (Ctrl/Cmd+Enter).",
    "Eine freie Python-Spielwiese. Drücke Ausführen (Strg/Cmd+Enter).",
)}
name = input("${L("Your name?", "Wie heißt du?")} ")
for i in range(3):
    print(f"{i + 1}: ${L("Hello, `{name}`!", "Hallo, `{name}`!")}")
`;
