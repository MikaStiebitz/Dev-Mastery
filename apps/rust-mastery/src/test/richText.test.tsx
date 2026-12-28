import { loadCatalogs } from "@mastery/i18n/testing";
import { textIn } from "@mastery/i18n/text";
import { cleanup, render } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it } from "vitest";

import { RichText } from "~/components/RichText";
import type { Localized } from "~/content/types";
import { LANGUAGES } from "~/lib/languages";
import { catalogs } from "~/locales";

import { PLAYABLE_LEVELS } from "./proPack";

beforeAll(() => loadCatalogs(catalogs));
afterEach(cleanup);

/** Every translated text of a lesson or task, wherever it stands. */
function textsIn(value: unknown): Localized[] {
    if (typeof value !== "object" || value === null) return [];
    if ("en" in value && "de" in value) return [value as Localized];
    return Object.values(value).flatMap(textsIn);
}

describe("the marks in a text", () => {
    it("shows code inside bold words, and emphasis", () => {
        const { container } = render(<RichText text="**exactly one `&mut`**, a *vtable*, `*r = 1`, 2 * 3 * 4" />);
        expect(container).toHaveTextContent("exactly one &mut, a vtable, *r = 1, 2 * 3 * 4");
        expect(container.querySelector("strong code")).toHaveTextContent("&mut");
        expect(container.querySelector("em")).toHaveTextContent("vtable");
        expect(container.querySelectorAll("em")).toHaveLength(1);
    });

    it.each(LANGUAGES.map(language => language.code))("never stand on the page as characters in %s", language => {
        const texts = PLAYABLE_LEVELS.flatMap(({ level }) => [
            level.summary,
            ...textsIn(level.lesson.filter(block => block.type !== "code")),
            ...textsIn(level.tasks),
        ]);
        expect(texts.length).toBeGreaterThan(500);
        for (const text of texts) {
            const shown = textIn(text, language);
            const { container, unmount } = render(<RichText text={shown} />);
            const words = container.cloneNode(true) as HTMLElement;
            words.querySelectorAll("code").forEach(code => code.remove());
            expect(words.textContent, shown).not.toMatch(/[*`]/);
            unmount();
        }
    });
});
