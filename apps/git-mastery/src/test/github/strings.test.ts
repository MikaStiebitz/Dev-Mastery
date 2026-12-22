import { describe, expect, it } from "vitest";
import { GITHUB_STRINGS } from "~/github/strings";

const tokens = (text: string) => [...text.matchAll(/`[^`]*`|\{[a-z]+\}|#\d+/g)].map(m => m[0]).sort();

describe("course strings", () => {
    const en = GITHUB_STRINGS.en;
    for (const [language, strings] of Object.entries(GITHUB_STRINGS)) {
        it(`${language} has every key, with the same commands and placeholders`, () => {
            expect(Object.keys(strings).sort()).toEqual(Object.keys(en).sort());
            for (const key of Object.keys(en)) expect(tokens(strings[key]!), key).toEqual(tokens(en[key]!));
        });
    }
});
