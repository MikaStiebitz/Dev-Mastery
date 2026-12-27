// @vitest-environment node
import { loadCatalogs } from "@mastery/i18n/testing";
import { loadedCatalog, registerCatalog, textId, type Catalog } from "@mastery/i18n/text";
import { beforeAll, describe, expect, it } from "vitest";

import { COURSES, EXAM_CAPSTONES } from "~/content";
import { contrastRatio, fluidClamp, judgeContrast, parseHex, parseSize, toHex } from "~/lib/color";
import { drawExam, EXAM_LEVEL_COUNT, isExamCourse, examPercent, shuffle, taskCount } from "~/lib/exam";
import { describeFailure, paletteName, visibleShadows } from "~/lib/failure";
import { asHex, emulateStates, neutralMedia, type Failure } from "~/lib/grade";
import { LANGUAGES } from "~/lib/languages";
import { battleStars } from "~/lib/scene";
import { catalogs } from "~/locales";
import { BATTLE_STARS, type Relation } from "~/content/types";

describe("colour maths", () => {
    it("reads hex in three and six digits", () => {
        expect(parseHex("#fff")).toEqual([255, 255, 255]);
        expect(parseHex("1a2b3c")).toEqual([26, 43, 60]);
        expect(parseHex("#12")).toBeNull();
        expect(parseHex("red")).toBeNull();
        expect(toHex(parseHex("ABC")!)).toBe("#aabbcc");
    });

    it("reads digits of a Persian and a Hindi keyboard", () => {
        expect(parseHex("#۱a۲b۳c")).toEqual([26, 43, 60]);
        expect(parseSize("۱۶")).toBe(16);
        expect(parseSize("۱۶٫۵")).toBe(16.5);
        expect(parseSize("१६.५")).toBe(16.5);
        expect(parseSize("۱۶/۵")).toBe(16.5);
        expect(parseSize("۱٬۲۰۰")).toBe(1200);
    });

    it("reads a size with either decimal sign, and nothing that is no number", () => {
        expect(parseSize(" 16.5 ")).toBe(16.5);
        expect(parseSize("16,5")).toBe(16.5);
        expect(parseSize(".5")).toBe(0.5);
        for (const input of ["", " ", "-4", "16px", "1.2.3", "1e3"]) expect(parseSize(input), input).toBeNaN();
    });

    it("gets the WCAG ratio of black on white, 21:1", () => {
        expect(contrastRatio([0, 0, 0], [255, 255, 255])).toBeCloseTo(21, 5);
        expect(contrastRatio([255, 255, 255], [255, 255, 255])).toBeCloseTo(1, 5);
    });

    it("judges AA at 4.5 and never rounds a near miss up", () => {
        // #767676 on white is the well-known 4.54:1 grey that just passes; #777 is 4.48:1 and fails.
        expect(judgeContrast(contrastRatio(parseHex("#767676")!, [255, 255, 255])).aa).toBe(true);
        expect(judgeContrast(contrastRatio(parseHex("#777777")!, [255, 255, 255])).aa).toBe(false);
        expect(judgeContrast(4.49).aa).toBe(false);
        expect(judgeContrast(7).aaa).toBe(true);
    });

    it("writes clamp() that hits the two sizes at the two widths", () => {
        expect(fluidClamp(16, 24, 320, 1200)).toBe("clamp(1rem, 0.818rem + 0.909vw, 1.5rem)");
        expect(fluidClamp(16, 24, 1200, 320)).toBeNull();
        expect(fluidClamp(24, 16, 320, 1200)).toBeNull();
        expect(fluidClamp(Number.NaN, 24, 320, 1200)).toBeNull();
    });
});

describe("the final exam", () => {
    it("draws every capstone and a few levels of the course, levels in teaching order", () => {
        for (const course of COURSES) {
            if (!isExamCourse(course.id)) continue;
            const paper = drawExam(course.id);
            const capstones = EXAM_CAPSTONES[course.id];
            expect(paper.length).toBe(EXAM_LEVEL_COUNT + capstones.length);
            expect(paper.slice(-capstones.length).map(item => item.id)).toEqual(capstones.map(item => item.id));
            const drawn = paper
                .slice(0, EXAM_LEVEL_COUNT)
                .map(item => course.levels.findIndex(level => level.id === item.id));
            expect(drawn.every(index => index >= 0)).toBe(true);
            expect([...drawn].sort((a, b) => a - b)).toEqual(drawn);
            expect(paper.every(item => item.engine === course.engine)).toBe(true);
        }
    });

    it("shuffles without losing or repeating anything, and a pinned random gives a pinned paper", () => {
        const items = [1, 2, 3, 4, 5, 6, 7, 8];
        expect([...shuffle(items)].sort()).toEqual(items);
        const pinned = () => 0.25;
        expect(shuffle(items, pinned)).toEqual(shuffle(items, pinned));
    });

    it("scores tasks passed out of all tasks", () => {
        const paper = drawExam("css-basics");
        const total = taskCount(paper);
        expect(examPercent(paper, new Set())).toBe(0);
        const all = new Set(paper.flatMap(item => item.tasks.map(task => `${item.id}/${task.id}`)));
        expect(examPercent(paper, all)).toBe(100);
        const first = paper[0]!;
        const one = new Set([`${first.id}/${first.tasks[0]!.id}`]);
        expect(examPercent(paper, one)).toBe(Math.round((1 / total) * 100));
    });
});

describe("battle stars", () => {
    it("follows the match, and the top star also needs a solution within par", () => {
        expect(battleStars(89.9, 100, 200, BATTLE_STARS)).toBe(0);
        expect(battleStars(90, 100, 200, BATTLE_STARS)).toBe(1);
        expect(battleStars(96, 100, 200, BATTLE_STARS)).toBe(2);
        expect(battleStars(99.5, 200, 200, BATTLE_STARS)).toBe(3);
        expect(battleStars(99.5, 201, 200, BATTLE_STARS)).toBe(2);
    });
});

describe("the stylesheet rewrites of the grader", () => {
    it("turns pseudo-classes into marker classes, but not the colons inside a class name", () => {
        expect(emulateStates(".btn:hover{color:red}")).toBe(".btn.__fm-hover{color:red}");
        expect(emulateStates("a:focus-visible,a:focus-within,a:focus,a:active{}")).toBe(
            "a.__fm-focus-visible,a.__fm-focus-within,a.__fm-focus,a.__fm-active{}",
        );
        // Tailwind escapes the colon of a variant: the class name must survive, the real pseudo-class must not.
        expect(emulateStates(".md\\:hover\\:bg-black:hover{}")).toBe(".md\\:hover\\:bg-black.__fm-hover{}");
        expect(emulateStates(".hover\\:focus\\:ring:hover:focus{}")).toBe(
            ".hover\\:focus\\:ring.__fm-hover.__fm-focus{}",
        );
        expect(emulateStates("@media (hover: hover){a:hover{}}")).toBe("@media (min-width: 0px){a.__fm-hover{}}");
    });
    it("grades as light, with motion, at a 16px root, whatever the device is set to", () => {
        expect(neutralMedia("@media (prefers-reduced-motion: reduce){a{}}")).toBe("@media (max-width: 0px){a{}}");
        expect(neutralMedia("@media (prefers-reduced-motion){a{}}")).toBe("@media (max-width: 0px){a{}}");
        expect(neutralMedia("@media (prefers-reduced-motion: no-preference){a{}}")).toBe(
            "@media (min-width: 0px){a{}}",
        );
        expect(neutralMedia("@media (prefers-color-scheme: dark) and (min-width: 600px){a{}}")).toBe(
            "@media (max-width: 0px) and (min-width: 600px){a{}}",
        );
        expect(neutralMedia("@media (prefers-color-scheme:light){a{}}")).toBe("@media (min-width: 0px){a{}}");
        expect(neutralMedia("@media (width >= 48rem){.a{padding:2rem}}")).toBe(
            "@media (width >= 768px){.a{padding:2rem}}",
        );
        expect(neutralMedia("@media (min-width: 37.5em){a{}}")).toBe("@media (min-width: 600px){a{}}");
        const plain = ".a{width:20rem;margin:1em}@container (min-width: 28rem){.a{color:red}}";
        expect(neutralMedia(plain)).toBe(plain);
    });
});

describe("the wording of a failed check", () => {
    it("names the element, the property, what it is and what is wanted, with the right unit", () => {
        expect(describeFailure({ code: "num", sel: ".a", prop: "padding-top", got: 0, want: "24" }, "en")).toBe(
            "`.a`: `padding-top` is `0px`, wanted `24px`.",
        );
        expect(describeFailure({ code: "num", sel: ".a", prop: "opacity", got: 1, want: "0.5" }, "en")).toBe(
            "`.a`: `opacity` is `1`, wanted `0.5`.",
        );
        expect(
            describeFailure({ code: "num", sel: ".a", prop: "transition-duration", got: 0, want: "0.2" }, "de"),
        ).toBe("`.a`: `transition-duration` ist `0s`, gewünscht `0.2s`.");
        expect(describeFailure({ code: "unwanted", sel: ".a", prop: "box-shadow", got: "none" }, "en")).toBe(
            "`.a`: `box-shadow` is still `none`.",
        );
        expect(describeFailure({ code: "unwanted", sel: ".a", prop: "display", got: "none" }, "de")).toBe(
            "`.a`: `display` ist noch `none`.",
        );
    });
    it("says which of several elements, and at which width", () => {
        expect(
            describeFailure({ code: "style", sel: "li", prop: "color", got: "red", want: "blue", nth: 3 }, "en"),
        ).toBe("`li` (no. 3): `color` is `red`, wanted `blue`.");
        expect(describeFailure({ code: "rel", a: ".c2", b: ".c1", rel: "below", got: "", at: 375 }, "en")).toBe(
            "At 375px wide: `.c2` should sit below `.c1`.",
        );
        expect(describeFailure({ code: "rel", a: ".c2", b: ".c1", rel: "below", got: "", at: 375 }, "de")).toBe(
            "Bei 375px Breite: `.c2` soll unter `.c1` stehen.",
        );
    });
    it("gives a gap with both numbers", () => {
        expect(describeFailure({ code: "rel", a: ".b", b: ".a", rel: "gap-x", got: "0", want: "16" }, "en")).toBe(
            "`.b` and `.a`: the horizontal gap is `0px`, wanted `16px`.",
        );
        expect(describeFailure({ code: "rel", a: ".b", b: ".a", rel: "gap-y", got: "8", want: "24" }, "de")).toBe(
            "`.b` und `.a`: Der senkrechte Abstand ist `8px`, gewünscht `24px`.",
        );
    });
});

describe("a failed check in every language", () => {
    const relations: readonly Relation[] = [
        "right-of",
        "below",
        "same-row",
        "same-column",
        "same-width",
        "same-height",
        "inside",
        "centered",
        "centered-x",
        "centered-y",
        "gap-x",
        "gap-y",
        "apart",
        "overlap",
    ];
    const failures: readonly Failure[] = [
        { code: "missing", sel: ".a" },
        { code: "selector", sel: ".a" },
        { code: "count", sel: ".a", got: 1, min: 3, max: null },
        { code: "count", sel: ".a", got: 1, min: 3, max: 3 },
        { code: "count", sel: ".a", got: 1, min: 3, max: 5 },
        { code: "style", sel: ".a", prop: "color", got: "red", want: "blue" },
        { code: "style", sel: ".a", prop: "color", got: "", want: "blue" },
        { code: "unwanted", sel: ".a", prop: "color", got: "red" },
        { code: "unwanted", sel: ".a", prop: "color", got: "" },
        { code: "num", sel: ".a", prop: "width", got: 1, want: "16 – 24" },
        ...["x", "y", "w", "h"].map(part => ({ code: "box", sel: ".a", part, got: 1, want: "2" }) as const),
        ...relations.map(rel => ({ code: "rel", a: ".a", b: ".b", rel, got: "" }) as const),
        { code: "rel", a: ".a", b: ".b", rel: "gap-x", got: "1", want: "2" },
        { code: "rel", a: ".a", b: ".b", rel: "gap-y", got: "1", want: "2" },
        { code: "class", sel: ".a", class: "flex", has: false },
        { code: "class", sel: ".a", class: "flex", has: true },
        { code: "attr", sel: ".a", attr: "alt", got: null, want: "Cat" },
        { code: "attr", sel: ".a", attr: "alt", got: null, want: "*" },
        { code: "attr", sel: ".a", attr: "alt", got: "Dog", want: "Cat" },
        { code: "text", sel: ".a", contains: "Hi" },
        { code: "overflow", got: 500, max: 375 },
    ];
    beforeAll(() => loadCatalogs(catalogs));

    it.each(LANGUAGES.map(({ code }) => code))("words every kind of failure, each in its own way: %s", language => {
        const texts = failures.map(failure => describeFailure(failure, language));
        for (const text of texts) {
            expect(text).not.toMatch(/⟦|⟧|undefined|null/);
            expect(text.length).toBeGreaterThan(8);
        }
        expect(new Set(texts).size).toBe(failures.length);
        for (const [index, failure] of failures.entries()) if ("sel" in failure) expect(texts[index]).toContain("`.a`");
    });

    it("puts the element, its number and the width into the sentence of the catalog", () => {
        const before = loadedCatalog("tr");
        const sentence = (en: string, tr: string) => [textId(en), tr] as const;
        const catalog: Catalog = {
            ui: {},
            text: Object.fromEntries([
                sentence("At ⟦0⟧px wide: ⟦1⟧", "Genişlik ⟦0⟧px: ⟦1⟧"),
                sentence("`⟦0⟧` (no. ⟦1⟧)", "`⟦0⟧` (⟦1⟧. sıradaki)"),
                sentence("⟦0⟧ should sit below ⟦1⟧.", "⟦0⟧, ⟦1⟧ öğesinin altında durmalı."),
            ]),
        };
        registerCatalog("tr", catalog);
        const failure: Failure = { code: "rel", a: "li", b: ".top", rel: "below", got: "", nth: 2, at: 375 };
        expect(describeFailure(failure, "tr")).toBe(
            "Genişlik 375px: `li` (2. sıradaki), `.top` öğesinin altında durmalı.",
        );
        registerCatalog("tr", before ?? { ui: {}, text: {} });
    });
});

describe("colours in feedback", () => {
    it("shows an opaque computed colour in hex, like the tasks name it", () => {
        expect(asHex("rgb(27, 27, 31)")).toBe("#1b1b1f");
        expect(asHex("rgb(255, 0, 0)")).toBe("#ff0000");
        expect(asHex("rgba(0, 0, 0, 0)")).toBe("transparent");
        expect(asHex("rgba(0, 0, 0, 0.5)")).toBe("rgba(0, 0, 0, 0.5)");
        expect(asHex("oklch(0.5 0.2 270)")).toBe("oklch(0.5 0.2 270)");
    });
});

describe("Tailwind colours in feedback", () => {
    it("names a palette colour, written or computed, and leaves other colours alone", () => {
        expect(paletteName("oklch(95.1% 0.026 236.824)")).toBe("sky-100");
        expect(paletteName("oklch(0.951 0.026 236.824)")).toBe("sky-100");
        expect(paletteName("oklch(55% 0.2 260)")).toBe("oklch(55% 0.2 260)");
        expect(paletteName("#1b1b1f")).toBe("#1b1b1f");
        expect(
            describeFailure(
                {
                    code: "style",
                    sel: ".alert",
                    prop: "background-color",
                    got: "oklch(0.391 0.09 240.876)",
                    want: "oklch(95.1% 0.026 236.824)",
                },
                "en",
            ),
        ).toBe("`.alert`: `background-color` is `sky-900`, wanted `sky-100`.");
    });
});

describe("shadows in feedback", () => {
    it("drops Tailwind's invisible shadow layers", () => {
        const zero = "rgba(0, 0, 0, 0) 0px 0px 0px 0px";
        expect(visibleShadows("box-shadow", `${zero}, ${zero}, rgba(0, 0, 0, 0.1) 0px 1px 3px 0px`)).toBe(
            "rgba(0, 0, 0, 0.1) 0px 1px 3px 0px",
        );
        expect(visibleShadows("box-shadow", `${zero}, ${zero}`)).toBe("none");
        expect(visibleShadows("box-shadow", "rgb(0, 0, 0) 0px 8px 24px 0px")).toBe("rgb(0, 0, 0) 0px 8px 24px 0px");
        expect(visibleShadows("color", zero)).toBe(zero);
    });
});
