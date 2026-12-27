import type { Guide } from "@mastery/app/guide";

export const gridAreasGuide: Guide = {
    slug: "css-grid-template-areas",
    title: "CSS grid-template-areas: draw your layout as text",
    description:
        "Learn grid-template-areas step by step: name the areas, place elements with grid-area, make a responsive page layout and avoid the rules that silently break it.",
    levelId: "grid-areas",
    intro: [
        "`grid-template-areas` lets you describe a page layout as a picture made of words. Each quoted string is one row, each word is one cell, and the same name repeated across cells makes an **area** that spans them. Then every element says which area it belongs to with `grid-area`.",
        "It is the most readable way to build a classic page layout with a header, sidebar, main content and footer, and it makes responsive changes easy: to move the sidebar below the content on a phone, you redraw the picture.",
    ],
    sections: [
        {
            id: "basic-layout",
            heading: "A page layout in three steps",
            blocks: [
                {
                    kind: "p",
                    text: "Step one is the HTML. Four children inside one container, in whatever order makes sense for reading and for screen readers:",
                },
                {
                    kind: "code",
                    lang: "html",
                    code: `<div class="page">
  <header>Header</header>
  <nav>Sidebar</nav>
  <main>Main</main>
  <footer>Footer</footer>
</div>`,
                },
                {
                    kind: "p",
                    text: "Step two is the picture. The container becomes a grid, its columns and rows get sizes, and `grid-template-areas` draws where each named area goes. Here the header and footer span both columns:",
                },
                {
                    kind: "code",
                    lang: "css",
                    code: `.page {
  display: grid;
  grid-template-columns: 200px 1fr;
  grid-template-rows: auto 1fr auto;
  grid-template-areas:
    "header header"
    "sidebar main"
    "footer footer";
  min-height: 100vh;
  gap: 8px;
}`,
                    caption: "Two columns and three rows, so each of the three strings has exactly two words.",
                },
                {
                    kind: "p",
                    text: "Step three: each child claims its area by name with `grid-area`. The names are identifiers, not strings, so they have no quotes here.",
                },
                {
                    kind: "code",
                    lang: "css",
                    code: `header { grid-area: header; }
nav    { grid-area: sidebar; }
main   { grid-area: main; }
footer { grid-area: footer; }`,
                },
            ],
        },
        {
            id: "rules",
            heading: "The rules that make it work",
            blocks: [
                {
                    kind: "p",
                    text: "The browser throws away the whole `grid-template-areas` declaration if it breaks one of these rules, and nothing in the console tells you. If your layout collapses into a single stack, check this list first:",
                },
                {
                    kind: "list",
                    items: [
                        "**Every row has the same number of words.** A row with three words next to rows with two is invalid.",
                        "**Every area is a rectangle.** You cannot draw an L-shape or two separate blocks with the same name.",
                        "**Names are separated by whitespace**, and each row is its own quoted string.",
                        "**A dot is an empty cell.** Use `.` (or several dots) for a cell that no element should occupy.",
                    ],
                },
                {
                    kind: "code",
                    lang: "css",
                    code: `grid-template-areas:
  "header header header"
  "nav    main   ads"
  "nav    .      ads"
  "footer footer footer";`,
                    caption:
                        "A gap in the middle: the dot leaves one cell empty. Extra spaces only line the words up for reading.",
                },
            ],
        },
        {
            id: "responsive",
            heading: "Changing the layout on small screens",
            blocks: [
                {
                    kind: "p",
                    text: "This is where named areas pay off. You do not touch the child rules at all. A media query redraws the picture, and every element follows its name to the new place. A single column for phones looks like this:",
                },
                {
                    kind: "code",
                    lang: "css",
                    code: `@media (max-width: 640px) {
  .page {
    grid-template-columns: 1fr;
    grid-template-rows: auto;
    grid-template-areas:
      "header"
      "main"
      "sidebar"
      "footer";
  }
}`,
                    caption: "The sidebar moves below the main content because its name moved in the picture.",
                },
                {
                    kind: "tip",
                    text: "Grid changes where things are drawn, not the order they are read. Screen readers and the Tab key still follow the HTML order, so keep the source order logical and use areas for the visual order only.",
                },
            ],
        },
        {
            id: "alternatives",
            heading: "When to use areas, and when not to",
            blocks: [
                {
                    kind: "p",
                    text: "Template areas are the right tool for **page-level layouts with a handful of named regions**. For a gallery of equal cards, `grid-template-columns: repeat(auto-fit, minmax(200px, 1fr))` is shorter and needs no names. For placing one element across specific lines, `grid-column: 1 / 3` is more direct. You can mix them: areas for the page, auto-fit for the cards inside `main`.",
                },
                {
                    kind: "p",
                    text: "Areas also create implicit line names. An area called `main` gives you the lines `main-start` and `main-end`, which you can use in `grid-column` and `grid-row` when another element needs to line up with it.",
                },
            ],
        },
    ],
    faq: [
        {
            q: "Why is my grid-template-areas not working?",
            a: "Almost always one of three things: rows with different numbers of words, an area that is not a rectangle, or a child with no `grid-area` that matches a name. An invalid declaration is ignored without any error message.",
        },
        {
            q: "Do I need grid-template-columns as well as grid-template-areas?",
            a: "Areas alone create the columns and rows, but their size is then `auto`. Add `grid-template-columns` and `grid-template-rows` when you want a fixed sidebar or a flexible main column.",
        },
        {
            q: "Can an element be in more than one area?",
            a: "An element has one `grid-area`, but that area can span as many cells as you like. To place one element in two separate places, you need two elements.",
        },
        {
            q: "How do I hide an area on mobile?",
            a: "Set `display: none` on the element in a media query, and remove its name from the picture. Leaving the name in a row with nothing assigned to it just leaves an empty region.",
        },
    ],
    related: ["media-queries-responsive-breakpoints", "css-flexbox-alignment", "css-units-px-rem-em"],
    updated: "2026-12-27",
};
