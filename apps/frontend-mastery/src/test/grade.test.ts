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

describe("not, want and custom properties", () => {
    const html = '<p class="a"></p><p class="a b"></p>';
    async function failureOf(css: string, check: Check, width = 600) {
        const task: Task = { id: "t", prompt: { en: "", de: "" }, checks: [check] };
        const out = await harness.gradeLevel("css", { html, css }, [task], width);
        return out.tasks[0]!.failure;
    }
    it("rules a value out with `not`, colours compared as colours", async () => {
        const check: Check = { kind: "style", sel: ".a", prop: "box-shadow", not: "none" };
        expect(await failureOf(".a{}", check)).toEqual({
            code: "unwanted",
            sel: ".a",
            prop: "box-shadow",
            got: "none",
        });
        expect(await failureOf(".a{box-shadow:0 0 4px red}", check)).toBeNull();
        const colour: Check = { kind: "style", sel: ".a", prop: "color", not: "#6b7280" };
        expect(await failureOf(".a{color:rgb(107 114 128)}", colour)).toMatchObject({ code: "unwanted" });
        expect(await failureOf(".a{color:#7c3aed}", colour)).toBeNull();
    });
    it("words a failed pattern with `want`, never with the pattern", async () => {
        const check: Check = {
            kind: "style",
            sel: ".a",
            prop: "transform",
            match: "^matrix\\(1, 0, 0, 1, 0, -4\\)$",
            want: "translateY(-4px)",
        };
        expect(await failureOf(".a{}", check)).toMatchObject({ code: "style", got: "none", want: "translateY(-4px)" });
        expect(await failureOf(".a{transform:translateY(-4px)}", check)).toBeNull();
    });
    it("reads a colour in a custom property in any notation", async () => {
        const check: Check = { kind: "style", sel: "html", prop: "--accent", is: "#7c3aed" };
        for (const value of ["#7c3aed", "#7C3AED", "rgb(124 58 237)", "rgb(124, 58, 237)", "hsl(262 83% 58%)"]) {
            expect(await failureOf(`:root{--accent:${value}}`, check), value).toBeNull();
        }
        expect(await failureOf(":root{--accent:#dc2626}", check)).toMatchObject({ code: "style" });
        expect(
            await failureOf(":root{--gap:16px}", { kind: "style", sel: "html", prop: "--gap", is: "16px" }),
        ).toBeNull();
    });
    it("says which element and which width a failure is about", async () => {
        expect(
            await failureOf(".a{color:red}", { kind: "style", sel: ".a", prop: "color", is: "blue", nth: 1 }),
        ).toMatchObject({
            nth: 2,
        });
        expect(
            await failureOf(".a{width:50px}", { kind: "num", sel: ".a", prop: "width", value: 80, at: { width: 375 } }),
        ).toMatchObject({ at: 375 });
        const first = await failureOf(".a{color:red}", { kind: "style", sel: ".a", prop: "color", is: "blue" });
        expect(first).not.toHaveProperty("nth");
        expect(first).not.toHaveProperty("at");
    });
    it("reports a keyword where a number was wanted as the keyword, and gaps with both numbers", async () => {
        expect(
            await failureOf(".a{position:static}", { kind: "num", sel: ".a", prop: "z-index", value: { min: 1 } }),
        ).toEqual({ code: "style", sel: ".a", prop: "z-index", got: "auto", want: "≥ 1" });
        expect(
            await failureOf(".a{height:20px;margin:0}", { kind: "rel", a: ".b", b: ".a", rel: "gap-y", value: 16 }),
        ).toMatchObject({ code: "rel", rel: "gap-y", got: "0", want: "16" });
    });
});

describe("the neutral start of the preview", () => {
    it("loses to the learner's rules, also from inside a layer", async () => {
        const check: Check = { kind: "style", sel: "p", prop: "color", is: "#dc2626" };
        expect(await passes("<p>x</p>", "@layer base { html { color: #dc2626; } }", check)).toBe(true);
        expect(await passes("<p>x</p>", "html { color: #dc2626; }", check)).toBe(true);
        expect(await passes("<p>x</p>", "", check)).toBe(false);
    });
    it("loses to Tailwind's own base and to the learner's `@layer base`", async () => {
        const white: Check = { kind: "style", sel: "body", prop: "background-color", is: "#fff" };
        const css = "@layer base { body { background: #dc2626; } }";
        expect(await passes("<p>x</p>", "", white, "tailwind")).toBe(true);
        expect(await passes("<p>x</p>", css, { ...white, is: "#dc2626" }, "tailwind")).toBe(true);
        const lineHeight: Check = { kind: "num", sel: "p", prop: "line-height", value: 24 };
        expect(await passes("<p>x</p>", "", lineHeight, "tailwind")).toBe(true);
    });
});

describe("the learner's system settings", () => {
    const html = '<div class="card"></div>';
    const css =
        ".card{background:#fff;transition:transform 200ms ease-out}" +
        "@media (prefers-reduced-motion: reduce){.card{transition:none}}" +
        "@media (prefers-color-scheme: dark){.card{background:#18181b}}" +
        "@media (min-width: 30rem){.card{width:100px}}";
    const checks: Check[] = [
        { kind: "style", sel: ".card", prop: "transition-property", is: "transform" },
        { kind: "style", sel: ".card", prop: "background-color", is: "#fff" },
        { kind: "num", sel: ".card", prop: "width", value: 100, at: { width: 500 } },
    ];
    it("grades as light mode with motion allowed, whatever the device asks for", async () => {
        await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "dark" });
        try {
            for (const check of checks) expect(await passes(html, css, check), check.kind).toBe(true);
            // The other way round still fails: a rule that only applies in dark mode is not the light look.
            expect(await passes(html, "@media (prefers-color-scheme: dark){.card{background:#fff}}", checks[1]!)).toBe(
                false,
            );
        } finally {
            await page.emulateMedia({ reducedMotion: null, colorScheme: null });
        }
    });
    it("leaves the stylesheet as the learner wrote it", async () => {
        const text = await page.evaluate(async source => {
            const frame = document.createElement("iframe");
            frame.setAttribute("sandbox", "allow-same-origin");
            document.body.append(frame);
            await new Promise<void>(resolve => {
                frame.addEventListener("load", () => resolve(), { once: true });
                frame.srcdoc = `<style>${source}</style><div class="card"></div>`;
            });
            const { runChecks } = (
                window as unknown as {
                    FrontendHarness: { runChecks: (el: HTMLIFrameElement, checks: unknown[]) => unknown };
                }
            ).FrontendHarness;
            runChecks(frame, [{ kind: "style", sel: ".card", prop: "transition-property", is: "transform" }]);
            const after = frame.contentDocument!.querySelector("style")!.textContent;
            frame.remove();
            return after;
        }, css);
        expect(text).toBe(css);
    });
});

describe("animated", () => {
    it("grades an animation that has already played, as it has in the preview by the time of a check", async () => {
        const graded = await page.evaluate(async () => {
            const frame = document.createElement("iframe");
            frame.setAttribute("sandbox", "allow-same-origin");
            document.body.append(frame);
            await new Promise<void>(resolve => {
                frame.addEventListener("load", () => resolve(), { once: true });
                frame.srcdoc = `<style>@keyframes in{from{opacity:0}} .toast{animation:in 50ms}</style><div class="toast"></div>`;
            });
            await new Promise(resolve => setTimeout(resolve, 300));
            const { runChecks } = (
                window as unknown as {
                    FrontendHarness: { runChecks: (el: HTMLIFrameElement, checks: unknown[]) => { ok: boolean }[] };
                }
            ).FrontendHarness;
            const check = { kind: "animated", sel: ".toast", progress: 0, values: { opacity: "0" } };
            const results = runChecks(frame, [check]);
            const style = frame.contentDocument!.querySelector(".toast")!.getAttribute("style");
            frame.remove();
            return { ok: results[0]!.ok, style };
        });
        expect(graded.ok).toBe(true);
        expect(graded.style ?? "").toBe("");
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
        expect(await passes('<p class="a b"></p>', "", { kind: "class", sel: "p", anyOf: ["c", "b"] })).toBe(true);
        expect(await passes('<p class="a b"></p>', "", { kind: "class", sel: "p", anyOf: ["c", "d"] })).toBe(false);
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
    it("emulates a state behind another variant (`md:hover:`, `focus:hover:`)", async () => {
        const html = '<button class="btn bg-pink-200 md:hover:bg-black focus:hover:text-white">x</button>';
        expect(
            await passes(
                html,
                "",
                {
                    kind: "state",
                    state: "hover",
                    sel: ".btn",
                    prop: "background-color",
                    is: "#000",
                    at: { width: 900 },
                },
                "tailwind",
            ),
        ).toBe(true);
        expect(
            await passes(html, "", { kind: "style", sel: ".btn", prop: "background-color", not: "#000" }, "tailwind"),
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
