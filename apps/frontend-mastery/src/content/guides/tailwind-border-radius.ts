import type { Guide } from "@mastery/app/guide";

export const tailwindBorderRadiusGuide: Guide = {
    slug: "tailwind-border-radius-and-borders",
    title: "Tailwind CSS border radius, borders and rounded corners",
    description:
        "Every Tailwind rounded and border class: rounded-md, rounded-full, border widths and colors, single corners, circles, pills, rings, dividers and v4 changes.",
    levelId: "tw-borders",
    intro: [
        "In Tailwind CSS you round corners with the `rounded-*` classes and draw borders with `border-*`. `rounded-lg` gives an 8px radius, `rounded-full` turns a square into a circle, and `border-2 border-slate-300` draws a 2px grey outline.",
        "This guide lists the whole scale, shows how to round only some corners, how to make circles and pills, and covers the changes Tailwind v4 made to the defaults so that old snippets do not surprise you.",
    ],
    sections: [
        {
            id: "radius-scale",
            heading: "The border radius scale",
            blocks: [
                {
                    kind: "p",
                    text: "The `rounded-*` utilities map to `border-radius`. In Tailwind v4 the scale is:",
                },
                {
                    kind: "list",
                    items: [
                        "`rounded-none`: 0",
                        "`rounded-xs`: 2px, `rounded-sm`: 4px, `rounded-md`: 6px",
                        "`rounded-lg`: 8px, `rounded-xl`: 12px, `rounded-2xl`: 16px, `rounded-3xl`: 24px, `rounded-4xl`: 32px",
                        "`rounded-full`: fully round (a very large radius, so it also makes pills)",
                    ],
                },
                {
                    kind: "code",
                    lang: "html",
                    code: `<div class="rounded-xl border border-slate-200 bg-white p-4">
  A card with 12px corners and a 1px border
</div>`,
                },
                {
                    kind: "tip",
                    text: "Tailwind v4 renamed the small steps. What v3 called `rounded-sm` (2px) is now `rounded-xs`, and v3's plain `rounded` (4px) is now `rounded-sm`. If you copy a snippet from an older tutorial and the corners look different, check which version the snippet was written for.",
                },
            ],
        },
        {
            id: "per-corner",
            heading: "Rounding only some corners",
            blocks: [
                {
                    kind: "p",
                    text: "Add a side or corner after `rounded`. Sides round two corners at once: `rounded-t-lg` (top), `rounded-r-lg`, `rounded-b-lg`, `rounded-l-lg`. Single corners use two letters: `rounded-tl-xl` (top left), `rounded-tr-xl`, `rounded-br-xl`, `rounded-bl-xl`. For right-to-left languages there are logical versions such as `rounded-s-lg` (start) and `rounded-e-lg` (end).",
                },
                {
                    kind: "code",
                    lang: "html",
                    code: `<img class="rounded-t-2xl" src="cover.jpg" alt="">
<span class="rounded-r-full bg-indigo-600 px-3 py-1 text-white">Tag</span>`,
                    caption: "A card image that is rounded only at the top, and a label with a round right end.",
                },
            ],
        },
        {
            id: "circles-pills",
            heading: "Circles and pills",
            blocks: [
                {
                    kind: "p",
                    text: 'A **circle** is a square with `rounded-full`. Use `size-12` (v3.4 and later) to set width and height in one class: `<img class="size-12 rounded-full" ...>`. A **pill** is the same class on a rectangle: `rounded-full px-4 py-1` makes a button or badge with fully round ends.',
                },
                {
                    kind: "p",
                    text: "For a value that is not on the scale, use an arbitrary value: `rounded-[10px]`, or point at a CSS variable with `rounded-(--card-radius)` in v4. Prefer extending the theme if you use the same value in many places.",
                },
            ],
        },
        {
            id: "borders",
            heading: "Border width, color and style",
            blocks: [
                {
                    kind: "p",
                    text: "`border` is a 1px solid border on all four sides. `border-2`, `border-4` and `border-8` set 2, 4 and 8 pixels, and `border-0` removes it. To border one side, add its letter: `border-t`, `border-r`, `border-b`, `border-l`, or `border-x` and `border-y` for two sides at once. The style classes are `border-solid`, `border-dashed` and `border-dotted`.",
                },
                {
                    kind: "code",
                    lang: "html",
                    code: `<div class="border-2 border-dashed border-slate-300 p-6">Drop files here</div>
<h2 class="border-b-4 border-indigo-500 pb-2">Section title</h2>`,
                },
                {
                    kind: "tip",
                    text: "In Tailwind v4 the default border colour is `currentColor`, the text colour. In v3 it was light grey. If a bare `border` class suddenly looks black, add a colour such as `border-slate-200`, or restore the old default in your CSS.",
                },
            ],
        },
        {
            id: "rings-dividers",
            heading: "Rings and dividers",
            blocks: [
                {
                    kind: "p",
                    text: "A **ring** looks like a border but is drawn with a box shadow, so it takes no layout space. It is the standard way to style focus states: `focus:ring-2 focus:ring-indigo-500`. In v4, a bare `ring` is 1px (it was 3px in v3), so write `ring-2` for 2px.",
                },
                {
                    kind: "p",
                    text: "A **divider** is a line between children rather than around them. Put `divide-y divide-slate-200` on a list and every item except the first gets a top border. `divide-x` does the same for rows.",
                },
                {
                    kind: "code",
                    lang: "html",
                    code: `<ul class="divide-y divide-slate-200 rounded-lg border border-slate-200">
  <li class="px-4 py-2">Apples</li>
  <li class="px-4 py-2">Pears</li>
  <li class="px-4 py-2">Plums</li>
</ul>`,
                },
            ],
        },
    ],
    faq: [
        {
            q: "How do I make a circle in Tailwind?",
            a: "Give a square element `rounded-full`, for example `size-12 rounded-full`. On a rectangle the same class makes a pill shape.",
        },
        {
            q: "What is the difference between rounded-md and rounded-lg?",
            a: "`rounded-md` is a 6px radius and `rounded-lg` is 8px in Tailwind v4. The scale goes up in steps from `rounded-xs` (2px) to `rounded-4xl` (32px) and `rounded-full`.",
        },
        {
            q: "How do I round only the top corners?",
            a: "Use `rounded-t-lg` (or another size) for both top corners, or `rounded-tl-lg` and `rounded-tr-lg` for each corner separately.",
        },
        {
            q: "Why does my border not show up?",
            a: "A border needs a width. Colour and style classes alone draw nothing, so add `border` (or `border-2`) as well. If the border is black or invisible, set its colour explicitly.",
        },
    ],
    related: ["tailwind-width-height-size", "tailwind-font-size-weight", "tailwind-flexbox-utilities"],
    updated: "2026-12-27",
};
