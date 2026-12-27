import type { Guide } from "@mastery/app/guide";

export const cssShadowsGuide: Guide = {
    slug: "css-box-shadow-text-shadow",
    title: "CSS box-shadow and text-shadow: inner shadows, multiple shadows and drop-shadow",
    description:
        "CSS shadows explained: the box-shadow syntax, inset inner shadows, line and ring shadows with spread, layered soft shadows, text-shadow and filter drop-shadow.",
    levelId: "css-shadows",
    intro: [
        "**`box-shadow` takes an x offset, a y offset, a blur radius, a spread radius and a color: `box-shadow: 0 4px 12px 0 rgba(0, 0, 0, 0.2)`.** Add the keyword `inset` in front and the shadow is drawn inside the box instead. Text has its own property, `text-shadow`, with the same values except spread and `inset`.",
        "This guide goes from the syntax to the tricks people search for: an inner shadow, a line shadow under an element, a glowing ring, a realistic soft shadow built from several layers, and a shadow that follows the shape of a transparent image.",
    ],
    sections: [
        {
            id: "syntax",
            heading: "The box-shadow syntax",
            blocks: [
                {
                    kind: "list",
                    items: [
                        "x offset: positive moves the shadow right, negative left",
                        "y offset: positive moves it down, negative up",
                        "blur radius: `0` is a hard edge, bigger is softer",
                        "spread radius (optional): grows or shrinks the shadow before the blur",
                        "color: usually a transparent black such as `rgba(0, 0, 0, 0.2)`",
                    ],
                },
                {
                    kind: "code",
                    lang: "css",
                    code: `.card {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}`,
                },
                {
                    kind: "p",
                    text: "A shadow does not take up space and does not change the layout, and it is drawn outside the border box by default. It also follows `border-radius`.",
                },
            ],
        },
        {
            id: "inset",
            heading: "Inner shadows with inset",
            blocks: [
                {
                    kind: "p",
                    text: "`inset` moves the shadow inside the box, which makes a field look pressed in. An inner shadow from the top edge only:",
                },
                {
                    kind: "code",
                    lang: "css",
                    code: `.input {
  box-shadow: inset 0 2px 6px rgba(0, 0, 0, 0.3);
}

/* a lit edge at the top and a dark one below, like a button */
.button {
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.4),
    0 2px 4px rgba(0, 0, 0, 0.3);
}`,
                },
            ],
        },
        {
            id: "line",
            heading: "Line shadows and rings",
            blocks: [
                {
                    kind: "p",
                    text: "A blur of `0` gives a crisp line. With only a y offset it becomes a line under the element, like a border that does not shift the layout. With only spread it becomes a ring around the element, which is the usual way to draw a focus outline.",
                },
                {
                    kind: "code",
                    lang: "css",
                    code: `/* line under the element */
.tab { box-shadow: 0 2px 0 #4f46e5; }

/* ring on all sides */
.input:focus-visible { box-shadow: 0 0 0 3px rgba(79, 70, 229, 0.5); }

/* hard offset shadow, the "brutalist" look */
.card { box-shadow: 6px 6px 0 #000; }`,
                },
            ],
        },
        {
            id: "layers",
            heading: "Several layers for a realistic shadow",
            blocks: [
                {
                    kind: "p",
                    text: "Separate shadows with commas. The first one is on top. Real shadows have a tight dark part and a wide light part, and two or three layers look more natural than one big blur.",
                },
                {
                    kind: "code",
                    lang: "css",
                    code: `.card {
  box-shadow:
    0 1px 2px rgba(0, 0, 0, 0.12),
    0 4px 8px rgba(0, 0, 0, 0.1),
    0 16px 32px rgba(0, 0, 0, 0.08);
}`,
                },
            ],
        },
        {
            id: "text",
            heading: "text-shadow and drop-shadow",
            blocks: [
                {
                    kind: "p",
                    text: "`text-shadow: 1px 1px 2px #000` takes x, y, blur and color. There is no spread and no `inset`. Several comma-separated shadows give an outline or glow effect. Keep the contrast readable: a shadow is not a replacement for enough contrast between text and background.",
                },
                {
                    kind: "p",
                    text: "`box-shadow` always draws a rectangle. For a PNG or SVG with transparent areas, use `filter: drop-shadow(0 4px 6px rgba(0, 0, 0, 0.3))`, which follows the visible pixels. It has no spread and no `inset`.",
                },
                {
                    kind: "code",
                    lang: "css",
                    code: `h1 { text-shadow: 0 2px 4px rgba(0, 0, 0, 0.4); }
.logo { filter: drop-shadow(0 4px 6px rgba(0, 0, 0, 0.3)); }`,
                },
            ],
        },
    ],
    faq: [
        {
            q: "How do I add an inner shadow in CSS?",
            a: "Put `inset` at the start of the shadow: `box-shadow: inset 0 2px 6px rgba(0, 0, 0, 0.3);`.",
        },
        {
            q: "How do I add more than one shadow?",
            a: "Separate them with commas in one `box-shadow` declaration. The first shadow is drawn on top of the later ones.",
        },
        {
            q: "How do I make a shadow only on one side?",
            a: "Use a negative spread that cancels the blur, for example `box-shadow: 0 8px 6px -6px #000` for a shadow on the bottom edge.",
        },
        {
            q: "What is the difference between box-shadow and drop-shadow?",
            a: "`box-shadow` follows the element's box and its rounded corners. `filter: drop-shadow()` follows the visible pixels of the rendered result, so it fits a transparent image.",
        },
        {
            q: "Why is my box-shadow cut off?",
            a: "A parent with `overflow: hidden` clips it. Add padding to the parent or move the shadow to the element that does not clip.",
        },
    ],
    related: ["tailwind-border-radius-and-borders", "css-fluid-layout-clamp", "css-flexbox-alignment"],
    updated: "2026-12-27",
};
