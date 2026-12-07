// @vitest-environment node
import type { Browser, Page } from "playwright-core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import type { Check, Task } from "~/content/types";

import { launchBrowser, openHarness, type Harness } from "./browser";

/** Each kind of check, against a page whose answer is known. */

let browser: Browser;
let page: Page;
let harness: Harness;
beforeAll(async () => {
    browser = await launchBrowser();
    ({ page, harness } = await openHarness(browser));
});
afterAll(async () => {
    await page?.close();
    await browser?.close();
});

async function passes(
    html: string,
    css: string,
    check: Check,
    engine: "css" | "tailwind" = "css",
    width = 600,
): Promise<boolean> {
    const task: Task = { id: "t", prompt: { en: "", de: "" }, checks: [check] };
    const out = await harness.gradeLevel(engine, { html, css }, [task], width);
    return out.tasks[0]!.passed;
}

describe("style", () => {
    const css = ".a{color:red;display:flex;width:50%}";
    it("normalises colours", async () => {
        for (const value of ["red", "#f00", "#ff0000", "rgb(255 0 0)", "hsl(0 100% 50%)"]) {
            expect(
                await passes('<p class="a"></p>', css, { kind: "style", sel: ".a", prop: "color", is: value }),
                value,
            ).toBe(true);
        }
        expect(await passes('<p class="a"></p>', css, { kind: "style", sel: ".a", prop: "color", is: "blue" })).toBe(
            false,
        );
    });
    it("compares colours in any colour space", async () => {
        const html = '<p class="a"></p>';
        expect(
            await passes(html, ".a{color:oklch(0.7 0.15 150)}", {
                kind: "style",
                sel: ".a",
                prop: "color",
                is: "oklch(70% 0.15 150)",
            }),
        ).toBe(true);
        expect(
            await passes(html, ".a{color:#ff4f9a}", { kind: "style", sel: ".a", prop: "color", is: "rgb(255 79 154)" }),
        ).toBe(true);
        expect(
            await passes(html, ".a{color:color-mix(in srgb, red, blue)}", {
                kind: "style",
                sel: ".a",
                prop: "color",
                is: "#800080",
            }),
        ).toBe(true);
        expect(
            await passes(html, ".a{color:#ff4f9a}", { kind: "style", sel: ".a", prop: "color", is: "#ff4f00" }),
        ).toBe(false);
        expect(
            await passes(html, ".a{background:transparent}", {
                kind: "style",
                sel: ".a",
                prop: "background-color",
                is: "rgba(0,0,0,0)",
            }),
        ).toBe(true);
    });
    it("accepts a list and a pattern", async () => {
        expect(
            await passes('<p class="a"></p>', css, { kind: "style", sel: ".a", prop: "display", is: ["grid", "flex"] }),
        ).toBe(true);
        expect(
            await passes('<p class="a"></p>', css, { kind: "style", sel: ".a", prop: "display", match: "^fl" }),
        ).toBe(true);
    });
    it("fails on a missing element and on a bad selector", async () => {
        expect(await passes("", css, { kind: "style", sel: ".a", prop: "display", is: "flex" })).toBe(false);
        expect(await passes("", css, { kind: "style", sel: "<<", prop: "display", is: "flex" })).toBe(false);
    });
});

describe("num and box", () => {
    const html = '<div class="a"></div>';
    it("reads lengths", async () => {
        expect(
            await passes(html, ".a{width:300px;height:40px;margin:0}", {
                kind: "num",
                sel: ".a",
                prop: "width",
                value: 300,
            }),
        ).toBe(true);
        expect(
            await passes(html, ".a{width:300px}", { kind: "num", sel: ".a", prop: "width", value: { min: 310 } }),
        ).toBe(false);
    });
    it("reads the box in the page at the level width", async () => {
        const css = "body{margin:0}.a{width:50%;height:40px}";
        expect(await passes(html, css, { kind: "box", sel: ".a", w: 300, h: 40, x: 0, y: 0 })).toBe(true);
        expect(await passes(html, css, { kind: "box", sel: ".a", w: 400 }, "css", 800)).toBe(true); // the harness width is the level width
    });
    it("lays out at the size of a check", async () => {
        const css = "body{margin:0}.a{width:50%;height:40px}";
        expect(await passes(html, css, { kind: "box", sel: ".a", w: 200, at: { width: 400 } })).toBe(true);
        expect(await passes(html, css, { kind: "box", sel: ".a", w: 300 })).toBe(true);
    });
    it("follows media queries at a size", async () => {
        const css = ".a{width:100px}@media (max-width:500px){.a{width:200px}}";
        expect(await passes(html, css, { kind: "num", sel: ".a", prop: "width", value: 200, at: { width: 400 } })).toBe(
            true,
        );
        expect(await passes(html, css, { kind: "num", sel: ".a", prop: "width", value: 100, at: { width: 600 } })).toBe(
            true,
        );
        expect(await passes(html, css, { kind: "num", sel: ".a", prop: "width", value: 200, at: { width: 600 } })).toBe(
            false,
        );
    });
});

describe("rel", () => {
    const html = '<div class="row"><i class="a"></i><i class="b"></i></div>';
    const base = "body{margin:0}i{display:block;width:100px;height:50px}";
    it("same-row / below / gap", async () => {
        const flex = `${base}.row{display:flex;gap:20px}`;
        expect(await passes(html, flex, { kind: "rel", a: ".b", b: ".a", rel: "same-row" })).toBe(true);
        expect(await passes(html, flex, { kind: "rel", a: ".b", b: ".a", rel: "right-of" })).toBe(true);
        expect(await passes(html, flex, { kind: "rel", a: ".b", b: ".a", rel: "gap-x", value: 20 })).toBe(true);
        expect(await passes(html, flex, { kind: "rel", a: ".b", b: ".a", rel: "below" })).toBe(false);
        expect(await passes(html, base, { kind: "rel", a: ".b", b: ".a", rel: "below" })).toBe(true);
        expect(await passes(html, base, { kind: "rel", a: ".b", b: ".a", rel: "same-row" })).toBe(false);
    });
    it("centered / inside", async () => {
        const css =
            "body{margin:0}.p{width:200px;height:200px;display:grid;place-items:center}.c{width:50px;height:50px}";
        const h = '<div class="p"><div class="c"></div></div>';
        expect(await passes(h, css, { kind: "rel", a: ".c", b: ".p", rel: "centered" })).toBe(true);
        expect(await passes(h, css, { kind: "rel", a: ".c", b: ".p", rel: "inside" })).toBe(true);
        expect(
            await passes(h, css.replace("place-items:center", ""), { kind: "rel", a: ".c", b: ".p", rel: "centered" }),
        ).toBe(false);
    });
});

describe("state", () => {
    const html = '<a class="b" href="#x">go</a>';
    it("emulates hover and focus without clicking", async () => {
        const css =
            ".b{color:blue}.b:hover{color:red}.b:focus-visible{outline:3px solid green}@media (hover:hover){.b:hover{background:#000}}";
        expect(await passes(html, css, { kind: "state", state: "hover", sel: ".b", prop: "color", is: "red" })).toBe(
            true,
        );
        expect(
            await passes(html, css, { kind: "state", state: "hover", sel: ".b", prop: "background-color", is: "#000" }),
        ).toBe(true);
        expect(await passes(html, css, { kind: "style", sel: ".b", prop: "color", is: "blue" })).toBe(true);
        expect(
            await passes(html, css, {
                kind: "state",
                state: "focus-visible",
                sel: ".b",
                prop: "outline-style",
                is: "solid",
            }),
        ).toBe(true);
        expect(
            await passes(html, ".b{color:blue}", {
                kind: "state",
                state: "hover",
                sel: ".b",
                prop: "color",
                is: "red",
            }),
        ).toBe(false);
    });
    it("hover on a parent reaches the child", async () => {
        const css = ".p:hover .c{color:red}";
        const h = '<div class="p"><span class="c">x</span></div>';
        expect(await passes(h, css, { kind: "state", state: "hover", sel: ".c", prop: "color", is: "red" })).toBe(true);
    });
    it("leaves the page as it was", async () => {
        const css = ".b:hover{color:red}.b{color:blue}";
        const task: Task = {
            id: "t",
            prompt: { en: "", de: "" },
            checks: [
                { kind: "state", state: "hover", sel: ".b", prop: "color", is: "red" },
                { kind: "style", sel: ".b", prop: "color", is: "blue" },
            ],
        };
        const out = await harness.gradeLevel("css", { html, css }, [task]);
        expect(out.tasks[0]!.passed).toBe(true);
    });
});

describe("exists, attr, text, class, overflow", () => {
    it("counts", async () => {
        expect(await passes("<li></li><li></li><li></li>", "", { kind: "exists", sel: "li", min: 3, max: 3 })).toBe(
            true,
        );
        expect(await passes("<li></li>", "", { kind: "exists", sel: "li", min: 3 })).toBe(false);
    });
    it("reads attributes and text", async () => {
        expect(await passes('<img alt="logo">', "", { kind: "attr", sel: "img", attr: "alt", is: "logo" })).toBe(true);
        expect(await passes("<img>", "", { kind: "attr", sel: "img", attr: "alt" })).toBe(false);
        expect(await passes("<h1>Hello World</h1>", "", { kind: "text", sel: "h1", contains: "hello" })).toBe(true);
    });
    it("reads classes", async () => {
        expect(await passes('<p class="a b"></p>', "", { kind: "class", sel: "p", has: ["a"], lacks: ["c"] })).toBe(
            true,
        );
        expect(await passes('<p class="a b"></p>', "", { kind: "class", sel: "p", has: ["c"] })).toBe(false);
    });
    it("spots sideways scrolling at a size", async () => {
        const html = '<div class="w"></div>';
        const css = ".w{width:500px;height:10px}@media (max-width:480px){.w{width:100%}}";
        expect(await passes(html, css, { kind: "no-overflow-x", at: { width: 375 } })).toBe(true);
        expect(await passes(html, ".w{width:500px;height:10px}", { kind: "no-overflow-x", at: { width: 375 } })).toBe(
            false,
        );
    });
});

describe("tailwind", () => {
    it("compiles utilities, variants and the theme", async () => {
        const html = '<div class="box flex gap-4 p-6 bg-brand md:p-10"></div>';
        const css = "@theme { --color-brand: #ff4f9a; }";
        expect(await passes(html, css, { kind: "style", sel: ".box", prop: "display", is: "flex" }, "tailwind")).toBe(
            true,
        );
        expect(await passes(html, css, { kind: "num", sel: ".box", prop: "gap", value: 16 }, "tailwind")).toBe(true);
        expect(
            await passes(
                html,
                css,
                { kind: "style", sel: ".box", prop: "background-color", is: "#ff4f9a" },
                "tailwind",
            ),
        ).toBe(true);
        expect(
            await passes(
                html,
                css,
                { kind: "num", sel: ".box", prop: "padding-left", value: 24, at: { width: 500 } },
                "tailwind",
            ),
        ).toBe(true);
        expect(
            await passes(
                html,
                css,
                { kind: "num", sel: ".box", prop: "padding-left", value: 40, at: { width: 900 } },
                "tailwind",
            ),
        ).toBe(true);
    });
    it("emulates hover for utilities", async () => {
        const html = '<button class="btn bg-pink-200 hover:bg-pink-500">x</button>';
        expect(
            await passes(
                html,
                "",
                { kind: "state", state: "hover", sel: ".btn", prop: "background-color", match: "oklch|rgb" },
                "tailwind",
            ),
        ).toBe(true);
    });
    it("supports @apply and refuses imports", async () => {
        const html = '<p class="note"></p>';
        expect(
            await passes(
                html,
                ".note { @apply p-4 text-red-600; }",
                { kind: "num", sel: ".note", prop: "padding-top", value: 16 },
                "tailwind",
            ),
        ).toBe(true);
        const out = await harness.gradeLevel("tailwind", { html, css: '@import "https://x.test/a.css";' }, []);
        expect(out.error).not.toBeNull();
    });
});
