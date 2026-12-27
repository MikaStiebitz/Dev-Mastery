import type { Guide } from "@mastery/app/guide";

export const tailwindSpacingGuide: Guide = {
    slug: "tailwind-padding-margin-spacing",
    title: "Tailwind padding, margin and gap: p-, m-, px-, space- and the spacing scale",
    description:
        "How Tailwind padding and margin work: the spacing scale, p-4 vs px-4 and pt-2, mx-auto, negative margins, gap and space-y, plus arbitrary values like p-[17px].",
    levelId: "tw-padding",
    intro: [
        "**Tailwind padding and margin classes take a number from the spacing scale, and one step is 0.25rem.** So `p-4` is 1rem (16px) of padding on all sides and `m-2` is 0.5rem (8px) of margin. Multiply the number by 4 to get pixels at the default font size.",
        "The letters after `p` and `m` choose the side. This guide shows the whole set, then the questions that come up next: centering with `mx-auto`, negative margins, and when to use `gap` or `space-y` instead of margin.",
    ],
    sections: [
        {
            id: "scale",
            heading: "Padding and the spacing scale",
            blocks: [
                {
                    kind: "p",
                    text: "Padding is the space inside a box, between its border and its content. `p-4` pads all four sides. The same scale is used for margin, gap, width and height, so learning it once pays off everywhere.",
                },
                {
                    kind: "list",
                    items: [
                        "`p-1` = 4px, `p-2` = 8px, `p-4` = 16px, `p-6` = 24px, `p-8` = 32px",
                        "`p-0` removes padding, `p-px` is exactly 1px",
                        "`p-0.5` and `p-1.5` are half steps (2px and 6px)",
                    ],
                },
                {
                    kind: "code",
                    lang: "html",
                    code: `<button class="rounded-lg bg-indigo-600 px-4 py-2 text-white">Save</button>`,
                },
            ],
        },
        {
            id: "sides",
            heading: "Choosing the side",
            blocks: [
                {
                    kind: "p",
                    text: "Add one letter to pick the side. The same letters work for margin with `m`.",
                },
                {
                    kind: "list",
                    items: [
                        "`px-4`: left and right (horizontal), `py-2`: top and bottom (vertical)",
                        "`pt-`, `pr-`, `pb-`, `pl-`: top, right, bottom, left",
                        "`ps-` and `pe-`: start and end, which flip in right-to-left languages",
                    ],
                },
                {
                    kind: "p",
                    text: "A side class overrides the all-sides class, whatever the order in `class`, so `p-4 pt-8` gives 32px on top and 16px on the other sides.",
                },
            ],
        },
        {
            id: "margin",
            heading: "Margin, auto and negative values",
            blocks: [
                {
                    kind: "p",
                    text: "Margin is the space outside a box. `mx-auto` sets the left and right margin to `auto`, which centers a block that has a width, for example `mx-auto max-w-3xl`. For a negative margin, put a minus sign in front of the class: `-mt-2` pulls the box up by 8px, and `-mx-4` lets it stretch beyond its padded parent.",
                },
                {
                    kind: "code",
                    lang: "html",
                    code: `<main class="mx-auto max-w-3xl px-4">
  <img class="-mx-4 mb-6 w-[calc(100%+2rem)]" src="cover.jpg" alt="">
  <h1 class="mt-8 text-2xl font-bold">Title</h1>
</main>`,
                },
                {
                    kind: "tip",
                    text: "Vertical margins of neighbouring blocks collapse into the larger one, horizontal margins and flex or grid items do not. If `mb-4` and `mt-8` meet, you get 32px, not 48px.",
                },
            ],
        },
        {
            id: "gap",
            heading: "gap and space-y between children",
            blocks: [
                {
                    kind: "p",
                    text: "To space the children of a container, set the space on the parent. In a flex or grid container use `gap-4` (or `gap-x-4` and `gap-y-2`). It never adds space before the first or after the last item. In a normal block layout use `space-y-4`, which puts a top margin on every child except the first. `space-x-*` does the same sideways.",
                },
                {
                    kind: "code",
                    lang: "html",
                    code: `<div class="flex gap-4">
  <div class="p-4">A</div>
  <div class="p-4">B</div>
</div>

<ul class="space-y-2">
  <li>One</li>
  <li>Two</li>
</ul>`,
                },
            ],
        },
        {
            id: "arbitrary",
            heading: "Values outside the scale",
            blocks: [
                {
                    kind: "p",
                    text: "For an exact value use square brackets: `p-[17px]`, `mt-[2.5rem]`, `px-[5%]`. For a CSS variable use `p-(--card-padding)` in v4. If you need the same odd value often, add it to the theme instead, so the class name stays short.",
                },
            ],
        },
    ],
    faq: [
        {
            q: "How many pixels is p-4 in Tailwind?",
            a: "16px at the default root font size, because one step of the spacing scale is 0.25rem and `p-4` is 1rem.",
        },
        {
            q: "What is the difference between px-4 and p-4?",
            a: "`p-4` pads all four sides. `px-4` pads only the left and right, and `py-4` only the top and bottom.",
        },
        {
            q: "How do I center a div with Tailwind?",
            a: "Give it a width and add `mx-auto`, for example `mx-auto w-64`. To center its content instead, use `flex items-center justify-center` on the parent.",
        },
        {
            q: "Should I use margin or gap?",
            a: "Use `gap` on a flex or grid parent for space between items and margin for the space around a single box. Gap is easier to keep consistent.",
        },
        {
            q: "How do I remove padding or margin?",
            a: "Use `p-0` or `m-0`, or a side such as `pt-0`. To drop padding only on larger screens, `md:p-0`.",
        },
    ],
    related: ["tailwind-width-height-size", "tailwind-flexbox-utilities", "tailwind-responsive-design-breakpoints"],
    updated: "2026-12-27",
};
