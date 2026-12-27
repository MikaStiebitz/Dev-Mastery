import type { Guide } from "@mastery/app/guide";

export const mediaQueriesGuide: Guide = {
    slug: "media-queries-responsive-breakpoints",
    title: "Media queries and responsive breakpoints in CSS",
    description:
        "How CSS media queries work, which breakpoints to pick, mobile-first vs desktop-first, and how Tailwind's sm, md and lg prefixes map to them. With a live demo.",
    levelId: "responsive-media",
    intro: [
        "A **media query** is a condition about the screen that wraps a block of CSS. When the condition is true, the rules inside apply; when it is false, the browser skips them. The most common condition is the width of the viewport, which is how one page can show three columns on a laptop and one column on a phone.",
        "A **breakpoint** is the width at which your layout changes. Breakpoints are not a fixed list handed down by the browser: they are the widths you choose in your media queries. This guide shows the syntax, how to pick breakpoints, and the one habit (mobile-first) that keeps responsive CSS short.",
    ],
    sections: [
        {
            id: "syntax",
            heading: "The syntax of a media query",
            blocks: [
                {
                    kind: "p",
                    text: 'A media query starts with `@media`, then a condition in parentheses, then a block of normal CSS rules. `min-width: 768px` means "768 pixels wide or wider", and `max-width: 480px` means "480 pixels wide or narrower". The unit is required: `480px`, never `480`.',
                },
                {
                    kind: "code",
                    lang: "css",
                    code: `.cards {
  display: flex;
  gap: 12px;
}

/* Phones: stack the cards in one column */
@media (max-width: 480px) {
  .cards {
    flex-direction: column;
  }
}`,
                    caption: "Above 480px nothing changes. At 480px and below the rule inside the media query wins.",
                },
                {
                    kind: "p",
                    text: "The rules inside the braces are ordinary rules with selectors. They do not get extra weight: a media query only decides whether they exist. If two rules have the same specificity, the one that comes later in the file wins, so put your media queries after the base rules they override.",
                },
                {
                    kind: "tip",
                    text: "Modern browsers also accept the range syntax from Media Queries Level 4: `@media (width >= 768px)` and `@media (480px <= width < 768px)`. It reads like maths and avoids the off-by-one problem of `max-width: 767px`.",
                },
            ],
        },
        {
            id: "mobile-first",
            heading: "Mobile-first or desktop-first?",
            blocks: [
                {
                    kind: "p",
                    text: "**Mobile-first** means you write the phone layout as the default and add `min-width` queries that enhance it for bigger screens. **Desktop-first** is the reverse: the default is the wide layout and `max-width` queries take things away. Both work, but mobile-first usually needs less code, because a single column needs almost no CSS and each larger breakpoint adds only what changes.",
                },
                {
                    kind: "code",
                    lang: "css",
                    code: `/* Default: one column, for every screen */
.cards {
  display: grid;
  gap: 12px;
}

/* From 640px: two columns */
@media (min-width: 640px) {
  .cards { grid-template-columns: repeat(2, 1fr); }
}

/* From 1024px: four columns */
@media (min-width: 1024px) {
  .cards { grid-template-columns: repeat(4, 1fr); }
}`,
                },
                {
                    kind: "p",
                    text: 'Phones also need one line of HTML before any of this works. Without `<meta name="viewport" content="width=device-width, initial-scale=1">` in the head, a mobile browser pretends to be about 980px wide and your phone breakpoints never trigger.',
                },
            ],
        },
        {
            id: "choosing",
            heading: "Which breakpoints should you use?",
            blocks: [
                {
                    kind: "p",
                    text: "There is no correct list, only common ones. Frameworks agree roughly on these widths:",
                },
                {
                    kind: "list",
                    items: [
                        "**640px**: large phones and small tablets in portrait",
                        "**768px**: tablets in portrait",
                        "**1024px**: tablets in landscape and small laptops",
                        "**1280px**: laptops and desktops",
                    ],
                },
                {
                    kind: "p",
                    text: "A better method than memorising devices: open your page, drag the window narrower, and add a breakpoint where the design starts to look wrong. Content decides the breakpoint, not the phone model. Keep the number small. Two or three breakpoints cover most sites, and every extra one is another layout to test.",
                },
                {
                    kind: "tip",
                    text: "Breakpoints in `em` or `rem` (for example `min-width: 48em`) respect the user's font size setting, so the layout also adapts for people who enlarge their text. `48em` is 768px at the default 16px.",
                },
            ],
        },
        {
            id: "other-conditions",
            heading: "More than width",
            blocks: [
                {
                    kind: "p",
                    text: "Width is only one feature you can test. Three others are worth knowing because they improve accessibility with very little code:",
                },
                {
                    kind: "code",
                    lang: "css",
                    code: `@media (prefers-color-scheme: dark) {
  body { background: #111; color: #eee; }
}

@media (prefers-reduced-motion: reduce) {
  * { animation: none; transition: none; }
}

@media (hover: hover) {
  .button:hover { background: #2563eb; }
}`,
                    caption: "Dark mode, reduced motion and hover only on devices that can hover.",
                },
                {
                    kind: "p",
                    text: "You can combine conditions with `and` (`(min-width: 600px) and (orientation: landscape)`), separate alternatives with a comma, and add `print` or `screen` in front to target a media type. `@media print` is the usual place to hide navigation before a page is printed.",
                },
            ],
        },
        {
            id: "tailwind",
            heading: "Media queries in Tailwind CSS",
            blocks: [
                {
                    kind: "p",
                    text: "Tailwind turns the mobile-first pattern into prefixes. An unprefixed class applies at every width, and a prefixed one applies from its breakpoint upward: `sm:` from 640px, `md:` from 768px, `lg:` from 1024px, `xl:` from 1280px and `2xl:` from 1536px.",
                },
                {
                    kind: "code",
                    lang: "html",
                    code: `<div class="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
  <div>One</div>
  <div>Two</div>
  <div>Three</div>
  <div>Four</div>
</div>`,
                    caption:
                        "One column by default, two from 768px, four from 1024px: the same example as the CSS above.",
                },
                {
                    kind: "p",
                    text: 'Because Tailwind is mobile-first, `md:flex-row` does not mean "on tablets": it means "from 768px and wider". To limit a rule to a range, combine a lower and an upper bound, for example `md:max-xl:flex-row`.',
                },
            ],
        },
        {
            id: "mistakes",
            heading: "Common mistakes",
            blocks: [
                {
                    kind: "list",
                    items: [
                        "Writing `max-width: 480` without `px`. The whole query is invalid and ignored.",
                        "Placing a media query **before** the rule it should override. Equal specificity means the later rule wins.",
                        "Using only `max-width` queries and ending up with overlapping ranges, so one width matches two layouts.",
                        "Forgetting the viewport meta tag, so phone breakpoints never fire on a real device.",
                        "Setting breakpoints for specific devices. Devices change every year; your content does not.",
                    ],
                },
            ],
        },
    ],
    faq: [
        {
            q: "What is the difference between min-width and max-width?",
            a: "`min-width: 768px` is true from 768px upward, `max-width: 768px` is true from 768px downward. Mobile-first CSS uses `min-width`, desktop-first CSS uses `max-width`.",
        },
        {
            q: "What are good breakpoints for responsive design?",
            a: "Common choices are 640px, 768px, 1024px and 1280px. Treat them as a starting point and add a breakpoint where your own layout breaks, not where a device list says so.",
        },
        {
            q: "Do media queries change specificity?",
            a: "No. Rules inside a media query have the same specificity they would have outside it. A media query only decides whether the rules apply, so source order still breaks ties.",
        },
        {
            q: "Should I use media queries or container queries?",
            a: "Use media queries for page-level layout that depends on the screen, and container queries for components that should adapt to the space they are placed in, such as a card in a sidebar versus a card in the main column.",
        },
    ],
    related: ["css-flexbox-alignment", "css-grid-template-areas", "css-units-px-rem-em"],
    updated: "2026-12-27",
};
