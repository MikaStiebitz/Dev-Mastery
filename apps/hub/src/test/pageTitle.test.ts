import { describe, expect, it } from "vitest";

import { localizeTitle } from "~/lib/pageTitle";
import { de } from "~/translations/de";
import { en } from "~/translations/en";

describe("the tab title in the chosen language", () => {
    it("translates the home page's title both ways", () => {
        expect(localizeTitle(en["meta.title"], "de")).toBe(de["meta.title"]);
        expect(localizeTitle(de["meta.title"], "en")).toBe(en["meta.title"]);
        expect(localizeTitle(en["meta.title"], "en")).toBe(en["meta.title"]);
    });

    it("translates a page title and keeps the site name behind it", () => {
        // What Next writes from the page's metadata and the layout's template.
        expect(localizeTitle("Your progress · Dev Mastery", "de")).toBe("Dein Fortschritt · Dev Mastery");
        expect(localizeTitle("Dein Fortschritt · Dev Mastery", "en")).toBe("Your progress · Dev Mastery");
        expect(localizeTitle("Page not found · Dev Mastery", "de")).toBe("Seite nicht gefunden · Dev Mastery");
    });

    it("leaves a title it does not know alone", () => {
        expect(localizeTitle("Something else", "de")).toBe("Something else");
        expect(localizeTitle("", "de")).toBe("");
    });
});
