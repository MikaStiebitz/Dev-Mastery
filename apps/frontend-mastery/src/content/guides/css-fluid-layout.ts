import type { Guide } from "@mastery/app/guide";

export const cssFluidLayoutGuide: Guide = {
    slug: "css-fluid-layout-clamp",
    title: "CSS fluid layout: clamp(), flexible widths and fluid type without breakpoints",
    description:
        "Build a fluid responsive layout in CSS: max-width, clamp() for fluid font sizes and spacing, and auto-fit grids that need no media queries.",
    levelId: "responsive-fluid",
    intro: [
        "**A fluid layout changes smoothly with the width of the screen instead of jumping at fixed breakpoints.** You get it by sizing things in relative units, capping them with `max-width`, and using `clamp()` so that a value can grow between a minimum and a maximum.",
        "Fluid and responsive are not opposites. Most good pages are fluid in between and use one or two media queries for the big structural changes. This guide covers the four building blocks: flexible boxes, fluid type and spacing, grids that fit themselves, and images.",
    ],
    sections: [
        {
            id: "boxes",
            heading: "Flexible boxes: width, max-width and min()",
            blocks: [
                {
                    kind: "p",
                    text: "A box with a fixed width of `960px` overflows a phone. A box with `width: 100%` stretches forever on a big monitor. Combine both ideas: let it fill the parent, but stop at a comfortable size.",
                },
                {
                    kind: "code",
                    lang: "css",
                    code: `.page {
  width: 100%;
  max-width: 60rem;
  margin-inline: auto;
  padding-inline: 1rem;
}

/* the same in one line */
.page-short {
  width: min(100% - 2rem, 60rem);
  margin-inline: auto;
}`,
                },
                {
                    kind: "p",
                    text: '`min()` picks the smaller of its values and `max()` the larger. `min(100% - 2rem, 60rem)` reads as "the full width minus a margin, but never more than 60rem".',
                },
            ],
        },
        {
            id: "clamp",
            heading: "clamp(): a value that grows, within limits",
            blocks: [
                {
                    kind: "p",
                    text: "`clamp(min, preferred, max)` uses the preferred value, but never goes below the minimum or above the maximum. The preferred value usually contains a viewport unit, so it moves with the screen.",
                },
                {
                    kind: "code",
                    lang: "css",
                    code: `h1 {
  /* 1.75rem on phones, 3.5rem on wide screens, smooth in between */
  font-size: clamp(1.75rem, 1rem + 3vw, 3.5rem);
}

.section {
  padding-block: clamp(2rem, 6vw, 6rem);
}`,
                },
                {
                    kind: "tip",
                    text: "Mix `rem` and `vw` in the preferred value, as in `1rem + 3vw`. A pure `vw` size does not react when a visitor zooms the page, which hurts people who need larger text.",
                },
            ],
        },
        {
            id: "grid",
            heading: "Grids that fit themselves",
            blocks: [
                {
                    kind: "p",
                    text: "A card grid does not need a media query for every column count. `repeat(auto-fit, minmax(16rem, 1fr))` creates as many columns of at least 16rem as fit, and shares the rest of the space.",
                },
                {
                    kind: "code",
                    lang: "css",
                    code: `.cards {
  display: grid;
  gap: 1rem;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr));
}`,
                },
                {
                    kind: "p",
                    text: "The `min(100%, 16rem)` part keeps a single column from overflowing on a screen narrower than 16rem. For rows of items that wrap, `display: flex; flex-wrap: wrap; gap: 1rem` with `flex: 1 1 16rem` on the children works the same way.",
                },
            ],
        },
        {
            id: "images",
            heading: "Images and media",
            blocks: [
                {
                    kind: "p",
                    text: "Make images fluid with `max-width: 100%` and `height: auto`, so they shrink with their container but never grow beyond their own size. Add `aspect-ratio` to reserve space before an image loads.",
                },
                {
                    kind: "code",
                    lang: "css",
                    code: `img, video {
  max-width: 100%;
  height: auto;
}

.thumb {
  aspect-ratio: 16 / 9;
  width: 100%;
  object-fit: cover;
}`,
                },
                {
                    kind: "p",
                    text: 'Finally check that the page has `<meta name="viewport" content="width=device-width, initial-scale=1">` in the head. Without it, phones pretend to be about 980px wide and none of the above helps.',
                },
            ],
        },
    ],
    faq: [
        {
            q: "What is a fluid layout in CSS?",
            a: "A layout whose sizes are relative (percentages, `fr`, `rem`, `vw`, `clamp()`), so it adapts continuously to the screen width instead of switching between a few fixed designs.",
        },
        {
            q: "What is the difference between fluid and responsive design?",
            a: "Fluid means sizes flow with the width. Responsive is the wider idea of adapting to any device, which usually combines a fluid layout with media queries for larger changes.",
        },
        {
            q: "How does clamp() work?",
            a: "`clamp(1rem, 2vw, 2rem)` returns `2vw` as long as that is between 1rem and 2rem. Below that it returns 1rem, above it 2rem.",
        },
        {
            q: "Do I still need media queries with a fluid layout?",
            a: "Yes, for structure: moving a sidebar below the content or switching a navigation to a menu button. Sizes and spacing can stay fluid.",
        },
        {
            q: "Which unit should I use for fluid font sizes?",
            a: "Use `clamp()` with a `rem` base plus a `vw` part, for example `clamp(1rem, 0.9rem + 0.5vw, 1.25rem)`, so zoom still works.",
        },
    ],
    related: ["media-queries-responsive-breakpoints", "css-units-px-rem-em", "css-grid-template-areas"],
    updated: "2026-12-27",
};
