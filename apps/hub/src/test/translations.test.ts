import { describe, expect, it } from "vitest";

import { de } from "~/translations/de";
import { en } from "~/translations/en";

const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map(match => match[1]).sort();

describe("translations", () => {
    it("German has exactly the English keys", () => {
        expect(Object.keys(de).sort()).toEqual(Object.keys(en).sort());
    });

    it("every German string keeps the English placeholders and is not empty", () => {
        for (const key of Object.keys(en) as (keyof typeof en)[]) {
            expect(de[key].trim(), key).not.toBe("");
            expect(placeholders(de[key]), key).toEqual(placeholders(en[key]));
        }
    });
});
