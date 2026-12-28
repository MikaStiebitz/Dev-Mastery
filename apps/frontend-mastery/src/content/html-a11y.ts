import type { LevelContent } from "./types";

/**
 * Course "HTML semantics and accessibility", beginner: the learner writes the HTML.
 *
 * The checks read the page's DOM and what assistive technology gets from it (`lib/a11y`: accessible
 * names, heading outline, Tab order, contrast), never the typed text, so any correct markup passes.
 * The page's words stay English; where a learner writes words of their own (an `alt`), the checks
 * take them in all seven languages.
 */

const BASE = `body {
  margin: 0;
  padding: 16px;
  color: #1f2937;
}
`;

/** The start-page words a logo's `alt` may use, in the app's languages. */
const HOME = "home|start|paw ?shop|inicio|início|ana ?sayfa|anasayfa|होम|خانه";

const FIELDS = "input:not([type=hidden], [type=submit], [type=button], [type=reset])";
const BUTTONS = "button, input[type=button], input[type=submit]";
const SUBMIT = "form button:not([type=button], [type=reset]), form input[type=submit]";
const OUTLINE_STYLE = "^(solid|dashed|dotted|double|auto)$";
const OUTLINE_WIDTH = "^([2-9]|[1-9]\\d+)(\\.\\d+)?px$";

// ── Starters ──────────────────────────────────────────────────────────────────────────────────────

const RECIPE_HTML = `<div class="title">Pancakes</div>
<div class="text">Quick and fluffy.</div>
<div class="label">Ingredients</div>
<div class="items">
  <div>Flour</div>
  <div>Milk</div>
  <div>Eggs</div>
</div>
<div class="label">Steps</div>
<div class="items">
  <div>Mix.</div>
  <div>Rest.</div>
  <div>Fry.</div>
</div>`;

const RECIPE_SOLUTION = `<h1>Pancakes</h1>
<p>Quick and fluffy.</p>
<h2>Ingredients</h2>
<ul>
  <li>Flour</li>
  <li>Milk</li>
  <li>Eggs</li>
</ul>
<h2>Steps</h2>
<ol>
  <li>Mix.</li>
  <li>Rest.</li>
  <li>Fry.</li>
</ol>`;

const GARDEN_HTML = `<h1>Garden guide</h1>
<h1>Herbs</h1>
<h4>Basil</h4>
<p>Likes sun and water.</p>
<h4>Mint</h4>
<p>Grows almost anywhere.</p>
<div class="big">Flowers</div>
<h4>Tulips</h4>
<p>Plant the bulbs in autumn.</p>`;

const GARDEN_CSS = `${BASE}.big {
  font-size: 32px;
  font-weight: bold;
}
`;

const GARDEN_SOLUTION = `<h1>Garden guide</h1>
<h2>Herbs</h2>
<h3>Basil</h3>
<p>Likes sun and water.</p>
<h3>Mint</h3>
<p>Grows almost anywhere.</p>
<h2>Flowers</h2>
<h3>Tulips</h3>
<p>Plant the bulbs in autumn.</p>`;

const SHOP_HTML = `<div class="top">
  <strong>Paw Shop</strong>
  <div class="menu">
    <a href="/dogs">Dogs</a>
    <a href="/cats">Cats</a>
    <a href="/help">Help</a>
  </div>
</div>
<div class="content">
  <h1>Welcome</h1>
  <p>Food and toys for happy pets.</p>
</div>
<div class="bottom">© Paw Shop</div>`;

const SHOP_SOLUTION = `<header class="top">
  <strong>Paw Shop</strong>
  <nav class="menu">
    <a href="/dogs">Dogs</a>
    <a href="/cats">Cats</a>
    <a href="/help">Help</a>
  </nav>
</header>
<main class="content">
  <h1>Welcome</h1>
  <p>Food and toys for happy pets.</p>
</main>
<footer class="bottom">© Paw Shop</footer>`;

const DIARY_HTML = `<h1>Trail diary</h1>
<div class="post">
  <h2>A day at the lake</h2>
  <div>14 March 2026</div>
  <img src="lake.svg" alt="A lake below green hills" width="240" height="135">
  <div class="caption">Morning at Blue Lake</div>
  <p>We started early and had the shore to ourselves.</p>
</div>
<div class="side">
  <h2>Packing list</h2>
  <p>Water, map, rain jacket.</p>
</div>`;

const DIARY_SOLUTION = `<h1>Trail diary</h1>
<article class="post">
  <h2>A day at the lake</h2>
  <time datetime="2026-03-14">14 March 2026</time>
  <figure>
    <img src="lake.svg" alt="A lake below green hills" width="240" height="135">
    <figcaption>Morning at Blue Lake</figcaption>
  </figure>
  <p>We started early and had the shore to ourselves.</p>
</article>
<aside class="side">
  <h2>Packing list</h2>
  <p>Water, map, rain jacket.</p>
</aside>`;

const LINKS_HTML = `<div class="bar">
  <div class="fake" onclick="go('/pricing')">Pricing</div>
  <span class="fake" onclick="save()">Save draft</span>
</div>
<p>Our new trail guide is out. <a href="/guide">Click here</a></p>`;

const LINKS_CSS = `${BASE}.bar {
  display: flex;
  gap: 12px;
  align-items: center;
}
.fake {
  padding: 6px 12px;
  border: 1px solid #9ca3af;
  border-radius: 6px;
}
`;

const LINKS_SOLUTION = `<div class="bar">
  <a href="/pricing">Pricing</a>
  <button type="button" class="fake">Save draft</button>
</div>
<p>Our new trail guide is out. <a href="/guide">Read the trail guide</a></p>`;

const BRUNO_HTML = `<a href="/"><img src="paw.svg" width="48" height="48"></a>
<h1>Meet Bruno</h1>
<img src="dog.svg" width="160" height="120" alt="IMG_0042">
<img src="wave.svg" width="320" height="24">
<p>Bruno is three years old and loves long walks.</p>`;

const BRUNO_SOLUTION = `<a href="/"><img src="paw.svg" width="48" height="48" alt="Paw Shop home"></a>
<h1>Meet Bruno</h1>
<img src="dog.svg" width="160" height="120" alt="Bruno, a brown dog with floppy ears">
<img src="wave.svg" width="320" height="24" alt="">
<p>Bruno is three years old and loves long walks.</p>`;

const ACCOUNT_HTML = `<form>
  <input type="text" placeholder="Your name">
  <p>Email</p>
  <input type="text">
  <input type="text" placeholder="Password">
  <div class="send">Create account</div>
</form>`;

const ACCOUNT_CSS = `${BASE}form {
  display: grid;
  gap: 8px;
  max-width: 280px;
}
p {
  margin: 0;
}
`;

const ACCOUNT_SOLUTION = `<form>
  <label for="name">Name</label>
  <input id="name" type="text" autocomplete="name">
  <label for="email">Email</label>
  <input id="email" type="email" autocomplete="email">
  <label for="password">Password</label>
  <input id="password" type="password" autocomplete="new-password">
  <button>Create account</button>
</form>`;

const SIGNUP_HTML = `<form>
  <div>Plan</div>
  <div><input type="radio" value="free"> Free</div>
  <div><input type="radio" value="pro"> Pro</div>
  <label for="pw">Password</label>
  <input id="pw" type="password">
  <p class="hint">At least 8 characters.</p>
  <div><input type="checkbox"> I accept the terms</div>
  <button>Sign up</button>
</form>`;

const SIGNUP_CSS = `${BASE}form {
  display: grid;
  gap: 8px;
  max-width: 280px;
}
.hint {
  margin: 0;
  color: #4b5563;
  font-size: 14px;
}
`;

const SIGNUP_SOLUTION = `<form>
  <fieldset>
    <legend>Plan</legend>
    <label><input type="radio" name="plan" value="free"> Free</label>
    <label><input type="radio" name="plan" value="pro"> Pro</label>
  </fieldset>
  <label for="pw">Password</label>
  <input id="pw" type="password" required aria-describedby="pw-hint">
  <p class="hint" id="pw-hint">At least 8 characters.</p>
  <label><input type="checkbox"> I accept the terms</label>
  <button>Sign up</button>
</form>`;

const NEWS_HTML = `<nav>
  <a href="/news">News</a>
  <a href="/shop">Shop</a>
</nav>
<main>
  <h1>Newsletter</h1>
  <label for="mail">Email</label>
  <input id="mail" type="email" tabindex="1">
  <div class="btn">Subscribe</div>
</main>`;

const NEWS_CSS = `${BASE}a,
input,
button {
  outline: none;
}
.btn {
  display: inline-block;
  padding: 8px 16px;
  background: #4338ca;
  color: #fff;
  border: 0;
  border-radius: 8px;
  font: inherit;
}
`;

const NEWS_SOLUTION_HTML = `<a href="#content">Skip to content</a>
<nav>
  <a href="/news">News</a>
  <a href="/shop">Shop</a>
</nav>
<main id="content">
  <h1>Newsletter</h1>
  <label for="mail">Email</label>
  <input id="mail" type="email">
  <button type="button" class="btn">Subscribe</button>
</main>`;

const NEWS_SOLUTION_CSS = `${NEWS_CSS}a:focus-visible,
input:focus-visible,
button:focus-visible {
  outline: 3px solid #b45309;
  outline-offset: 2px;
}
`;

const INBOX_HTML = `<nav role="navigation">
  <a href="/inbox">Inbox</a>
  <a href="/archive">Archive</a>
</nav>
<main>
  <h1>Inbox</h1>
  <button type="button" role="button"><span class="icon">🔍</span></button>
  <button type="button"><span class="icon">✕</span></button>
  <div role="button" class="more">Load more</div>
</main>`;

const INBOX_SOLUTION = `<nav>
  <a href="/inbox" aria-current="page">Inbox</a>
  <a href="/archive">Archive</a>
</nav>
<main>
  <h1>Inbox</h1>
  <button type="button" aria-label="Search"><span class="icon" aria-hidden="true">🔍</span></button>
  <button type="button" aria-label="Close"><span class="icon" aria-hidden="true">✕</span></button>
  <button type="button" class="more">Load more</button>
</main>`;

const TRIAL_HTML = `<div class="card">
  <h2>Your trial ends soon</h2>
  <p class="note">Three days left. <a href="/plans">See the plans</a> before Friday.</p>
  <button type="button" class="upgrade">Upgrade</button>
  <span class="tag">New prices</span>
</div>`;

const trialCss = (note: string, tag: string, button: string, decoration: string) => `${BASE}.card {
  max-width: 340px;
  padding: 20px;
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
}
.note {
  color: ${note};
}
.note a {
  color: #1d4ed8;
  text-decoration: ${decoration};
}
.upgrade {
  padding: 8px 16px;
  border: 0;
  border-radius: 8px;
  font: inherit;
  color: #fff;
  background: ${button};
}
.tag {
  margin-left: 8px;
  padding: 2px 8px;
  background: #f3f4f6;
  color: ${tag};
  font-size: 13px;
}
`;

// ── Levels ────────────────────────────────────────────────────────────────────────────────────────

export const HTML_A11Y: readonly LevelContent[] = [
    // ── 1. elements ───────────────────────────────────────────────────────────────────────────────
    {
        id: "html-elements",
        title: { en: "Say what it is", de: "Sag, was es ist" },
        goal: {
            en: "Use headings, paragraphs and lists instead of anonymous boxes.",
            de: "Überschriften, Absätze und Listen statt namenloser Boxen verwenden.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "An HTML tag says what a piece of content **is**. A `<div>` says nothing. `<h1>` is the main heading of the page, `<h2>` the heading of a section, `<p>` a paragraph. `<ul>` is a list whose order does not matter, `<ol>` one whose order does, and each entry is an `<li>`.",
                    de: "Ein HTML-Tag sagt, was ein Inhalt **ist**. Ein `<div>` sagt nichts. `<h1>` ist die Hauptüberschrift der Seite, `<h2>` die Überschrift eines Abschnitts, `<p>` ein Absatz. `<ul>` ist eine Liste, bei der die Reihenfolge egal ist, `<ol>` eine, bei der sie zählt, und jeder Eintrag ist ein `<li>`.",
                },
            },
            {
                kind: "code",
                lang: "html",
                code: "<h1>Tea</h1>\n<p>Ready in five minutes.</p>\n<ul>\n  <li>Water</li>\n  <li>Tea bag</li>\n</ul>",
            },
            {
                kind: "tip",
                text: {
                    en: 'Screen readers announce "list, 3 items" and let people jump from heading to heading. Search engines read the same tags. A `<div>` that only looks like a heading gives them nothing.',
                    de: "Screenreader sagen „Liste, 3 Einträge“ an und lassen Menschen von Überschrift zu Überschrift springen. Suchmaschinen lesen dieselben Tags. Ein `<div>`, das nur wie eine Überschrift aussieht, gibt ihnen nichts.",
                },
            },
        ],
        starter: {
            html: RECIPE_HTML,
            css: `${BASE}.title {
  font-size: 28px;
  font-weight: bold;
}
.label {
  margin-top: 12px;
  font-weight: bold;
}
`,
        },
        editable: ["html"],
        tasks: [
            {
                id: "text",
                prompt: {
                    en: "Make `Pancakes` the `<h1>`, `Quick and fluffy.` a `<p>`, and both labels (`Ingredients`, `Steps`) an `<h2>`.",
                    de: "Mach aus `Pancakes` die `<h1>`, aus `Quick and fluffy.` ein `<p>` und aus beiden Labels (`Ingredients`, `Steps`) eine `<h2>`.",
                },
                checks: [
                    { kind: "exists", sel: "h1", max: 1 },
                    { kind: "text", sel: "h1", contains: "Pancakes" },
                    { kind: "text", sel: "p", contains: "fluffy" },
                    { kind: "exists", sel: "h2", min: 2, max: 2 },
                    { kind: "text", sel: "h2", contains: "Ingredients" },
                    { kind: "text", sel: "h2", nth: 1, contains: "Steps" },
                ],
            },
            {
                id: "ingredients",
                prompt: {
                    en: "The three ingredients become a `<ul>` with one `<li>` each.",
                    de: "Die drei Zutaten werden eine `<ul>` mit je einem `<li>`.",
                },
                checks: [
                    { kind: "exists", sel: "ul > li", min: 3, max: 3 },
                    { kind: "text", sel: "ul", contains: "Flour" },
                    { kind: "text", sel: "ul", contains: "Eggs" },
                ],
            },
            {
                id: "steps",
                prompt: {
                    en: "The steps happen in order: make them an `<ol>` with three `<li>`.",
                    de: "Die Schritte haben eine Reihenfolge: Mach daraus eine `<ol>` mit drei `<li>`.",
                },
                checks: [
                    { kind: "exists", sel: "ol > li", min: 3, max: 3 },
                    { kind: "text", sel: "ol", contains: "Mix" },
                    { kind: "text", sel: "ol", contains: "Fry" },
                ],
            },
        ],
        hints: [
            {
                en: "Change the tags, keep the words. Every opening tag needs its closing tag: `<h1>…</h1>`.",
                de: "Ändere die Tags, lass die Wörter stehen. Jedes öffnende Tag braucht sein schließendes: `<h1>…</h1>`.",
            },
            {
                en: 'A list is two levels: the `<ul>` or `<ol>` around, one `<li>` per entry inside. The `<div class="items">` can go.',
                de: 'Eine Liste hat zwei Ebenen: außen `<ul>` oder `<ol>`, innen ein `<li>` pro Eintrag. Das `<div class="items">` kann weg.',
            },
            {
                en: "`<h2>Ingredients</h2> <ul><li>Flour</li><li>Milk</li><li>Eggs</li></ul>`",
                de: "`<h2>Ingredients</h2> <ul><li>Flour</li><li>Milk</li><li>Eggs</li></ul>`",
            },
        ],
        solution: { html: RECIPE_SOLUTION },
        wrong: [
            { html: RECIPE_SOLUTION.replace(/<(\/?)ol>/g, "<$1ul>"), why: "the steps in a list without order" },
            { html: RECIPE_SOLUTION.replace(/<(\/?)h2>/g, "<$1h1>"), why: "every heading as h1" },
            {
                html: RECIPE_SOLUTION.replace(
                    "<ul>\n  <li>Flour</li>\n  <li>Milk</li>\n  <li>Eggs</li>\n</ul>",
                    "<p>- Flour</p>\n<p>- Milk</p>\n<p>- Eggs</p>",
                ),
                why: "paragraphs with dashes are not a list",
            },
        ],
    },

    // ── 2. headings ───────────────────────────────────────────────────────────────────────────────
    {
        id: "html-headings",
        title: { en: "Headings are the outline", de: "Überschriften sind die Gliederung" },
        goal: {
            en: "Choose heading levels by structure and leave the size to CSS.",
            de: "Überschriftenebenen nach der Struktur wählen und die Größe CSS überlassen.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "`<h1>` to `<h6>` form the table of contents of your page, and screen reader users often move through exactly this list. One `<h1>` names the page, an `<h2>` starts a section, an `<h3>` a part of that section.",
                    de: "`<h1>` bis `<h6>` bilden das Inhaltsverzeichnis deiner Seite, und wer einen Screenreader nutzt, bewegt sich oft genau durch diese Liste. Eine `<h1>` benennt die Seite, eine `<h2>` beginnt einen Abschnitt, eine `<h3>` einen Teil davon.",
                },
            },
            {
                kind: "code",
                lang: "html",
                code: "<h1>Bike repair</h1>\n  <h2>Tyres</h2>\n    <h3>Patching a hole</h3>\n  <h2>Brakes</h2>",
            },
            {
                kind: "tip",
                text: {
                    en: "Pick the level by the place in the outline, never by the size you want: size is CSS (`h2 { font-size: 18px; }`). Going deeper, never skip a level, such as an `<h4>` right under an `<h2>`.",
                    de: "Wähle die Ebene nach dem Platz in der Gliederung, nie nach der gewünschten Größe: Größe macht CSS (`h2 { font-size: 18px; }`). Beim Tiefergehen wird keine Ebene übersprungen, etwa eine `<h4>` direkt unter einer `<h2>`.",
                },
            },
        ],
        starter: { html: GARDEN_HTML, css: GARDEN_CSS },
        editable: ["html", "css"],
        tasks: [
            {
                id: "sections",
                prompt: {
                    en: "Only `Garden guide` stays an `<h1>`. `Herbs` and `Flowers` are sections: make both an `<h2>`.",
                    de: "Nur `Garden guide` bleibt eine `<h1>`. `Herbs` und `Flowers` sind Abschnitte: Mach beide zu `<h2>`.",
                },
                checks: [
                    { kind: "exists", sel: "h1", max: 1 },
                    { kind: "text", sel: "h1", contains: "Garden" },
                    { kind: "exists", sel: "h2", min: 2, max: 2 },
                    { kind: "text", sel: "h2", contains: "Herbs" },
                    { kind: "text", sel: "h2", nth: 1, contains: "Flowers" },
                ],
            },
            {
                id: "parts",
                prompt: {
                    en: "`Basil`, `Mint` and `Tulips` are parts of a section. Give them the level that follows, without skipping one.",
                    de: "`Basil`, `Mint` und `Tulips` sind Teile eines Abschnitts. Gib ihnen die nächste Ebene, ohne eine zu überspringen.",
                },
                checks: [
                    { kind: "exists", sel: "h3", min: 3, max: 3 },
                    { kind: "text", sel: "h3", contains: "Basil" },
                    { kind: "text", sel: "h3", nth: 2, contains: "Tulips" },
                    { kind: "headings" },
                ],
            },
            {
                id: "size",
                prompt: {
                    en: "Size is the job of CSS: give the `<h2>` headings a `font-size` of `22px`.",
                    de: "Die Größe ist Sache von CSS: Gib den `<h2>`-Überschriften eine `font-size` von `22px`.",
                },
                checks: [
                    { kind: "num", sel: "h2", prop: "font-size", value: 22 },
                    { kind: "num", sel: "h2", nth: 1, prop: "font-size", value: 22 },
                ],
            },
        ],
        hints: [
            {
                en: "Read the page as a table of contents: which line is the title, which are chapters, which sit inside a chapter?",
                de: "Lies die Seite wie ein Inhaltsverzeichnis: Welche Zeile ist der Titel, welche sind Kapitel, welche gehören in ein Kapitel?",
            },
            {
                en: "`Flowers` looks like a heading but is a `<div>`. It has the same rank as `Herbs`.",
                de: "`Flowers` sieht aus wie eine Überschrift, ist aber ein `<div>`. Es hat denselben Rang wie `Herbs`.",
            },
            {
                en: "`<h2>Herbs</h2> <h3>Basil</h3>` … and in the CSS `h2 { font-size: 22px; }`",
                de: "`<h2>Herbs</h2> <h3>Basil</h3>` … und im CSS `h2 { font-size: 22px; }`",
            },
        ],
        solution: { html: GARDEN_SOLUTION, css: `${GARDEN_CSS}h2 {\n  font-size: 22px;\n}\n` },
        wrong: [
            {
                html: GARDEN_SOLUTION.replace(/<(\/?)h3>/g, "<$1h4>"),
                css: `${GARDEN_CSS}h2 { font-size: 22px; }`,
                why: "h4 under h2 skips a level",
            },
            {
                html: GARDEN_SOLUTION.replace("<h2>Flowers</h2>", '<div class="big">Flowers</div>'),
                css: `${GARDEN_CSS}h2 { font-size: 22px; }`,
                why: "a section heading that is only a styled div",
            },
            { html: GARDEN_SOLUTION, why: "the size was not set in CSS" },
        ],
    },

    // ── 3. landmarks ──────────────────────────────────────────────────────────────────────────────
    {
        id: "html-landmarks",
        title: { en: "Landmarks: header, nav, main, footer", de: "Landmarks: header, nav, main, footer" },
        goal: {
            en: "Divide a page into areas a screen reader can jump to.",
            de: "Eine Seite in Bereiche teilen, die ein Screenreader direkt anspringen kann.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "Landmarks are the big areas of a page. `<header>` holds the top (logo, title), `<nav>` a block of navigation links, `<main>` the content that belongs to this page alone, `<footer>` the closing information. Screen readers can jump straight to each of them.",
                    de: "Landmarks sind die großen Bereiche einer Seite. `<header>` enthält den Kopf (Logo, Titel), `<nav>` einen Block mit Navigationslinks, `<main>` den Inhalt, der nur zu dieser Seite gehört, `<footer>` die Angaben zum Schluss. Screenreader können jeden davon direkt anspringen.",
                },
            },
            {
                kind: "code",
                lang: "html",
                code: '<header>\n  <nav><a href="/">Home</a></nav>\n</header>\n<main>\n  <h1>Our story</h1>\n</main>\n<footer>Imprint</footer>',
            },
            {
                kind: "tip",
                text: {
                    en: 'Use exactly one `<main>`. A `<nav>` needs no `role="navigation"`: the element has that role already. You may keep your `class` attributes when you change a tag, so the styling stays.',
                    de: 'Verwende genau ein `<main>`. Ein `<nav>` braucht kein `role="navigation"`: Das Element hat diese Rolle schon. Beim Ändern eines Tags kannst du die `class`-Attribute behalten, dann bleibt das Aussehen.',
                },
            },
        ],
        starter: {
            html: SHOP_HTML,
            css: `${BASE}.top {
  display: flex;
  justify-content: space-between;
  padding-bottom: 8px;
  border-bottom: 2px solid #e5e7eb;
}
.menu {
  display: flex;
  gap: 12px;
}
.bottom {
  padding-top: 8px;
  border-top: 2px solid #e5e7eb;
  font-size: 14px;
}
`,
        },
        editable: ["html"],
        tasks: [
            {
                id: "header",
                prompt: {
                    en: "The top bar becomes a `<header>`, and the three links sit in a `<nav>`.",
                    de: "Die obere Leiste wird ein `<header>`, und die drei Links stehen in einem `<nav>`.",
                },
                checks: [
                    { kind: "text", sel: "header", contains: "Paw Shop" },
                    { kind: "exists", sel: "nav a", min: 3 },
                ],
            },
            {
                id: "main",
                prompt: {
                    en: "The content of this page (heading and text) goes into one `<main>`. Menu and copyright stay outside.",
                    de: "Der Inhalt dieser Seite (Überschrift und Text) kommt in genau ein `<main>`. Menü und Copyright bleiben draußen.",
                },
                checks: [
                    { kind: "exists", sel: "main", max: 1 },
                    { kind: "exists", sel: "main h1" },
                    { kind: "exists", sel: "main p" },
                    { kind: "exists", sel: "main nav", min: 0, max: 0 },
                ],
            },
            {
                id: "footer",
                prompt: {
                    en: "The copyright line becomes a `<footer>`.",
                    de: "Die Copyright-Zeile wird ein `<footer>`.",
                },
                checks: [
                    { kind: "text", sel: "footer", contains: "©" },
                    { kind: "exists", sel: "main footer", min: 0, max: 0 },
                ],
            },
        ],
        hints: [
            {
                en: "Each of the three `<div>`s with a `class` has an element of its own. Change the opening and the closing tag.",
                de: "Für jedes der `<div>`s mit `class` gibt es ein eigenes Element. Ändere öffnendes und schließendes Tag.",
            },
            {
                en: '`<div class="menu">` → `<nav class="menu">`, inside the `<header>`.',
                de: '`<div class="menu">` → `<nav class="menu">`, innerhalb des `<header>`.',
            },
            {
                en: "`<header>` … `<nav>` … `</nav></header> <main>` … `</main> <footer>© Paw Shop</footer>`",
                de: "`<header>` … `<nav>` … `</nav></header> <main>` … `</main> <footer>© Paw Shop</footer>`",
            },
        ],
        solution: { html: SHOP_SOLUTION },
        wrong: [
            {
                html: SHOP_HTML.replace('class="top"', 'class="top" role="banner"')
                    .replace('class="menu"', 'class="menu" role="navigation"')
                    .replace('class="content"', 'class="content" role="main"')
                    .replace('class="bottom"', 'class="bottom" role="contentinfo"'),
                why: "roles on divs instead of the elements HTML has",
            },
            {
                html: `<main>\n${SHOP_SOLUTION.replace('<main class="content">', "<div>").replace("</main>", "</div>")}\n</main>`,
                why: "main around the whole page, menu included",
            },
            {
                html: SHOP_SOLUTION.replace(
                    '<footer class="bottom">© Paw Shop</footer>',
                    '<div class="bottom">© Paw Shop</div>',
                ),
                why: "the footer is still a div",
            },
        ],
    },

    // ── 4. article, figure, aside, time ───────────────────────────────────────────────────────────
    {
        id: "html-article-figure",
        title: { en: "Articles, figures and asides", de: "Artikel, Abbildungen und Randspalten" },
        goal: {
            en: "Mark up a post with its date, its captioned picture and the side column.",
            de: "Einen Beitrag mit Datum, Bild samt Unterschrift und Randspalte auszeichnen.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "`<article>` is a piece that makes sense on its own: a blog post, a product card. `<aside>` holds side content that could be left out. `<figure>` groups a picture, chart or code sample with its caption in `<figcaption>`.",
                    de: "`<article>` ist ein Stück, das für sich allein Sinn ergibt: ein Blogbeitrag, eine Produktkarte. `<aside>` enthält Nebeninhalt, den man weglassen könnte. `<figure>` fasst ein Bild, Diagramm oder Codebeispiel mit seiner Unterschrift in `<figcaption>` zusammen.",
                },
            },
            {
                kind: "p",
                text: {
                    en: '`<time datetime="2026-05-02">2 May</time>` gives people a readable date and machines an exact one: year, month, day.',
                    de: '`<time datetime="2026-05-02">2 May</time>` gibt Menschen ein lesbares Datum und Maschinen ein genaues: Jahr, Monat, Tag.',
                },
            },
            {
                kind: "code",
                lang: "html",
                code: '<figure>\n  <img src="chart.svg" alt="Sales doubled in May">\n  <figcaption>Sales per month</figcaption>\n</figure>',
            },
            {
                kind: "tip",
                text: {
                    en: "A `<section>` is a part of a page with a heading of its own. A box you only need for styling is still a `<div>`: not every `<div>` is a mistake.",
                    de: "Ein `<section>` ist ein Teil einer Seite mit eigener Überschrift. Eine Box, die du nur fürs Styling brauchst, bleibt ein `<div>`: Nicht jedes `<div>` ist ein Fehler.",
                },
            },
        ],
        starter: {
            html: DIARY_HTML,
            css: `${BASE}figure {
  margin: 0;
}
.post,
.side {
  padding: 8px 12px;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
}
.side {
  margin-top: 8px;
  background: #f9fafb;
}
`,
        },
        editable: ["html"],
        tasks: [
            {
                id: "article",
                prompt: {
                    en: 'The post becomes an `<article>` and its date a `<time>` with `datetime="2026-03-14"`.',
                    de: 'Der Beitrag wird ein `<article>` und sein Datum ein `<time>` mit `datetime="2026-03-14"`.',
                },
                checks: [
                    { kind: "text", sel: "article h2", contains: "lake" },
                    { kind: "attr", sel: "article time", attr: "datetime", is: "2026-03-14" },
                    { kind: "text", sel: "article time", contains: "March" },
                ],
            },
            {
                id: "figure",
                prompt: {
                    en: "Group the picture and its caption: a `<figure>` with the `<img>` and a `<figcaption>`.",
                    de: "Fasse Bild und Bildunterschrift zusammen: ein `<figure>` mit dem `<img>` und einer `<figcaption>`.",
                },
                checks: [
                    { kind: "exists", sel: 'figure img[src$="lake.svg"]' },
                    { kind: "text", sel: "figure > figcaption", contains: "Blue Lake" },
                ],
            },
            {
                id: "aside",
                prompt: {
                    en: "The packing list is extra material: make it an `<aside>`, outside the article.",
                    de: "Die Packliste ist Zusatzmaterial: Mach daraus ein `<aside>`, außerhalb des Artikels.",
                },
                checks: [
                    { kind: "text", sel: "aside h2", contains: "Packing" },
                    { kind: "exists", sel: "article aside", min: 0, max: 0 },
                ],
            },
        ],
        hints: [
            {
                en: "Change the two outer `<div>`s first: one is the post, one is the side content.",
                de: "Ändere zuerst die zwei äußeren `<div>`s: Eines ist der Beitrag, eines der Nebeninhalt.",
            },
            {
                en: "`<figure>` goes around the `<img>` and the caption, and the caption's `<div>` becomes `<figcaption>`.",
                de: "`<figure>` kommt um das `<img>` und die Unterschrift, und deren `<div>` wird zur `<figcaption>`.",
            },
            {
                en: '`<time datetime="2026-03-14">14 March 2026</time>`',
                de: '`<time datetime="2026-03-14">14 March 2026</time>`',
            },
        ],
        solution: { html: DIARY_SOLUTION },
        wrong: [
            {
                html: DIARY_SOLUTION.replace('datetime="2026-03-14"', 'datetime="14.03.2026"'),
                why: "datetime wants year-month-day",
            },
            {
                html: DIARY_SOLUTION.replace("<figure>", "<div>").replace("</figure>", "</div>"),
                why: "a figcaption outside a figure",
            },
            {
                html: DIARY_SOLUTION.replace('<aside class="side">', '<div class="side">').replace(
                    "</aside>",
                    "</div>",
                ),
                why: "the side column is still a div",
            },
        ],
    },

    // ── 5. links and buttons ──────────────────────────────────────────────────────────────────────
    {
        id: "html-links-buttons",
        title: { en: "Link or button?", de: "Link oder Button?" },
        goal: {
            en: "Use links to go somewhere, buttons to do something, and name both well.",
            de: "Links zum Hingehen, Buttons zum Tun verwenden und beide gut benennen.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "A **link** `<a href>` goes somewhere: another page or another place on this one. A **button** `<button>` does something: save, open, delete. Both are reached with the Tab key and used with Enter, a button also with the Space key. A `<div>` with a click handler can do none of that.",
                    de: "Ein **Link** `<a href>` führt irgendwohin: auf eine andere Seite oder an eine andere Stelle. Ein **Button** `<button>` tut etwas: speichern, öffnen, löschen. Beide erreicht man mit der Tab-Taste und benutzt sie mit Enter, einen Button auch mit der Leertaste. Ein `<div>` mit Klick-Handler kann nichts davon.",
                },
            },
            {
                kind: "code",
                lang: "html",
                code: '<a href="/cart">Your cart</a>\n<button type="button">Add to cart</button>',
            },
            {
                kind: "tip",
                text: {
                    en: 'Screen readers can list all links of a page on their own. Twenty links called "Click here" say nothing, so a link text names its target. Inside a form a button without `type` submits it: give every other button `type="button"`.',
                    de: 'Screenreader können alle Links einer Seite für sich auflisten. Zwanzig Links namens „Click here“ sagen nichts, also nennt ein Linktext sein Ziel. In einem Formular schickt ein Button ohne `type` es ab: Gib jedem anderen Button `type="button"`.',
                },
            },
        ],
        starter: { html: LINKS_HTML, css: LINKS_CSS },
        editable: ["html"],
        tasks: [
            {
                id: "link",
                prompt: {
                    en: "`Pricing` opens another page: make it a link to `/pricing`.",
                    de: "`Pricing` öffnet eine andere Seite: Mach daraus einen Link auf `/pricing`.",
                },
                checks: [{ kind: "name", sel: 'a[href="/pricing"]', match: "pricing", want: "`Pricing`" }],
            },
            {
                id: "button",
                prompt: {
                    en: '`Save draft` changes something here: make it a real button with `type="button"`.',
                    de: '`Save draft` ändert etwas auf dieser Seite: Mach daraus einen echten Button mit `type="button"`.',
                },
                checks: [
                    { kind: "exists", sel: "button[type=button], input[type=button]" },
                    {
                        kind: "name",
                        sel: "button[type=button], input[type=button]",
                        match: "save draft",
                        want: "`Save draft`",
                    },
                ],
            },
            {
                id: "text",
                prompt: {
                    en: "`Click here` says nothing by itself. Rewrite the text of the `/guide` link so it names what opens, with the word `guide`.",
                    de: "`Click here` sagt für sich nichts. Schreib den Text des Links auf `/guide` so um, dass er nennt, was sich öffnet, mit dem Wort `guide`.",
                },
                checks: [
                    {
                        kind: "name",
                        sel: 'a[href="/guide"]',
                        match: "^(?!(click )?here\\b).*guide",
                        say: {
                            en: "The text of the `/guide` link should say what it opens, with the word `guide`, and not start with `Click here`.",
                            de: "Der Text des Links auf `/guide` soll sagen, was sich öffnet, mit dem Wort `guide`, und nicht mit `Click here` beginnen.",
                        },
                    },
                ],
            },
        ],
        hints: [
            {
                en: "Ask for each one: does it take me somewhere (link), or does it do something (button)?",
                de: "Frag bei jedem: Bringt es mich irgendwohin (Link) oder tut es etwas (Button)?",
            },
            {
                en: "A link needs `href`, or it is no link for the keyboard. The `onclick` can go.",
                de: "Ein Link braucht `href`, sonst ist er für die Tastatur keiner. Das `onclick` kann weg.",
            },
            {
                en: '`<a href="/pricing">Pricing</a> <button type="button">Save draft</button>`',
                de: '`<a href="/pricing">Pricing</a> <button type="button">Save draft</button>`',
            },
        ],
        solution: { html: LINKS_SOLUTION },
        wrong: [
            {
                html: LINKS_SOLUTION.replace(
                    '<button type="button" class="fake">Save draft</button>',
                    '<div role="button" tabindex="0" class="fake">Save draft</div>',
                ),
                why: "role=button gives no keyboard behaviour: a real button does",
            },
            { html: LINKS_SOLUTION.replace('<a href="/pricing">', "<a>"), why: "a link without href" },
            {
                html: LINKS_SOLUTION.replace("Read the trail guide", "Read more"),
                why: "a link text that names nothing",
            },
            {
                html: LINKS_SOLUTION.replace("Read the trail guide", "Click here for the guide"),
                why: "still starts with click here",
            },
        ],
    },

    // ── 6. alt text ───────────────────────────────────────────────────────────────────────────────
    {
        id: "html-alt-text",
        title: { en: "Words for pictures: alt", de: "Worte für Bilder: alt" },
        goal: {
            en: "Describe informative images, silence decorative ones and name image links.",
            de: "Informative Bilder beschreiben, dekorative stumm schalten und Bildlinks benennen.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "`alt` is the text that stands in for an image: screen readers read it aloud, and it shows when the picture does not load. Write what the image **says in this place**, in a few words.",
                    de: "`alt` ist der Text, der ein Bild vertritt: Screenreader lesen ihn vor, und er erscheint, wenn das Bild nicht lädt. Schreib in wenigen Worten, was das Bild **an dieser Stelle sagt**.",
                },
            },
            {
                kind: "p",
                text: {
                    en: 'A purely decorative image gets an empty `alt=""`: screen readers then skip it. Without any `alt` they may read out the file name instead.',
                    de: 'Ein rein dekoratives Bild bekommt ein leeres `alt=""`: Screenreader überspringen es dann. Ganz ohne `alt` lesen sie womöglich den Dateinamen vor.',
                },
            },
            {
                kind: "code",
                lang: "html",
                code: '<img src="cat.svg" alt="A grey cat asleep on a windowsill">\n<img src="divider.svg" alt="">\n<a href="/"><img src="logo.svg" alt="Book Club home"></a>',
            },
            {
                kind: "tip",
                text: {
                    en: 'When an image is the only content of a link or button, its `alt` is the name of that link: say where it leads, not what the drawing shows. "Image of" is not needed.',
                    de: "Ist ein Bild der einzige Inhalt eines Links oder Buttons, ist sein `alt` der Name dafür: Sag, wohin er führt, nicht was die Zeichnung zeigt. „Image of“ braucht es nicht.",
                },
            },
        ],
        starter: { html: BRUNO_HTML, css: `${BASE}img {\n  display: block;\n}\n` },
        editable: ["html"],
        tasks: [
            {
                id: "photo",
                prompt: {
                    en: "`IMG_0042` helps nobody. Give Bruno's photo an `alt` that says it shows a dog.",
                    de: "`IMG_0042` hilft niemandem. Gib Brunos Foto ein `alt`, das sagt, dass es einen Hund zeigt.",
                },
                checks: [
                    {
                        kind: "name",
                        sel: 'img[src$="dog.svg"]',
                        match: "dog|puppy|hund|perro|c[aã]o\\b|cachorr|köpek|कुत्त|سگ",
                        say: {
                            en: "The `alt` of the photo should say that it shows a dog.",
                            de: "Das `alt` des Fotos soll sagen, dass es einen Hund zeigt.",
                        },
                    },
                ],
            },
            {
                id: "decoration",
                prompt: {
                    en: "The wavy line is decoration: give it an empty `alt`.",
                    de: "Die Wellenlinie ist Dekoration: Gib ihr ein leeres `alt`.",
                },
                checks: [
                    {
                        kind: "exists",
                        sel: 'img[src$="wave.svg"][alt=""], img[src$="wave.svg"][role="presentation"], img[src$="wave.svg"][role="none"], img[src$="wave.svg"][aria-hidden="true"]',
                        say: {
                            en: 'The wavy line needs `alt=""`, so that screen readers skip it.',
                            de: 'Die Wellenlinie braucht `alt=""`, damit Screenreader sie überspringen.',
                        },
                    },
                ],
            },
            {
                id: "logo",
                prompt: {
                    en: "The paw logo is a link to the start page. Give it an `alt` that says so, such as `Paw Shop home`.",
                    de: "Das Pfoten-Logo ist ein Link zur Startseite. Gib ihm ein `alt`, das das sagt, etwa `Paw Shop home`.",
                },
                checks: [
                    {
                        kind: "name",
                        sel: 'a[href="/"]',
                        match: HOME,
                        say: {
                            en: "The logo link should say where it leads, such as `Paw Shop home`.",
                            de: "Der Logo-Link soll sagen, wohin er führt, etwa `Paw Shop home`.",
                        },
                    },
                ],
            },
        ],
        hints: [
            {
                en: "All three images need an `alt` attribute, each with a different kind of text.",
                de: "Alle drei Bilder brauchen ein `alt`-Attribut, jedes mit einer anderen Art von Text.",
            },
            {
                en: 'Decoration: `alt=""` with nothing between the quotes, not even a space.',
                de: 'Dekoration: `alt=""` mit nichts zwischen den Anführungszeichen, auch kein Leerzeichen.',
            },
            {
                en: '`alt="A brown dog"` · `alt=""` · `alt="Paw Shop home"`',
                de: '`alt="A brown dog"` · `alt=""` · `alt="Paw Shop home"`',
            },
        ],
        solution: { html: BRUNO_SOLUTION },
        wrong: [
            {
                html: BRUNO_SOLUTION.replace("Bruno, a brown dog with floppy ears", "photo"),
                why: "says only that it is a photo",
            },
            { html: BRUNO_SOLUTION.replace('alt=""', 'alt="wavy line"'), why: "decoration read out loud" },
            { html: BRUNO_SOLUTION.replace("Paw Shop home", "logo"), why: "the link is called logo" },
            { html: BRUNO_SOLUTION.replace(' alt=""', ""), why: "no alt at all" },
        ],
    },

    // ── 7. form labels ────────────────────────────────────────────────────────────────────────────
    {
        id: "html-form-labels",
        title: { en: "Forms: a label for every field", de: "Formulare: ein Label für jedes Feld" },
        goal: {
            en: "Label fields, pick the right input type and submit with a real button.",
            de: "Felder beschriften, den richtigen Eingabetyp wählen und mit einem echten Button absenden.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "Every field needs a name that stays visible: a `<label>`. Connect it with `for` and the field's `id`, or put the field inside the label. A click on the label then focuses the field, and screen readers read the label when the field gets focus.",
                    de: "Jedes Feld braucht einen Namen, der sichtbar bleibt: ein `<label>`. Verbinde es über `for` mit der `id` des Feldes oder leg das Feld ins Label. Ein Klick aufs Label setzt dann den Fokus ins Feld, und Screenreader lesen das Label vor, wenn das Feld den Fokus bekommt.",
                },
            },
            {
                kind: "p",
                text: {
                    en: "`type` picks the fitting keyboard and check: `email`, `password`, `tel`, `number`. `autocomplete` lets the browser fill in what it knows. A `<button>` inside a `<form>` sends it.",
                    de: "`type` wählt die passende Tastatur und Prüfung: `email`, `password`, `tel`, `number`. Mit `autocomplete` füllt der Browser aus, was er weiß. Ein `<button>` in einem `<form>` schickt es ab.",
                },
            },
            {
                kind: "code",
                lang: "html",
                code: '<label for="city">City</label>\n<input id="city" type="text">\n\n<label>\n  Phone\n  <input type="tel" autocomplete="tel">\n</label>',
            },
            {
                kind: "tip",
                text: {
                    en: "A `placeholder` is not a label: it vanishes as soon as you type and is often pale grey. A `<p>` above a field looks like a label but is not connected to it.",
                    de: "Ein `placeholder` ist kein Label: Er verschwindet beim Tippen und ist oft blassgrau. Ein `<p>` über einem Feld sieht aus wie ein Label, ist aber nicht damit verbunden.",
                },
            },
        ],
        starter: { html: ACCOUNT_HTML, css: ACCOUNT_CSS },
        editable: ["html"],
        tasks: [
            {
                id: "labels",
                prompt: {
                    en: "Give all three fields a visible `<label>`: `Name`, `Email` and `Password`.",
                    de: "Gib allen drei Feldern ein sichtbares `<label>`: `Name`, `Email` und `Password`.",
                },
                checks: [
                    { kind: "exists", sel: FIELDS, min: 3, max: 3 },
                    { kind: "label", sel: FIELDS },
                    { kind: "name", sel: FIELDS, nth: 0, match: "name", want: "`Name`" },
                    { kind: "name", sel: FIELDS, nth: 1, match: "e-?mail", want: "`Email`" },
                    { kind: "name", sel: FIELDS, nth: 2, match: "password", want: "`Password`" },
                ],
            },
            {
                id: "types",
                prompt: {
                    en: 'Use the right `type` for email and password, and `autocomplete="email"` on the email field.',
                    de: 'Nimm den richtigen `type` für E-Mail und Passwort und `autocomplete="email"` am E-Mail-Feld.',
                },
                checks: [
                    { kind: "exists", sel: "input[type=email]" },
                    { kind: "attr", sel: "input[type=email]", attr: "autocomplete", is: "email" },
                    { kind: "exists", sel: "input[type=password]" },
                ],
            },
            {
                id: "submit",
                prompt: {
                    en: "Replace the fake `Create account` with a button that sends the form.",
                    de: "Ersetze das falsche `Create account` durch einen Button, der das Formular abschickt.",
                },
                checks: [
                    {
                        kind: "exists",
                        sel: SUBMIT,
                        say: {
                            en: "The form has no button that sends it yet.",
                            de: "Das Formular hat noch keinen Button, der es abschickt.",
                        },
                    },
                    { kind: "name", sel: SUBMIT, match: "create account", want: "`Create account`" },
                ],
            },
        ],
        hints: [
            {
                en: "Three fields, three `<label>` elements. The `for` of a label must be exactly the `id` of its field.",
                de: "Drei Felder, drei `<label>`-Elemente. Das `for` eines Labels muss genau die `id` seines Feldes sein.",
            },
            {
                en: '`type="email"` and `type="password"` replace `type="text"`. A `<button>` in a form submits it without more ado.',
                de: '`type="email"` und `type="password"` ersetzen `type="text"`. Ein `<button>` in einem Formular schickt es einfach ab.',
            },
            {
                en: '`<label for="email">Email</label> <input id="email" type="email" autocomplete="email"> <button>Create account</button>`',
                de: '`<label for="email">Email</label> <input id="email" type="email" autocomplete="email"> <button>Create account</button>`',
            },
        ],
        solution: { html: ACCOUNT_SOLUTION },
        wrong: [
            {
                html: ACCOUNT_SOLUTION.replace(/<label for="\w+">(\w+)<\/label>/g, "<p>$1</p>"),
                why: "paragraphs are not connected to the fields",
            },
            {
                html: ACCOUNT_SOLUTION.replace('<label for="name">Name</label>', "").replace(
                    'id="name"',
                    'id="name" placeholder="Name"',
                ),
                why: "a placeholder is not a label",
            },
            { html: ACCOUNT_SOLUTION.replace('for="email"', 'for="mail"'), why: "for and id do not match" },
            {
                html: ACCOUNT_SOLUTION.replace("<button>", '<button type="button">'),
                why: "a button that does not submit",
            },
        ],
    },

    // ── 8. groups, hints, required ────────────────────────────────────────────────────────────────
    {
        id: "html-form-groups",
        title: { en: "Choices, hints and required fields", de: "Auswahl, Hinweise und Pflichtfelder" },
        goal: {
            en: "Group radio buttons under a question, require a field and attach its hint.",
            de: "Radiobuttons unter einer Frage gruppieren, ein Feld verpflichtend machen und seinen Hinweis anhängen.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "Radio buttons that answer one question belong in a `<fieldset>` whose `<legend>` asks it. They share one `name`, so only one can be chosen, and each has a label of its own.",
                    de: "Radiobuttons, die eine Frage beantworten, gehören in ein `<fieldset>`, dessen `<legend>` die Frage stellt. Sie teilen sich einen `name`, damit nur einer gewählt werden kann, und jeder hat sein eigenes Label.",
                },
            },
            {
                kind: "p",
                text: {
                    en: "`required` makes the browser stop an empty submit. For a hint under a field, point `aria-describedby` at the hint's `id`: it is read out after the label.",
                    de: "Mit `required` verhindert der Browser ein leeres Absenden. Für einen Hinweis unter einem Feld zeigt `aria-describedby` auf die `id` des Hinweises: Er wird nach dem Label vorgelesen.",
                },
            },
            {
                kind: "code",
                lang: "html",
                code: '<fieldset>\n  <legend>Size</legend>\n  <label><input type="radio" name="size"> Small</label>\n  <label><input type="radio" name="size"> Large</label>\n</fieldset>\n<input id="pin" required aria-describedby="pin-help">\n<p id="pin-help">Four digits.</p>',
            },
            {
                kind: "tip",
                text: {
                    en: 'This is ARIA used well: HTML has no element that says "this paragraph explains that field". A click on a label also ticks its checkbox, which helps everyone with a small screen.',
                    de: "So ist ARIA richtig eingesetzt: HTML hat kein Element, das sagt „dieser Absatz erklärt jenes Feld“. Ein Klick aufs Label hakt auch die Checkbox an, was auf kleinen Bildschirmen allen hilft.",
                },
            },
        ],
        starter: { html: SIGNUP_HTML, css: SIGNUP_CSS },
        editable: ["html"],
        tasks: [
            {
                id: "group",
                prompt: {
                    en: 'Put both radios in a `<fieldset>` with the `<legend>` `Plan`, give both `name="plan"` and each its own label.',
                    de: 'Leg beide Radiobuttons in ein `<fieldset>` mit der `<legend>` `Plan`, gib beiden `name="plan"` und jedem ein eigenes Label.',
                },
                checks: [
                    { kind: "name", sel: "fieldset", match: "plan", want: "`Plan`" },
                    { kind: "exists", sel: 'fieldset input[type=radio][name="plan"]', min: 2, max: 2 },
                    { kind: "label", sel: "input[type=radio]" },
                    { kind: "name", sel: "input[type=radio]", nth: 0, match: "free", want: "`Free`" },
                    { kind: "name", sel: "input[type=radio]", nth: 1, match: "pro", want: "`Pro`" },
                ],
            },
            {
                id: "password",
                prompt: {
                    en: "Make the password `required` and connect the hint to it with `aria-describedby`.",
                    de: "Mach das Passwort zum Pflichtfeld (`required`) und verbinde den Hinweis mit `aria-describedby` damit.",
                },
                checks: [
                    { kind: "attr", sel: "input[type=password]", attr: "required" },
                    { kind: "label", sel: "input[type=password]" },
                    {
                        kind: "description",
                        sel: "input[type=password]",
                        match: "8 characters",
                        want: "`At least 8 characters.`",
                    },
                ],
            },
            {
                id: "terms",
                prompt: {
                    en: "The checkbox needs a label too, so a click on the words ticks it.",
                    de: "Auch die Checkbox braucht ein Label, damit ein Klick auf die Wörter sie anhakt.",
                },
                checks: [
                    { kind: "label", sel: "input[type=checkbox]" },
                    { kind: "name", sel: "input[type=checkbox]", match: "terms", want: "`I accept the terms`" },
                ],
            },
        ],
        hints: [
            {
                en: "The `<div>Plan</div>` becomes the `<legend>`, the first thing inside the `<fieldset>`.",
                de: "Aus `<div>Plan</div>` wird die `<legend>`, das Erste innerhalb des `<fieldset>`.",
            },
            {
                en: "The hint needs an `id`, and the field names that `id` in `aria-describedby`.",
                de: "Der Hinweis braucht eine `id`, und das Feld nennt diese `id` in `aria-describedby`.",
            },
            {
                en: '`<input id="pw" type="password" required aria-describedby="pw-hint"> <p class="hint" id="pw-hint">…</p>`',
                de: '`<input id="pw" type="password" required aria-describedby="pw-hint"> <p class="hint" id="pw-hint">…</p>`',
            },
        ],
        solution: { html: SIGNUP_SOLUTION },
        wrong: [
            {
                html: SIGNUP_SOLUTION.replace("<fieldset>", "<div>")
                    .replace("</fieldset>", "</div>")
                    .replace("<legend>Plan</legend>", "<b>Plan</b>"),
                why: "a bold line does not name the group",
            },
            {
                html: SIGNUP_SOLUTION.replace('name="plan" value="pro"', 'name="pro" value="pro"'),
                why: "two names: both radios can be chosen",
            },
            { html: SIGNUP_SOLUTION.replace(' aria-describedby="pw-hint"', ""), why: "the hint is not connected" },
            {
                html: SIGNUP_SOLUTION.replace(
                    '<label><input type="checkbox"> I accept the terms</label>',
                    '<input type="checkbox" aria-label="I accept the terms"> I accept the terms',
                ),
                why: "aria-label gives a name, but the words can not be clicked",
            },
        ],
    },

    // ── 9. keyboard and focus ─────────────────────────────────────────────────────────────────────
    {
        id: "html-keyboard",
        title: { en: "Keyboard and focus", de: "Tastatur und Fokus" },
        goal: {
            en: "Make every control reachable with Tab, show where the focus is and add a skip link.",
            de: "Jedes Bedienelement mit Tab erreichbar machen, den Fokus sichtbar machen und einen Skip-Link ergänzen.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "Many people use a page without a mouse: Tab moves from control to control, Shift+Tab back, Enter activates. Links, buttons and form fields take part by themselves, in the order they stand in the HTML.",
                    de: "Viele bedienen eine Seite ohne Maus: Tab springt von Bedienelement zu Bedienelement, Shift+Tab zurück, Enter löst aus. Links, Buttons und Formularfelder machen von selbst mit, in der Reihenfolge, in der sie im HTML stehen.",
                },
            },
            {
                kind: "p",
                text: {
                    en: "They must also **see** where they are: never remove the focus outline without a replacement, style `:focus-visible` instead. A **skip link**, the first thing on the page, lets them jump past the menu.",
                    de: "Sie müssen auch **sehen**, wo sie sind: Entferne den Fokusrahmen nie ersatzlos, sondern gestalte `:focus-visible`. Ein **Skip-Link** ganz am Anfang der Seite überspringt das Menü.",
                },
            },
            {
                kind: "code",
                lang: "html",
                code: '<a href="#story">Skip to the story</a>\n<nav>…</nav>\n<main id="story">…</main>',
            },
            { kind: "code", lang: "css", code: "a:focus-visible {\n  outline: 3px solid #b45309;\n}" },
            {
                kind: "tip",
                text: {
                    en: '`tabindex="0"` adds an element to the Tab order, `-1` takes it out. Numbers above 0 jump the queue and confuse everyone: do not use them.',
                    de: '`tabindex="0"` nimmt ein Element in die Tab-Reihenfolge auf, `-1` heraus. Zahlen über 0 drängeln sich vor und verwirren alle: Verwende sie nicht.',
                },
            },
        ],
        starter: { html: NEWS_HTML, css: NEWS_CSS },
        editable: ["html", "css"],
        tasks: [
            {
                id: "reach",
                prompt: {
                    en: "Make `Subscribe` a real button and remove the positive `tabindex`.",
                    de: "Mach aus `Subscribe` einen echten Button und entferne den positiven `tabindex`.",
                },
                checks: [
                    {
                        kind: "exists",
                        sel: BUTTONS,
                        say: {
                            en: "`Subscribe` is still no button: the Tab key skips it.",
                            de: "`Subscribe` ist noch kein Button: Die Tab-Taste überspringt ihn.",
                        },
                    },
                    { kind: "name", sel: BUTTONS, match: "subscribe", want: "`Subscribe`" },
                    { kind: "focusable", sel: `${BUTTONS}, input, a[href]` },
                    {
                        kind: "exists",
                        sel: '[tabindex]:not([tabindex="0"], [tabindex="-1"])',
                        min: 0,
                        max: 0,
                        say: {
                            en: "There is still a `tabindex` with a number above 0.",
                            de: "Es gibt noch einen `tabindex` mit einer Zahl über 0.",
                        },
                    },
                ],
            },
            {
                id: "ring",
                prompt: {
                    en: "Links and the button get a `:focus-visible` outline at least `2px` wide.",
                    de: "Links und Button bekommen bei `:focus-visible` eine mindestens `2px` breite Outline.",
                },
                checks: [
                    {
                        kind: "state",
                        state: "focus-visible",
                        sel: "a",
                        prop: "outline-style",
                        match: OUTLINE_STYLE,
                        want: "solid",
                    },
                    {
                        kind: "state",
                        state: "focus-visible",
                        sel: "a",
                        prop: "outline-width",
                        match: OUTLINE_WIDTH,
                        want: "3px",
                    },
                    {
                        kind: "state",
                        state: "focus-visible",
                        sel: `${BUTTONS}, .btn`,
                        prop: "outline-style",
                        match: OUTLINE_STYLE,
                        want: "solid",
                    },
                    {
                        kind: "state",
                        state: "focus-visible",
                        sel: `${BUTTONS}, .btn`,
                        prop: "outline-width",
                        match: OUTLINE_WIDTH,
                        want: "3px",
                    },
                ],
            },
            {
                id: "skip",
                prompt: {
                    en: "Add a skip link `Skip to content` as the first Tab stop. It leads to `<main>` through its `id`.",
                    de: "Ergänze einen Skip-Link `Skip to content` als ersten Tab-Halt. Er führt über eine `id` zum `<main>`.",
                },
                checks: [{ kind: "skip-link" }],
            },
        ],
        hints: [
            {
                en: 'A `<button>` is in the Tab order without any attribute. Keep `class="btn"` on it.',
                de: 'Ein `<button>` ist ohne jedes Attribut in der Tab-Reihenfolge. Lass `class="btn"` daran.',
            },
            {
                en: "One rule can cover both: `a:focus-visible, button:focus-visible { … }`.",
                de: "Eine Regel kann beide abdecken: `a:focus-visible, button:focus-visible { … }`.",
            },
            {
                en: '`<a href="#content">Skip to content</a>` before the `<nav>`, and `<main id="content">`.',
                de: '`<a href="#content">Skip to content</a>` vor das `<nav>` und `<main id="content">`.',
            },
        ],
        solution: { html: NEWS_SOLUTION_HTML, css: NEWS_SOLUTION_CSS },
        wrong: [
            {
                html: NEWS_SOLUTION_HTML.replace(
                    '<button type="button" class="btn">Subscribe</button>',
                    '<div class="btn" tabindex="0">Subscribe</div>',
                ),
                css: NEWS_SOLUTION_CSS,
                why: "a focusable div is still no button",
            },
            { html: NEWS_SOLUTION_HTML, why: "the outline is still removed" },
            {
                html: NEWS_SOLUTION_HTML.replace('<a href="#content">Skip to content</a>\n', "").replace(
                    "</nav>",
                    '</nav>\n<a href="#content">Skip to content</a>',
                ),
                css: NEWS_SOLUTION_CSS,
                why: "a skip link after the menu skips nothing",
            },
            {
                html: NEWS_SOLUTION_HTML.replace('<main id="content">', "<main>"),
                css: NEWS_SOLUTION_CSS,
                why: "the link points at nothing",
            },
        ],
    },

    // ── 10. ARIA ──────────────────────────────────────────────────────────────────────────────────
    {
        id: "html-aria",
        title: { en: "ARIA, only where needed", de: "ARIA nur, wo es nötig ist" },
        goal: {
            en: "Name icon buttons, mark the current page and drop ARIA that HTML already covers.",
            de: "Icon-Buttons benennen, die aktuelle Seite markieren und ARIA streichen, das HTML schon abdeckt.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: 'ARIA attributes change what a screen reader hears and nothing else: no focus, no keyboard, no looks. So the first rule is to use the HTML element. A `<button>` needs no `role="button"`, and a `<div role="button">` still ignores Enter.',
                    de: 'ARIA-Attribute ändern, was ein Screenreader vorliest, und sonst nichts: kein Fokus, keine Tastatur, kein Aussehen. Die erste Regel ist deshalb, das HTML-Element zu nehmen. Ein `<button>` braucht kein `role="button"`, und ein `<div role="button">` reagiert trotzdem nicht auf Enter.',
                },
            },
            {
                kind: "p",
                text: {
                    en: 'ARIA helps where HTML has nothing: `aria-label` names a button that only shows an icon, `aria-hidden="true"` hides the icon itself, `aria-current="page"` marks the link of the page you are on.',
                    de: 'ARIA hilft, wo HTML nichts hat: `aria-label` benennt einen Button, der nur ein Symbol zeigt, `aria-hidden="true"` blendet das Symbol selbst aus, `aria-current="page"` markiert den Link der Seite, auf der man ist.',
                },
            },
            {
                kind: "code",
                lang: "html",
                code: '<button type="button" aria-label="Delete">\n  <span aria-hidden="true">🗑</span>\n</button>\n<a href="/docs" aria-current="page">Docs</a>',
            },
            {
                kind: "tip",
                text: {
                    en: "For something that opens and closes, `<details>` with `<summary>` beats any `<div>` with `aria-expanded`: keyboard and screen reader support are built in, without a line of script.",
                    de: "Für etwas, das auf- und zugeht, schlägt `<details>` mit `<summary>` jedes `<div>` mit `aria-expanded`: Tastatur- und Screenreader-Unterstützung sind eingebaut, ohne eine Zeile Skript.",
                },
            },
        ],
        starter: {
            html: INBOX_HTML,
            css: `${BASE}nav {
  display: flex;
  gap: 12px;
}
[aria-current] {
  font-weight: bold;
}
.more {
  display: inline-block;
  padding: 4px 12px;
  border: 1px solid #9ca3af;
  border-radius: 6px;
}
`,
        },
        editable: ["html"],
        tasks: [
            {
                id: "names",
                prompt: {
                    en: "A screen reader reads the icon buttons as their symbols. Name them `Search` and `Close`, and hide both `.icon` spans from it.",
                    de: "Ein Screenreader liest bei den Icon-Buttons nur die Symbole vor. Nenne sie `Search` und `Close` und blende beide `.icon`-Spans für ihn aus.",
                },
                checks: [
                    { kind: "name", sel: "main button", nth: 0, match: "search", want: "`Search`" },
                    { kind: "name", sel: "main button", nth: 1, match: "close", want: "`Close`" },
                    { kind: "exists", sel: ".icon", min: 2 },
                    {
                        kind: "exists",
                        sel: '.icon:not([aria-hidden="true"], [aria-hidden="true"] *)',
                        min: 0,
                        max: 0,
                        say: {
                            en: 'An icon is still read out: give the `.icon` span `aria-hidden="true"`.',
                            de: 'Ein Symbol wird noch vorgelesen: Gib dem `.icon`-Span `aria-hidden="true"`.',
                        },
                    },
                ],
            },
            {
                id: "native",
                prompt: {
                    en: "Remove the roles HTML already has, and make `Load more` a real button.",
                    de: "Entferne die Rollen, die HTML schon mitbringt, und mach aus `Load more` einen echten Button.",
                },
                checks: [
                    {
                        kind: "exists",
                        sel: '[role="button"], nav[role]',
                        min: 0,
                        max: 0,
                        say: {
                            en: "An element still has a `role` that the right tag gives by itself.",
                            de: "Ein Element hat noch eine `role`, die das richtige Tag von selbst mitbringt.",
                        },
                    },
                    { kind: "exists", sel: "main button", min: 3 },
                    { kind: "name", sel: "main button", nth: 2, match: "load more", want: "`Load more`" },
                ],
            },
            {
                id: "current",
                prompt: {
                    en: 'You are in the inbox: mark that link, and only that one, with `aria-current="page"`.',
                    de: 'Du bist im Posteingang: Markiere diesen Link, und nur diesen, mit `aria-current="page"`.',
                },
                checks: [
                    { kind: "attr", sel: 'nav a[href="/inbox"]', attr: "aria-current", is: "page" },
                    { kind: "exists", sel: "nav a[aria-current]", max: 1 },
                ],
            },
        ],
        hints: [
            {
                en: "`aria-label` goes on the button, `aria-hidden` on the span inside it.",
                de: "`aria-label` kommt an den Button, `aria-hidden` an den Span darin.",
            },
            {
                en: '`<nav>` and `<button>` bring their roles with them. `<div role="button">` becomes `<button type="button">`.',
                de: '`<nav>` und `<button>` bringen ihre Rolle mit. Aus `<div role="button">` wird `<button type="button">`.',
            },
            {
                en: '`<button type="button" aria-label="Search"><span class="icon" aria-hidden="true">🔍</span></button>`',
                de: '`<button type="button" aria-label="Search"><span class="icon" aria-hidden="true">🔍</span></button>`',
            },
        ],
        solution: { html: INBOX_SOLUTION },
        wrong: [
            {
                html: INBOX_SOLUTION.replace('aria-label="Search"', 'title="Search"'),
                why: "a title is a tooltip for the mouse, not a reliable name",
            },
            {
                html: INBOX_SOLUTION.replace('aria-label="Search">', ">").replace(
                    'aria-hidden="true">🔍',
                    'aria-label="Search">🔍',
                ),
                why: "aria-label on a span does not name the button",
            },
            { html: INBOX_SOLUTION.replace("<nav>", '<nav role="navigation">'), why: "a role the element already has" },
            {
                html: INBOX_SOLUTION.replace('<a href="/archive">', '<a href="/archive" aria-current="page">'),
                why: "two current pages",
            },
        ],
    },

    // ── 11. contrast ──────────────────────────────────────────────────────────────────────────────
    {
        id: "html-contrast",
        title: { en: "Contrast and colour", de: "Kontrast und Farbe" },
        goal: {
            en: "Reach the WCAG contrast ratios and never rely on colour alone.",
            de: "Die Kontrastwerte der WCAG erreichen und sich nie nur auf Farbe verlassen.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "Text has to stand out from what is behind it. WCAG measures this as a contrast ratio from 1:1 (invisible) to 21:1 (black on white). Normal text needs at least **4.5:1**, large text (24px, or 18.66px bold) at least **3:1**.",
                    de: "Text muss sich von seinem Hintergrund abheben. Die WCAG misst das als Kontrastverhältnis von 1:1 (unsichtbar) bis 21:1 (Schwarz auf Weiß). Normaler Text braucht mindestens **4.5:1**, großer Text (24px oder 18.66px fett) mindestens **3:1**.",
                },
            },
            {
                kind: "code",
                lang: "css",
                code: ".meta  { color: #4b5563; background: #fff; }\n.label { color: #fff; background: #1d4ed8; }",
            },
            {
                kind: "tip",
                text: {
                    en: "Never let colour carry a message alone: about 1 man in 12 cannot tell all colours apart. A link inside a text keeps its underline, an error gets words and not only red. The Frontend rules page has a contrast checker.",
                    de: "Lass nie allein die Farbe eine Aussage tragen: Etwa 1 von 12 Männern kann nicht alle Farben unterscheiden. Ein Link im Fließtext behält seine Unterstreichung, ein Fehler bekommt Worte und nicht nur Rot. Auf der Seite Frontend-Regeln gibt es einen Kontrast-Checker.",
                },
            },
        ],
        starter: { html: TRIAL_HTML, css: trialCss("#a8a8a8", "#9ca3af", "#f59e0b", "none") },
        editable: ["css"],
        tasks: [
            {
                id: "text",
                prompt: {
                    en: "The grey `.note` and `.tag` are hard to read. Darken their text to at least 4.5:1.",
                    de: "Das graue `.note` und `.tag` sind schwer zu lesen. Mach ihren Text dunkel genug für mindestens 4.5:1.",
                },
                checks: [
                    { kind: "contrast", sel: ".note", min: 4.5 },
                    { kind: "contrast", sel: ".tag", min: 4.5 },
                ],
            },
            {
                id: "button",
                prompt: {
                    en: "White on this orange reaches only about 2:1. Get `.upgrade` to at least 4.5:1.",
                    de: "Weiß auf diesem Orange erreicht nur etwa 2:1. Bring `.upgrade` auf mindestens 4.5:1.",
                },
                checks: [{ kind: "contrast", sel: ".upgrade", min: 4.5 }],
            },
            {
                id: "link",
                prompt: {
                    en: "The link inside the note differs only by colour. Underline it.",
                    de: "Der Link im Hinweis unterscheidet sich nur durch die Farbe. Unterstreiche ihn.",
                },
                checks: [{ kind: "style", sel: ".note a", prop: "text-decoration-line", is: "underline" }],
            },
        ],
        hints: [
            {
                en: "On a light background, darker text means more contrast. `#4b5563` is a grey that is dark enough.",
                de: "Auf hellem Hintergrund bedeutet dunklerer Text mehr Kontrast. `#4b5563` ist ein Grau, das dunkel genug ist.",
            },
            {
                en: "For the button, darken the orange (`#b45309`) or use a very dark text colour.",
                de: "Beim Button machst du das Orange dunkler (`#b45309`) oder nimmst eine sehr dunkle Textfarbe.",
            },
            {
                en: "`.note { color: #4b5563; }` `.tag { color: #4b5563; }` `.upgrade { background: #b45309; }` `.note a { text-decoration: underline; }`",
                de: "`.note { color: #4b5563; }` `.tag { color: #4b5563; }` `.upgrade { background: #b45309; }` `.note a { text-decoration: underline; }`",
            },
        ],
        solution: { css: trialCss("#4b5563", "#4b5563", "#b45309", "underline") },
        wrong: [
            { css: trialCss("#888888", "#4b5563", "#b45309", "underline"), why: "3.5:1 is not enough for normal text" },
            {
                css: trialCss("#4b5563", "#6b7280", "#b45309", "underline"),
                why: "this grey reaches 4.39:1 on the light grey",
            },
            { css: trialCss("#4b5563", "#4b5563", "#ea580c", "underline"), why: "white on this orange is 3.6:1" },
            { css: trialCss("#4b5563", "#4b5563", "#b45309", "none"), why: "the link still differs only by colour" },
        ],
    },
];

// ── Capstones ─────────────────────────────────────────────────────────────────────────────────────

const KITCHEN_HTML = `<div class="top">
  <strong>Tiny Kitchen</strong>
  <div class="menu"><a href="/recipes">Recipes</a> <a href="/about">About</a></div>
</div>
<div class="content">
  <div class="title">Pancakes</div>
  <img src="pancakes.svg" width="200" height="120">
  <div class="sub">Ingredients</div>
  <div><div>Flour</div><div>Milk</div><div>Eggs</div></div>
  <div class="sub">Method</div>
  <div><div>Mix.</div><div>Rest.</div><div>Fry.</div></div>
</div>
<div class="bottom">© Tiny Kitchen</div>`;

const KITCHEN_SOLUTION = `<header class="top">
  <strong>Tiny Kitchen</strong>
  <nav class="menu"><a href="/recipes">Recipes</a> <a href="/about">About</a></nav>
</header>
<main class="content">
  <h1>Pancakes</h1>
  <img src="pancakes.svg" width="200" height="120" alt="A stack of pancakes with butter">
  <h2>Ingredients</h2>
  <ul><li>Flour</li><li>Milk</li><li>Eggs</li></ul>
  <h2>Method</h2>
  <ol><li>Mix.</li><li>Rest.</li><li>Fry.</li></ol>
</main>
<footer class="bottom">© Tiny Kitchen</footer>`;

const TABLE_HTML = `<h1>Book a table</h1>
<form>
  <p>Your name</p>
  <input type="text">
  <input type="text" placeholder="Email">
  <p class="hint">We confirm by email within an hour.</p>
  <div>Seating</div>
  <div><input type="radio" value="in"> Inside</div>
  <div><input type="radio" value="out"> Outside</div>
  <div class="send">Book</div>
</form>`;

const TABLE_SOLUTION = `<main>
  <h1>Book a table</h1>
  <form>
    <label>Your name <input type="text" autocomplete="name" required></label>
    <label for="email">Email</label>
    <input id="email" type="email" required aria-describedby="email-hint">
    <p class="hint" id="email-hint">We confirm by email within an hour.</p>
    <fieldset>
      <legend>Seating</legend>
      <label><input type="radio" name="seat" value="in"> Inside</label>
      <label><input type="radio" name="seat" value="out"> Outside</label>
    </fieldset>
    <button>Book</button>
  </form>
</main>`;

const NOTES_HTML = `<div class="bar">
  <a href="/all">All</a>
  <a href="/shared">Shared</a>
</div>
<div class="content">
  <h3>My notes</h3>
  <div class="add"><span class="icon">＋</span></div>
  <p class="meta">Last edited today. <a href="/history">Here</a></p>
</div>`;

const NOTES_CSS = `${BASE}a,
button {
  outline: none;
}
.bar {
  display: flex;
  gap: 12px;
}
.add {
  display: inline-block;
  padding: 6px 14px;
  border: 1px solid #9ca3af;
  border-radius: 8px;
  background: #fff;
  font: inherit;
}
.meta {
  color: #b4b4b4;
}
`;

const NOTES_SOLUTION_HTML = `<a href="#notes">Skip to notes</a>
<nav class="bar">
  <a href="/all" aria-current="page">All</a>
  <a href="/shared">Shared</a>
</nav>
<main class="content" id="notes">
  <h1>My notes</h1>
  <button type="button" class="add" aria-label="New note"><span class="icon" aria-hidden="true">＋</span></button>
  <p class="meta">Last edited today. <a href="/history">Version history</a></p>
</main>`;

const NOTES_SOLUTION_CSS = `${NOTES_CSS}a:focus-visible,
button:focus-visible {
  outline: 3px solid #b45309;
}
.meta {
  color: #4b5563;
}
`;

export const HTML_A11Y_CAPSTONES: readonly LevelContent[] = [
    // ── Capstone 1: a recipe page from div soup ───────────────────────────────────────────────────
    {
        id: "exam-html-a11y-1",
        title: { en: "From div soup to a page", de: "Vom Div-Salat zur Seite" },
        goal: {
            en: "Turn a recipe page made of divs into meaningful HTML.",
            de: "Aus einer Rezeptseite voller divs bedeutungsvolles HTML machen.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "The page looks fine and says nothing: everything is a `<div>`. Give every part the element that names it. Your `class` attributes may stay.",
                    de: "Die Seite sieht gut aus und sagt nichts: Alles ist ein `<div>`. Gib jedem Teil das Element, das ihn benennt. Die `class`-Attribute dürfen bleiben.",
                },
            },
            {
                kind: "tip",
                text: {
                    en: "Work from the outside in: the landmarks first, then headings, lists and the picture.",
                    de: "Arbeite von außen nach innen: erst die Landmarks, dann Überschriften, Listen und das Bild.",
                },
            },
        ],
        starter: {
            html: KITCHEN_HTML,
            css: `${BASE}.top {
  display: flex;
  justify-content: space-between;
}
.title {
  font-size: 28px;
  font-weight: bold;
}
`,
        },
        editable: ["html"],
        tasks: [
            {
                id: "landmarks",
                prompt: {
                    en: "A `<header>` with the menu as a `<nav>`, one `<main>` for the recipe, a `<footer>` for the copyright.",
                    de: "Ein `<header>` mit dem Menü als `<nav>`, ein `<main>` für das Rezept, ein `<footer>` für das Copyright.",
                },
                checks: [
                    { kind: "text", sel: "header", contains: "Tiny Kitchen" },
                    { kind: "exists", sel: "nav a", min: 2 },
                    { kind: "exists", sel: "main", max: 1 },
                    { kind: "text", sel: "main", contains: "Flour" },
                    { kind: "exists", sel: "main nav, main footer", min: 0, max: 0 },
                    { kind: "text", sel: "footer", contains: "©" },
                ],
            },
            {
                id: "headings",
                prompt: {
                    en: "`Pancakes` is the title of the page, `Ingredients` and `Method` start its sections.",
                    de: "`Pancakes` ist der Titel der Seite, `Ingredients` und `Method` beginnen ihre Abschnitte.",
                },
                checks: [
                    { kind: "text", sel: "h1", contains: "Pancakes" },
                    { kind: "exists", sel: "h2", min: 2, max: 2 },
                    { kind: "headings" },
                ],
            },
            {
                id: "lists",
                prompt: {
                    en: "The ingredients are a list without order, the method is one with order.",
                    de: "Die Zutaten sind eine Liste ohne Reihenfolge, die Zubereitung eine mit.",
                },
                checks: [
                    { kind: "exists", sel: "ul > li", min: 3, max: 3 },
                    { kind: "text", sel: "ul", contains: "Milk" },
                    { kind: "exists", sel: "ol > li", min: 3, max: 3 },
                    { kind: "text", sel: "ol", contains: "Rest" },
                ],
            },
            {
                id: "picture",
                prompt: {
                    en: "The picture gets an `alt` that says what it shows.",
                    de: "Das Bild bekommt ein `alt`, das sagt, was es zeigt.",
                },
                checks: [
                    {
                        kind: "name",
                        sel: "img",
                        match: "pancake|crêpe|crepe|pfannkuchen|panqueque|panqueca|tortita|krep|पैनकेक|پنکیک",
                        say: {
                            en: "The `alt` should say that the picture shows pancakes.",
                            de: "Das `alt` soll sagen, dass das Bild Pfannkuchen zeigt.",
                        },
                    },
                ],
            },
        ],
        hints: [
            {
                en: "Four landmark elements, then `<h1>` and `<h2>`, then `<ul>` and `<ol>` with `<li>`.",
                de: "Vier Landmark-Elemente, dann `<h1>` und `<h2>`, dann `<ul>` und `<ol>` mit `<li>`.",
            },
            {
                en: "Only one heading is the `<h1>`, and no level may be skipped.",
                de: "Nur eine Überschrift ist die `<h1>`, und keine Ebene darf fehlen.",
            },
        ],
        solution: { html: KITCHEN_SOLUTION },
        wrong: [
            { html: KITCHEN_SOLUTION.replace(/<(\/?)h2>/g, "<$1h3>"), why: "h3 under h1 skips a level" },
            {
                html: KITCHEN_SOLUTION.replace(' alt="A stack of pancakes with butter"', ""),
                why: "the picture has no alt",
            },
        ],
    },

    // ── Capstone 2: a booking form ────────────────────────────────────────────────────────────────
    {
        id: "exam-html-a11y-2",
        title: { en: "A booking form anyone can use", de: "Ein Buchungsformular für alle" },
        goal: {
            en: "Make a form work for keyboard and screen reader.",
            de: "Ein Formular für Tastatur und Screenreader bedienbar machen.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "A small booking form with no labels, no grouping and a fake button. Repair it.",
                    de: "Ein kleines Buchungsformular ohne Labels, ohne Gruppierung und mit einem falschen Button. Repariere es.",
                },
            },
            {
                kind: "tip",
                text: {
                    en: "Every field gets a label, related choices get a group, hints get connected.",
                    de: "Jedes Feld bekommt ein Label, zusammengehörige Auswahlen eine Gruppe, Hinweise eine Verbindung.",
                },
            },
        ],
        starter: {
            html: TABLE_HTML,
            css: `${BASE}form {
  display: grid;
  gap: 8px;
  max-width: 300px;
}
p {
  margin: 0;
}
.hint {
  font-size: 14px;
  color: #4b5563;
}
`,
        },
        editable: ["html"],
        tasks: [
            {
                id: "main",
                prompt: {
                    en: "The heading and the form are the content of the page: put them in a `<main>`.",
                    de: "Überschrift und Formular sind der Inhalt der Seite: Leg sie in ein `<main>`.",
                },
                checks: [
                    { kind: "exists", sel: "main > h1, main h1" },
                    { kind: "exists", sel: "main form" },
                ],
            },
            {
                id: "fields",
                prompt: {
                    en: "`Your name` and `Email` are visible labels of their fields. Both fields are `required`, the email one has the right `type`.",
                    de: "`Your name` und `Email` sind sichtbare Labels ihrer Felder. Beide Felder sind `required`, das E-Mail-Feld hat den richtigen `type`.",
                },
                checks: [
                    { kind: "label", sel: "input:not([type=radio], [type=submit], [type=button])" },
                    { kind: "name", sel: "input:not([type=radio])", nth: 0, match: "name", want: "`Your name`" },
                    { kind: "name", sel: "input[type=email]", match: "e-?mail", want: "`Email`" },
                    { kind: "exists", sel: "input:not([type=radio])[required]", min: 2 },
                ],
            },
            {
                id: "hint",
                prompt: {
                    en: "The line about the confirmation describes the email field.",
                    de: "Die Zeile zur Bestätigung beschreibt das E-Mail-Feld.",
                },
                checks: [
                    {
                        kind: "description",
                        sel: "input[type=email]",
                        match: "within an hour",
                        want: "`We confirm by email within an hour.`",
                    },
                ],
            },
            {
                id: "seating",
                prompt: {
                    en: '`Seating` is the question of the two radios: group them, give them `name="seat"` and a label each.',
                    de: '`Seating` ist die Frage zu den zwei Radiobuttons: Gruppiere sie, gib ihnen `name="seat"` und je ein Label.',
                },
                checks: [
                    { kind: "name", sel: "fieldset", match: "seating", want: "`Seating`" },
                    { kind: "exists", sel: 'fieldset input[type=radio][name="seat"]', min: 2, max: 2 },
                    { kind: "label", sel: "input[type=radio]" },
                ],
            },
            {
                id: "submit",
                prompt: { en: "`Book` sends the form.", de: "`Book` schickt das Formular ab." },
                checks: [
                    {
                        kind: "exists",
                        sel: SUBMIT,
                        say: {
                            en: "The form has no button that sends it yet.",
                            de: "Das Formular hat noch keinen Button, der es abschickt.",
                        },
                    },
                    { kind: "name", sel: SUBMIT, match: "book", want: "`Book`" },
                ],
            },
        ],
        hints: [
            {
                en: "Labels, `<fieldset>` with `<legend>`, `aria-describedby`, `<button>`.",
                de: "Labels, `<fieldset>` mit `<legend>`, `aria-describedby`, `<button>`.",
            },
            {
                en: "A label may wrap its field or point to it with `for`.",
                de: "Ein Label darf sein Feld umschließen oder mit `for` darauf zeigen.",
            },
        ],
        solution: { html: TABLE_SOLUTION },
        wrong: [
            {
                html: TABLE_SOLUTION.replace('<label for="email">Email</label>', "").replace(
                    'id="email"',
                    'id="email" placeholder="Email"',
                ),
                why: "a placeholder instead of a label",
            },
            {
                html: TABLE_SOLUTION.replace("<button>Book</button>", '<div class="send">Book</div>'),
                why: "a fake button",
            },
        ],
    },

    // ── Capstone 3: a notes app ───────────────────────────────────────────────────────────────────
    {
        id: "exam-html-a11y-3",
        title: { en: "A notes screen for keyboard and screen reader", de: "Notizen für Tastatur und Screenreader" },
        goal: {
            en: "Fix navigation, names, focus and contrast of a small app screen.",
            de: "Navigation, Namen, Fokus und Kontrast einer kleinen App-Ansicht reparieren.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "This screen works for a mouse and good eyes only. Change HTML and CSS until everyone can use it.",
                    de: "Diese Ansicht funktioniert nur mit Maus und guten Augen. Ändere HTML und CSS, bis alle sie benutzen können.",
                },
            },
            {
                kind: "tip",
                text: {
                    en: "Press Tab in your head: where does it stop, what would be read out, and can you see it?",
                    de: "Geh in Gedanken mit Tab durch: Wo hält es, was würde vorgelesen, und sieht man es?",
                },
            },
        ],
        starter: { html: NOTES_HTML, css: NOTES_CSS },
        editable: ["html", "css"],
        tasks: [
            {
                id: "structure",
                prompt: {
                    en: "The two links are the navigation (`All` is the current page), the rest is the `<main>` content with `My notes` as its `<h1>`.",
                    de: "Die zwei Links sind die Navigation (`All` ist die aktuelle Seite), der Rest ist der `<main>`-Inhalt mit `My notes` als `<h1>`.",
                },
                checks: [
                    { kind: "exists", sel: "nav a", min: 2 },
                    { kind: "attr", sel: 'nav a[href="/all"]', attr: "aria-current", is: "page" },
                    { kind: "text", sel: "main h1", contains: "My notes" },
                    { kind: "headings" },
                ],
            },
            {
                id: "skip",
                prompt: {
                    en: "A skip link is the first Tab stop and leads to `<main>`.",
                    de: "Ein Skip-Link ist der erste Tab-Halt und führt zum `<main>`.",
                },
                checks: [{ kind: "skip-link" }],
            },
            {
                id: "names",
                prompt: {
                    en: "The plus control is a button named `New note`, its symbol hidden from screen readers. The link `Here` says what it opens: history.",
                    de: "Das Plus ist ein Button namens `New note`, sein Symbol für Screenreader ausgeblendet. Der Link `Here` sagt, was er öffnet: die History.",
                },
                checks: [
                    {
                        kind: "exists",
                        sel: "button",
                        say: {
                            en: "The plus is still no button.",
                            de: "Das Plus ist noch kein Button.",
                        },
                    },
                    { kind: "name", sel: "button", match: "new note", want: "`New note`" },
                    {
                        kind: "exists",
                        sel: 'button .icon:not([aria-hidden="true"], [aria-hidden="true"] *)',
                        min: 0,
                        max: 0,
                        say: {
                            en: "The plus symbol is still read out.",
                            de: "Das Plus-Zeichen wird noch vorgelesen.",
                        },
                    },
                    { kind: "name", sel: 'a[href="/history"]', match: "history", want: "`Version history`" },
                ],
            },
            {
                id: "focus",
                prompt: {
                    en: "Links and the button show a `:focus-visible` outline at least `2px` wide.",
                    de: "Links und Button zeigen bei `:focus-visible` eine mindestens `2px` breite Outline.",
                },
                checks: [
                    {
                        kind: "state",
                        state: "focus-visible",
                        sel: "a",
                        prop: "outline-style",
                        match: OUTLINE_STYLE,
                        want: "solid",
                    },
                    {
                        kind: "state",
                        state: "focus-visible",
                        sel: "a",
                        prop: "outline-width",
                        match: OUTLINE_WIDTH,
                        want: "3px",
                    },
                    {
                        kind: "state",
                        state: "focus-visible",
                        sel: "button, .add",
                        prop: "outline-style",
                        match: OUTLINE_STYLE,
                        want: "solid",
                    },
                    {
                        kind: "state",
                        state: "focus-visible",
                        sel: "button, .add",
                        prop: "outline-width",
                        match: OUTLINE_WIDTH,
                        want: "3px",
                    },
                ],
            },
            {
                id: "contrast",
                prompt: {
                    en: "The line under the button reaches at least 4.5:1.",
                    de: "Die Zeile unter dem Button erreicht mindestens 4.5:1.",
                },
                checks: [{ kind: "contrast", sel: ".meta", min: 4.5 }],
            },
        ],
        hints: [
            {
                en: '`<nav>`, `<main id="…">`, a skip link before both, `<button aria-label="…">`.',
                de: '`<nav>`, `<main id="…">`, davor ein Skip-Link, `<button aria-label="…">`.',
            },
            {
                en: "In CSS: a `:focus-visible` rule for `a` and `button`, and a darker grey for `.meta`.",
                de: "Im CSS: eine `:focus-visible`-Regel für `a` und `button` und ein dunkleres Grau für `.meta`.",
            },
        ],
        solution: { html: NOTES_SOLUTION_HTML, css: NOTES_SOLUTION_CSS },
        wrong: [
            { html: NOTES_SOLUTION_HTML, why: "outline removed and the grey too pale" },
            {
                html: NOTES_SOLUTION_HTML.replace(' aria-label="New note"', ""),
                css: NOTES_SOLUTION_CSS,
                why: "a button called plus",
            },
        ],
    },
];
