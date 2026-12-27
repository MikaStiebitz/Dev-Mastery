import type { Guide } from "@mastery/app/guide";

export const tailwindTypographyGuide: Guide = {
    slug: "tailwind-font-size-weight",
    title: "Tailwind font size, font weight and line height",
    description:
        "Tailwind type utilities explained: text-sm to text-9xl, font-bold and font-semibold, leading, tracking, uppercase, and why text- means size and color.",
    levelId: "tw-typography",
    intro: [
        "Tailwind sets type with small utility classes: `text-xl` for the size, `font-bold` for the weight, `leading-relaxed` for the line height, `tracking-wide` for letter spacing and `uppercase` for the case. You combine them in the markup instead of writing a stylesheet rule per heading.",
        "This guide gives the values behind the names, explains the one trap with `text-*` (it means both size and colour), and shows a small set of combinations that cover most pages.",
    ],
    sections: [
        {
            id: "font-size",
            heading: "Font size: text-sm to text-9xl",
            blocks: [
                {
                    kind: "p",
                    text: "A `text-*` size class sets the font size **and a matching line height** together. The common steps at the default root size of 16px:",
                },
                {
                    kind: "list",
                    items: [
                        "`text-xs` 12px, `text-sm` 14px, `text-base` 16px, `text-lg` 18px",
                        "`text-xl` 20px, `text-2xl` 24px, `text-3xl` 30px (line height 36px), `text-4xl` 36px",
                        "`text-5xl` 48px up to `text-9xl` 128px for hero text",
                    ],
                },
                {
                    kind: "p",
                    text: "To set a size and a different line height in one class, add a slash: `text-sm/6` is 14px text on a 24px line. For a one-off size use an arbitrary value such as `text-[17px]`.",
                },
            ],
        },
        {
            id: "font-weight",
            heading: "Font weight: font-normal to font-black",
            blocks: [
                {
                    kind: "p",
                    text: "The weight classes map to the numeric `font-weight` values: `font-thin` 100, `font-extralight` 200, `font-light` 300, `font-normal` 400, `font-medium` 500, `font-semibold` 600, `font-bold` 700, `font-extrabold` 800 and `font-black` 900. A font only shows the weights it actually contains, so `font-semibold` may look the same as `font-bold` when the font file has no 600.",
                },
                {
                    kind: "code",
                    lang: "html",
                    code: `<h1 class="text-3xl font-bold">Release notes</h1>
<p class="text-base font-normal">Regular body text.</p>
<p class="text-sm font-medium">A slightly stronger label.</p>`,
                },
                {
                    kind: "p",
                    text: "`font-sans`, `font-serif` and `font-mono` pick the font family from your theme. Italic is `italic`, and `not-italic` turns it off again.",
                },
            ],
        },
        {
            id: "spacing",
            heading: "Line height and letter spacing",
            blocks: [
                {
                    kind: "p",
                    text: "`leading-*` sets the line height. The named steps are `leading-none` (1), `leading-tight` (1.25), `leading-snug` (1.375), `leading-normal` (1.5), `leading-relaxed` (1.625) and `leading-loose` (2). A number such as `leading-6` is a fixed 24px. Long paragraphs read best at 1.5 to 1.75, headings at 1.1 to 1.3.",
                },
                {
                    kind: "p",
                    text: "`tracking-*` sets the letter spacing: `tracking-tighter` (-0.05em), `tracking-tight`, `tracking-normal`, `tracking-wide`, `tracking-wider` and `tracking-widest` (0.1em). Small uppercase labels look better with wide tracking, big headlines with a little tight tracking.",
                },
                {
                    kind: "code",
                    lang: "html",
                    code: `<p class="text-xs font-semibold tracking-widest text-slate-500 uppercase">Meta</p>
<h2 class="text-4xl leading-tight font-bold tracking-tight">Big headline</h2>`,
                },
            ],
        },
        {
            id: "color-and-case",
            heading: "text-* is size and color",
            blocks: [
                {
                    kind: "p",
                    text: "The prefix `text-` is shared by sizes (`text-xl`), colours (`text-slate-500`) and alignment (`text-center`). Tailwind tells them apart by the value after the prefix, so you can write all three on one element without a conflict.",
                },
                {
                    kind: "code",
                    lang: "html",
                    code: `<p class="text-center text-lg text-slate-600">Centered, 18px, grey</p>`,
                },
                {
                    kind: "tip",
                    text: "For case and wrapping: `uppercase`, `lowercase` and `capitalize` change the case, `truncate` cuts a single line with an ellipsis, `line-clamp-3` cuts after three lines, and `text-balance` evens out the line lengths of a headline.",
                },
            ],
        },
        {
            id: "setup",
            heading: "A small type system that covers most pages",
            blocks: [
                {
                    kind: "p",
                    text: "Instead of choosing a new combination every time, define a few and reuse them. A set that works for many sites: page title `text-4xl font-bold tracking-tight`, section title `text-2xl font-semibold`, body `text-base leading-relaxed`, small print `text-sm text-slate-500`, label `text-xs font-semibold tracking-widest uppercase`. When you repeat a combination more than a few times, turn it into a component or a class with `@apply`.",
                },
            ],
        },
    ],
    faq: [
        {
            q: "How do I make text bold in Tailwind?",
            a: "Add `font-bold` for weight 700, or `font-semibold` for 600. `font-medium` (500) is a lighter emphasis.",
        },
        {
            q: "What size is text-sm in Tailwind?",
            a: "`text-sm` is 0.875rem, which is 14px at the default root size, with a 1.25rem (20px) line height.",
        },
        {
            q: "How do I change line height in Tailwind?",
            a: "Use a `leading-*` class such as `leading-relaxed` (1.625) or a fixed value such as `leading-6`, or combine size and line height with `text-sm/6`.",
        },
        {
            q: "How do I make text uppercase?",
            a: "Add the `uppercase` class. It sets `text-transform: uppercase`, so the text in your HTML stays as written.",
        },
    ],
    related: ["tailwind-border-radius-and-borders", "tailwind-width-height-size", "css-units-px-rem-em"],
    updated: "2026-12-27",
};
