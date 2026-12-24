import type { LevelContent } from "./types";

/** Course 3, pro: the CSS that shipped in the last few years and changes how components are written. */
export const CSS_MODERN: readonly LevelContent[] = [
    // ── 1. Custom properties ───────────────────────────────────────────────────────────────────────
    {
        id: "custom-properties",
        title: { en: "Custom properties", de: "Custom Properties" },
        goal: {
            en: "Store a value once in a custom property and theme a component by overriding it.",
            de: "Einen Wert einmal in einer Custom Property ablegen und eine Komponente durch Überschreiben umstylen.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "A **custom property** is a variable that lives in the cascade. You define it like any property, with two dashes, and read it with `var()`. The second argument of `var()` is a **fallback** for when the property is not set.",
                    de: "Eine **Custom Property** ist eine Variable, die in der Kaskade lebt. Du definierst sie wie jede Eigenschaft, mit zwei Bindestrichen, und liest sie mit `var()`. Das zweite Argument von `var()` ist ein **Fallback**, falls die Property nicht gesetzt ist.",
                },
            },
            {
                kind: "code",
                lang: "css",
                code: ":root {\n  --accent: #7c3aed;\n}\n.card {\n  border-left: 6px solid var(--accent);\n  padding: var(--card-pad, 16px);\n}\n.card--danger {\n  --accent: #dc2626; /* only this subtree */\n}",
                words: [{ en: "only this subtree", de: "nur dieser Teilbaum" }],
            },
            {
                kind: "p",
                text: {
                    en: "Custom properties **inherit**. Set one on `:root` and every element sees it; set it again on `.card--danger` and only that card and its children see the new value. That is theming without repeating a single rule.",
                    de: "Custom Properties **erben**. Setzt du eine auf `:root`, sieht sie jedes Element; setzt du sie auf `.card--danger` neu, sehen nur diese Karte und ihre Kinder den neuen Wert. So themst du, ohne eine einzige Regel zu wiederholen.",
                },
            },
            {
                kind: "tip",
                text: {
                    en: "Today, design tokens (colours, spacing, radii) belong in custom properties. Variants then only override the token, never the rules that use it.",
                    de: "Design-Tokens (Farben, Abstände, Radien) gehören heute in Custom Properties. Varianten überschreiben dann nur das Token, nie die Regeln, die es benutzen.",
                },
            },
        ],
        starter: {
            html: '<div class="card">Default card</div>\n<div class="card card--danger">Danger card</div>\n',
            css: ":root {\n  /* define --accent here */\n}\n\n.card {\n  padding: 16px;\n  margin-bottom: 12px;\n  background: #f4f4f5;\n  border-left: 6px solid #a1a1aa;\n}\n",
        },
        tasks: [
            {
                id: "define",
                prompt: {
                    en: "Define `--accent: #7c3aed` on `:root` and use it with `var()` as the colour of `.card`'s left border.",
                    de: "Definiere `--accent: #7c3aed` auf `:root` und nutze es mit `var()` als Farbe des linken Rands von `.card`.",
                },
                checks: [
                    { kind: "style", sel: "html", prop: "--accent", is: "#7c3aed" },
                    { kind: "style", sel: ".card", prop: "border-left-color", is: "#7c3aed" },
                    { kind: "num", sel: ".card", prop: "border-left-width", value: 6 },
                ],
            },
            {
                id: "override",
                prompt: {
                    en: "Make the danger card red by setting `--accent: #dc2626` on `.card--danger` only. The first card stays purple.",
                    de: "Mach die Danger-Karte rot, indem du nur auf `.card--danger` `--accent: #dc2626` setzt. Die erste Karte bleibt lila.",
                },
                checks: [
                    { kind: "style", sel: ".card--danger", prop: "--accent", is: "#dc2626" },
                    { kind: "style", sel: ".card--danger", prop: "border-left-color", is: "#dc2626" },
                    { kind: "style", sel: ".card", nth: 0, prop: "border-left-color", is: "#7c3aed" },
                ],
            },
        ],
        hints: [
            {
                en: "Custom properties start with `--`. Read them with `var(--name)`.",
                de: "Custom Properties beginnen mit `--`. Gelesen werden sie mit `var(--name)`.",
            },
            {
                en: "`:root { --accent: #7c3aed; }`, then `border-left: 6px solid var(--accent);` in `.card` and `.card--danger { --accent: #dc2626; }`.",
                de: "`:root { --accent: #7c3aed; }`, dann `border-left: 6px solid var(--accent);` in `.card` und `.card--danger { --accent: #dc2626; }`.",
            },
        ],
        solution: {
            css: ":root {\n  --accent: #7c3aed;\n}\n\n.card {\n  padding: 16px;\n  margin-bottom: 12px;\n  background: #f4f4f5;\n  border-left: 6px solid var(--accent);\n}\n\n.card--danger {\n  --accent: #dc2626;\n}\n",
        },
        wrong: [
            {
                css: ":root {\n  --accent: #7c3aed;\n}\n\n.card {\n  padding: 16px;\n  margin-bottom: 12px;\n  background: #f4f4f5;\n  border-left: 6px solid var(--accent);\n}\n\n.card--danger {\n  border-left-color: #dc2626;\n}\n",
                why: "overrides the border instead of the token",
            },
            {
                css: ":root {\n  --accent: #7c3aed;\n}\n\n.card {\n  padding: 16px;\n  margin-bottom: 12px;\n  background: #f4f4f5;\n  border-left: 6px solid var(--accent);\n}\n\n:root {\n  --accent: #dc2626;\n}\n",
                why: "overrides the token globally instead of on the subtree",
            },
        ],
    },

    // ── 2. calc(), min(), max() ────────────────────────────────────────────────────────────────────
    {
        id: "css-calc",
        title: { en: "calc(), min() and max()", de: "calc(), min() und max()" },
        goal: {
            en: "Compute sizes from mixed units and cap them with min() and max().",
            de: "Größen aus gemischten Einheiten berechnen und mit min() und max() begrenzen.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: '`calc()` lets the browser do the maths at layout time, so you can mix units: `calc(100% - 216px)` is "the full width minus a fixed sidebar and gap". The `+` and `-` need spaces around them.',
                    de: "Mit `calc()` rechnet der Browser beim Layout, deshalb darfst du Einheiten mischen: `calc(100% - 216px)` heißt „volle Breite minus feste Sidebar und Abstand“. Um `+` und `-` gehören Leerzeichen.",
                },
            },
            {
                kind: "code",
                lang: "css",
                code: ".main {\n  width: calc(100% - 200px - 16px);\n}\n.box {\n  width: min(100%, 480px); /* the smaller one wins */\n}",
                words: [{ en: "the smaller one wins", de: "der kleinere Wert gewinnt" }],
            },
            {
                kind: "p",
                text: {
                    en: "`min(a, b)` picks the smaller value, `max(a, b)` the larger one. `width: min(100%, 480px)` is a one-line replacement for `width: 100%; max-width: 480px`.",
                    de: "`min(a, b)` nimmt den kleineren Wert, `max(a, b)` den größeren. `width: min(100%, 480px)` ersetzt in einer Zeile `width: 100%; max-width: 480px`.",
                },
            },
            {
                kind: "tip",
                text: {
                    en: "The names are counter-intuitive: `min()` sets a **maximum** size, `max()` sets a **minimum**. `padding: max(12px, 4vw)` never gets smaller than 12px.",
                    de: "Die Namen sind verdreht: `min()` setzt eine **Obergrenze**, `max()` eine **Untergrenze**. `padding: max(12px, 4vw)` wird nie kleiner als 12px.",
                },
            },
        ],
        starter: {
            html: '<div class="page">\n  <aside class="side"></aside>\n  <main class="main"></main>\n</div>\n<div class="box"></div>\n',
            css: "body {\n  margin: 0;\n}\n\n.page {\n  display: flex;\n  gap: 16px;\n}\n\n.side {\n  flex: none;\n  width: 200px;\n  height: 80px;\n  background: #c4b5fd;\n}\n\n.main {\n  flex: none;\n  width: 100px;\n  height: 80px;\n  background: #7c3aed;\n}\n\n.box {\n  height: 60px;\n  margin-top: 16px;\n  background: #fbbf24;\n}\n",
        },
        responsive: true,
        tasks: [
            {
                id: "rest",
                prompt: {
                    en: "Give `.main` a `width` with `calc()` so it fills the rest of the row: the full width minus the `200px` sidebar and the `16px` gap.",
                    de: "Gib `.main` eine `width` mit `calc()`, damit sie den Rest der Zeile füllt: volle Breite minus `200px` Sidebar und `16px` Abstand.",
                },
                checks: [
                    { kind: "box", sel: ".main", w: 384 },
                    { kind: "box", sel: ".main", w: 684, at: { width: 900 } },
                    { kind: "rel", a: ".main", b: ".side", rel: "gap-x", value: 16 },
                ],
            },
            {
                id: "cap",
                prompt: {
                    en: "`.box` is `480px` wide on wide screens and the full width on narrow ones. Use one `width` with `min()`.",
                    de: "`.box` ist auf breiten Bildschirmen `480px` breit und auf schmalen so breit wie die Seite. Nutze eine `width` mit `min()`.",
                },
                checks: [
                    { kind: "box", sel: ".box", w: 480 },
                    { kind: "box", sel: ".box", w: 360, at: { width: 360 } },
                ],
            },
        ],
        hints: [
            {
                en: "`calc(100% - …)` subtracts fixed parts from a percentage. Remember the spaces around `-`.",
                de: "`calc(100% - …)` zieht feste Teile von einem Prozentwert ab. Denk an die Leerzeichen um `-`.",
            },
            {
                en: "`.main { width: calc(100% - 216px); }` and `.box { width: min(100%, 480px); }`.",
                de: "`.main { width: calc(100% - 216px); }` und `.box { width: min(100%, 480px); }`.",
            },
        ],
        solution: {
            css: "body {\n  margin: 0;\n}\n\n.page {\n  display: flex;\n  gap: 16px;\n}\n\n.side {\n  flex: none;\n  width: 200px;\n  height: 80px;\n  background: #c4b5fd;\n}\n\n.main {\n  flex: none;\n  width: calc(100% - 200px - 16px);\n  height: 80px;\n  background: #7c3aed;\n}\n\n.box {\n  width: min(100%, 480px);\n  height: 60px;\n  margin-top: 16px;\n  background: #fbbf24;\n}\n",
        },
        wrong: [
            {
                css: "body {\n  margin: 0;\n}\n\n.page {\n  display: flex;\n  gap: 16px;\n}\n\n.side {\n  flex: none;\n  width: 200px;\n  height: 80px;\n  background: #c4b5fd;\n}\n\n.main {\n  flex: none;\n  width: calc(100% - 200px);\n  height: 80px;\n  background: #7c3aed;\n}\n\n.box {\n  width: max(100%, 480px);\n  height: 60px;\n  margin-top: 16px;\n  background: #fbbf24;\n}\n",
                why: "forgot the gap; max() instead of min()",
            },
            {
                css: "body {\n  margin: 0;\n}\n\n.page {\n  display: flex;\n  gap: 16px;\n}\n\n.side {\n  flex: none;\n  width: 200px;\n  height: 80px;\n  background: #c4b5fd;\n}\n\n.main {\n  flex: none;\n  width: calc(100%-216px);\n  height: 80px;\n  background: #7c3aed;\n}\n\n.box {\n  width: 480px;\n  height: 60px;\n  margin-top: 16px;\n  background: #fbbf24;\n}\n",
                why: "no spaces around the minus makes calc() invalid; fixed width overflows",
            },
        ],
    },

    // ── 3. clamp() ─────────────────────────────────────────────────────────────────────────────────
    {
        id: "css-clamp",
        title: { en: "Fluid sizes with clamp()", de: "Fließende Größen mit clamp()" },
        goal: {
            en: "Make type and spacing grow with the screen between a minimum and a maximum.",
            de: "Schrift und Abstände mit dem Bildschirm wachsen lassen, zwischen einem Minimum und einem Maximum.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "`clamp(MIN, PREFERRED, MAX)` takes the preferred value but never goes below MIN or above MAX. With a viewport unit in the middle you get **fluid** sizes: no breakpoints, just a smooth curve.",
                    de: "`clamp(MIN, BEVORZUGT, MAX)` nimmt den bevorzugten Wert, aber nie weniger als MIN und nie mehr als MAX. Mit einer Viewport-Einheit in der Mitte bekommst du **fließende** Größen: keine Breakpoints, nur eine weiche Kurve.",
                },
            },
            {
                kind: "code",
                lang: "css",
                code: "h1 {\n  /* 24px on phones, 5% of the width in between, 48px max */\n  font-size: clamp(24px, 5vw, 48px);\n}",
                words: [
                    {
                        en: "24px on phones, 5% of the width in between, 48px max",
                        de: "24px auf Handys, dazwischen 5% der Breite, höchstens 48px",
                    },
                ],
            },
            {
                kind: "p",
                text: {
                    en: "At 400px wide, `5vw` is 20px, so the minimum 24px wins. At 600px it is 30px. From 960px on the maximum 48px holds.",
                    de: "Bei 400px Breite sind `5vw` 20px, also gewinnt das Minimum 24px. Bei 600px sind es 30px. Ab 960px gilt das Maximum 48px.",
                },
            },
            {
                kind: "tip",
                text: {
                    en: "For accessible type, mix in `rem`: `clamp(1.5rem, 1rem + 2vw, 3rem)` still grows when the user zooms. Pure `vw` font sizes ignore the browser's text size setting.",
                    de: "Für barrierearme Schrift misch `rem` hinein: `clamp(1.5rem, 1rem + 2vw, 3rem)` wächst auch beim Zoomen mit. Reine `vw`-Schriftgrößen ignorieren die Textgröße des Browsers.",
                },
            },
        ],
        starter: {
            html: '<section class="section">\n  <h1>Fluid headline</h1>\n  <p>Resize the preview and watch the headline and the padding.</p>\n</section>\n',
            css: "body {\n  margin: 0;\n}\n\n.section {\n  padding: 16px;\n  background: #f5f3ff;\n}\n\nh1 {\n  margin: 0;\n  font-size: 32px;\n}\n",
        },
        responsive: true,
        tasks: [
            {
                id: "type",
                prompt: {
                    en: "The `h1` font size is `5vw`, but at least `24px` and at most `48px`. Use `clamp()`.",
                    de: "Die Schriftgröße von `h1` ist `5vw`, aber mindestens `24px` und höchstens `48px`. Nutze `clamp()`.",
                },
                checks: [
                    { kind: "num", sel: "h1", prop: "font-size", value: { approx: 24, tol: 0.5 }, at: { width: 400 } },
                    { kind: "num", sel: "h1", prop: "font-size", value: { approx: 30, tol: 0.5 }, at: { width: 600 } },
                    { kind: "num", sel: "h1", prop: "font-size", value: { approx: 48, tol: 0.5 }, at: { width: 1200 } },
                ],
            },
            {
                id: "space",
                prompt: {
                    en: "The padding of `.section` (all sides) is `4vw`, clamped between `16px` and `48px`.",
                    de: "Das padding von `.section` (alle Seiten) ist `4vw`, begrenzt zwischen `16px` und `48px`.",
                },
                checks: [
                    {
                        kind: "num",
                        sel: ".section",
                        prop: "padding-top",
                        value: { approx: 16, tol: 0.5 },
                        at: { width: 300 },
                    },
                    {
                        kind: "num",
                        sel: ".section",
                        prop: "padding-left",
                        value: { approx: 32, tol: 0.5 },
                        at: { width: 800 },
                    },
                    {
                        kind: "num",
                        sel: ".section",
                        prop: "padding-bottom",
                        value: { approx: 48, tol: 0.5 },
                        at: { width: 1400 },
                    },
                ],
            },
        ],
        hints: [
            {
                en: "`clamp()` takes three values: the minimum, the preferred value and the maximum, in that order.",
                de: "`clamp()` nimmt drei Werte: Minimum, bevorzugter Wert und Maximum, in dieser Reihenfolge.",
            },
            {
                en: "`font-size: clamp(24px, 5vw, 48px);` and `padding: clamp(16px, 4vw, 48px);`.",
                de: "`font-size: clamp(24px, 5vw, 48px);` und `padding: clamp(16px, 4vw, 48px);`.",
            },
        ],
        solution: {
            css: "body {\n  margin: 0;\n}\n\n.section {\n  padding: clamp(16px, 4vw, 48px);\n  background: #f5f3ff;\n}\n\nh1 {\n  margin: 0;\n  font-size: clamp(24px, 5vw, 48px);\n}\n",
        },
        wrong: [
            {
                css: "body {\n  margin: 0;\n}\n\n.section {\n  padding: 4vw;\n  background: #f5f3ff;\n}\n\nh1 {\n  margin: 0;\n  font-size: 5vw;\n}\n",
                why: "pure vw has no floor and no ceiling",
            },
            {
                css: "body {\n  margin: 0;\n}\n\n.section {\n  padding: clamp(48px, 4vw, 16px);\n  background: #f5f3ff;\n}\n\nh1 {\n  margin: 0;\n  font-size: min(5vw, 48px);\n}\n",
                why: "min() has no floor; clamp() arguments swapped",
            },
        ],
    },

    // ── 4. Logical properties ──────────────────────────────────────────────────────────────────────
    {
        id: "logical-properties",
        title: { en: "Logical properties", de: "Logische Properties" },
        goal: {
            en: "Write spacing, borders and offsets that follow the text direction instead of left and right.",
            de: "Abstände, Ränder und Offsets schreiben, die der Textrichtung folgen statt links und rechts.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "`left` and `right` are physical. **Logical properties** speak in the direction of text: **inline** is the way a line runs, **block** is the way lines stack. `start` and `end` are where a line begins and ends.",
                    de: "`left` und `right` sind physisch. **Logische Properties** denken in Textrichtung: **inline** ist die Richtung einer Zeile, **block** die Richtung, in der Zeilen gestapelt werden. `start` und `end` sind Anfang und Ende einer Zeile.",
                },
            },
            {
                kind: "code",
                lang: "css",
                code: ".note {\n  padding-inline: 24px;  /* left + right in English */\n  padding-block: 8px;    /* top + bottom */\n  border-inline-start: 4px solid; /* left in English, right in Arabic */\n}\n.badge {\n  inset-block-start: 8px;\n  inset-inline-end: 8px;\n}",
                words: [
                    { en: "left + right in English", de: "links + rechts im Englischen" },
                    { en: "top + bottom", de: "oben + unten" },
                    { en: "left in English, right in Arabic", de: "links im Englischen, rechts im Arabischen" },
                ],
            },
            {
                kind: "p",
                text: {
                    en: 'In a `dir="rtl"` element the inline start is on the right, so the same rule mirrors itself. With `writing-mode: vertical-rl` inline even becomes vertical.',
                    de: 'In einem Element mit `dir="rtl"` liegt der Inline-Start rechts, dieselbe Regel spiegelt sich also von selbst. Mit `writing-mode: vertical-rl` wird inline sogar vertikal.',
                },
            },
            {
                kind: "tip",
                text: {
                    en: "Use logical properties by default in new code: `margin-inline: auto` centres, `padding-block` spaces vertically, and your component is ready for every language.",
                    de: "Nutze in neuem Code standardmäßig logische Properties: `margin-inline: auto` zentriert, `padding-block` gibt vertikalen Abstand, und deine Komponente ist bereit für jede Sprache.",
                },
            },
        ],
        starter: {
            html: '<div class="note">Saved!<span class="badge"></span></div>\n<div class="note" dir="rtl">تم الحفظ!<span class="badge"></span></div>\n',
            css: ".note {\n  position: relative;\n  width: 260px;\n  height: 60px;\n  margin-bottom: 12px;\n  background: #f5f3ff;\n}\n\n.badge {\n  position: absolute;\n  width: 16px;\n  height: 16px;\n  border-radius: 50%;\n  background: #7c3aed;\n}\n",
        },
        tasks: [
            {
                id: "spacing",
                prompt: {
                    en: "`.note` gets `padding-inline: 24px`, `padding-block: 8px` and a `4px solid #7c3aed` border on its inline **start** only.",
                    de: "`.note` bekommt `padding-inline: 24px`, `padding-block: 8px` und einen Rand `4px solid #7c3aed` nur am Inline-**Start**.",
                },
                checks: [
                    { kind: "num", sel: ".note", prop: "padding-left", value: 24 },
                    { kind: "num", sel: ".note", prop: "padding-top", value: 8 },
                    { kind: "num", sel: ".note", nth: 0, prop: "border-left-width", value: 4 },
                    { kind: "style", sel: ".note", nth: 0, prop: "border-left-color", is: "#7c3aed" },
                    { kind: "num", sel: ".note[dir=rtl]", prop: "border-right-width", value: 4 },
                    { kind: "num", sel: ".note[dir=rtl]", prop: "border-left-width", value: 0 },
                ],
            },
            {
                id: "badge",
                prompt: {
                    en: "Place `.badge` `8px` from the block start and `8px` from the inline **end**, with `inset-block-start` and `inset-inline-end`.",
                    de: "Setze `.badge` `8px` vom Block-Start und `8px` vom Inline-**Ende** entfernt, mit `inset-block-start` und `inset-inline-end`.",
                },
                checks: [
                    { kind: "num", sel: ".badge", nth: 0, prop: "top", value: 8 },
                    { kind: "num", sel: ".badge", nth: 0, prop: "right", value: 8 },
                    { kind: "num", sel: ".badge", nth: 1, prop: "left", value: 8 },
                    { kind: "num", sel: ".badge", nth: 1, prop: "top", value: 8 },
                ],
            },
        ],
        hints: [
            {
                en: "Think in **inline** (along the line) and **block** (across lines), and `start`/`end` instead of left/right.",
                de: "Denk in **inline** (entlang der Zeile) und **block** (quer zu den Zeilen), und `start`/`end` statt links/rechts.",
            },
            {
                en: "`border-inline-start: 4px solid #7c3aed;` on `.note`, and `inset-block-start: 8px; inset-inline-end: 8px;` on `.badge`.",
                de: "`border-inline-start: 4px solid #7c3aed;` auf `.note` und `inset-block-start: 8px; inset-inline-end: 8px;` auf `.badge`.",
            },
        ],
        solution: {
            css: ".note {\n  position: relative;\n  width: 260px;\n  height: 60px;\n  margin-bottom: 12px;\n  background: #f5f3ff;\n  padding-inline: 24px;\n  padding-block: 8px;\n  border-inline-start: 4px solid #7c3aed;\n}\n\n.badge {\n  position: absolute;\n  inset-block-start: 8px;\n  inset-inline-end: 8px;\n  width: 16px;\n  height: 16px;\n  border-radius: 50%;\n  background: #7c3aed;\n}\n",
        },
        wrong: [
            {
                css: ".note {\n  position: relative;\n  width: 260px;\n  height: 60px;\n  margin-bottom: 12px;\n  background: #f5f3ff;\n  padding: 8px 24px;\n  border-left: 4px solid #7c3aed;\n}\n\n.badge {\n  position: absolute;\n  top: 8px;\n  right: 8px;\n  width: 16px;\n  height: 16px;\n  border-radius: 50%;\n  background: #7c3aed;\n}\n",
                why: "physical left/right do not mirror in RTL",
            },
            {
                css: ".note {\n  position: relative;\n  width: 260px;\n  height: 60px;\n  margin-bottom: 12px;\n  background: #f5f3ff;\n  padding-inline: 8px;\n  padding-block: 24px;\n  border-inline-end: 4px solid #7c3aed;\n}\n\n.badge {\n  position: absolute;\n  inset-block-start: 8px;\n  inset-inline-start: 8px;\n  width: 16px;\n  height: 16px;\n  border-radius: 50%;\n  background: #7c3aed;\n}\n",
                why: "inline and block swapped, start and end swapped",
            },
            {
                css: `.note { position: relative; width: 260px; height: 60px; margin-bottom: 12px; background: #f5f3ff; padding-inline: 24px; padding-block: 8px; border-inline-start: 4px solid; }
.badge { position: absolute; inset-block-start: 8px; inset-inline-end: 8px; width: 16px; height: 16px; border-radius: 50%; background: #7c3aed; }
`,
                why: "the border takes the text colour instead of `#7c3aed`",
            },
        ],
    },

    // ── 5. Native nesting ──────────────────────────────────────────────────────────────────────────
    {
        id: "css-nesting",
        title: { en: "Native CSS nesting", de: "Natives CSS-Nesting" },
        goal: {
            en: "Nest rules inside a component and use `&` for states and modifiers.",
            de: "Regeln in einer Komponente verschachteln und `&` für Zustände und Modifier nutzen.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "CSS can nest rules now, no preprocessor needed. A nested selector is a **descendant** of the outer one. `&` stands for the outer selector itself, so `&:hover` and `&.is-active` attach to the same element.",
                    de: "CSS kann Regeln jetzt verschachteln, ganz ohne Präprozessor. Ein verschachtelter Selektor ist ein **Nachfahre** des äußeren. `&` steht für den äußeren Selektor selbst, also hängen `&:hover` und `&.is-active` am selben Element.",
                },
            },
            {
                kind: "code",
                lang: "css",
                code: ".menu {\n  .link {            /* .menu .link */\n    color: #a1a1aa;\n    &:hover { }      /* .menu .link:hover */\n    &.is-active { }  /* .menu .link.is-active */\n    & .icon { }      /* .menu .link .icon */\n  }\n  @media (width < 400px) { gap: 4px; }\n}",
            },
            {
                kind: "tip",
                text: {
                    en: 'The space matters: `& .is-active` means a descendant with that class, `&.is-active` means the element itself. And a bare `:hover` inside a rule means "a hovered descendant": always write `&:hover`.',
                    de: "Das Leerzeichen zählt: `& .is-active` heißt ein Nachfahre mit dieser Klasse, `&.is-active` das Element selbst. Und ein nacktes `:hover` in einer Regel heißt „ein gehoverter Nachfahre“: schreib immer `&:hover`.",
                },
            },
        ],
        starter: {
            html: '<nav class="menu">\n  <a href="#" class="link">Home</a>\n  <a href="#" class="link is-active">Docs</a>\n  <a href="#" class="link">Blog</a>\n</nav>\n',
            css: ".menu {\n  display: flex;\n  gap: 8px;\n  padding: 8px;\n  background: #18181b;\n\n  .link {\n    color: #a1a1aa;\n    padding: 6px 12px;\n    border-radius: 6px;\n    text-decoration: none;\n  }\n}\n",
        },
        tasks: [
            {
                id: "hover",
                prompt: {
                    en: "Inside the nested `.link` rule, add `&:hover` that makes the link `color: #ffffff`.",
                    de: "Füge in der verschachtelten `.link`-Regel `&:hover` hinzu, das den Link `color: #ffffff` macht.",
                },
                checks: [
                    { kind: "state", state: "hover", sel: ".link", prop: "color", is: "#ffffff" },
                    { kind: "style", sel: ".link", prop: "color", is: "#a1a1aa" },
                ],
            },
            {
                id: "active",
                prompt: {
                    en: "Also nest `&.is-active`: the active link gets `background: #7c3aed` and `color: #ffffff`. The other links keep no background.",
                    de: "Verschachtle auch `&.is-active`: Der aktive Link bekommt `background: #7c3aed` und `color: #ffffff`. Die anderen Links bleiben ohne Hintergrund.",
                },
                checks: [
                    { kind: "style", sel: ".link.is-active", prop: "background-color", is: "#7c3aed" },
                    { kind: "style", sel: ".link.is-active", prop: "color", is: "#ffffff" },
                    { kind: "style", sel: ".link", nth: 0, prop: "background-color", is: "transparent" },
                ],
            },
        ],
        hints: [
            {
                en: "`&` is the selector of the rule you are in. Glue the pseudo-class or class to it without a space.",
                de: "`&` ist der Selektor der Regel, in der du gerade bist. Häng Pseudoklasse oder Klasse ohne Leerzeichen daran.",
            },
            {
                en: "Inside `.link { … }`: `&:hover { color: #ffffff; }` and `&.is-active { background: #7c3aed; color: #ffffff; }`.",
                de: "In `.link { … }`: `&:hover { color: #ffffff; }` und `&.is-active { background: #7c3aed; color: #ffffff; }`.",
            },
        ],
        solution: {
            css: ".menu {\n  display: flex;\n  gap: 8px;\n  padding: 8px;\n  background: #18181b;\n\n  .link {\n    color: #a1a1aa;\n    padding: 6px 12px;\n    border-radius: 6px;\n    text-decoration: none;\n\n    &:hover {\n      color: #ffffff;\n    }\n\n    &.is-active {\n      background: #7c3aed;\n      color: #ffffff;\n    }\n  }\n}\n",
        },
        wrong: [
            {
                css: ".menu {\n  display: flex;\n  gap: 8px;\n  padding: 8px;\n  background: #18181b;\n\n  .link {\n    color: #a1a1aa;\n    padding: 6px 12px;\n    border-radius: 6px;\n    text-decoration: none;\n\n    :hover {\n      color: #ffffff;\n    }\n\n    & .is-active {\n      background: #7c3aed;\n      color: #ffffff;\n    }\n  }\n}\n",
                why: "bare :hover and '& .is-active' both target descendants",
            },
            {
                css: ".menu {\n  display: flex;\n  gap: 8px;\n  padding: 8px;\n  background: #18181b;\n\n  .link {\n    color: #a1a1aa;\n    padding: 6px 12px;\n    border-radius: 6px;\n    text-decoration: none;\n  }\n\n  &:hover {\n    color: #ffffff;\n  }\n\n  .is-active & {\n    background: #7c3aed;\n    color: #ffffff;\n  }\n}\n",
                why: "states nested on .menu instead of .link",
            },
        ],
    },

    // ── 6. :has() ──────────────────────────────────────────────────────────────────────────────────
    {
        id: "has-selector",
        title: { en: "The parent selector :has()", de: "Der Eltern-Selektor :has()" },
        goal: {
            en: "Style an element by what it contains, like a field whose checkbox is checked.",
            de: "Ein Element nach seinem Inhalt stylen, zum Beispiel ein Feld, dessen Checkbox angehakt ist.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "`A:has(B)` matches every `A` that **contains** a `B`. For the first time CSS can look down the tree and style the parent: a label whose input is checked, a card that has an image, a form that has an invalid field.",
                    de: "`A:has(B)` trifft jedes `A`, das ein `B` **enthält**. Zum ersten Mal kann CSS im Baum nach unten schauen und das Elternelement stylen: ein Label mit angehaktem Input, eine Karte mit Bild, ein Formular mit ungültigem Feld.",
                },
            },
            {
                kind: "code",
                lang: "css",
                code: ".option:has(input:checked) {\n  border-color: #16a34a;\n}\n/* reaches other elements inside the form too */\n.form:has(input:checked) .submit {\n  opacity: 1;\n}",
                words: [
                    {
                        en: "reaches other elements inside the form too",
                        de: "erreicht auch andere Elemente im Formular",
                    },
                ],
            },
            {
                kind: "tip",
                text: {
                    en: '`:has()` replaces most "add a class with JavaScript" tricks for state styling. Keep the argument narrow (`input:checked`, not `*`): the browser checks it again on every change.',
                    de: "`:has()` ersetzt die meisten Tricks à la „Klasse per JavaScript setzen“ fürs Styling von Zuständen. Halte das Argument konkret (`input:checked`, nicht `*`): Der Browser prüft es bei jeder Änderung neu.",
                },
            },
        ],
        starter: {
            html: '<form class="form">\n  <label class="option"><input type="checkbox" checked> Product updates</label>\n  <label class="option"><input type="checkbox"> Offers</label>\n  <button class="submit" type="button">Save</button>\n</form>\n<form class="form">\n  <label class="option"><input type="checkbox"> Newsletter</label>\n  <button class="submit" type="button">Save</button>\n</form>\n',
            css: ".form {\n  margin-bottom: 16px;\n}\n\n.option {\n  display: block;\n  padding: 8px 12px;\n  margin-bottom: 8px;\n  border: 2px solid #e4e4e7;\n  border-radius: 8px;\n  background: #ffffff;\n}\n\n.submit {\n  opacity: 0.4;\n}\n",
        },
        tasks: [
            {
                id: "checked-option",
                prompt: {
                    en: "An `.option` that contains a checked input gets `background: #f0fdf4` and `border-color: #16a34a`. Unchecked options stay white.",
                    de: "Eine `.option`, die einen angehakten Input enthält, bekommt `background: #f0fdf4` und `border-color: #16a34a`. Nicht angehakte bleiben weiß.",
                },
                checks: [
                    { kind: "style", sel: ".option", nth: 0, prop: "background-color", is: "#f0fdf4" },
                    { kind: "style", sel: ".option", nth: 0, prop: "border-top-color", is: "#16a34a" },
                    { kind: "style", sel: ".option", nth: 1, prop: "background-color", is: "#ffffff" },
                    { kind: "style", sel: ".option", nth: 1, prop: "border-top-color", is: "#e4e4e7" },
                ],
            },
            {
                id: "enable-submit",
                prompt: {
                    en: "In a `.form` that has at least one checked input, `.submit` gets `opacity: 1`. In the other form it stays at `0.4`.",
                    de: "In einer `.form` mit mindestens einem angehakten Input bekommt `.submit` `opacity: 1`. Im anderen Formular bleibt es bei `0.4`.",
                },
                checks: [
                    { kind: "num", sel: ".submit", nth: 0, prop: "opacity", value: { approx: 1, tol: 0.01 } },
                    { kind: "num", sel: ".submit", nth: 1, prop: "opacity", value: { approx: 0.4, tol: 0.01 } },
                ],
            },
        ],
        hints: [
            {
                en: "Put `:has()` on the element you want to style, and the condition inside the parentheses.",
                de: "Setz `:has()` an das Element, das du stylen willst, und die Bedingung in die Klammern.",
            },
            {
                en: "`.option:has(input:checked) { … }` and `.form:has(input:checked) .submit { opacity: 1; }`.",
                de: "`.option:has(input:checked) { … }` und `.form:has(input:checked) .submit { opacity: 1; }`.",
            },
        ],
        solution: {
            css: ".form {\n  margin-bottom: 16px;\n}\n\n.option {\n  display: block;\n  padding: 8px 12px;\n  margin-bottom: 8px;\n  border: 2px solid #e4e4e7;\n  border-radius: 8px;\n  background: #ffffff;\n}\n\n.option:has(input:checked) {\n  background: #f0fdf4;\n  border-color: #16a34a;\n}\n\n.submit {\n  opacity: 0.4;\n}\n\n.form:has(input:checked) .submit {\n  opacity: 1;\n}\n",
        },
        wrong: [
            {
                css: ".form {\n  margin-bottom: 16px;\n}\n\n.option {\n  display: block;\n  padding: 8px 12px;\n  margin-bottom: 8px;\n  border: 2px solid #e4e4e7;\n  border-radius: 8px;\n  background: #ffffff;\n}\n\n.option input:checked {\n  background: #f0fdf4;\n  border-color: #16a34a;\n}\n\n.submit {\n  opacity: 0.4;\n}\n\n.form input:checked .submit {\n  opacity: 1;\n}\n",
                why: "styles the input, not its parent",
            },
            {
                css: ".form {\n  margin-bottom: 16px;\n}\n\n.option {\n  display: block;\n  padding: 8px 12px;\n  margin-bottom: 8px;\n  border: 2px solid #e4e4e7;\n  border-radius: 8px;\n  background: #ffffff;\n}\n\n.option:has(input:checked) {\n  background: #f0fdf4;\n  border-color: #16a34a;\n}\n\n.submit {\n  opacity: 0.4;\n}\n\n.form:has(input) .submit {\n  opacity: 1;\n}\n",
                why: "condition does not require the input to be checked",
            },
        ],
    },

    // ── 7. :is() and :where() ──────────────────────────────────────────────────────────────────────
    {
        id: "is-where",
        title: { en: ":is(), :where() and specificity", de: ":is(), :where() und Spezifität" },
        goal: {
            en: "Group selectors with :is() and write easy-to-override defaults with :where().",
            de: "Selektoren mit :is() gruppieren und mit :where() leicht überschreibbare Defaults schreiben.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "`:is(h2, h3)` matches any element in the list, so `.post :is(h2, h3)` replaces two rules. `:where()` matches the same, with one difference: its **specificity is zero**.",
                    de: "`:is(h2, h3)` trifft jedes Element aus der Liste, `.post :is(h2, h3)` ersetzt also zwei Regeln. `:where()` trifft dasselbe, mit einem Unterschied: seine **Spezifität ist null**.",
                },
            },
            {
                kind: "code",
                lang: "css",
                code: ".post :is(h2, h3) { }   /* (0,1,1): like .post h2 */\n:where(.post) a { }      /* (0,0,1): just like a */\n.cta { }                 /* (0,1,0): beats the line above */",
                words: [
                    { en: "(0,1,1): like .post h2", de: "(0,1,1): wie .post h2" },
                    {
                        en: "(0,0,1): just like a",
                        de: "(0,0,1): genau wie a",
                        context: "a is the CSS selector for a link",
                    },
                    { en: "(0,1,0): beats the line above", de: "(0,1,0): schlägt die Zeile darüber" },
                ],
            },
            {
                kind: "p",
                text: {
                    en: "`:is()` takes the specificity of its **most specific** argument. That is why defaults written with `:where()` can be overridden by a single class, while the same rule with `:is()` would still win.",
                    de: "`:is()` übernimmt die Spezifität seines **spezifischsten** Arguments. Deshalb kann eine einzelne Klasse Defaults mit `:where()` überschreiben, während dieselbe Regel mit `:is()` weiter gewinnen würde.",
                },
            },
            {
                kind: "tip",
                text: {
                    en: "Write library and reset styles with `:where()`. Users of your CSS then never need `!important` or long selectors to override you.",
                    de: "Schreib Bibliotheks- und Reset-Styles mit `:where()`. Wer dein CSS nutzt, braucht dann nie `!important` oder lange Selektoren, um dich zu überschreiben.",
                },
            },
        ],
        starter: {
            html: '<article class="post">\n  <h2>Release notes</h2>\n  <h3>What is new</h3>\n  <p>Read the <a href="#">full changelog</a> or <a href="#" class="cta">upgrade now</a>.</p>\n</article>\n',
            css: "/* theme defaults */\n.post a {\n  color: #2563eb;\n}\n\n.post h2 {\n  color: #18181b;\n}\n\n.post h3 {\n  color: #18181b;\n}\n\n/* your call-to-action link */\n.cta {\n  color: #db2777;\n  font-weight: 700;\n}\n",
        },
        tasks: [
            {
                id: "where",
                prompt: {
                    en: "Rewrite the theme's link rule with `:where()` so its specificity drops and `.cta` turns `#db2777`. Normal links stay `#2563eb`. Do not touch `.cta`.",
                    de: "Schreib die Link-Regel des Themes mit `:where()` um, damit ihre Spezifität sinkt und `.cta` `#db2777` wird. Normale Links bleiben `#2563eb`. Lass `.cta` unverändert.",
                },
                checks: [
                    { kind: "style", sel: ".cta", prop: "color", is: "#db2777" },
                    { kind: "style", sel: ".post a:not(.cta)", prop: "color", is: "#2563eb" },
                ],
            },
            {
                id: "is",
                prompt: {
                    en: "Replace the two heading rules with one `.post :is(h2, h3)` rule that sets `color: #7c3aed`.",
                    de: "Ersetze die beiden Überschriften-Regeln durch eine Regel `.post :is(h2, h3)` mit `color: #7c3aed`.",
                },
                checks: [
                    { kind: "style", sel: ".post h2", prop: "color", is: "#7c3aed" },
                    { kind: "style", sel: ".post h3", prop: "color", is: "#7c3aed" },
                ],
            },
        ],
        hints: [
            {
                en: "`.post a` has a class and an element: (0,1,1). Wrap the `.post` part in `:where()` and only the `a` is left counting.",
                de: "`.post a` hat eine Klasse und ein Element: (0,1,1). Pack den `.post`-Teil in `:where()`, dann zählt nur noch das `a`.",
            },
            {
                en: "`:where(.post) a { color: #2563eb; }` and `.post :is(h2, h3) { color: #7c3aed; }`.",
                de: "`:where(.post) a { color: #2563eb; }` und `.post :is(h2, h3) { color: #7c3aed; }`.",
            },
        ],
        solution: {
            css: "/* theme defaults */\n:where(.post) a {\n  color: #2563eb;\n}\n\n.post :is(h2, h3) {\n  color: #7c3aed;\n}\n\n/* your call-to-action link */\n.cta {\n  color: #db2777;\n  font-weight: 700;\n}\n",
        },
        wrong: [
            {
                css: "/* theme defaults */\n:is(.post) a {\n  color: #2563eb;\n}\n\n.post :is(h2, h3) {\n  color: #7c3aed;\n}\n\n/* your call-to-action link */\n.cta {\n  color: #db2777;\n  font-weight: 700;\n}\n",
                why: ":is() keeps the specificity of .post",
            },
            {
                css: "/* theme defaults */\n:where(.post) a {\n  color: #2563eb;\n}\n\n.post h2 {\n  color: #18181b;\n}\n\n:where(.post) :where(h2, h3) {\n  color: #7c3aed;\n}\n\n/* your call-to-action link */\n.cta {\n  color: #db2777;\n  font-weight: 700;\n}\n",
                why: "the zero-specificity heading rule loses to the old .post h2",
            },
        ],
    },

    // ── 8. Container queries ───────────────────────────────────────────────────────────────────────
    {
        id: "container-queries",
        title: { en: "Container queries", de: "Container Queries" },
        goal: {
            en: "Let a component change its layout by the width of its container, not of the screen.",
            de: "Eine Komponente ihr Layout nach der Breite ihres Containers ändern lassen, nicht nach der des Bildschirms.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "A media query asks about the **screen**. But the same card can sit in a wide main column and in a narrow sidebar. A **container query** asks about the box around the card instead.",
                    de: "Eine Media Query fragt nach dem **Bildschirm**. Dieselbe Karte kann aber in einer breiten Hauptspalte und in einer schmalen Sidebar stehen. Eine **Container Query** fragt stattdessen nach der Box um die Karte.",
                },
            },
            {
                kind: "code",
                lang: "css",
                code: ".wrap {\n  container-type: inline-size; /* measure my width */\n}\n@container (min-width: 450px) {\n  .card { flex-direction: row; }\n}",
                words: [
                    { en: "measure my width", de: "miss meine Breite", context: "the element says so about itself" },
                ],
            },
            {
                kind: "p",
                text: {
                    en: "First mark the parent as a container with `container-type: inline-size`. Then `@container` rules apply to everything inside it, measured against the nearest container. Without a container the query never matches.",
                    de: "Markiere zuerst das Elternelement mit `container-type: inline-size` als Container. Dann gelten `@container`-Regeln für alles darin, gemessen am nächsten Container. Ohne Container trifft die Query nie zu.",
                },
            },
            {
                kind: "tip",
                text: {
                    en: "Use media queries for page layout and container queries for components. Units like `cqi` (1% of the container's inline size) make sizes follow the container too.",
                    de: "Nutze Media Queries fürs Seitenlayout und Container Queries für Komponenten. Einheiten wie `cqi` (1 % der Inline-Größe des Containers) lassen auch Größen dem Container folgen.",
                },
            },
        ],
        starter: {
            html: '<div class="wrap wide">\n  <article class="card"><div class="thumb"></div><div class="body">Wide column card</div></article>\n</div>\n<div class="wrap narrow">\n  <article class="card"><div class="thumb"></div><div class="body">Sidebar card</div></article>\n</div>\n',
            css: "body {\n  margin: 0;\n}\n\n.narrow {\n  width: 280px;\n  margin-top: 16px;\n}\n\n.card {\n  display: flex;\n  flex-direction: column;\n  gap: 12px;\n  padding: 12px;\n  background: #f5f3ff;\n}\n\n.thumb {\n  height: 80px;\n  background: #7c3aed;\n}\n",
        },
        responsive: true,
        tasks: [
            {
                id: "container",
                prompt: {
                    en: "Make every `.wrap` a size container with `container-type: inline-size`.",
                    de: "Mach jede `.wrap` mit `container-type: inline-size` zu einem Größen-Container.",
                },
                checks: [
                    { kind: "style", sel: ".wide", prop: "container-type", is: "inline-size" },
                    { kind: "style", sel: ".narrow", prop: "container-type", is: "inline-size" },
                ],
            },
            {
                id: "query",
                prompt: {
                    en: "When the container is at least `450px` wide, `.card` lays out as a row and `.thumb` is `120px` wide. The sidebar card stays a column.",
                    de: "Ist der Container mindestens `450px` breit, wird `.card` zur Zeile und `.thumb` `120px` breit. Die Sidebar-Karte bleibt eine Spalte.",
                },
                checks: [
                    { kind: "rel", a: ".wide .body", b: ".wide .thumb", rel: "right-of" },
                    { kind: "box", sel: ".wide .thumb", w: 120 },
                    { kind: "rel", a: ".narrow .body", b: ".narrow .thumb", rel: "below" },
                    { kind: "rel", a: ".wide .body", b: ".wide .thumb", rel: "below", at: { width: 400 } },
                ],
            },
        ],
        hints: [
            {
                en: "Two steps: `container-type` on the parent, then an `@container (min-width: …)` block with the row layout.",
                de: "Zwei Schritte: `container-type` am Elternelement, dann ein `@container (min-width: …)`-Block mit dem Zeilen-Layout.",
            },
            {
                en: "`.wrap { container-type: inline-size; }` and `@container (min-width: 450px) { .card { flex-direction: row; } .thumb { width: 120px; } }`.",
                de: "`.wrap { container-type: inline-size; }` und `@container (min-width: 450px) { .card { flex-direction: row; } .thumb { width: 120px; } }`.",
            },
        ],
        solution: {
            css: "body {\n  margin: 0;\n}\n\n.wrap {\n  container-type: inline-size;\n}\n\n.narrow {\n  width: 280px;\n  margin-top: 16px;\n}\n\n.card {\n  display: flex;\n  flex-direction: column;\n  gap: 12px;\n  padding: 12px;\n  background: #f5f3ff;\n}\n\n.thumb {\n  height: 80px;\n  background: #7c3aed;\n}\n\n@container (min-width: 450px) {\n  .card {\n    flex-direction: row;\n  }\n  .thumb {\n    flex: none;\n    width: 120px;\n  }\n}\n",
        },
        wrong: [
            {
                css: "body {\n  margin: 0;\n}\n\n.wrap {\n  container-type: inline-size;\n}\n\n.narrow {\n  width: 280px;\n  margin-top: 16px;\n}\n\n.card {\n  display: flex;\n  flex-direction: column;\n  gap: 12px;\n  padding: 12px;\n  background: #f5f3ff;\n}\n\n.thumb {\n  height: 80px;\n  background: #7c3aed;\n}\n\n@media (min-width: 450px) {\n  .card {\n    flex-direction: row;\n  }\n  .thumb {\n    flex: none;\n    width: 120px;\n  }\n}\n",
                why: "a media query also turns the sidebar card into a row",
            },
            {
                css: "body {\n  margin: 0;\n}\n\n.narrow {\n  width: 280px;\n  margin-top: 16px;\n}\n\n.card {\n  display: flex;\n  flex-direction: column;\n  gap: 12px;\n  padding: 12px;\n  background: #f5f3ff;\n}\n\n.thumb {\n  height: 80px;\n  background: #7c3aed;\n}\n\n@container (min-width: 450px) {\n  .card {\n    flex-direction: row;\n  }\n  .thumb {\n    flex: none;\n    width: 120px;\n  }\n}\n",
                why: "no container-type, so the query never matches",
            },
        ],
    },

    // ── 9. Cascade layers ──────────────────────────────────────────────────────────────────────────
    {
        id: "cascade-layers",
        title: { en: "Cascade layers", de: "Cascade Layers" },
        goal: {
            en: "Order your CSS in layers so a simple selector beats a very specific one from a library.",
            de: "Dein CSS in Layern ordnen, damit ein einfacher Selektor einen sehr spezifischen aus einer Bibliothek schlägt.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "`@layer` adds a step to the cascade **before** specificity: a rule in a later layer beats any rule in an earlier layer, however specific. Specificity only decides inside the same layer.",
                    de: "`@layer` fügt der Kaskade einen Schritt **vor** der Spezifität hinzu: Eine Regel in einem späteren Layer schlägt jede Regel in einem früheren Layer, egal wie spezifisch. Spezifität entscheidet nur innerhalb desselben Layers.",
                },
            },
            {
                kind: "code",
                lang: "css",
                code: "@layer vendor, components; /* the order, first to last */\n\n@layer components {\n  .btn { background: #2563eb; }\n}\n@layer vendor {\n  #app .widget button.btn { background: #9ca3af; }\n}",
                words: [{ en: "the order, first to last", de: "die Reihenfolge, vom ersten zum letzten" }],
            },
            {
                kind: "p",
                text: {
                    en: "The order is set where a layer name **first appears**. Write a `@layer a, b, c;` statement at the top so it does not depend on the order of the blocks. Styles outside any layer beat all layers.",
                    de: "Die Reihenfolge entsteht dort, wo ein Layer-Name **zum ersten Mal auftaucht**. Schreib oben eine Anweisung `@layer a, b, c;`, dann hängt sie nicht von der Reihenfolge der Blöcke ab. Styles außerhalb jedes Layers schlagen alle Layer.",
                },
            },
            {
                kind: "tip",
                text: {
                    en: "A common setup today: `@layer reset, vendor, base, components, utilities;`. Third-party CSS goes in early layers, so you never fight its selectors again.",
                    de: "Ein gängiges Setup heute: `@layer reset, vendor, base, components, utilities;`. Fremdes CSS kommt in frühe Layer, und du kämpfst nie wieder gegen dessen Selektoren.",
                },
            },
        ],
        starter: {
            html: '<div id="app">\n  <div class="widget">\n    <button class="btn" type="button">Save</button>\n  </div>\n</div>\n',
            css: "/* your component */\n.btn {\n  background: #2563eb;\n  color: #ffffff;\n  border: 0;\n  padding: 8px 16px;\n  border-radius: 6px;\n}\n\n/* a third-party library, loaded after your CSS */\n#app .widget {\n  padding: 12px;\n  background: #f4f4f5;\n}\n\n#app .widget button.btn {\n  background: #9ca3af;\n  color: #111827;\n}\n",
        },
        tasks: [
            {
                id: "layers",
                prompt: {
                    en: "Declare `@layer vendor, components;`, put the library code in `@layer vendor` and your `.btn` in `@layer components`. The button turns `#2563eb` with `#ffffff` text; the library's widget padding stays.",
                    de: "Deklariere `@layer vendor, components;`, pack den Bibliothekscode in `@layer vendor` und dein `.btn` in `@layer components`. Der Button wird `#2563eb` mit Text in `#ffffff`; das padding des Widgets aus der Bibliothek bleibt.",
                },
                checks: [
                    { kind: "style", sel: ".btn", prop: "background-color", is: "#2563eb" },
                    { kind: "style", sel: ".btn", prop: "color", is: "#ffffff" },
                    { kind: "num", sel: ".widget", prop: "padding-left", value: 12 },
                    { kind: "style", sel: ".widget", prop: "background-color", is: "#f4f4f5" },
                ],
            },
        ],
        hints: [
            {
                en: "The layer listed last in the `@layer` statement wins, no matter how specific the other layer's selectors are.",
                de: "Der zuletzt in der `@layer`-Anweisung genannte Layer gewinnt, egal wie spezifisch die Selektoren im anderen Layer sind.",
            },
            {
                en: "Start with `@layer vendor, components;`, then wrap the library in `@layer vendor { … }` and `.btn` in `@layer components { … }`.",
                de: "Beginne mit `@layer vendor, components;`, dann pack die Bibliothek in `@layer vendor { … }` und `.btn` in `@layer components { … }`.",
            },
        ],
        solution: {
            css: "@layer vendor, components;\n\n/* your component */\n@layer components {\n  .btn {\n    background: #2563eb;\n    color: #ffffff;\n    border: 0;\n    padding: 8px 16px;\n    border-radius: 6px;\n  }\n}\n\n/* a third-party library, loaded after your CSS */\n@layer vendor {\n  #app .widget {\n    padding: 12px;\n    background: #f4f4f5;\n  }\n\n  #app .widget button.btn {\n    background: #9ca3af;\n    color: #111827;\n  }\n}\n",
        },
        wrong: [
            {
                css: "/* your component */\n@layer components {\n  .btn {\n    background: #2563eb;\n    color: #ffffff;\n    border: 0;\n    padding: 8px 16px;\n    border-radius: 6px;\n  }\n}\n\n/* a third-party library, loaded after your CSS */\n@layer vendor {\n  #app .widget {\n    padding: 12px;\n    background: #f4f4f5;\n  }\n\n  #app .widget button.btn {\n    background: #9ca3af;\n    color: #111827;\n  }\n}\n",
                why: "no order statement: vendor appears last and wins",
            },
            {
                css: "/* your component */\n@layer components {\n  .btn {\n    background: #2563eb;\n    color: #ffffff;\n    border: 0;\n    padding: 8px 16px;\n    border-radius: 6px;\n  }\n}\n\n/* a third-party library, loaded after your CSS */\n#app .widget {\n  padding: 12px;\n  background: #f4f4f5;\n}\n\n#app .widget button.btn {\n  background: #9ca3af;\n  color: #111827;\n}\n",
                why: "unlayered library styles beat every layer",
            },
        ],
    },

    // ── 10. Subgrid ────────────────────────────────────────────────────────────────────────────────
    {
        id: "subgrid",
        title: { en: "Aligning cards with subgrid", de: "Karten mit Subgrid ausrichten" },
        goal: {
            en: "Let the parts of neighbouring cards share the rows of the outer grid, so they line up.",
            de: "Die Teile benachbarter Karten die Zeilen des äußeren Grids teilen lassen, damit sie auf einer Linie liegen.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "Cards in a grid are as tall as the tallest one, but their insides do not know about each other: a long title in one card pushes its body down and the buttons end up at different heights.",
                    de: "Karten in einem Grid sind so hoch wie die höchste, aber ihr Inneres weiß nichts voneinander: Ein langer Titel in einer Karte schiebt ihren Text nach unten, und die Buttons landen auf verschiedenen Höhen.",
                },
            },
            {
                kind: "code",
                lang: "css",
                code: ".card {\n  grid-row: span 3;              /* take 3 rows of the parent */\n  display: grid;\n  grid-template-rows: subgrid;   /* and use them as my rows */\n}",
                words: [
                    { en: "take 3 rows of the parent", de: "nimm 3 Zeilen des Elternelements" },
                    { en: "and use them as my rows", de: "und nutze sie als meine Zeilen" },
                ],
            },
            {
                kind: "p",
                text: {
                    en: "With `subgrid` the card does not make its own rows: it borrows the rows it spans in the parent grid. Every card's head, body and foot then sit in the same three shared rows, sized by the largest content.",
                    de: "Mit `subgrid` legt die Karte keine eigenen Zeilen an: Sie leiht sich die Zeilen, die sie im Eltern-Grid überspannt. Kopf, Inhalt und Fuß jeder Karte liegen dann in denselben drei geteilten Zeilen, bemessen nach dem größten Inhalt.",
                },
            },
            {
                kind: "tip",
                text: {
                    en: "The span must match the number of children. Forget `grid-row: span 3` and the card has only one row to share, so its children pile up.",
                    de: "Der Span muss zur Zahl der Kinder passen. Fehlt `grid-row: span 3`, hat die Karte nur eine Zeile zum Teilen, und ihre Kinder stapeln sich übereinander.",
                },
            },
        ],
        starter: {
            html: '<div class="grid">\n  <article class="card">\n    <div class="head" style="height: 40px"></div>\n    <div class="body" style="height: 60px"></div>\n    <div class="foot"></div>\n  </article>\n  <article class="card">\n    <div class="head" style="height: 80px"></div>\n    <div class="body" style="height: 60px"></div>\n    <div class="foot"></div>\n  </article>\n  <article class="card">\n    <div class="head" style="height: 40px"></div>\n    <div class="body" style="height: 120px"></div>\n    <div class="foot"></div>\n  </article>\n</div>\n',
            css: "body {\n  margin: 0;\n}\n\n.grid {\n  display: grid;\n  grid-template-columns: repeat(3, 1fr);\n  gap: 12px;\n}\n\n.card {\n  display: grid;\n  gap: 8px;\n  padding: 8px;\n  background: #f4f4f5;\n}\n\n.head {\n  background: #c4b5fd;\n}\n\n.body {\n  background: #e4e4e7;\n}\n\n.foot {\n  height: 24px;\n  background: #7c3aed;\n}\n",
        },
        tasks: [
            {
                id: "align",
                prompt: {
                    en: "Make each `.card` span 3 rows of `.grid` and use `grid-template-rows: subgrid`, so all bodies start on one line and all feet sit in one row.",
                    de: "Lass jede `.card` 3 Zeilen von `.grid` überspannen und nutze `grid-template-rows: subgrid`, damit alle Bodies auf einer Linie beginnen und alle Füße in einer Reihe sitzen.",
                },
                checks: [
                    { kind: "style", sel: ".card", prop: "grid-template-rows", match: "subgrid", want: "subgrid" },
                    { kind: "rel", a: ".card:nth-child(2) .body", b: ".card:nth-child(1) .body", rel: "same-row" },
                    { kind: "rel", a: ".card:nth-child(3) .foot", b: ".card:nth-child(1) .foot", rel: "same-row" },
                    { kind: "rel", a: ".card:nth-child(1) .foot", b: ".card:nth-child(1) .body", rel: "below" },
                    { kind: "rel", a: ".card:nth-child(2) .foot", b: ".card:nth-child(1) .foot", rel: "same-row" },
                ],
            },
        ],
        hints: [
            {
                en: "The card needs two things: to cover three rows of the parent grid, and to adopt them as its own rows.",
                de: "Die Karte braucht zwei Dinge: drei Zeilen des Eltern-Grids belegen und diese als eigene Zeilen übernehmen.",
            },
            {
                en: "`.card { grid-row: span 3; grid-template-rows: subgrid; }`.",
                de: "`.card { grid-row: span 3; grid-template-rows: subgrid; }`.",
            },
        ],
        solution: {
            css: "body {\n  margin: 0;\n}\n\n.grid {\n  display: grid;\n  grid-template-columns: repeat(3, 1fr);\n  gap: 12px;\n}\n\n.card {\n  display: grid;\n  grid-row: span 3;\n  grid-template-rows: subgrid;\n  gap: 8px;\n  padding: 8px;\n  background: #f4f4f5;\n}\n\n.head {\n  background: #c4b5fd;\n}\n\n.body {\n  background: #e4e4e7;\n}\n\n.foot {\n  height: 24px;\n  background: #7c3aed;\n}\n",
        },
        wrong: [
            {
                css: "body {\n  margin: 0;\n}\n\n.grid {\n  display: grid;\n  grid-template-columns: repeat(3, 1fr);\n  gap: 12px;\n}\n\n.card {\n  display: grid;\n  grid-template-rows: subgrid;\n  gap: 8px;\n  padding: 8px;\n  background: #f4f4f5;\n}\n\n.head {\n  background: #c4b5fd;\n}\n\n.body {\n  background: #e4e4e7;\n}\n\n.foot {\n  height: 24px;\n  background: #7c3aed;\n}\n",
                why: "subgrid without spanning 3 rows",
            },
            {
                css: "body {\n  margin: 0;\n}\n\n.grid {\n  display: grid;\n  grid-template-columns: repeat(3, 1fr);\n  gap: 12px;\n}\n\n.card {\n  display: flex;\n  flex-direction: column;\n  justify-content: space-between;\n  gap: 8px;\n  padding: 8px;\n  background: #f4f4f5;\n}\n\n.head {\n  background: #c4b5fd;\n}\n\n.body {\n  background: #e4e4e7;\n}\n\n.foot {\n  height: 24px;\n  background: #7c3aed;\n}\n",
                why: "flex pushes the feet down, but the bodies still do not line up",
            },
        ],
    },

    // ── 11. aspect-ratio and object-fit ────────────────────────────────────────────────────────────
    {
        id: "aspect-ratio-fit",
        title: { en: "aspect-ratio and object-fit", de: "aspect-ratio und object-fit" },
        goal: {
            en: "Keep boxes in a fixed shape at any width and fill them with an image without distorting it.",
            de: "Boxen bei jeder Breite in fester Form halten und sie mit einem Bild füllen, ohne es zu verzerren.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "`aspect-ratio: 16 / 9` gives a box its height from its width. A video frame that is `100%` wide is always exactly as tall as 16:9 needs, on every screen.",
                    de: "`aspect-ratio: 16 / 9` leitet die Höhe einer Box aus ihrer Breite ab. Ein Video-Rahmen mit `100%` Breite ist immer genau so hoch, wie 16:9 es verlangt, auf jedem Bildschirm.",
                },
            },
            {
                kind: "code",
                lang: "css",
                code: ".video {\n  width: 100%;\n  aspect-ratio: 16 / 9;\n}\n.avatar {\n  width: 96px;\n  aspect-ratio: 1;\n  object-fit: cover; /* crop, don't squash */\n}",
                words: [{ en: "crop, don't squash", de: "beschneiden, nicht stauchen" }],
            },
            {
                kind: "p",
                text: {
                    en: "An image forced into a different shape gets squashed. `object-fit: cover` scales it to fill the box and crops the rest; `contain` shows all of it with empty bands.",
                    de: "Ein Bild, das in eine andere Form gezwungen wird, wird gestaucht. `object-fit: cover` skaliert es so, dass es die Box füllt, und schneidet den Rest ab; `contain` zeigt alles mit leeren Streifen.",
                },
            },
            {
                kind: "tip",
                text: {
                    en: "`aspect-ratio` replaces the old `padding-top: 56.25%` hack. Set `width` and `height` attributes on images too, so the browser reserves the space before they load.",
                    de: "`aspect-ratio` ersetzt den alten Hack mit `padding-top: 56.25%`. Gib Bildern auch `width`- und `height`-Attribute, damit der Browser den Platz reserviert, bevor sie laden.",
                },
            },
        ],
        starter: {
            html: "<div class=\"video\"></div>\n<img class=\"avatar\" alt=\"Avatar\" src=\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='150'%3E%3Crect width='300' height='150' fill='%237c3aed'/%3E%3Ccircle cx='150' cy='75' r='60' fill='%23fbbf24'/%3E%3C/svg%3E\">\n",
            css: "body {\n  margin: 0;\n}\n\n.video {\n  width: 100%;\n  background: #18181b;\n}\n\n.avatar {\n  display: block;\n  width: 96px;\n  margin-top: 16px;\n  border-radius: 50%;\n}\n",
        },
        responsive: true,
        tasks: [
            {
                id: "video",
                prompt: {
                    en: "Give `.video` an `aspect-ratio` of `16 / 9`, so it is as tall as its width needs at every screen size.",
                    de: "Gib `.video` ein `aspect-ratio` von `16 / 9`, damit es bei jeder Bildschirmgröße so hoch ist, wie seine Breite es verlangt.",
                },
                checks: [
                    { kind: "box", sel: ".video", h: { approx: 337.5, tol: 1 } },
                    { kind: "box", sel: ".video", h: { approx: 180, tol: 1 }, at: { width: 320 } },
                ],
            },
            {
                id: "avatar",
                prompt: {
                    en: "Make `.avatar` a `96px` square with `aspect-ratio: 1` and crop the image with `object-fit: cover` instead of squashing it.",
                    de: "Mach `.avatar` mit `aspect-ratio: 1` zu einem Quadrat von `96px` und schneide das Bild mit `object-fit: cover` zu, statt es zu stauchen.",
                },
                checks: [
                    { kind: "box", sel: ".avatar", w: 96, h: 96 },
                    { kind: "style", sel: ".avatar", prop: "object-fit", is: "cover" },
                ],
            },
        ],
        hints: [
            {
                en: "`aspect-ratio` takes width / height. `1` is a square.",
                de: "`aspect-ratio` nimmt Breite / Höhe. `1` ist ein Quadrat.",
            },
            {
                en: "`.video { aspect-ratio: 16 / 9; }` and `.avatar { aspect-ratio: 1; object-fit: cover; }`.",
                de: "`.video { aspect-ratio: 16 / 9; }` und `.avatar { aspect-ratio: 1; object-fit: cover; }`.",
            },
        ],
        solution: {
            css: "body {\n  margin: 0;\n}\n\n.video {\n  width: 100%;\n  aspect-ratio: 16 / 9;\n  background: #18181b;\n}\n\n.avatar {\n  display: block;\n  width: 96px;\n  aspect-ratio: 1;\n  object-fit: cover;\n  margin-top: 16px;\n  border-radius: 50%;\n}\n",
        },
        wrong: [
            {
                css: "body {\n  margin: 0;\n}\n\n.video {\n  width: 100%;\n  height: 56.25%;\n  background: #18181b;\n}\n\n.avatar {\n  display: block;\n  width: 96px;\n  height: 96px;\n  margin-top: 16px;\n  border-radius: 50%;\n}\n",
                why: "percent height of an auto-height parent is nothing; the image gets squashed",
            },
            {
                css: "body {\n  margin: 0;\n}\n\n.video {\n  width: 100%;\n  aspect-ratio: 9 / 16;\n  background: #18181b;\n}\n\n.avatar {\n  display: block;\n  width: 96px;\n  aspect-ratio: 1;\n  object-fit: contain;\n  margin-top: 16px;\n  border-radius: 50%;\n}\n",
                why: "ratio upside down; contain instead of cover",
            },
        ],
    },

    // ── 12. Modern colour ──────────────────────────────────────────────────────────────────────────
    {
        id: "color-modern",
        title: { en: "oklch(), color-mix() and light-dark()", de: "oklch(), color-mix() und light-dark()" },
        goal: {
            en: "Define colours in oklch, derive shades with color-mix() and switch light and dark with light-dark().",
            de: "Farben in oklch definieren, Abstufungen mit color-mix() ableiten und mit light-dark() zwischen hell und dunkel wechseln.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "`oklch(L C H)` describes a colour by **lightness**, **chroma** (how colourful) and **hue** (the angle on the colour wheel). Unlike in hex or hsl, equal steps in L look equally big, so palettes become predictable.",
                    de: "`oklch(L C H)` beschreibt eine Farbe über **Helligkeit**, **Chroma** (wie bunt) und **Farbton** (Winkel auf dem Farbkreis). Anders als bei Hex oder hsl wirken gleiche Schritte in L auch gleich groß, Paletten werden also vorhersagbar.",
                },
            },
            {
                kind: "code",
                lang: "css",
                code: ":root { --brand: oklch(55% 0.2 260); }\n.btn:hover {\n  background: color-mix(in oklch, var(--brand), black 20%);\n}\n.badge {\n  /* relative colour: same colour, 20% alpha */\n  background: oklch(from var(--brand) l c h / 0.2);\n}",
                words: [
                    { en: "relative colour: same colour, 20% alpha", de: "relative Farbe: gleiche Farbe, 20% Alpha" },
                ],
            },
            {
                kind: "p",
                text: {
                    en: "`light-dark(A, B)` returns A in a light colour scheme and B in a dark one. `color-scheme` decides which: with `light dark` on an ancestor it follows the user's setting, and a subtree with `color-scheme: dark` gets B.",
                    de: "`light-dark(A, B)` liefert A im hellen und B im dunklen Farbschema. Welches gilt, entscheidet `color-scheme`: Mit `light dark` an einem Vorfahren folgt es der Einstellung des Nutzers, und ein Teilbaum mit `color-scheme: dark` bekommt B.",
                },
            },
            {
                kind: "tip",
                text: {
                    en: "One brand colour in oklch plus `color-mix()` or relative colours gives you hover, border and tint shades without a hand-picked hex table.",
                    de: "Eine Markenfarbe in oklch plus `color-mix()` oder relative Farben ergibt Hover-, Rand- und Tönungsfarben ohne handverlesene Hex-Tabelle.",
                },
            },
        ],
        starter: {
            html: '<div class="panel">\n  <button class="btn" type="button">Buy now</button>\n</div>\n<section class="inverted">\n  <div class="panel">A panel in a dark section</div>\n</section>\n',
            css: ":root {\n  --brand: #3366cc;\n}\n\n.inverted {\n  color-scheme: dark;\n  margin-top: 12px;\n}\n\n.panel {\n  padding: 24px;\n  background: #ffffff;\n}\n\n.btn {\n  background: var(--brand);\n  color: white;\n  border: 0;\n  padding: 10px 18px;\n  border-radius: 8px;\n}\n",
        },
        tasks: [
            {
                id: "oklch",
                prompt: {
                    en: "Change `--brand` to `oklch(55% 0.2 260)`. The button uses it.",
                    de: "Ändere `--brand` auf `oklch(55% 0.2 260)`. Der Button nutzt es.",
                },
                checks: [{ kind: "style", sel: ".btn", prop: "background-color", is: "oklch(55% 0.2 260)" }],
            },
            {
                id: "mix",
                prompt: {
                    en: "On hover, `.btn`'s background is `color-mix(in oklch, var(--brand), black 20%)`.",
                    de: "Beim Hover ist der Hintergrund von `.btn` `color-mix(in oklch, var(--brand), black 20%)`.",
                },
                checks: [
                    {
                        kind: "state",
                        state: "hover",
                        sel: ".btn",
                        prop: "background-color",
                        is: "color-mix(in oklch, oklch(55% 0.2 260), black 20%)",
                    },
                    { kind: "style", sel: ".btn", prop: "background-color", is: "oklch(55% 0.2 260)" },
                ],
            },
            {
                id: "scheme",
                prompt: {
                    en: "Set `color-scheme: light dark` on `:root` and give `.panel` `background: light-dark(#ffffff, #18181b)`. The panel in `.inverted` turns dark by itself.",
                    de: "Setz `color-scheme: light dark` auf `:root` und gib `.panel` `background: light-dark(#ffffff, #18181b)`. Das Panel in `.inverted` wird von selbst dunkel.",
                },
                checks: [
                    { kind: "style", sel: "html", prop: "color-scheme", is: "light dark" },
                    // The first panel follows the learner's own system: white in light mode, dark in dark mode.
                    { kind: "style", sel: ".panel", nth: 0, prop: "background-color", is: ["#ffffff", "#18181b"] },
                    { kind: "style", sel: ".inverted .panel", prop: "background-color", is: "#18181b" },
                ],
            },
        ],
        hints: [
            {
                en: "All three are just values: put them where the hex colours are now.",
                de: "Alle drei sind einfach Werte: Setz sie dort ein, wo jetzt die Hex-Farben stehen.",
            },
            {
                en: "`--brand: oklch(55% 0.2 260);`, `.btn:hover { background: color-mix(in oklch, var(--brand), black 20%); }`, `:root { color-scheme: light dark; }` and `.panel { background: light-dark(#ffffff, #18181b); }`.",
                de: "`--brand: oklch(55% 0.2 260);`, `.btn:hover { background: color-mix(in oklch, var(--brand), black 20%); }`, `:root { color-scheme: light dark; }` und `.panel { background: light-dark(#ffffff, #18181b); }`.",
            },
        ],
        solution: {
            css: ":root {\n  --brand: oklch(55% 0.2 260);\n  color-scheme: light dark;\n}\n\n.inverted {\n  color-scheme: dark;\n  margin-top: 12px;\n}\n\n.panel {\n  padding: 24px;\n  background: light-dark(#ffffff, #18181b);\n}\n\n.btn {\n  background: var(--brand);\n  color: white;\n  border: 0;\n  padding: 10px 18px;\n  border-radius: 8px;\n}\n\n.btn:hover {\n  background: color-mix(in oklch, var(--brand), black 20%);\n}\n",
        },
        wrong: [
            {
                css: ":root {\n  --brand: oklch(55% 0.2 260);\n  color-scheme: dark;\n}\n\n.inverted {\n  color-scheme: dark;\n  margin-top: 12px;\n}\n\n.panel {\n  padding: 24px;\n  background: light-dark(#ffffff, #18181b);\n}\n\n.btn {\n  background: var(--brand);\n  color: white;\n  border: 0;\n  padding: 10px 18px;\n  border-radius: 8px;\n}\n\n.btn:hover {\n  background: color-mix(in oklch, var(--brand), white 20%);\n}\n",
                why: "root forced to dark; mixed with white instead of black",
            },
            {
                css: ":root {\n  --brand: oklch(55 0.2 260);\n  color-scheme: light dark;\n}\n\n.inverted {\n  color-scheme: dark;\n  margin-top: 12px;\n}\n\n.panel {\n  padding: 24px;\n  background: #ffffff;\n}\n\n.btn {\n  background: var(--brand);\n  color: white;\n  border: 0;\n  padding: 10px 18px;\n  border-radius: 8px;\n}\n\n.btn:hover {\n  background: color-mix(in oklch, var(--brand), black 20%);\n}\n",
                why: "lightness 55 instead of 55%; panel hard-coded white",
            },
        ],
    },

    // ── 13. Transitions ────────────────────────────────────────────────────────────────────────────
    {
        id: "css-transitions",
        title: { en: "Transitions and transform", de: "Transitions und transform" },
        goal: {
            en: "Animate a hover state smoothly with a transition on transform, and respect reduced motion.",
            de: "Einen Hover-Zustand mit einer Transition auf transform weich animieren und reduzierte Bewegung respektieren.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "A **transition** animates between two values of a property when it changes. Put it on the **base** rule, not on `:hover`, so the element animates both in and out.",
                    de: "Eine **Transition** animiert zwischen zwei Werten einer Eigenschaft, wenn sie sich ändert. Setz sie auf die **Basis**-Regel, nicht auf `:hover`, dann animiert das Element hinein und wieder heraus.",
                },
            },
            {
                kind: "code",
                lang: "css",
                code: ".card {\n  transition: transform 200ms ease-out;\n}\n.card:hover {\n  transform: translateY(-4px);\n}\n@media (prefers-reduced-motion: reduce) {\n  .card { transition: none; }\n}",
            },
            {
                kind: "p",
                text: {
                    en: "Animate `transform` and `opacity`: the browser can animate them without recalculating the layout. Name the property instead of `all`, so unrelated changes do not animate by accident.",
                    de: "Animiere `transform` und `opacity`: Die kann der Browser animieren, ohne das Layout neu zu berechnen. Nenn die Eigenschaft statt `all`, dann animieren unbeteiligte Änderungen nicht aus Versehen mit.",
                },
            },
            {
                kind: "tip",
                text: {
                    en: "Some people get dizzy from motion. `@media (prefers-reduced-motion: reduce)` lets you turn transitions off for them; good practice is to always add it.",
                    de: "Manchen Menschen wird von Bewegung schwindelig. Mit `@media (prefers-reduced-motion: reduce)` schaltest du Transitions für sie ab; gute Praxis ist, das immer dazuzuschreiben.",
                },
            },
        ],
        starter: {
            html: '<div class="card">Hover me</div>\n',
            css: ".card {\n  display: grid;\n  place-items: center;\n  width: 200px;\n  height: 100px;\n  border-radius: 12px;\n  background: #7c3aed;\n  color: #ffffff;\n}\n",
        },
        tasks: [
            {
                id: "transition",
                prompt: {
                    en: "Give `.card` a transition on `transform`, `200ms`, `ease-out`.",
                    de: "Gib `.card` eine Transition auf `transform`, `200ms`, `ease-out`.",
                },
                checks: [
                    { kind: "style", sel: ".card", prop: "transition-property", is: "transform" },
                    { kind: "num", sel: ".card", prop: "transition-duration", value: { approx: 0.2, tol: 0.001 } },
                    { kind: "style", sel: ".card", prop: "transition-timing-function", is: "ease-out" },
                ],
            },
            {
                id: "hover",
                prompt: {
                    en: "On hover, `.card` moves up by `4px` with `transform: translateY(-4px)`.",
                    de: "Beim Hover bewegt sich `.card` mit `transform: translateY(-4px)` um `4px` nach oben.",
                },
                checks: [
                    {
                        kind: "state",
                        state: "hover",
                        sel: ".card",
                        prop: "transform",
                        match: "^matrix\\(1, 0, 0, 1, 0, -4\\)$",
                        want: "translateY(-4px)",
                    },
                    { kind: "style", sel: ".card", prop: "transform", is: "none" },
                ],
            },
        ],
        hints: [
            {
                en: "The transition goes on `.card` itself, the new `transform` value on `.card:hover`.",
                de: "Die Transition kommt auf `.card` selbst, der neue `transform`-Wert auf `.card:hover`.",
            },
            {
                en: "`.card { transition: transform 200ms ease-out; }` and `.card:hover { transform: translateY(-4px); }`.",
                de: "`.card { transition: transform 200ms ease-out; }` und `.card:hover { transform: translateY(-4px); }`.",
            },
        ],
        solution: {
            css: ".card {\n  display: grid;\n  place-items: center;\n  width: 200px;\n  height: 100px;\n  border-radius: 12px;\n  background: #7c3aed;\n  color: #ffffff;\n  transition: transform 200ms ease-out;\n}\n\n.card:hover {\n  transform: translateY(-4px);\n}\n\n@media (prefers-reduced-motion: reduce) {\n  .card {\n    transition: none;\n  }\n}\n",
        },
        wrong: [
            {
                css: ".card {\n  display: grid;\n  place-items: center;\n  width: 200px;\n  height: 100px;\n  border-radius: 12px;\n  background: #7c3aed;\n  color: #ffffff;\n}\n\n.card:hover {\n  transition: transform 200ms ease-out;\n  transform: translateY(-4px);\n}\n",
                why: "transition only on :hover, so it snaps back without animating",
            },
            {
                css: ".card {\n  display: grid;\n  place-items: center;\n  width: 200px;\n  height: 100px;\n  border-radius: 12px;\n  background: #7c3aed;\n  color: #ffffff;\n  transition: all 200ms ease-out;\n}\n\n.card:hover {\n  transform: translateY(4px);\n}\n",
                why: "transition: all; and moves down instead of up",
            },
        ],
    },

    // ── 14. View transitions (the CSS half) ────────────────────────────────────────────────────────
    {
        id: "view-transition-name",
        title: { en: "View transitions: the CSS half", de: "View Transitions: die CSS-Hälfte" },
        goal: {
            en: "Name the elements that should morph between two page states and style the animation.",
            de: "Die Elemente benennen, die zwischen zwei Seitenzuständen morphen sollen, und die Animation stylen.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "A **view transition** snapshots the page, lets you change it, and animates from the old picture to the new one. In a single-page app JavaScript starts it with `document.startViewTransition(() => update())`; between pages `@view-transition { navigation: auto; }` is enough.",
                    de: "Eine **View Transition** fotografiert die Seite, lässt dich sie ändern und animiert vom alten zum neuen Bild. In einer Single-Page-App startet JavaScript sie mit `document.startViewTransition(() => update())`; zwischen Seiten reicht `@view-transition { navigation: auto; }`.",
                },
            },
            {
                kind: "code",
                lang: "css",
                code: "@view-transition { navigation: auto; }\n\n.logo { view-transition-name: logo; }\n.item {\n  view-transition-name: match-element; /* a unique name each */\n  view-transition-class: item;\n}\n::view-transition-group(*.item) { animation-duration: 300ms; }\n::view-transition-old(logo) { animation: none; }",
                words: [{ en: "a unique name each", de: "jedes mit eigenem Namen" }],
            },
            {
                kind: "p",
                text: {
                    en: "The CSS half: an element with a `view-transition-name` is animated on its own, morphing from its old position to its new one. Each name must be **unique** on the page, or the transition is skipped. `view-transition-class` groups many elements for one `::view-transition-group(*.item)` rule.",
                    de: "Die CSS-Hälfte: Ein Element mit `view-transition-name` wird einzeln animiert und morpht von seiner alten zu seiner neuen Position. Jeder Name muss auf der Seite **eindeutig** sein, sonst fällt die Transition aus. `view-transition-class` fasst viele Elemente für eine Regel `::view-transition-group(*.item)` zusammen.",
                },
            },
            {
                kind: "tip",
                text: {
                    en: "Names are identifiers, not strings: `view-transition-name: logo`, without quotes. For lists use `match-element` instead of numbering items by hand.",
                    de: "Namen sind Bezeichner, keine Strings: `view-transition-name: logo`, ohne Anführungszeichen. Für Listen nimm `match-element`, statt Einträge von Hand durchzunummerieren.",
                },
            },
        ],
        starter: {
            html: '<header class="site">\n  <div class="logo"></div>\n  <h1 class="page-title">Gallery</h1>\n</header>\n<ul class="grid">\n  <li class="item"></li>\n  <li class="item"></li>\n  <li class="item"></li>\n</ul>\n',
            css: "@view-transition {\n  navigation: auto;\n}\n\n.site {\n  display: flex;\n  align-items: center;\n  gap: 12px;\n}\n\n.logo {\n  width: 40px;\n  height: 40px;\n  border-radius: 8px;\n  background: #7c3aed;\n}\n\n.grid {\n  display: flex;\n  gap: 12px;\n  padding: 0;\n  list-style: none;\n}\n\n.item {\n  width: 80px;\n  height: 80px;\n  background: #c4b5fd;\n}\n",
        },
        tasks: [
            {
                id: "names",
                prompt: {
                    en: "Give `.logo` the `view-transition-name` `logo` and `.page-title` the name `page-title`.",
                    de: "Gib `.logo` den `view-transition-name` `logo` und `.page-title` den Namen `page-title`.",
                },
                checks: [
                    { kind: "style", sel: ".logo", prop: "view-transition-name", is: "logo" },
                    { kind: "style", sel: ".page-title", prop: "view-transition-name", is: "page-title" },
                ],
            },
            {
                id: "items",
                prompt: {
                    en: "Every `.item` gets a unique name with `view-transition-name: match-element` and the class `item` with `view-transition-class`.",
                    de: "Jedes `.item` bekommt mit `view-transition-name: match-element` einen eindeutigen Namen und mit `view-transition-class` die Klasse `item`.",
                },
                checks: [
                    { kind: "style", sel: ".item", nth: 0, prop: "view-transition-name", is: "match-element" },
                    { kind: "style", sel: ".item", nth: 2, prop: "view-transition-name", is: "match-element" },
                    { kind: "style", sel: ".item", nth: 1, prop: "view-transition-class", is: "item" },
                ],
            },
        ],
        hints: [
            {
                en: "`view-transition-name` takes a plain identifier. Every name may exist only once on the page.",
                de: "`view-transition-name` nimmt einen einfachen Bezeichner. Jeder Name darf nur einmal auf der Seite vorkommen.",
            },
            {
                en: "`.logo { view-transition-name: logo; }`, `.page-title { view-transition-name: page-title; }` and `.item { view-transition-name: match-element; view-transition-class: item; }`.",
                de: "`.logo { view-transition-name: logo; }`, `.page-title { view-transition-name: page-title; }` und `.item { view-transition-name: match-element; view-transition-class: item; }`.",
            },
        ],
        solution: {
            css: "@view-transition {\n  navigation: auto;\n}\n\n.site {\n  display: flex;\n  align-items: center;\n  gap: 12px;\n}\n\n.logo {\n  width: 40px;\n  height: 40px;\n  border-radius: 8px;\n  background: #7c3aed;\n  view-transition-name: logo;\n}\n\n.page-title {\n  view-transition-name: page-title;\n}\n\n.grid {\n  display: flex;\n  gap: 12px;\n  padding: 0;\n  list-style: none;\n}\n\n.item {\n  width: 80px;\n  height: 80px;\n  background: #c4b5fd;\n  view-transition-name: match-element;\n  view-transition-class: item;\n}\n\n::view-transition-group(*.item) {\n  animation-duration: 300ms;\n}\n",
        },
        wrong: [
            {
                css: '@view-transition {\n  navigation: auto;\n}\n\n.site {\n  display: flex;\n  align-items: center;\n  gap: 12px;\n}\n\n.logo {\n  width: 40px;\n  height: 40px;\n  border-radius: 8px;\n  background: #7c3aed;\n  view-transition-name: "logo";\n}\n\n.page-title {\n  view-transition-name: "page-title";\n}\n\n.grid {\n  display: flex;\n  gap: 12px;\n  padding: 0;\n  list-style: none;\n}\n\n.item {\n  width: 80px;\n  height: 80px;\n  background: #c4b5fd;\n  view-transition-name: match-element;\n  view-transition-class: item;\n}\n',
                why: "names in quotes are invalid",
            },
            {
                css: "@view-transition {\n  navigation: auto;\n}\n\n.site {\n  display: flex;\n  align-items: center;\n  gap: 12px;\n}\n\n.logo {\n  width: 40px;\n  height: 40px;\n  border-radius: 8px;\n  background: #7c3aed;\n  view-transition-name: logo;\n}\n\n.page-title {\n  view-transition-name: page-title;\n}\n\n.grid {\n  display: flex;\n  gap: 12px;\n  padding: 0;\n  list-style: none;\n}\n\n.item {\n  width: 80px;\n  height: 80px;\n  background: #c4b5fd;\n  view-transition-name: item;\n}\n",
                why: "the same name on every item: names must be unique",
            },
        ],
    },
];

/** Bigger builds for the final exam only (ids start with `exam-`; nothing is saved for them). */
export const CSS_MODERN_CAPSTONES: readonly LevelContent[] = [
    // ── Exam 1: a themeable, container-aware profile card ──────────────────────────────────────────
    {
        id: "exam-css-modern-1",
        title: { en: "Themeable profile card", de: "Themebare Profilkarte" },
        goal: {
            en: "Build a card that is themed by one token, adapts to its container and reacts to its checkbox.",
            de: "Eine Karte bauen, die über ein Token gethemt wird, sich an ihren Container anpasst und auf ihre Checkbox reagiert.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "The same profile card appears in a wide column and in a narrow sidebar, in two themes. Make it one component: an `--accent` token, a container query and `:has()`.",
                    de: "Dieselbe Profilkarte steht in einer breiten Spalte und in einer schmalen Sidebar, in zwei Themes. Mach daraus eine Komponente: ein Token `--accent`, eine Container Query und `:has()`.",
                },
            },
            {
                kind: "tip",
                text: {
                    en: "Define the token on `.card`, override it on the variant, and never repeat colour values in the rules.",
                    de: "Definiere das Token auf `.card`, überschreibe es in der Variante und wiederhole nie Farbwerte in den Regeln.",
                },
            },
        ],
        starter: {
            html: '<div class="shell wide">\n  <article class="card">\n    <div class="avatar"></div>\n    <div class="info">Ada Lovelace<br>Engineer</div>\n    <label class="follow"><input type="checkbox" checked> Following</label>\n  </article>\n</div>\n<div class="shell narrow">\n  <article class="card card--teal">\n    <div class="avatar"></div>\n    <div class="info">Grace Hopper<br>Admiral</div>\n    <label class="follow"><input type="checkbox"> Follow</label>\n  </article>\n</div>\n',
            css: "body {\n  margin: 0;\n}\n\n.narrow {\n  width: 300px;\n  margin-top: 16px;\n}\n\n.card {\n  display: flex;\n  flex-direction: column;\n  gap: 12px;\n  padding: 16px;\n  border-top: 4px solid #a1a1aa;\n  background: #ffffff;\n}\n\n.avatar {\n  flex: none;\n  width: 64px;\n  height: 64px;\n  border-radius: 50%;\n  background: #a1a1aa;\n}\n",
        },
        responsive: true,
        tasks: [
            {
                id: "theme",
                prompt: {
                    en: "Define `--accent: #7c3aed` on `.card` and use it for the top border colour and the avatar background. `.card--teal` overrides only the token, to `#0d9488`.",
                    de: "Definiere `--accent: #7c3aed` auf `.card` und nutze es für die Farbe des oberen Rands und den Hintergrund des Avatars. `.card--teal` überschreibt nur das Token, mit `#0d9488`.",
                },
                checks: [
                    { kind: "style", sel: ".wide .card", prop: "border-top-color", is: "#7c3aed" },
                    { kind: "style", sel: ".wide .avatar", prop: "background-color", is: "#7c3aed" },
                    { kind: "style", sel: ".card--teal", prop: "--accent", is: "#0d9488" },
                    { kind: "style", sel: ".card--teal .avatar", prop: "background-color", is: "#0d9488" },
                ],
            },
            {
                id: "container",
                prompt: {
                    en: "Make `.shell` an inline-size container. When it is at least `420px` wide, the card becomes a row: the info sits right of the avatar.",
                    de: "Mach `.shell` zum Inline-Size-Container. Ist er mindestens `420px` breit, wird die Karte zur Zeile: Die Info sitzt rechts vom Avatar.",
                },
                checks: [
                    { kind: "style", sel: ".shell", prop: "container-type", is: "inline-size" },
                    { kind: "rel", a: ".wide .info", b: ".wide .avatar", rel: "right-of" },
                    { kind: "rel", a: ".narrow .info", b: ".narrow .avatar", rel: "below" },
                    { kind: "rel", a: ".wide .info", b: ".wide .avatar", rel: "below", at: { width: 400 } },
                ],
            },
            {
                id: "following",
                prompt: {
                    en: "A card whose checkbox is checked gets `background: #f5f3ff`. The other card stays white.",
                    de: "Eine Karte mit angehakter Checkbox bekommt `background: #f5f3ff`. Die andere Karte bleibt weiß.",
                },
                checks: [
                    { kind: "style", sel: ".wide .card", prop: "background-color", is: "#f5f3ff" },
                    { kind: "style", sel: ".card--teal", prop: "background-color", is: "#ffffff" },
                ],
            },
        ],
        hints: [
            {
                en: "Three tools: a custom property with `var()`, `container-type` plus `@container`, and `.card:has(input:checked)`.",
                de: "Drei Werkzeuge: eine Custom Property mit `var()`, `container-type` plus `@container` und `.card:has(input:checked)`.",
            },
            {
                en: "`.card { --accent: #7c3aed; border-top-color: var(--accent); }`, `.shell { container-type: inline-size; }`, `@container (min-width: 420px) { .card { flex-direction: row; } }`.",
                de: "`.card { --accent: #7c3aed; border-top-color: var(--accent); }`, `.shell { container-type: inline-size; }`, `@container (min-width: 420px) { .card { flex-direction: row; } }`.",
            },
        ],
        solution: {
            css: "body {\n  margin: 0;\n}\n\n.shell {\n  container-type: inline-size;\n}\n\n.narrow {\n  width: 300px;\n  margin-top: 16px;\n}\n\n.card {\n  --accent: #7c3aed;\n  display: flex;\n  flex-direction: column;\n  gap: 12px;\n  padding: 16px;\n  border-top: 4px solid var(--accent);\n  background: #ffffff;\n}\n\n.card--teal {\n  --accent: #0d9488;\n}\n\n.card:has(input:checked) {\n  background: #f5f3ff;\n}\n\n.avatar {\n  flex: none;\n  width: 64px;\n  height: 64px;\n  border-radius: 50%;\n  background: var(--accent);\n}\n\n@container (min-width: 420px) {\n  .card {\n    flex-direction: row;\n    align-items: center;\n  }\n}\n",
        },
        wrong: [
            {
                css: "body {\n  margin: 0;\n}\n\n.shell {\n  container-type: inline-size;\n}\n\n.narrow {\n  width: 300px;\n  margin-top: 16px;\n}\n\n.card {\n  --accent: #7c3aed;\n  display: flex;\n  flex-direction: column;\n  gap: 12px;\n  padding: 16px;\n  border-top: 4px solid var(--accent);\n  background: #ffffff;\n}\n\n.card--teal {\n  border-top-color: #0d9488;\n}\n\n.card:has(input:checked) {\n  background: #f5f3ff;\n}\n\n.avatar {\n  flex: none;\n  width: 64px;\n  height: 64px;\n  border-radius: 50%;\n  background: var(--accent);\n}\n\n@media (min-width: 420px) {\n  .card {\n    flex-direction: row;\n    align-items: center;\n  }\n}\n",
                why: "overrides the border, not the token; media query instead of container query",
            },
            {
                css: "body {\n  margin: 0;\n}\n\n.shell {\n  container-type: inline-size;\n}\n\n.narrow {\n  width: 300px;\n  margin-top: 16px;\n}\n\n.card {\n  --accent: #7c3aed;\n  display: flex;\n  flex-direction: column;\n  gap: 12px;\n  padding: 16px;\n  border-top: 4px solid var(--accent);\n  background: #ffffff;\n}\n\n.card--teal {\n  --accent: #0d9488;\n}\n\n.card input:checked {\n  background: #f5f3ff;\n}\n\n.avatar {\n  flex: none;\n  width: 64px;\n  height: 64px;\n  border-radius: 50%;\n  background: var(--accent);\n}\n\n@container (min-width: 420px) {\n  .card {\n    flex-direction: row;\n    align-items: center;\n  }\n}\n",
                why: "styles the checkbox instead of the card",
            },
        ],
    },

    // ── Exam 2: a fluid, direction-aware article ───────────────────────────────────────────────────
    {
        id: "exam-css-modern-2",
        title: { en: "Fluid, layered article", de: "Fließender Artikel mit Layern" },
        goal: {
            en: "Combine fluid type, logical properties and cascade layers in one article.",
            de: "Fließende Schrift, logische Properties und Cascade Layers in einem Artikel kombinieren.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "An article that is published in English and Hebrew, on phones and desktops, on top of a theme you cannot edit the selectors of. Make the headline fluid, the callout direction-aware and the theme overridable.",
                    de: "Ein Artikel, der auf Englisch und Hebräisch erscheint, auf Handys und Desktops, auf einem Theme, dessen Selektoren du nicht ändern kannst. Mach die Überschrift fließend, den Hinweis richtungsbewusst und das Theme überschreibbar.",
                },
            },
            {
                kind: "tip",
                text: {
                    en: "Wrap foreign CSS in a layer instead of fighting it with longer selectors.",
                    de: "Pack fremdes CSS in einen Layer, statt mit längeren Selektoren dagegen anzukämpfen.",
                },
            },
        ],
        starter: {
            html: '<main id="post">\n  <article class="article">\n    <h1 class="headline">Modern CSS</h1>\n    <aside class="callout">Tip: try it in the preview.</aside>\n    <p><a href="#">Changelog</a> <a href="#" class="cta">Start now</a></p>\n  </article>\n  <article class="article" dir="rtl">\n    <aside class="callout">טיפ: נסו את זה.</aside>\n  </article>\n</main>\n',
            css: "/* the theme (do not change its selectors) */\n#post article a {\n  color: #2563eb;\n}\n\n#post .article {\n  padding: 16px;\n}\n\n/* your styles */\nbody {\n  margin: 0;\n}\n\n.headline {\n  margin: 0;\n  font-size: 32px;\n}\n\n.callout {\n  background: #f5f3ff;\n}\n\n.cta {\n  color: #db2777;\n}\n",
        },
        responsive: true,
        tasks: [
            {
                id: "fluid",
                prompt: {
                    en: "`.headline` font size: `6vw`, at least `28px`, at most `56px`.",
                    de: "Schriftgröße von `.headline`: `6vw`, mindestens `28px`, höchstens `56px`.",
                },
                checks: [
                    {
                        kind: "num",
                        sel: ".headline",
                        prop: "font-size",
                        value: { approx: 28, tol: 0.5 },
                        at: { width: 400 },
                    },
                    {
                        kind: "num",
                        sel: ".headline",
                        prop: "font-size",
                        value: { approx: 36, tol: 0.5 },
                        at: { width: 600 },
                    },
                    {
                        kind: "num",
                        sel: ".headline",
                        prop: "font-size",
                        value: { approx: 56, tol: 0.5 },
                        at: { width: 1000 },
                    },
                ],
            },
            {
                id: "callout",
                prompt: {
                    en: "`.callout` gets `padding-inline: 16px`, `margin-block: 16px` and a `4px solid #7c3aed` border on its inline start, so it mirrors in the RTL article.",
                    de: "`.callout` bekommt `padding-inline: 16px`, `margin-block: 16px` und einen Rand `4px solid #7c3aed` am Inline-Start, damit er sich im RTL-Artikel spiegelt.",
                },
                checks: [
                    { kind: "num", sel: ".callout", nth: 0, prop: "padding-left", value: 16 },
                    { kind: "num", sel: ".callout", nth: 0, prop: "margin-top", value: 16 },
                    { kind: "num", sel: ".callout", nth: 0, prop: "border-left-width", value: 4 },
                    { kind: "style", sel: ".callout", nth: 0, prop: "border-left-color", is: "#7c3aed" },
                    { kind: "num", sel: "[dir=rtl] .callout", prop: "border-right-width", value: 4 },
                    { kind: "num", sel: "[dir=rtl] .callout", prop: "border-left-width", value: 0 },
                ],
            },
            {
                id: "layer",
                prompt: {
                    en: "Put the theme in `@layer theme`, so `.cta` turns `#db2777` while the other link stays `#2563eb` and the article keeps its `16px` padding.",
                    de: "Pack das Theme in `@layer theme`, damit `.cta` `#db2777` wird, während der andere Link `#2563eb` bleibt und der Artikel sein padding von `16px` behält.",
                },
                checks: [
                    { kind: "style", sel: ".cta", prop: "color", is: "#db2777" },
                    { kind: "style", sel: ".article a:not(.cta)", prop: "color", is: "#2563eb" },
                    { kind: "num", sel: ".article", prop: "padding-top", value: 16 },
                ],
            },
        ],
        hints: [
            {
                en: "`clamp()` for the headline, `-inline`/`-block` properties for the callout, `@layer` around the theme.",
                de: "`clamp()` für die Überschrift, `-inline`/`-block`-Properties für den Hinweis, `@layer` um das Theme.",
            },
            {
                en: "`font-size: clamp(28px, 6vw, 56px);`, `border-inline-start: 4px solid #7c3aed;`, `@layer theme { #post article a { … } #post .article { … } }`.",
                de: "`font-size: clamp(28px, 6vw, 56px);`, `border-inline-start: 4px solid #7c3aed;`, `@layer theme { #post article a { … } #post .article { … } }`.",
            },
        ],
        solution: {
            css: "/* the theme (do not change its selectors) */\n@layer theme {\n  #post article a {\n    color: #2563eb;\n  }\n\n  #post .article {\n    padding: 16px;\n  }\n}\n\n/* your styles */\nbody {\n  margin: 0;\n}\n\n.headline {\n  margin: 0;\n  font-size: clamp(28px, 6vw, 56px);\n}\n\n.callout {\n  background: #f5f3ff;\n  padding-inline: 16px;\n  margin-block: 16px;\n  border-inline-start: 4px solid #7c3aed;\n}\n\n.cta {\n  color: #db2777;\n}\n",
        },
        wrong: [
            {
                css: "/* the theme (do not change its selectors) */\n#post article a {\n  color: #2563eb;\n}\n\n#post .article {\n  padding: 16px;\n}\n\n/* your styles */\nbody {\n  margin: 0;\n}\n\n.headline {\n  margin: 0;\n  font-size: clamp(28px, 6vw, 56px);\n}\n\n.callout {\n  background: #f5f3ff;\n  padding: 0 16px;\n  margin: 16px 0;\n  border-left: 4px solid #7c3aed;\n}\n\n@layer overrides {\n  .cta {\n    color: #db2777;\n  }\n}\n",
                why: "physical border; layering your own rule instead of the theme makes it weaker",
            },
            {
                css: "/* the theme (do not change its selectors) */\n@layer theme {\n  #post article a {\n    color: #2563eb;\n  }\n\n  #post .article {\n    padding: 16px;\n  }\n}\n\n/* your styles */\nbody {\n  margin: 0;\n}\n\n.headline {\n  margin: 0;\n  font-size: 6vw;\n}\n\n.callout {\n  background: #f5f3ff;\n  padding-inline: 16px;\n  margin-block: 16px;\n  border-inline-end: 4px solid #7c3aed;\n}\n\n.cta {\n  color: #db2777;\n}\n",
                why: "no clamp; border on the inline end",
            },
            {
                css: `/* the theme (do not change its selectors) */
@layer theme { #post article a { color: #2563eb; } #post .article { padding: 16px; } }
/* your styles */
body { margin: 0; }
.headline { margin: 0; font-size: clamp(28px, 6vw, 56px); }
.callout { background: #f5f3ff; padding-inline: 16px; margin-block: 16px; border-inline-start: 4px solid; }
.cta { color: #db2777; }
`,
                why: "the border takes the text colour instead of `#7c3aed`",
            },
        ],
    },

    // ── Exam 3: an aligned product grid ────────────────────────────────────────────────────────────
    {
        id: "exam-css-modern-3",
        title: { en: "Aligned product grid", de: "Ausgerichtetes Produkt-Grid" },
        goal: {
            en: "Build a product grid with fixed-ratio images, aligned rows and a smooth hover lift.",
            de: "Ein Produkt-Grid mit Bildern in festem Seitenverhältnis, ausgerichteten Zeilen und weichem Hover-Effekt bauen.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "Three products with names of different lengths. The images keep a 4:3 shape, the buy buttons line up across all cards, and a card lifts a little on hover.",
                    de: "Drei Produkte mit unterschiedlich langen Namen. Die Bilder behalten die Form 4:3, die Kauf-Buttons liegen über alle Karten auf einer Linie, und eine Karte hebt sich beim Hover leicht an.",
                },
            },
            {
                kind: "tip",
                text: {
                    en: "Write the card as one nested rule: `&:hover` for the lift, `.thumb` and `.buy` inside.",
                    de: "Schreib die Karte als eine verschachtelte Regel: `&:hover` für das Anheben, `.thumb` und `.buy` darin.",
                },
            },
        ],
        starter: {
            html: '<section class="products">\n  <article class="product">\n    <div class="thumb"></div>\n    <div class="name" style="height: 24px"></div>\n    <div class="buy"></div>\n  </article>\n  <article class="product">\n    <div class="thumb"></div>\n    <div class="name" style="height: 72px"></div>\n    <div class="buy"></div>\n  </article>\n  <article class="product">\n    <div class="thumb"></div>\n    <div class="name" style="height: 48px"></div>\n    <div class="buy"></div>\n  </article>\n</section>\n',
            css: "body {\n  margin: 0;\n}\n\n.products {\n  display: grid;\n  grid-template-columns: repeat(3, 1fr);\n  gap: 16px;\n  padding: 16px;\n}\n\n.product {\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n  padding: 12px;\n  border-radius: 12px;\n  background: #f4f4f5;\n\n  .thumb {\n    background: #c4b5fd;\n  }\n\n  .name {\n    background: #e4e4e7;\n  }\n\n  .buy {\n    height: 32px;\n    border-radius: 8px;\n    background: #7c3aed;\n  }\n}\n",
        },
        tasks: [
            {
                id: "ratio",
                prompt: {
                    en: "`.thumb` fills the card's width and keeps an `aspect-ratio` of `4 / 3`.",
                    de: "`.thumb` füllt die Breite der Karte und behält ein `aspect-ratio` von `4 / 3`.",
                },
                checks: [
                    { kind: "box", sel: ".thumb", w: { approx: 154.67, tol: 1 }, h: { approx: 116, tol: 1 } },
                    { kind: "box", sel: ".thumb", h: { approx: 191, tol: 1 }, at: { width: 900 } },
                ],
            },
            {
                id: "align",
                prompt: {
                    en: "Each `.product` spans 3 rows of `.products` with `grid-template-rows: subgrid`, so all `.buy` buttons sit in one row.",
                    de: "Jedes `.product` überspannt 3 Zeilen von `.products` mit `grid-template-rows: subgrid`, damit alle `.buy`-Buttons in einer Reihe sitzen.",
                },
                checks: [
                    {
                        kind: "style",
                        sel: ".product",
                        prop: "grid-template-rows",
                        match: "subgrid",
                        want: "subgrid",
                    },
                    { kind: "rel", a: ".product:nth-child(1) .buy", b: ".product:nth-child(2) .buy", rel: "same-row" },
                    { kind: "rel", a: ".product:nth-child(3) .buy", b: ".product:nth-child(2) .buy", rel: "same-row" },
                    { kind: "rel", a: ".product:nth-child(1) .buy", b: ".product:nth-child(1) .name", rel: "below" },
                ],
            },
            {
                id: "lift",
                prompt: {
                    en: "`.product` has `transition: transform 150ms ease-out` and on hover `transform: translateY(-6px)`.",
                    de: "`.product` hat `transition: transform 150ms ease-out` und beim Hover `transform: translateY(-6px)`.",
                },
                checks: [
                    { kind: "style", sel: ".product", prop: "transition-property", is: "transform" },
                    { kind: "num", sel: ".product", prop: "transition-duration", value: { approx: 0.15, tol: 0.001 } },
                    {
                        kind: "state",
                        state: "hover",
                        sel: ".product",
                        prop: "transform",
                        match: "^matrix\\(1, 0, 0, 1, 0, -6\\)$",
                        want: "translateY(-6px)",
                    },
                    { kind: "style", sel: ".product", prop: "transform", is: "none" },
                ],
            },
        ],
        hints: [
            {
                en: "`aspect-ratio` on `.thumb`; on `.product`: `display: grid`, a row span and `subgrid`; a transition plus `&:hover`.",
                de: "`aspect-ratio` auf `.thumb`; auf `.product`: `display: grid`, ein Zeilen-Span und `subgrid`; eine Transition plus `&:hover`.",
            },
            {
                en: "`.product { display: grid; grid-row: span 3; grid-template-rows: subgrid; transition: transform 150ms ease-out; &:hover { transform: translateY(-6px); } }` and `.thumb { aspect-ratio: 4 / 3; }`.",
                de: "`.product { display: grid; grid-row: span 3; grid-template-rows: subgrid; transition: transform 150ms ease-out; &:hover { transform: translateY(-6px); } }` und `.thumb { aspect-ratio: 4 / 3; }`.",
            },
        ],
        solution: {
            css: "body {\n  margin: 0;\n}\n\n.products {\n  display: grid;\n  grid-template-columns: repeat(3, 1fr);\n  gap: 16px;\n  padding: 16px;\n}\n\n.product {\n  display: grid;\n  grid-row: span 3;\n  grid-template-rows: subgrid;\n  gap: 8px;\n  padding: 12px;\n  border-radius: 12px;\n  background: #f4f4f5;\n  transition: transform 150ms ease-out;\n\n  &:hover {\n    transform: translateY(-6px);\n  }\n\n  .thumb {\n    aspect-ratio: 4 / 3;\n    background: #c4b5fd;\n  }\n\n  .name {\n    background: #e4e4e7;\n  }\n\n  .buy {\n    height: 32px;\n    border-radius: 8px;\n    background: #7c3aed;\n  }\n}\n\n@media (prefers-reduced-motion: reduce) {\n  .product {\n    transition: none;\n  }\n}\n",
        },
        wrong: [
            {
                css: "body {\n  margin: 0;\n}\n\n.products {\n  display: grid;\n  grid-template-columns: repeat(3, 1fr);\n  gap: 16px;\n  padding: 16px;\n}\n\n.product {\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n  padding: 12px;\n  border-radius: 12px;\n  background: #f4f4f5;\n  transition: transform 150ms ease-out;\n\n  :hover {\n    transform: translateY(-6px);\n  }\n\n  .thumb {\n    aspect-ratio: 4 / 3;\n    background: #c4b5fd;\n  }\n\n  .name {\n    background: #e4e4e7;\n  }\n\n  .buy {\n    height: 32px;\n    border-radius: 8px;\n    background: #7c3aed;\n  }\n}\n",
                why: "no subgrid; bare :hover targets descendants",
            },
            {
                css: "body {\n  margin: 0;\n}\n\n.products {\n  display: grid;\n  grid-template-columns: repeat(3, 1fr);\n  gap: 16px;\n  padding: 16px;\n}\n\n.product {\n  display: grid;\n  grid-template-rows: subgrid;\n  gap: 8px;\n  padding: 12px;\n  border-radius: 12px;\n  background: #f4f4f5;\n\n  &:hover {\n    transition: transform 150ms ease-out;\n    transform: translateY(-6px);\n  }\n\n  .thumb {\n    height: 112px;\n    background: #c4b5fd;\n  }\n\n  .name {\n    background: #e4e4e7;\n  }\n\n  .buy {\n    height: 32px;\n    border-radius: 8px;\n    background: #7c3aed;\n  }\n}\n",
                why: "fixed thumb height; subgrid without a span; transition only on hover",
            },
        ],
    },
];
