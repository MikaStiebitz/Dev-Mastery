import type { Guide } from "@mastery/app/guide";

export const tailwindFlexGuide: Guide = {
    slug: "tailwind-flexbox-utilities",
    title: "Tailwind flexbox: flex, grow, gap, justify and items",
    description:
        "Build rows and columns with Tailwind flex: flex-col, items and justify classes, gap, flex-1 and grow, shrink-0, wrapping, and a navbar example.",
    levelId: "tw-flex",
    intro: [
        "Add `flex` to a parent and its children sit in a row. From there, Tailwind's flexbox utilities are one-to-one names for the CSS properties: `flex-col` changes the direction, `justify-between` spreads items along the row, `items-center` centres them across it, `gap-4` spaces them and `grow` lets one item take the leftover space.",
        "This guide walks through those classes in the order you use them, with one complete navigation bar at the end that uses all of them.",
    ],
    sections: [
        {
            id: "container",
            heading: "The flex container: direction and wrapping",
            blocks: [
                {
                    kind: "p",
                    text: "`flex` makes the element a block-level flex container and `inline-flex` an inline one. The direction classes are `flex-row` (default), `flex-col`, `flex-row-reverse` and `flex-col-reverse`. Items stay on one line unless you add `flex-wrap`; `flex-nowrap` is the default.",
                },
                {
                    kind: "code",
                    lang: "html",
                    code: `<div class="flex flex-col gap-2 md:flex-row md:gap-4">
  <div>One</div>
  <div>Two</div>
  <div>Three</div>
</div>`,
                    caption: "A column on phones that becomes a row from 768px.",
                },
            ],
        },
        {
            id: "alignment",
            heading: "justify-* and items-*",
            blocks: [
                {
                    kind: "p",
                    text: "`justify-*` distributes items along the main axis: `justify-start`, `justify-center`, `justify-end`, `justify-between`, `justify-around` and `justify-evenly`. `items-*` aligns them on the cross axis: `items-start`, `items-center`, `items-end`, `items-stretch` and `items-baseline`. `self-*` overrides one item, for example `self-end`.",
                },
                {
                    kind: "tip",
                    text: "`justify-*` and `items-*` do nothing without `flex` (or `grid`) on the same element, and they belong on the **parent**, not on the children. When you switch to `flex-col`, `justify-*` becomes vertical and `items-*` becomes horizontal.",
                },
                {
                    kind: "p",
                    text: "To centre something in the middle of the screen: `flex min-h-dvh items-center justify-center`.",
                },
            ],
        },
        {
            id: "gap",
            heading: "gap-* instead of margins",
            blocks: [
                {
                    kind: "p",
                    text: "`gap-4` puts 1rem (16px) between all items and none at the outer edges. `gap-x-4` and `gap-y-2` set the two directions separately. Gap is nearly always better than margin on each child because you cannot forget the last item and the spacing lives in one place.",
                },
            ],
        },
        {
            id: "grow-shrink",
            heading: "flex-1, grow and shrink",
            blocks: [
                {
                    kind: "p",
                    text: "These classes control how items share the width of the row. `grow` lets an item take the free space, and `grow-0` stops it. `shrink` lets an item get narrower when the row is too full (the default), and `shrink-0` stops it, which keeps an icon or image from being squashed. `basis-*` sets the starting size, for example `basis-1/2`.",
                },
                {
                    kind: "list",
                    items: [
                        "`flex-1`: grow and shrink from a zero basis, so equal items share the row evenly",
                        "`flex-auto`: grow and shrink from the item's own size",
                        "`flex-initial`: shrink only, do not grow",
                        "`flex-none`: neither grow nor shrink",
                    ],
                },
                {
                    kind: "tip",
                    text: "Older tutorials use `flex-grow` and `flex-shrink`. Tailwind v4 removed those names; write `grow` and `shrink` instead.",
                },
            ],
        },
        {
            id: "navbar",
            heading: "Example: a navigation bar",
            blocks: [
                {
                    kind: "p",
                    text: "The logo sits on the left and the links on the right, both vertically centred. `justify-between` pushes the two groups apart, `items-center` aligns them, and the nested `flex gap-4` lays the links out in a row.",
                },
                {
                    kind: "code",
                    lang: "html",
                    code: `<header class="flex items-center justify-between bg-slate-900 px-4 py-3 text-white">
  <a href="/" class="text-lg font-bold">Logo</a>
  <nav class="flex gap-4 text-sm">
    <a href="/docs">Docs</a>
    <a href="/pricing">Pricing</a>
    <a href="/blog">Blog</a>
  </nav>
</header>`,
                },
            ],
        },
    ],
    faq: [
        {
            q: "What is the difference between flex-1 and grow in Tailwind?",
            a: "`flex-1` sets `flex: 1 1 0%`, so items start from zero width and share the row equally. `grow` only sets `flex-grow: 1` and keeps each item's own size as the starting point, so items with different content stay different.",
        },
        {
            q: "How do I center a div with Tailwind flex?",
            a: "Put `flex items-center justify-center` on the parent. The parent needs a height for vertical centering, for example `min-h-dvh` or `h-64`.",
        },
        {
            q: "How do I make flex items wrap?",
            a: "Add `flex-wrap` to the container. Combine it with `gap-*` to space the rows and columns that result.",
        },
        {
            q: "Why do my items overflow instead of shrinking?",
            a: "Items shrink down to their minimum content width. Long words or images can stop that. Add `min-w-0` to the item, or `truncate` to a text item, so that it is allowed to get narrower.",
        },
    ],
    related: ["css-flexbox-alignment", "tailwind-width-height-size", "media-queries-responsive-breakpoints"],
    updated: "2026-12-27",
};
