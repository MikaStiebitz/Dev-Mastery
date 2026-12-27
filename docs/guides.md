# Guides: pages for what people search for

A level is an interactive page with little text, so it ranks poorly for the question behind it. A **guide** is a
long-form page for one search topic ("media queries responsive breakpoints"): an explanation, code, the questions
people ask next, a live example and a link into the playable level.

The topics come from the queries in Search Console (Performance > Queries, domain property devmastery.org).
Pick a query that already shows impressions, and a level that teaches it.

## How it is built

- `@mastery/app/guide` has the `Guide` type, `validateGuides` and `guideCodeProblems` (for the app's test), `guideSitemapEntries`, `guideJsonLd` and `jsonLdScript`.
- `@mastery/app/GuideArticle` renders one guide: breadcrumb, contents, sections, questions, the playable level and
  the related guides. English only, in an element with `lang="en"`: the guides answer English searches, and the app
  around them stays translated.
- `@mastery/app/GuideIndex` renders the list of an app's guides and `@mastery/app/GuideLevelLink` the "Guide: ..." link under a level's summary.
- Per app: `src/content/guides/` (one file per guide plus `index.ts`), `src/lib/guides.ts` (the paths),
  `src/app/guides/page.tsx` (the index) and `src/app/guides/[slug]/page.tsx`, the guides in `src/app/sitemap.ts`, a link
  from the level page and from the footer, and `src/test/guides.test.ts`. Copy Rust Mastery (the simplest) or Frontend Mastery
  (with a live example). Every page needs `<PageTitle texts={[...]} />` (a shared test enforces it; the text is a plain string, so the
  English title stays English in every language).
- The first-visit level question is not shown on guide pages (`hidden` on `PlacementDialog`): a visitor from a search
  result reads first.

## Writing one

- Title like the search, first paragraph answers it in a sentence or two. 450 words at least (the test enforces it),
  a description of 70 to 160 characters, at least three sections, three questions and one code example.
- Only write what is true. Check values (a Tailwind step, a CSS default) against the docs, and keep to the version the
  level teaches (Tailwind v4 in Frontend Mastery).
- One guide per level (the level page links to it). `related` lists slugs of other guides of the app.
- Add a live example only where the app has an editor to show it (Frontend Mastery's `GuideDemo`).

## Where they exist

Frontend (13), Rust (1), Network (4), Math (3), Robotics (2), Terminal (2), Python (2). A level that a guide ends in is
always open, even if the level before it is not solved: the reader comes from a search result. Math Mastery already has `content/guide` (the explanations that belong to
each level), so its search guides live in `content/guides`: do not mix them up.
