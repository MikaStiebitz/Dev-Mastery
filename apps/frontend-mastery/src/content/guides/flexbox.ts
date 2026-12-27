import type { Guide } from "@mastery/app/guide";

export const flexboxAlignmentGuide: Guide = {
    slug: "css-flexbox-alignment",
    title: "CSS flexbox alignment: justify-content, align-items and gap",
    description:
        "Flexbox alignment explained: main and cross axis, every justify-content and align-items value, space-between vs space-evenly, gap, and how to center anything.",
    levelId: "flex-align",
    intro: [
        "Flexbox alignment comes down to one idea: a flex container has a **main axis** and a **cross axis**. `justify-content` distributes items along the main axis, `align-items` aligns them on the cross axis, and `gap` puts space between them. Once you know which axis is which, you can predict what any combination does.",
        "In the default `flex-direction: row`, the main axis is horizontal and the cross axis is vertical. With `flex-direction: column` they swap, and so does the meaning of every property below.",
    ],
    sections: [
        {
            id: "axes",
            heading: "Main axis and cross axis",
            blocks: [
                {
                    kind: "p",
                    text: "Put `display: flex` on the parent and its children become flex items laid out along the main axis. Everything that starts with `justify-` works on the main axis. Everything that starts with `align-` works on the cross axis.",
                },
                {
                    kind: "code",
                    lang: "css",
                    code: `.bar {
  display: flex;
  justify-content: space-between; /* main axis: horizontal in a row */
  align-items: center;            /* cross axis: vertical in a row */
  gap: 16px;
}`,
                    caption:
                        "A typical navigation bar: logo on the left, links on the right, everything vertically centred.",
                },
            ],
        },
        {
            id: "justify-content",
            heading: "justify-content: spreading items along the row",
            blocks: [
                {
                    kind: "p",
                    text: "`justify-content` decides what happens to the free space left over after the items are placed. The values you will use most:",
                },
                {
                    kind: "code",
                    lang: "text",
                    code: `flex-start      |A B C        |   (default)
center          |    A B C    |
flex-end        |        A B C|
space-between   |A     B     C|
space-around    | A    B    C |
space-evenly    |  A   B   C  |`,
                    caption:
                        "Where three items end up in a row. Space-around gives half-size gaps at the edges; space-evenly makes every gap equal.",
                },
                {
                    kind: "tip",
                    text: "If `justify-content` seems to do nothing, the container probably has no free space. A row that is only as wide as its items cannot distribute anything. Give it a width, or let it fill its parent.",
                },
            ],
        },
        {
            id: "align-items",
            heading: "align-items: aligning on the cross axis",
            blocks: [
                {
                    kind: "p",
                    text: "`align-items` positions every item inside the container's height (in a row). The default is `stretch`, which makes items as tall as the tallest one, but only items that have no fixed height. The other values are `flex-start`, `center`, `flex-end` and `baseline`, which lines up the first line of text in each item.",
                },
                {
                    kind: "code",
                    lang: "css",
                    code: `.toolbar {
  display: flex;
  align-items: center;
}

/* One item breaks the rule of its container */
.toolbar .help {
  align-self: flex-end;
}`,
                    caption: "`align-self` overrides `align-items` for a single item.",
                },
                {
                    kind: "p",
                    text: "`align-content` is a different property that only matters when items wrap onto several lines (`flex-wrap: wrap`). It distributes the lines themselves, the way `justify-content` distributes items. With a single line it has no effect.",
                },
            ],
        },
        {
            id: "gap",
            heading: "gap: spacing without margins",
            blocks: [
                {
                    kind: "p",
                    text: "`gap` adds space **between** items and never at the outer edges. That removes the old problem of a margin on the last item. `gap: 16px` sets both directions, `column-gap` and `row-gap` set them separately. Every modern browser supports `gap` in flexbox.",
                },
                {
                    kind: "code",
                    lang: "css",
                    code: `.tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 12px; /* 8px between rows, 12px between columns */
}`,
                },
            ],
        },
        {
            id: "center",
            heading: "How to center anything",
            blocks: [
                {
                    kind: "p",
                    text: "Centering in both directions is three lines, and it works for text, images and whole cards:",
                },
                {
                    kind: "code",
                    lang: "css",
                    code: `.hero {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
}`,
                    caption: "The hero content sits in the middle of the viewport, horizontally and vertically.",
                },
                {
                    kind: "p",
                    text: "To center a single item, you can also give it `margin: auto` inside a flex container. Auto margins absorb all the free space on their side, which pushes the item to the middle. A common trick is `margin-left: auto` on one item to push it, and everything after it, to the far end of the row.",
                },
            ],
        },
        {
            id: "mistakes",
            heading: "Why alignment sometimes does nothing",
            blocks: [
                {
                    kind: "list",
                    items: [
                        "The properties are on the **children** instead of the parent. `justify-content` and `align-items` belong on the flex container.",
                        "You used `justify-items` or `justify-self`. They are ignored in flexbox; use `justify-content` and auto margins.",
                        "You switched to `flex-direction: column` and expected the old behaviour. The axes swapped, so `justify-content` is now vertical.",
                        "The container is exactly as big as its content, so there is no free space to distribute.",
                    ],
                },
            ],
        },
    ],
    faq: [
        {
            q: "What is the difference between justify-content and align-items?",
            a: "`justify-content` works along the main axis (horizontal in a row) and spreads items out. `align-items` works on the cross axis (vertical in a row) and aligns each item within the container.",
        },
        {
            q: "What is the difference between space-between, space-around and space-evenly?",
            a: "`space-between` puts the first and last items at the edges, `space-around` gives each item equal space on both sides (so edge gaps are half the size), and `space-evenly` makes every gap, including the edges, the same.",
        },
        {
            q: "How do I vertically center with flexbox?",
            a: "Set `display: flex` and `align-items: center` on the parent, and give the parent a height, for example `min-height: 100vh`. Without a height the parent is only as tall as the content and there is nothing to center in.",
        },
        {
            q: "Is flex gap supported in all browsers?",
            a: "Yes. `gap` works in flexbox in all current versions of Chrome, Firefox, Safari and Edge.",
        },
    ],
    related: ["css-grid-template-areas", "tailwind-flexbox-utilities", "media-queries-responsive-breakpoints"],
    updated: "2026-12-27",
};
