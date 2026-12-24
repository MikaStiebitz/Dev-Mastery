import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { InlineText } from "../src/ui/InlineText";

const html = (text: Parameters<typeof InlineText>[0]["text"], language: string) =>
    render(<InlineText text={text} language={language} />).container.innerHTML.replace(/ class="[^"]*"/g, "");

describe("InlineText", () => {
    it("shows the text of the language, with code in code type", () => {
        const text = { en: "Type `no shutdown` here", de: "`no shutdown` eingeben" };
        expect(html(text, "en")).toBe("Type <code>no shutdown</code> here");
        expect(html(text, "de")).toBe("<code>no shutdown</code> eingeben");
        expect(html("a lone ` stays", "en")).toBe("a lone ` stays");
    });

    it("keeps a text without a Persian word in its own order on a Persian page", () => {
        expect(html("SELECT *", "fa")).toBe("\u2066SELECT *\u2069");
        expect(html({ en: "10 / 2", de: "10 / 2", same: true }, "fa")).toBe("\u206610 / 2\u2069");
        expect(html("`a` → `b`", "fa")).toBe("\u2066<code>a</code> → <code>b</code>\u2069");
        expect(html({ en: "Yes", de: "Ja", fa: "بله، HTTP" }, "fa")).toBe("بله، HTTP");
        expect(html("SELECT *", "es")).toBe("SELECT *");
    });
});
