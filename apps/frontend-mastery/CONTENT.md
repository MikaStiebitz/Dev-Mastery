# Writing Frontend Mastery content

Levels are plain data in `src/content/*.ts`. The shapes are in `src/content/types.ts` (read it first, the
comments are the spec). A level is one lesson, one editor and one to three **tasks**; a task is a list of
**checks** that read what the browser _rendered_ (computed styles, element boxes), never the learner's text.

## The loop

1. Write the level in your course file.
2. Run it in a real Chrome: `cd apps/frontend-mastery && npx vitest run src/test/content.test.ts -t "<level-id>"`
   (`-t` filters by name; without it the whole file runs, ~20 s for everything).
3. The test checks: the shape (both languages, ≥ 2 lesson blocks, ≥ 2 hints, ≥ 1 wrong answer), that the
   **starter fails** at least one task, that the **solution passes every task**, and that **every `wrong`
   answer fails** at least one task. Fix until green. Never weaken a check to make a wrong answer pass.
4. Typecheck your file: `npx tsc --noEmit -p .` (from `apps/frontend-mastery`).

Do not touch files other than your own. Do not run `npm install`, `git`, or `but`.

## Anatomy of a level

```ts
{
    id: "css-padding",                 // lowercase slug, unique in the whole app, never renamed later
    title: { en: "…", de: "…" },       // short
    goal: { en: "…", de: "…" },        // one sentence: what you can do afterwards
    lesson: [                           // 2–4 blocks, ~80–140 words per language in total
        { kind: "p", text: { en: "Every element is a box. **Padding** …", de: "…" } },
        { kind: "code", lang: "css", code: ".card {\n  padding: 16px;\n}" },
        { kind: "tip", text: { en: "…", de: "…" } },
    ],
    starter: { html: '<div class="card">Hello</div>', css: ".card {\n  …\n}\n" },
    tasks: [{ id: "all-sides", prompt: { en: "Give `.card` a padding of `24px`.", de: "…" }, checks: [ … ] }],
    hints: [ { en: "nudge", de: "…" }, { en: "almost the answer", de: "…" } ],
    solution: { css: "…complete stylesheet…" },        // merged over the starter; give whole files
    wrong: [{ css: "…", why: "margin instead of padding" }],
}
```

- `starter.html` is the **body content** of the page (no `<html>`/`<head>`/`<body>`). `starter.css` is the stylesheet.
- Text uses only `**bold**` and `` `code` `` as markup. No links, no HTML in texts.
- German: informal "du", natural technical German (keep CSS terms in English: `padding`, `flex`). Real umlauts.
- `editable` defaults to `["css"]` for CSS courses and `["html"]` for Tailwind. Set `["html","css"]` when both matter.
- `previewWidth` (default 600) is the width the page is laid out and graded at. `responsive: true` shows a
  phone/tablet/desktop switch above the preview (use it on levels about media/container queries).
- The page has a tiny base: `:where(html){font-family: system-ui…; line-height:1.45}` and the browser's own
  defaults (`body` has its 8px margin, headings have their margins). Use that deliberately: a lesson about
  margins can leave the default and one about layout resets with `body{margin:0}` in the starter.
- Scripts never run in the preview. Only CSS, HTML, forms, `<details>`, `<input>` states work.

## Checks (the whole vocabulary)

| kind                                                         | what it reads                                                                                                                                                                                                                                                                           |
| ------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `exists` `{sel, min?, max?}`                                 | how many elements match                                                                                                                                                                                                                                                                 |
| `style` `{sel, prop, is \| match \| not, want?, at?, nth?}`  | computed style equals one of `is` (string or array), matches regex `match`, or is anything but `not`. Colours compare as colours: `is: "#ff4f9a"` equals `rgb(255 79 154)` equals `oklch(…)`. Every `match` needs a `want`: the readable value the feedback shows instead of the regex. |
| `num` `{sel, prop, value, at?, nth?}`                        | a computed length/number as a plain number (`16px` → 16). `value`: `24`, `{min,max}` or `{approx,tol}`                                                                                                                                                                                  |
| `box` `{sel, x?, y?, w?, h?, at?, nth?}`                     | the element's rectangle in the page (px from the preview's top left). Only given parts are checked.                                                                                                                                                                                     |
| `rel` `{a, b, rel, value?, at?, nth?}`                       | `right-of`, `below`, `same-row`, `same-column`, `same-width`, `same-height`, `inside`, `centered`, `centered-x`, `centered-y`, `gap-x`, `gap-y` (with `value`), `apart`, `overlap`, `on-top` (`a` is painted over `b`)                                                                  |
| `state` `{state, sel, prop, is \| match \| not, want?, at?}` | computed style while hovered/focused: `hover`, `focus`, `focus-visible`, `active`, `focus-within`. Emulated: nothing is clicked.                                                                                                                                                        |
| `class` `{sel, has?, anyOf?, lacks?}`                        | the class list (mainly for Tailwind): all of `has`, at least one of `anyOf`, none of `lacks`                                                                                                                                                                                            |
| `attr` `{sel, attr, is?}`                                    | an attribute (present, or equal to one of `is`)                                                                                                                                                                                                                                         |
| `text` `{sel, contains}`                                     | the element's text contains it                                                                                                                                                                                                                                                          |
| `no-overflow-x` `{at?}`                                      | the page does not scroll sideways                                                                                                                                                                                                                                                       |
| `animated` `{sel, progress, values, at?, nth?}`              | a running CSS animation at a point of one round (`progress` 0 start, 1 end): passes when one of `values` (computed property → value) shows there                                                                                                                                        |
| `name` `{sel, match?, want?, nth?}`                          | the accessible name of every match (or the `nth`): `aria-labelledby`, `aria-label`, `<label>`, `alt`, `<legend>`, text inside. `title` and `placeholder` do not count                                                                                                                   |
| `description` `{sel, match, want, nth?}`                     | the text `aria-describedby` points to                                                                                                                                                                                                                                                   |
| `label` `{sel}`                                              | every match has a visible `<label>` of its own                                                                                                                                                                                                                                          |
| `headings` `{}`                                              | one `h1`, it comes first, no level is skipped, none is empty                                                                                                                                                                                                                            |
| `contrast` `{sel, min?}`                                     | contrast of the text against its background (default: WCAG, 4.5, or 3 for large text)                                                                                                                                                                                                   |
| `focusable` `{sel}`                                          | every match is reached by the Tab key                                                                                                                                                                                                                                                   |
| `skip-link` `{}`                                             | the first Tab stop is a link that jumps to `main`                                                                                                                                                                                                                                       |

`at: { width: 375 }` lays the preview out at that width for this check only, so media and container queries
are graded for real. A check without `at` uses the level's `previewWidth`.

### Rules for checks that are good

- **Check what the lesson teaches, in its effect.** Pair the property with a geometry check where possible
  (`padding-left: 24px` _and_ the box is 48px wider than its content). Several ways to the same result
  (shorthand, longhand, a different unit) must all pass: that is why checks read computed values.
- **No text metrics.** Font rendering differs between machines. Do not check the width of an element whose
  size comes from text, and do not compare against positions that depend on a text line's height. Give boxes
  explicit px sizes in the starter (`width: 120px; height: 60px`) or check relations (`same-row`, `gap-x`).
  Text levels check computed `font-size`, `font-weight`, `line-height` (as px or `normal`), `text-align`, etc.
- Computed lengths are px; `em`/`rem`/`%`/`clamp()` resolve to px at the width you check at. Percent widths:
  use `box` `w`. `line-height: 1.5` computes to px (`24px` at 16px font): use `num`.
- `grid-template-columns` computes to resolved px tracks (`200px 400px`): check `box` widths instead, or `match`.
- Shorthands: check longhands (`border-top-width`, `padding-left`, `margin-top`, `background-color`).
- `at` + transitions: the grader freezes transitions; check `transition-duration` etc. only as declared values.
- The grader ignores the learner's system settings: while it reads, `prefers-color-scheme` is light,
  `prefers-reduced-motion` is off and `em`/`rem` in media queries count as 16px. So a check never sees the
  dark or reduced-motion branch: grade those with `class` checks or not at all, never with a computed value.
- A check on a **missing** element fails: `exists` checks for things the learner must create.
- **Starter must fail, solution must pass, wrong answers must fail** (test-enforced). Wrong answers should be
  the mistakes people actually make: right property in the wrong place, `margin` for `padding`, a unit
  typo, the selector missing a dot, the media query on the wrong side. Provide 2 when you can.
- Prompts say exactly what is wanted: selector, property and value (“`.btn` gets `border-radius: 8px`”),
  or the visible effect (“the three cards sit in one row with `16px` between them”) when the choice of
  technique is the lesson. One idea per task, 1–3 tasks per level, ≤ 5 checks per task.
- Difficulty rises through the course. Later levels may reuse earlier ideas without re-teaching them.
- Hints: first a nudge toward the concept, last one nearly the answer. Never the whole solution in hint 1.

## Capstones (for the final exam)

Each lesson course also exports `<NAME>_CAPSTONES`: 2–3 bigger builds (a small component or page section:
several tasks, 3–6 checks each, combining the course's ideas), ids `exam-<course>-<n>`. They are `LevelContent`
like the others (lesson can be a short brief with 2 blocks; hints stay required) and are graded by the same test.

## Tailwind specifics (v4)

The preview compiles with the real Tailwind v4 (`compile()`), offline. The page gets Tailwind's preflight, the
default theme and exactly the utilities used in `class` attributes. The learner edits the HTML (classes);
the CSS tab (when `editable` includes `"css"`) is an extra stylesheet for `@theme`, `@apply`, `@utility`,
`@custom-variant`. No `@import`/`@plugin`/`@config`. Dark mode in v4 is `prefers-color-scheme` by default
and can not be switched in the sandbox: teach it, grade it with `class` checks. v4 names: `bg-linear-to-r`,
`shadow-xs`, `rounded-xs`, `size-*`, `bg-(--var)`, `@container` + `@md:`, `not-*`, `has-*`, `group-*`,
`peer-*`, `data-[state=open]:`, `starting:`. Colours compute to `oklch(...)`: compare with `is: "#hex"`.
Use `class` checks only when the class _is_ the lesson (e.g. dark variants); otherwise grade the effect.

## HTML levels (semantics and accessibility)

The `html-a11y` course is edited in HTML. Grade what the markup **does**, never how it is spelled: accept
every correct element (`ul` or `ol` where order does not matter, a wrapping `<label>` or `for`), and add a
`wrong` answer that only looks right (`div`s with classes, `placeholder` as a label, `role` on a `div`).
Give a check `say` when its selector would not tell the learner anything. The preview has `<base
target="_blank">`, so a link cannot replace the page, and `<img src="dog.svg">` (also `wave`, `paw`,
`lake`, `pancakes`) shows the drawing from `src/lib/art.ts`.

## Battles

A battle is a 400 × 300 px scene. The learner rebuilds the `target` picture with HTML + CSS; the match is
the share of pixels that agree (background does not count). `body` is the canvas: margin 0, 400 × 300, relative.
The `solution` must reach 99 %+ and be ≤ `par` characters (HTML + CSS); make `par` a fair challenge, not
the shortest possible. The target is its own implementation (can be verbose); the solution can be a different,
shorter implementation. Use only shapes and colours (no text, no external images; fonts differ). Tell the
learner the colours and what is allowed in `brief`. Scenes get harder: circle, stripes, gradient, shadows,
layered shapes, clip-path, repeating patterns, a landscape... all original art.
