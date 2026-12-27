import type { Guide } from "@mastery/app/guide";

export const tailwindSizingGuide: Guide = {
    slug: "tailwind-width-height-size",
    title: "Tailwind width and height: w-, h-, size- and max-w classes",
    description:
        "How Tailwind sizing works: the scale behind w-16, fractions like w-1/2, w-full and h-screen, size-* for squares, max-w columns and min-h-dvh on phones.",
    levelId: "tw-sizing",
    intro: [
        "Tailwind sizes boxes with `w-*` for width, `h-*` for height and `size-*` for both at once. The number comes from the spacing scale, where one step is 0.25rem: `w-16` is 4rem, which is 64px at the default font size. Fractions such as `w-1/2` are percentages of the parent, and keywords such as `w-full` and `h-screen` mean 100% of the parent and of the viewport.",
        "Most sizing questions are about three things: which number gives which size, how percentages behave, and why `h-full` sometimes does nothing. This guide covers them in that order.",
    ],
    sections: [
        {
            id: "scale",
            heading: "The spacing scale",
            blocks: [
                {
                    kind: "p",
                    text: "Multiply the number by 4 to get pixels at the default 16px root size: `w-4` is 16px, `w-8` is 32px, `w-16` is 64px, `w-64` is 256px. The scale also has half steps such as `w-0.5` (2px) and `w-px` for exactly 1px. In Tailwind v4 any number works, so `w-17` is valid and equals 4.25rem.",
                },
                {
                    kind: "code",
                    lang: "html",
                    code: `<div class="h-24 w-64 rounded-lg bg-indigo-500"></div>
<!-- 96px tall, 256px wide -->`,
                },
                {
                    kind: "p",
                    text: "For a value outside the scale, use an arbitrary value in square brackets: `w-[300px]`, `h-[42vh]`, `w-[calc(100%-2rem)]`.",
                },
            ],
        },
        {
            id: "fractions",
            heading: "Fractions, full and fit",
            blocks: [
                {
                    kind: "p",
                    text: "Fractions are percentages of the parent's width: `w-1/2` is 50%, `w-1/3` is 33.33%, `w-2/3` is 66.67% and `w-full` is 100%. The other width keywords are useful too:",
                },
                {
                    kind: "list",
                    items: [
                        "`w-auto`: the browser's default, which depends on the element type",
                        "`w-fit`: as wide as the content, but never wider than the parent",
                        "`w-min` and `w-max`: the narrowest and the widest the content can be",
                        "`w-screen`: 100% of the viewport width, regardless of the parent",
                    ],
                },
                {
                    kind: "tip",
                    text: "`w-screen` ignores the page's scroll bar and often causes a horizontal scroll bar. Prefer `w-full` unless you really mean the viewport.",
                },
            ],
        },
        {
            id: "size",
            heading: "size-*: width and height together",
            blocks: [
                {
                    kind: "p",
                    text: "`size-12` sets both width and height to 3rem. It is the shortest way to write avatars, icon buttons and any square. Combine it with `rounded-full` for a circle.",
                },
                {
                    kind: "code",
                    lang: "html",
                    code: `<img class="size-12 rounded-full" src="avatar.jpg" alt="">
<button class="size-10 rounded-lg bg-slate-900 text-white">+</button>`,
                },
            ],
        },
        {
            id: "height",
            heading: "Height: why h-full does nothing",
            blocks: [
                {
                    kind: "p",
                    text: "A percentage height only works when the parent has a definite height. `h-full` inside a parent whose height comes from its content has nothing to measure against and behaves like `auto`. Give the parent a height (`h-64`, `h-screen`, or let a flex or grid layout set it) and `h-full` starts to work.",
                },
                {
                    kind: "p",
                    text: "For a full-page section use `min-h-screen`, which is `min-height: 100vh`. On phones `100vh` includes the area behind the browser's address bar, so the bottom of the page can be cut off. `min-h-dvh` uses the dynamic viewport height, which follows the visible area. Use `min-h-*` rather than `h-*` for page sections so that content taller than the screen can still grow.",
                },
            ],
        },
        {
            id: "max-width",
            heading: "max-w-*: readable columns",
            blocks: [
                {
                    kind: "p",
                    text: "`max-w-*` caps the width of a box that would otherwise fill its parent. `max-w-sm` is 24rem (384px), `max-w-md` 28rem, `max-w-lg` 32rem, up to `max-w-7xl` at 80rem. For text, `max-w-prose` limits a line to about 65 characters, which is easy to read. Add `mx-auto` to center the capped box.",
                },
                {
                    kind: "code",
                    lang: "html",
                    code: `<main class="mx-auto max-w-3xl px-4">
  <p class="max-w-prose">Long text stays at a comfortable line length.</p>
</main>`,
                },
            ],
        },
    ],
    faq: [
        {
            q: "How many pixels is w-16 in Tailwind?",
            a: "64px at the default root font size, because the spacing scale uses 0.25rem per step and `w-16` is 4rem.",
        },
        {
            q: "What is the difference between w-full and w-screen?",
            a: "`w-full` is 100% of the parent's width. `w-screen` is 100% of the viewport width, no matter how wide the parent is.",
        },
        {
            q: "How do I set width and height at the same time?",
            a: "Use `size-*`, for example `size-16` for a 64px square. It is available from Tailwind 3.4 on.",
        },
        {
            q: "Why is h-screen too tall on mobile?",
            a: "`h-screen` is `100vh`, which on phones includes the space behind the browser bars. `h-dvh` and `min-h-dvh` track the visible height instead.",
        },
    ],
    related: ["tailwind-border-radius-and-borders", "tailwind-flexbox-utilities", "css-units-px-rem-em"],
    updated: "2026-12-27",
};
