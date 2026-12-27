import { render } from "@testing-library/react";
import { createElement } from "react";
import { describe, expect, it } from "vitest";

import { createAiTranslator } from "../src/aiStrings";
import { AiMarkdown, tutorLinkPath } from "../src/ui/AiAssistant";

const t = createAiTranslator("en");

/** Tutor answers may only link into the site; full addresses on it are cut back to their path. */
describe("tutor links", () => {
    it("keeps site paths", () => {
        expect(tutorLinkPath("/python/levels/variables/")).toBe("/python/levels/variables/");
        expect(tutorLinkPath("/?stage=Basics&level=2")).toBe("/?stage=Basics&level=2");
    });

    it("turns full devmastery.org and same-site addresses into paths", () => {
        expect(tutorLinkPath("https://devmastery.org/python/levels/variables/")).toBe("/python/levels/variables/");
        expect(tutorLinkPath("https://www.devmastery.org/sql/")).toBe("/sql/");
        expect(tutorLinkPath("https://sqlmastery.app/levels/x/", "https://sqlmastery.app")).toBe("/levels/x/");
    });

    it("drops everything else", () => {
        expect(tutorLinkPath("https://evil.example/python/")).toBeNull();
        expect(tutorLinkPath("//evil.example/")).toBeNull();
        expect(tutorLinkPath("javascript:alert(1)")).toBeNull();
        expect(tutorLinkPath("https://devmastery.org.evil.example/")).toBeNull();
        expect(tutorLinkPath("https://sqlmastery.app/x/", "https://devmastery.org")).toBeNull();
    });
});

describe("tutor markdown", () => {
    it("renders a bold link as a link, not as raw markdown", () => {
        const { container } = render(
            createElement(AiMarkdown, {
                t,
                text: "Next: **[Variables](https://devmastery.org/python/levels/variables/)**.",
            }),
        );
        const link = container.querySelector("strong a");
        expect(link?.getAttribute("href")).toBe("/python/levels/variables/");
        expect(link?.textContent).toBe("Variables");
        expect(container.textContent).not.toContain("](");
    });
});
