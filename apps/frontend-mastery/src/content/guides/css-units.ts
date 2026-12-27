import type { Guide } from "@mastery/app/guide";

export const cssUnitsGuide: Guide = {
    slug: "css-units-px-rem-em",
    title: "CSS units: px vs rem vs em, and when to use %, vw and dvh",
    description:
        "CSS units explained: what px, rem, em, %, vw and dvh are measured against, why rem suits text and spacing, how em compounds, and when to use which.",
    levelId: "css-units",
    intro: [
        "Every CSS length ends up as pixels on the screen. The unit decides **what the number is measured against**: `px` against nothing (a fixed size), `rem` against the font size of the page, `em` against the font size of the element itself, `%` against the parent, and `vw` and `vh` against the window.",
        "Picking the right unit is mostly about one question: should this size follow the user's font setting, the parent, the window, or stay fixed? The answers below give you a default for each situation.",
    ],
    sections: [
        {
            id: "absolute",
            heading: "px: fixed pixels",
            blocks: [
                {
                    kind: "p",
                    text: "`1px` is one CSS pixel, which on a high-density screen is several device pixels. It never changes with font settings or the parent. That is what you want for hairline borders, shadows and details that must not scale, and what you do **not** want for text, where it ignores the size the visitor chose in their browser.",
                },
                {
                    kind: "tip",
                    text: 'In HTML attributes the unit is implied: `<img width="300">` means 300px, and writing `width="300px"` is invalid. In CSS the unit is always required, except for `0`.',
                },
            ],
        },
        {
            id: "rem",
            heading: "rem: relative to the root font size",
            blocks: [
                {
                    kind: "p",
                    text: '`rem` means "root em": a multiple of the font size on the `<html>` element, which is 16px by default. So `1rem` is 16px, `2rem` is 32px and `0.5rem` is 8px. If a visitor raises their browser\'s default font size, every `rem` value grows with it. That is why `rem` is the best default for font sizes, padding, margins and widths of text columns.',
                },
                {
                    kind: "code",
                    lang: "css",
                    code: `body { font-size: 1rem; }        /* 16px, or whatever the user chose */
h1   { font-size: 2rem; }        /* 32px */
.card { padding: 1.5rem; }       /* 24px */`,
                },
                {
                    kind: "p",
                    text: "Avoid setting `html { font-size: 62.5% }` to make the maths easy (10px per rem). It works, but it changes the meaning of every `rem` in your code and in your libraries. Keep the default and learn that `0.25rem` is 4px.",
                },
            ],
        },
        {
            id: "em",
            heading: "em: relative to the element",
            blocks: [
                {
                    kind: "p",
                    text: "`em` is a multiple of the element's **own** font size, except in `font-size` itself, where it refers to the parent's. At a font size of 20px, `1.5em` of padding is 30px. That makes `em` ideal for spacing that should scale with the text of the same component, such as the padding of a button.",
                },
                {
                    kind: "code",
                    lang: "css",
                    code: `.button {
  font-size: 1rem;
  padding: 0.5em 1em; /* grows if you make the button's text larger */
}`,
                },
                {
                    kind: "tip",
                    text: "`em` **compounds** when nested. A list inside a list with `font-size: 1.2em` on each level gets 1.2, then 1.44, then 1.73 times the base size. If sizes drift as elements nest, switch the font sizes to `rem`.",
                },
            ],
        },
        {
            id: "percent-viewport",
            heading: "%, vw, vh and dvh",
            blocks: [
                {
                    kind: "list",
                    items: [
                        "**%** is a share of the parent. For `width` it is the parent's content width; for `height` it only works when the parent has a definite height.",
                        "**vw** is 1% of the viewport width: `50vw` is half the window. **vh** is 1% of the viewport height.",
                        "**dvh** is 1% of the *dynamic* viewport height. On phones, `100vh` includes the area behind the browser's address bar, so `100dvh` is the reliable way to fill exactly the visible screen.",
                        "**ch** is the width of the digit 0 in the current font. `max-width: 65ch` limits a text column to about 65 characters, which is comfortable to read.",
                    ],
                },
            ],
        },
        {
            id: "choosing",
            heading: "A default for every situation",
            blocks: [
                {
                    kind: "list",
                    items: [
                        "Font sizes, spacing, text column widths: **rem**",
                        "Padding that should follow the text of one component: **em**",
                        "Borders, shadows, hairlines: **px**",
                        "Widths that follow the layout: **%**, or `fr` units in a grid",
                        "Full-screen sections: **dvh** with a `vh` fallback for old browsers",
                        "Fluid sizes between a minimum and maximum: `clamp(1rem, 2.5vw, 2rem)`",
                    ],
                },
                {
                    kind: "code",
                    lang: "css",
                    code: `h1 {
  /* never smaller than 1.75rem, never larger than 3rem, grows with the window in between */
  font-size: clamp(1.75rem, 4vw, 3rem);
}`,
                },
            ],
        },
    ],
    faq: [
        {
            q: "What is the difference between px, em and rem?",
            a: "`px` is a fixed pixel size. `rem` is a multiple of the root font size (16px by default), and `em` is a multiple of the current element's font size. Use `rem` for most text and spacing so it follows the visitor's font settings.",
        },
        {
            q: "How many pixels is 1rem?",
            a: "16px by default. It equals whatever font size is set on the `html` element, so it changes if the visitor changed their browser's default size.",
        },
        {
            q: "Should I use px or rem for font size?",
            a: "Use `rem`. Pixel font sizes ignore the size a visitor chose in their browser settings, which is an accessibility problem for people who need larger text.",
        },
        {
            q: "What is 100dvh?",
            a: "It is the full height of the visible viewport. Unlike `100vh`, it shrinks and grows when a mobile browser shows or hides its address bar, so a full-height section is never cut off.",
        },
    ],
    related: ["media-queries-responsive-breakpoints", "tailwind-font-size-weight", "tailwind-width-height-size"],
    updated: "2026-12-27",
};
