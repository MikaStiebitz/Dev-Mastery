import type { LevelContent } from "./types";

/** Course 1, beginner: how a browser turns CSS into boxes. */
export const CSS_BASICS: readonly LevelContent[] = [
    // ── 1. padding ────────────────────────────────────────────────────────────────────────────────
    {
        id: "css-padding",
        title: { en: "Room inside: padding", de: "Platz innen: padding" },
        goal: {
            en: "Give a box breathing room with padding.",
            de: "Einer Box mit padding Luft zum Atmen geben.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "Every element is a box. **Padding** is the space between the box's content and its border, inside the box. The background colour reaches through the padding, so the box simply looks roomier.",
                    de: "Jedes Element ist eine Box. **Padding** ist der Abstand zwischen dem Inhalt der Box und ihrem Rand, also innerhalb der Box. Die Hintergrundfarbe reicht bis unter das Padding, die Box wirkt einfach luftiger.",
                },
            },
            { kind: "code", lang: "css", code: ".card {\n  padding: 16px;\n}" },
            {
                kind: "p",
                text: {
                    en: "Padding is added on top of the width: a `240px` wide box with `24px` padding on both sides is `288px` wide on screen (plus its border).",
                    de: "Padding kommt zur Breite dazu: Eine `240px` breite Box mit `24px` Padding auf beiden Seiten ist `288px` breit auf dem Bildschirm (plus Rand).",
                },
            },
            {
                kind: "tip",
                text: {
                    en: "`padding: 8px 24px` sets top and bottom to 8px and left and right to 24px. Four values go clockwise: top, right, bottom, left.",
                    de: "`padding: 8px 24px` setzt oben und unten 8px und links und rechts 24px. Vier Werte gehen im Uhrzeigersinn: oben, rechts, unten, links.",
                },
            },
        ],
        starter: {
            html: `<div class="card">Hello</div>
<button class="btn">Buy now</button>`,
            css: `body {
  margin: 0;
  padding: 24px;
  background: #fff7fb;
}
.card {
  width: 240px;
  background: #ffd6e8;
  border: 2px solid #d6246e;
}
.btn {
  margin-top: 20px;
  background: #d6246e;
  color: #fff;
  border: 0;
  font: inherit;
}
`,
        },
        tasks: [
            {
                id: "all-sides",
                prompt: {
                    en: "Give `.card` a padding of `24px` on all sides. Its width stays `240px`, so the box grows to `292px` including the border.",
                    de: "Gib `.card` ein padding von `24px` auf allen Seiten. Die Breite bleibt `240px`, die Box wächst also auf `292px` inklusive Rand.",
                },
                checks: [
                    { kind: "num", sel: ".card", prop: "padding-top", value: 24 },
                    { kind: "num", sel: ".card", prop: "padding-right", value: 24 },
                    { kind: "num", sel: ".card", prop: "padding-bottom", value: 24 },
                    { kind: "num", sel: ".card", prop: "padding-left", value: 24 },
                    { kind: "box", sel: ".card", w: 292 },
                ],
            },
            {
                id: "two-values",
                prompt: {
                    en: "Make the button roomier: `.btn` gets `8px` padding on top and bottom and `20px` on left and right, in one declaration.",
                    de: "Gib dem Button mehr Platz: `.btn` bekommt `8px` Padding oben und unten und `20px` links und rechts, in einer Deklaration.",
                },
                checks: [
                    { kind: "num", sel: ".btn", prop: "padding-top", value: 8 },
                    { kind: "num", sel: ".btn", prop: "padding-bottom", value: 8 },
                    { kind: "num", sel: ".btn", prop: "padding-left", value: 20 },
                    { kind: "num", sel: ".btn", prop: "padding-right", value: 20 },
                ],
            },
        ],
        hints: [
            {
                en: "Padding is a property of `.card`. Write `padding: …;` inside its braces. The button is its own rule: `.btn`.",
                de: "Padding ist eine Eigenschaft von `.card`. Schreibe `padding: …;` in die geschweiften Klammern. Der Button hat seine eigene Regel: `.btn`.",
            },
            {
                en: "One value is used for all four sides, two values mean vertical then horizontal.",
                de: "Ein Wert gilt für alle vier Seiten, zwei Werte bedeuten erst vertikal, dann horizontal.",
            },
            {
                en: "`.card { padding: 24px; }` and `.btn { padding: 8px 20px; }`",
                de: "`.card { padding: 24px; }` und `.btn { padding: 8px 20px; }`",
            },
        ],
        solution: {
            css: `body {
  margin: 0;
  padding: 24px;
  background: #fff7fb;
}
.card {
  width: 240px;
  background: #ffd6e8;
  border: 2px solid #d6246e;
  padding: 24px;
}
.btn {
  margin-top: 20px;
  background: #d6246e;
  color: #fff;
  border: 0;
  font: inherit;
  padding: 8px 20px;
}
`,
        },
        wrong: [
            {
                css: `body { margin: 0; padding: 24px; background: #fff7fb; }
.card { width: 240px; background: #ffd6e8; border: 2px solid #d6246e; margin: 24px; }
.btn { margin-top: 20px; background: #d6246e; color: #fff; border: 0; font: inherit; padding: 8px 20px; }
`,
                why: "margin instead of padding: the space ends up outside the border",
            },
            {
                css: `body { margin: 0; padding: 24px; background: #fff7fb; }
.card { width: 240px; background: #ffd6e8; border: 2px solid #d6246e; padding: 24px; }
.btn { margin-top: 20px; background: #d6246e; color: #fff; border: 0; font: inherit; padding: 20px 8px; }
`,
                why: "the two values the wrong way round: vertical comes first",
            },
            {
                css: `body { margin: 0; padding: 24px; background: #fff7fb; }
.card { width: 240px; background: #ffd6e8; border: 2px solid #d6246e; padding: 24; }
.btn { margin-top: 20px; background: #d6246e; color: #fff; border: 0; font: inherit; padding: 8px 20px; }
`,
                why: "a number without a unit is ignored",
            },
        ],
    },

    // ── 2. border ─────────────────────────────────────────────────────────────────────────────────
    {
        id: "css-border",
        title: { en: "The edge: border and radius", de: "Der Rand: border und radius" },
        goal: {
            en: "Draw a border around a box and round its corners, up to a full circle.",
            de: "Einen Rand um eine Box ziehen und die Ecken runden, bis hin zum Kreis.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "A **border** is a line around the box, between padding and margin. It needs a width, a style and a colour, and the shorthand takes them in one go.",
                    de: "Ein **border** ist eine Linie um die Box, zwischen Padding und Margin. Er braucht Breite, Stil und Farbe, und die Kurzschreibweise nimmt alle drei auf einmal.",
                },
            },
            { kind: "code", lang: "css", code: ".card {\n  border: 3px solid #6c47ff;\n  border-radius: 16px;\n}" },
            {
                kind: "p",
                text: {
                    en: "**`border-radius`** rounds the corners. A radius of half the box (`50%`) turns a square into a circle.",
                    de: "**`border-radius`** rundet die Ecken. Ein Radius von der Hälfte der Box (`50%`) macht aus einem Quadrat einen Kreis.",
                },
            },
            {
                kind: "tip",
                text: {
                    en: "The default border style is `none`, so `border: 3px #6c47ff` draws nothing. Always include `solid` (or `dashed`, `dotted`).",
                    de: "Der Standard-Stil ist `none`, deshalb zeichnet `border: 3px #6c47ff` nichts. Schreibe immer `solid` (oder `dashed`, `dotted`) dazu.",
                },
            },
        ],
        starter: {
            html: `<div class="card">A card with a border</div>
<div class="avatar"></div>`,
            css: `body {
  margin: 0;
  padding: 24px;
  background: #f5f3ff;
}
.card {
  width: 260px;
  padding: 20px;
  background: #fff;
}
.avatar {
  width: 80px;
  height: 80px;
  margin-top: 20px;
  background: #6c47ff;
}
`,
        },
        tasks: [
            {
                id: "border",
                prompt: {
                    en: "Give `.card` a `3px` solid border in `#6c47ff`.",
                    de: "Gib `.card` einen `3px` breiten, durchgezogenen Rand in `#6c47ff`.",
                },
                checks: [
                    { kind: "num", sel: ".card", prop: "border-top-width", value: 3 },
                    { kind: "num", sel: ".card", prop: "border-left-width", value: 3 },
                    { kind: "style", sel: ".card", prop: "border-bottom-style", is: "solid" },
                    { kind: "style", sel: ".card", prop: "border-top-color", is: "#6c47ff" },
                ],
            },
            {
                id: "radius",
                prompt: {
                    en: "Round the corners of `.card` with `border-radius: 16px`.",
                    de: "Runde die Ecken von `.card` mit `border-radius: 16px`.",
                },
                checks: [
                    { kind: "num", sel: ".card", prop: "border-top-left-radius", value: 16 },
                    { kind: "num", sel: ".card", prop: "border-bottom-right-radius", value: 16 },
                ],
            },
            {
                id: "circle",
                prompt: {
                    en: "Turn the square `.avatar` into a circle. It stays `80px` × `80px`.",
                    de: "Mach aus dem quadratischen `.avatar` einen Kreis. Er bleibt `80px` × `80px` groß.",
                },
                checks: [
                    {
                        kind: "style",
                        sel: ".avatar",
                        prop: "border-top-left-radius",
                        match: "^((?:[5-9]\\d|100)(?:\\.\\d+)?%|(?:[4-9]\\d|\\d{3,})(?:\\.\\d+)?px|\\d(?:\\.\\d+)?e\\+\\d+px)$",
                        want: "50%",
                    },
                    {
                        kind: "style",
                        sel: ".avatar",
                        prop: "border-bottom-right-radius",
                        match: "^((?:[5-9]\\d|100)(?:\\.\\d+)?%|(?:[4-9]\\d|\\d{3,})(?:\\.\\d+)?px|\\d(?:\\.\\d+)?e\\+\\d+px)$",
                        want: "50%",
                    },
                    { kind: "box", sel: ".avatar", w: 80, h: 80 },
                ],
            },
        ],
        hints: [
            {
                en: "The `border` shorthand has three parts, in any order: width, style, colour.",
                de: "Die Kurzschreibweise `border` hat drei Teile, in beliebiger Reihenfolge: Breite, Stil, Farbe.",
            },
            {
                en: "A circle needs a radius of at least half the side: `40px` here, or simply `50%`.",
                de: "Ein Kreis braucht einen Radius von mindestens der halben Seite: hier `40px`, oder einfach `50%`.",
            },
            {
                en: "`.card { border: 3px solid #6c47ff; border-radius: 16px; }` and `.avatar { border-radius: 50%; }`",
                de: "`.card { border: 3px solid #6c47ff; border-radius: 16px; }` und `.avatar { border-radius: 50%; }`",
            },
        ],
        solution: {
            css: `body {
  margin: 0;
  padding: 24px;
  background: #f5f3ff;
}
.card {
  width: 260px;
  padding: 20px;
  background: #fff;
  border: 3px solid #6c47ff;
  border-radius: 16px;
}
.avatar {
  width: 80px;
  height: 80px;
  margin-top: 20px;
  background: #6c47ff;
  border-radius: 50%;
}
`,
        },
        wrong: [
            {
                css: `body { margin: 0; padding: 24px; background: #f5f3ff; }
.card { width: 260px; padding: 20px; background: #fff; border: 3px #6c47ff; border-radius: 16px; }
.avatar { width: 80px; height: 80px; margin-top: 20px; background: #6c47ff; border-radius: 50%; }
`,
                why: "no border style: the default `none` draws nothing",
            },
            {
                css: `body { margin: 0; padding: 24px; background: #f5f3ff; }
.card { width: 260px; padding: 20px; background: #fff; border: 3px solid #6c47ff; border-radius: 16px; }
.avatar { width: 80px; height: 80px; margin-top: 20px; background: #6c47ff; border-radius: 10px; }
`,
                why: "10px only softens the corners, it is not a circle",
            },
            {
                css: `body { margin: 0; padding: 24px; background: #f5f3ff; }
.card { width: 260px; padding: 20px; background: #fff; border: 3px solid #6c47ff; border-radius: 16; }
.avatar { width: 80px; height: 80px; margin-top: 20px; background: #6c47ff; border-radius: 50%; }
`,
                why: "radius without a unit is ignored",
            },
        ],
    },

    // ── 3. margin ─────────────────────────────────────────────────────────────────────────────────
    {
        id: "css-margin",
        title: { en: "Room outside: margin", de: "Platz außen: margin" },
        goal: {
            en: "Space boxes apart with margin and centre a fixed-width box with auto margins.",
            de: "Boxen mit margin auf Abstand bringen und eine Box fester Breite mit auto-Margins zentrieren.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "**Margin** is the space outside the border. It pushes other boxes away and has no background of its own. It uses the same shorthand as padding: `margin: 8px 16px`.",
                    de: "**Margin** ist der Abstand außerhalb des Rands. Er schiebt andere Boxen weg und hat keinen eigenen Hintergrund. Die Kurzschreibweise ist wie bei Padding: `margin: 8px 16px`.",
                },
            },
            {
                kind: "p",
                text: {
                    en: "A block with a fixed `width` is centred by giving its left and right margins the value `auto`: the browser splits the free space evenly.",
                    de: "Ein Block mit fester `width` wird zentriert, indem links und rechts der Margin `auto` bekommt: Der Browser teilt den freien Platz gleichmäßig auf.",
                },
            },
            { kind: "code", lang: "css", code: ".panel {\n  width: 280px;\n  margin: 0 auto;\n}" },
            {
                kind: "tip",
                text: {
                    en: "Vertical margins of neighbours **collapse**: if the upper box has a `30px` margin at its bottom and the lower box a `20px` margin at its top, the space between them is `30px`, not `50px`. The larger one wins.",
                    de: "Vertikale Margins von Nachbarn **fallen zusammen**: Hat die obere Box unten `30px` Margin und die untere Box oben `20px`, dann ist der Abstand `30px`, nicht `50px`. Der größere gewinnt.",
                },
            },
        ],
        starter: {
            html: `<div class="card one">One</div>
<div class="card two">Two</div>
<div class="stage">
  <div class="panel">Centre me</div>
</div>`,
            css: `body {
  margin: 0;
  padding: 24px;
  background: #f0fdf4;
}
.card {
  width: 220px;
  height: 56px;
  background: #bbf7d0;
  border: 2px solid #16a34a;
}
.stage {
  margin-top: 32px;
  background: #dcfce7;
}
.panel {
  width: 280px;
  height: 64px;
  background: #16a34a;
  color: #fff;
}
`,
        },
        tasks: [
            {
                id: "space-between",
                prompt: {
                    en: "`.one` and `.two` touch. Put exactly `24px` of space between them with margin.",
                    de: "`.one` und `.two` berühren sich. Schaffe mit margin genau `24px` Abstand zwischen ihnen.",
                },
                checks: [{ kind: "rel", a: ".two", b: ".one", rel: "gap-y", value: 24 }],
            },
            {
                id: "centre",
                prompt: {
                    en: "Centre `.panel` horizontally inside `.stage` without changing its `280px` width.",
                    de: "Zentriere `.panel` horizontal in `.stage`, ohne die Breite von `280px` zu ändern.",
                },
                checks: [
                    { kind: "rel", a: ".panel", b: ".stage", rel: "centered-x" },
                    { kind: "box", sel: ".panel", w: 280 },
                ],
            },
        ],
        hints: [
            {
                en: "Space between two boxes is margin on one of them: bottom on the upper one, or top on the lower one.",
                de: "Abstand zwischen zwei Boxen ist Margin an einer von beiden: unten an der oberen oder oben an der unteren.",
            },
            {
                en: "`auto` is a value for margin. Which sides must it fill?",
                de: "`auto` ist ein Wert für margin. Welche Seiten muss er füllen?",
            },
            {
                en: "`.one { margin-bottom: 24px; }` and `.panel { margin: 0 auto; }`",
                de: "`.one { margin-bottom: 24px; }` und `.panel { margin: 0 auto; }`",
            },
        ],
        solution: {
            css: `body {
  margin: 0;
  padding: 24px;
  background: #f0fdf4;
}
.card {
  width: 220px;
  height: 56px;
  background: #bbf7d0;
  border: 2px solid #16a34a;
}
.one {
  margin-bottom: 24px;
}
.stage {
  margin-top: 32px;
  background: #dcfce7;
}
.panel {
  width: 280px;
  height: 64px;
  background: #16a34a;
  color: #fff;
  margin: 0 auto;
}
`,
        },
        wrong: [
            {
                css: `body { margin: 0; padding: 24px; background: #f0fdf4; }
.card { width: 220px; height: 56px; background: #bbf7d0; border: 2px solid #16a34a; }
.one { padding-bottom: 24px; }
.stage { margin-top: 32px; background: #dcfce7; }
.panel { width: 280px; height: 64px; background: #16a34a; color: #fff; margin: 0 auto; }
`,
                why: "padding grows the box instead of pushing the neighbour away",
            },
            {
                css: `body { margin: 0; padding: 24px; background: #f0fdf4; }
.card { width: 220px; height: 56px; background: #bbf7d0; border: 2px solid #16a34a; }
.one { margin-bottom: 24px; }
.stage { margin-top: 32px; background: #dcfce7; text-align: center; }
.panel { width: 280px; height: 64px; background: #16a34a; color: #fff; }
`,
                why: "text-align centres text, not a block",
            },
            {
                css: `body { margin: 0; padding: 24px; background: #f0fdf4; }
.card { width: 220px; height: 56px; background: #bbf7d0; border: 2px solid #16a34a; }
.one { margin-bottom: 24px; }
.stage { margin-top: 32px; background: #dcfce7; }
.panel { width: 280px; height: 64px; background: #16a34a; color: #fff; margin: auto 0; }
`,
                why: "auto on the vertical sides, not on left and right",
            },
        ],
    },

    // ── 4. box-sizing ─────────────────────────────────────────────────────────────────────────────
    {
        id: "css-box-sizing",
        title: { en: "Real size: box-sizing", de: "Echte Größe: box-sizing" },
        goal: {
            en: "Make width mean what you expect, padding and border included.",
            de: "Dafür sorgen, dass width das bedeutet, was du erwartest: inklusive Padding und Rand.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "By default `width` only measures the **content**. Padding and border come on top: `width: 300px` plus `20px` padding and a `5px` border is `350px` wide on screen. That is `box-sizing: content-box`.",
                    de: "Standardmäßig misst `width` nur den **Inhalt**. Padding und Rand kommen obendrauf: `width: 300px` plus `20px` Padding und `5px` Rand ergibt `350px` auf dem Bildschirm. Das ist `box-sizing: content-box`.",
                },
            },
            {
                kind: "p",
                text: {
                    en: "With `box-sizing: border-box` the `width` is the whole box, and the content shrinks to make room. Most stylesheets switch it on for every element:",
                    de: "Mit `box-sizing: border-box` ist `width` die ganze Box, und der Inhalt wird entsprechend schmaler. Die meisten Stylesheets schalten das für alle Elemente ein:",
                },
            },
            { kind: "code", lang: "css", code: "*,\n*::before,\n*::after {\n  box-sizing: border-box;\n}" },
            {
                kind: "tip",
                text: {
                    en: "With border-box a `width: 50%` box stays half as wide even after you add padding. That is why layouts become much easier to calculate.",
                    de: "Mit border-box bleibt eine Box mit `width: 50%` auch nach dem Hinzufügen von Padding halb so breit. Deshalb werden Layouts viel leichter zu berechnen.",
                },
            },
        ],
        starter: {
            html: `<div class="sidebar">Sidebar</div>
<div class="bar"></div>
<p class="note">A note</p>`,
            css: `body {
  margin: 0;
  padding: 24px;
  background: #fffbeb;
}
.sidebar {
  width: 300px;
  padding: 20px;
  border: 5px solid #d97706;
  background: #fde68a;
}
.bar {
  width: 300px;
  height: 24px;
  margin-top: 16px;
  background: #d97706;
}
.note {
  width: 300px;
  padding: 10px;
  margin: 16px 0 0;
  background: #fed7aa;
}
`,
        },
        tasks: [
            {
                id: "one-box",
                prompt: {
                    en: "`.sidebar` has `width: 300px` but is `350px` wide on screen. Keep the `300px` and change how the width is counted, so the box is exactly `300px` wide, padding and border included.",
                    de: "`.sidebar` hat `width: 300px`, ist auf dem Bildschirm aber `350px` breit. Behalte die `300px` und ändere, wie die Breite gezählt wird, sodass die Box genau `300px` breit ist, Padding und Rand eingerechnet.",
                },
                checks: [
                    { kind: "box", sel: ".sidebar", w: 300 },
                    { kind: "num", sel: ".sidebar", prop: "width", value: 300 },
                ],
            },
            {
                id: "everything",
                prompt: {
                    en: "Switch it on for every element at once with the universal selector `*`. Then `.note` is `300px` wide too.",
                    de: "Schalte es für alle Elemente auf einmal ein, mit dem Universalselektor `*`. Dann ist auch `.note` genau `300px` breit.",
                },
                checks: [
                    { kind: "style", sel: ".bar", prop: "box-sizing", is: "border-box" },
                    { kind: "style", sel: ".note", prop: "box-sizing", is: "border-box" },
                    { kind: "style", sel: "body", prop: "box-sizing", is: "border-box" },
                    { kind: "box", sel: ".note", w: 300 },
                ],
            },
        ],
        hints: [
            {
                en: "The property is `box-sizing` and the value you want is `border-box`.",
                de: "Die Eigenschaft heißt `box-sizing`, der gewünschte Wert `border-box`.",
            },
            {
                en: "The universal selector `*` matches every element. Add `*::before, *::after` if you want the pseudo-elements too.",
                de: "Der Universalselektor `*` trifft jedes Element. Mit `*::before, *::after` erwischst du auch die Pseudo-Elemente.",
            },
            { en: "`* { box-sizing: border-box; }`", de: "`* { box-sizing: border-box; }`" },
        ],
        solution: {
            css: `* {
  box-sizing: border-box;
}
body {
  margin: 0;
  padding: 24px;
  background: #fffbeb;
}
.sidebar {
  width: 300px;
  padding: 20px;
  border: 5px solid #d97706;
  background: #fde68a;
}
.bar {
  width: 300px;
  height: 24px;
  margin-top: 16px;
  background: #d97706;
}
.note {
  width: 300px;
  padding: 10px;
  margin: 16px 0 0;
  background: #fed7aa;
}
`,
        },
        wrong: [
            {
                css: `body { margin: 0; padding: 24px; background: #fffbeb; }
.sidebar { width: 250px; padding: 20px; border: 5px solid #d97706; background: #fde68a; }
.bar { width: 300px; height: 24px; margin-top: 16px; background: #d97706; }
.note { width: 300px; padding: 10px; margin: 16px 0 0; background: #fed7aa; }
`,
                why: "changing the number is a workaround: it breaks as soon as the padding changes",
            },
            {
                css: `* { box-sizing: borderbox; }
body { margin: 0; padding: 24px; background: #fffbeb; }
.sidebar { width: 300px; padding: 20px; border: 5px solid #d97706; background: #fde68a; }
.bar { width: 300px; height: 24px; margin-top: 16px; background: #d97706; }
.note { width: 300px; padding: 10px; margin: 16px 0 0; background: #fed7aa; }
`,
                why: "the value is `border-box` with a hyphen",
            },
            {
                css: `.sidebar { box-sizing: border-box; }
body { margin: 0; padding: 24px; background: #fffbeb; }
.sidebar { width: 300px; padding: 20px; border: 5px solid #d97706; background: #fde68a; }
.bar { width: 300px; height: 24px; margin-top: 16px; background: #d97706; }
.note { width: 300px; padding: 10px; margin: 16px 0 0; background: #fed7aa; }
`,
                why: "only the sidebar is fixed, the other boxes still use content-box",
            },
        ],
    },

    // ── 5. colours ────────────────────────────────────────────────────────────────────────────────
    {
        id: "css-colors",
        title: { en: "Colour: names, hex, rgb, hsl", de: "Farbe: Namen, Hex, rgb, hsl" },
        goal: {
            en: "Write colours in the common notations and make a colour see-through without fading the text.",
            de: "Farben in den üblichen Schreibweisen angeben und eine Farbe durchsichtig machen, ohne den Text zu verblassen.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "`color` sets the text colour, `background-color` the fill. A colour can be written several ways, and the browser treats them all the same:",
                    de: "`color` setzt die Textfarbe, `background-color` die Füllung. Eine Farbe lässt sich auf mehrere Arten schreiben, der Browser behandelt sie alle gleich:",
                },
            },
            {
                kind: "code",
                lang: "css",
                code: "color: tomato;                 /* a name */\ncolor: #3b82f6;                /* hex: red, green, blue */\ncolor: rgb(255 193 7);         /* red, green, blue 0-255 */\ncolor: hsl(140 60% 40%);       /* hue, saturation, lightness */\ncolor: rgb(0 0 0 / 0.5);       /* 50% transparent black */",
                words: [
                    { en: "a name", de: "ein Name", context: "a colour written as a name, like tomato" },
                    { en: "hex: red, green, blue", de: "Hex: Rot, Grün, Blau" },
                    { en: "red, green, blue 0-255", de: "Rot, Grün, Blau 0-255" },
                    { en: "hue, saturation, lightness", de: "Farbton, Sättigung, Helligkeit" },
                    { en: "50% transparent black", de: "50% durchsichtiges Schwarz" },
                ],
            },
            {
                kind: "tip",
                text: {
                    en: "`opacity: 0.5` fades the **whole element**, text and children included. For a see-through background with sharp text, give only the colour an alpha value: `rgb(255 255 255 / 0.5)`.",
                    de: "`opacity: 0.5` lässt das **ganze Element** verblassen, Text und Kinder inklusive. Für einen durchsichtigen Hintergrund mit scharfem Text gib nur der Farbe einen Alphawert: `rgb(255 255 255 / 0.5)`.",
                },
            },
        ],
        starter: {
            html: `<div class="swatches">
  <div class="swatch sky"></div>
  <div class="swatch sun"></div>
  <div class="swatch leaf"></div>
</div>
<h2 class="title">Colour palette</h2>
<div class="photo">
  <div class="glass">Frosted label</div>
</div>`,
            css: `body {
  margin: 0;
  padding: 24px;
  background: #f8fafc;
}
.swatch {
  display: inline-block;
  width: 80px;
  height: 80px;
  margin-right: 8px;
  border-radius: 12px;
  background-color: #e5e7eb;
}
.title {
  margin: 20px 0;
}
.photo {
  padding: 24px;
  background: linear-gradient(90deg, #f97316, #8b5cf6);
}
.glass {
  padding: 16px;
  background-color: #ffffff;
  color: #1b1b1f;
}
`,
        },
        tasks: [
            {
                id: "swatches",
                prompt: {
                    en: "Colour the swatches: `.sky` gets `#3b82f6`, `.sun` gets `rgb(255 193 7)` and `.leaf` gets `hsl(140 60% 40%)` as `background-color`.",
                    de: "Färbe die Swatches: `.sky` bekommt `#3b82f6`, `.sun` bekommt `rgb(255 193 7)` und `.leaf` bekommt `hsl(140 60% 40%)` als `background-color`.",
                },
                checks: [
                    { kind: "style", sel: ".sky", prop: "background-color", is: "#3b82f6" },
                    { kind: "style", sel: ".sun", prop: "background-color", is: "rgb(255 193 7)" },
                    { kind: "style", sel: ".leaf", prop: "background-color", is: "hsl(140 60% 40%)" },
                ],
            },
            {
                id: "text",
                prompt: {
                    en: "Make the heading `.title` dark blue: `color: #1e3a8a`.",
                    de: "Mach die Überschrift `.title` dunkelblau: `color: #1e3a8a`.",
                },
                checks: [{ kind: "style", sel: ".title", prop: "color", is: "#1e3a8a" }],
            },
            {
                id: "alpha",
                prompt: {
                    en: "Let the gradient shine through `.glass`: its background becomes white at 50% alpha. The text must stay fully opaque (do not use `opacity`).",
                    de: "Lass den Verlauf durch `.glass` scheinen: Der Hintergrund wird Weiß mit 50 % Alpha. Der Text muss voll deckend bleiben (nutze nicht `opacity`).",
                },
                checks: [
                    { kind: "style", sel: ".glass", prop: "background-color", is: "rgb(255 255 255 / 0.5)" },
                    { kind: "style", sel: ".glass", prop: "opacity", is: "1" },
                ],
            },
        ],
        hints: [
            {
                en: "Each swatch has its own class. Write one rule per class with `background-color`.",
                de: "Jeder Swatch hat seine eigene Klasse. Schreibe pro Klasse eine Regel mit `background-color`.",
            },
            {
                en: "Alpha goes after a slash inside `rgb()` (or `hsl()`): `rgb(255 255 255 / 0.5)`.",
                de: "Alpha steht nach einem Schrägstrich in `rgb()` (oder `hsl()`): `rgb(255 255 255 / 0.5)`.",
            },
            {
                en: "`.glass { background-color: rgb(255 255 255 / 0.5); }`. For the swatches: `.sky { background-color: #3b82f6; }` and so on.",
                de: "`.glass { background-color: rgb(255 255 255 / 0.5); }`. Für die Swatches: `.sky { background-color: #3b82f6; }` und so weiter.",
            },
        ],
        solution: {
            css: `body {
  margin: 0;
  padding: 24px;
  background: #f8fafc;
}
.swatch {
  display: inline-block;
  width: 80px;
  height: 80px;
  margin-right: 8px;
  border-radius: 12px;
  background-color: #e5e7eb;
}
.sky { background-color: #3b82f6; }
.sun { background-color: rgb(255 193 7); }
.leaf { background-color: hsl(140 60% 40%); }
.title {
  margin: 20px 0;
  color: #1e3a8a;
}
.photo {
  padding: 24px;
  background: linear-gradient(90deg, #f97316, #8b5cf6);
}
.glass {
  padding: 16px;
  background-color: rgb(255 255 255 / 0.5);
  color: #1b1b1f;
}
`,
        },
        wrong: [
            {
                css: `body { margin: 0; padding: 24px; background: #f8fafc; }
.swatch { display: inline-block; width: 80px; height: 80px; margin-right: 8px; border-radius: 12px; background-color: #e5e7eb; }
.sky { background-color: #3b82f6; }
.sun { background-color: rgb(255 193 7); }
.leaf { background-color: hsl(140 60% 40%); }
.title { margin: 20px 0; color: #1e3a8a; }
.photo { padding: 24px; background: linear-gradient(90deg, #f97316, #8b5cf6); }
.glass { padding: 16px; background-color: #ffffff; opacity: 0.5; color: #1b1b1f; }
`,
                why: "opacity fades the text too and leaves the background colour opaque",
            },
            {
                css: `body { margin: 0; padding: 24px; background: #f8fafc; }
.swatch { display: inline-block; width: 80px; height: 80px; margin-right: 8px; border-radius: 12px; background-color: #e5e7eb; }
.sky { background-color: #3b82f6; }
.sun { background-color: rgb(255 193 7); }
.leaf { background-color: hsl(140 60% 40%); }
.title { margin: 20px 0; background-color: #1e3a8a; }
.photo { padding: 24px; background: linear-gradient(90deg, #f97316, #8b5cf6); }
.glass { padding: 16px; background-color: rgb(255 255 255 / 0.5); color: #1b1b1f; }
`,
                why: "background-color instead of color: the text colour did not change",
            },
            {
                css: `body { margin: 0; padding: 24px; background: #f8fafc; }
.swatch { display: inline-block; width: 80px; height: 80px; margin-right: 8px; border-radius: 12px; background-color: #e5e7eb; }
.sky { color: #3b82f6; }
.sun { color: rgb(255 193 7); }
.leaf { color: hsl(140 60% 40%); }
.title { margin: 20px 0; color: #1e3a8a; }
.photo { padding: 24px; background: linear-gradient(90deg, #f97316, #8b5cf6); }
.glass { padding: 16px; background-color: rgb(255 255 255 / 0.5); color: #1b1b1f; }
`,
                why: "color paints text, not the box",
            },
        ],
    },

    // ── 6. selectors ──────────────────────────────────────────────────────────────────────────────
    {
        id: "css-selectors",
        title: { en: "Picking elements: selectors", de: "Elemente auswählen: Selektoren" },
        goal: {
            en: "Target exactly the elements you mean with type, class, id, descendant and group selectors.",
            de: "Genau die gemeinten Elemente treffen: mit Typ-, Klassen-, ID-, Nachfahren- und Gruppenselektoren.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "A rule starts with a **selector**: it says which elements the declarations apply to.",
                    de: "Eine Regel beginnt mit einem **Selektor**: Er sagt, für welche Elemente die Deklarationen gelten.",
                },
            },
            {
                kind: "code",
                lang: "css",
                code: 'p { }              /* type: every <p> */\n.note { }          /* class: class="note" */\n#title { }         /* id: id="title" (once per page) */\nfooter p { }       /* descendant: a <p> anywhere inside <footer> */\nh2, .note { }      /* group: h2 and .note, same rules */',
                words: [
                    { en: "type: every <p>", de: "Typ: jedes <p>" },
                    { en: 'class: class="note"', de: 'Klasse: class="note"' },
                    { en: 'id: id="title" (once per page)', de: 'id: id="title" (einmal pro Seite)' },
                    { en: "descendant: a <p> anywhere inside <footer>", de: "Nachfahre: ein <p> irgendwo in <footer>" },
                    { en: "group: h2 and .note, same rules", de: "Gruppe: h2 und .note, gleiche Regeln" },
                ],
            },
            {
                kind: "p",
                text: {
                    en: "Classes are your everyday tool: reusable and flexible. Reach for an id only when an element is truly unique.",
                    de: "Klassen sind dein Alltagswerkzeug: wiederverwendbar und flexibel. Nimm eine id nur, wenn ein Element wirklich einzigartig ist.",
                },
            },
            {
                kind: "tip",
                text: {
                    en: 'Do not forget the dot: `done` selects `<done>` elements (there are none), `.done` selects `class="done"`.',
                    de: 'Vergiss den Punkt nicht: `done` wählt `<done>`-Elemente (die gibt es nicht), `.done` wählt `class="done"`.',
                },
            },
        ],
        starter: {
            html: `<h2 id="title">Shopping list</h2>
<ul class="list">
  <li>Apples</li>
  <li class="done">Bread</li>
  <li class="done">Milk</li>
  <li>Cheese</li>
</ul>
<p class="note">Remember the bags.</p>
<footer>
  <p>Open daily until 8 pm.</p>
</footer>`,
            css: `body {
  margin: 0;
  padding: 24px;
  background: #faf5ff;
}
.list {
  padding-left: 20px;
}
footer {
  margin-top: 24px;
  padding-top: 12px;
  border-top: 1px solid #d8b4fe;
}
`,
        },
        tasks: [
            {
                id: "class",
                prompt: {
                    en: "The bought items carry the class `done`. Turn them grey with `color: #9ca3af`, and leave the other items alone.",
                    de: "Die gekauften Dinge haben die Klasse `done`. Mach sie grau mit `color: #9ca3af` und lass die anderen Einträge in Ruhe.",
                },
                checks: [
                    { kind: "style", sel: ".done", prop: "color", is: "#9ca3af", nth: 0 },
                    { kind: "style", sel: ".done", prop: "color", is: "#9ca3af", nth: 1 },
                    { kind: "style", sel: ".list li", prop: "color", is: "#1b1b1f", nth: 0 },
                    { kind: "style", sel: ".list li", prop: "color", is: "#1b1b1f", nth: 3 },
                ],
            },
            {
                id: "descendant",
                prompt: {
                    en: "Only the paragraph **inside `footer`** gets `color: #6b7280`. The `.note` paragraph keeps its colour.",
                    de: "Nur der Absatz **innerhalb von `footer`** bekommt `color: #6b7280`. Der Absatz `.note` behält seine Farbe.",
                },
                checks: [
                    { kind: "style", sel: "footer p", prop: "color", is: "#6b7280" },
                    { kind: "style", sel: ".note", prop: "color", not: "#6b7280" },
                ],
            },
            {
                id: "group",
                prompt: {
                    en: "With one rule and one comma: `#title` and `.note` both get `color: #7c3aed`.",
                    de: "Mit einer Regel und einem Komma: `#title` und `.note` bekommen beide `color: #7c3aed`.",
                },
                checks: [
                    { kind: "style", sel: "#title", prop: "color", is: "#7c3aed" },
                    { kind: "style", sel: ".note", prop: "color", is: "#7c3aed" },
                ],
            },
        ],
        hints: [
            {
                en: "A class selector starts with a dot, an id selector with a hash, and the descendant selector is a space between two selectors.",
                de: "Ein Klassenselektor beginnt mit einem Punkt, ein ID-Selektor mit einer Raute, und der Nachfahrenselektor ist ein Leerzeichen zwischen zwei Selektoren.",
            },
            {
                en: "A rule for `p` alone would hit the `.note` paragraph as well. Narrow it down with the parent.",
                de: "Eine Regel nur für `p` träfe auch den Absatz `.note`. Grenze ihn über den Elternknoten ein.",
            },
            {
                en: "`.done { color: #9ca3af; }`, `footer p { color: #6b7280; }`, `#title, .note { color: #7c3aed; }`",
                de: "`.done { color: #9ca3af; }`, `footer p { color: #6b7280; }`, `#title, .note { color: #7c3aed; }`",
            },
        ],
        solution: {
            css: `body {
  margin: 0;
  padding: 24px;
  background: #faf5ff;
}
.list {
  padding-left: 20px;
}
footer {
  margin-top: 24px;
  padding-top: 12px;
  border-top: 1px solid #d8b4fe;
}
.done {
  color: #9ca3af;
}
footer p {
  color: #6b7280;
}
#title, .note {
  color: #7c3aed;
}
`,
        },
        wrong: [
            {
                css: `body { margin: 0; padding: 24px; background: #faf5ff; }
.list { padding-left: 20px; }
footer { margin-top: 24px; padding-top: 12px; border-top: 1px solid #d8b4fe; }
li { color: #9ca3af; }
p { color: #6b7280; }
#title, .note { color: #7c3aed; }
`,
                why: "type selectors are too broad: every li and every p is hit",
            },
            {
                css: `body { margin: 0; padding: 24px; background: #faf5ff; }
.list { padding-left: 20px; }
footer { margin-top: 24px; padding-top: 12px; border-top: 1px solid #d8b4fe; }
done { color: #9ca3af; }
footer p { color: #6b7280; }
#title, .note { color: #7c3aed; }
`,
                why: "missing dot: `done` is a type selector",
            },
            {
                css: `body { margin: 0; padding: 24px; background: #faf5ff; }
.list { padding-left: 20px; }
footer { margin-top: 24px; padding-top: 12px; border-top: 1px solid #d8b4fe; }
.done { color: #9ca3af; }
footer p { color: #6b7280; }
#title .note { color: #7c3aed; }
`,
                why: "a space means 'inside', not 'and': use a comma to group",
            },
        ],
    },

    // ── 7. cascade ────────────────────────────────────────────────────────────────────────────────
    {
        id: "css-cascade",
        title: { en: "Who wins: the cascade", de: "Wer gewinnt: die Kaskade" },
        goal: {
            en: "Predict which rule wins by specificity and order, and use inheritance on purpose.",
            de: "Vorhersagen, welche Regel gewinnt (Spezifität und Reihenfolge), und Vererbung gezielt nutzen.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "When two rules set the same property, the browser picks one. The more **specific** selector wins: an id beats a class, a class beats a type. On a tie, the rule written **later** wins.",
                    de: "Wenn zwei Regeln dieselbe Eigenschaft setzen, wählt der Browser eine aus. Der **spezifischere** Selektor gewinnt: Eine id schlägt eine Klasse, eine Klasse schlägt einen Typ. Bei Gleichstand gewinnt die Regel, die **weiter unten** steht.",
                },
            },
            {
                kind: "code",
                lang: "css",
                code: "p.lead { color: gray; }     /* type + class: stronger */\n.lead  { color: pink; }     /* class only: loses, although it is later */",
                words: [
                    { en: "type + class: stronger", de: "Typ + Klasse: stärker" },
                    {
                        en: "class only: loses, although it is later",
                        de: "nur Klasse: verliert, obwohl sie später kommt",
                    },
                ],
            },
            {
                kind: "p",
                text: {
                    en: "Some properties are also **inherited**: set `color` or `font-family` once on a parent and every child uses it. Borders, padding and backgrounds are not inherited.",
                    de: "Manche Eigenschaften werden außerdem **vererbt**: Setze `color` oder `font-family` einmal am Elternelement, und alle Kinder übernehmen es. Ränder, Padding und Hintergründe werden nicht vererbt.",
                },
            },
            {
                kind: "tip",
                text: {
                    en: "`!important` beats everything and starts an arms race you will lose: the next rule needs `!important` too. Use a more specific selector instead.",
                    de: "`!important` schlägt alles und löst ein Wettrüsten aus, das du verlierst: Die nächste Regel braucht dann auch `!important`. Nimm lieber einen spezifischeren Selektor.",
                },
            },
        ],
        starter: {
            html: `<p class="lead">The lead paragraph should be pink.</p>
<span class="tag">tag</span> <span class="tag">tag</span>
<div class="card">
  <p>One</p>
  <small>Two</small>
</div>`,
            css: `body {
  margin: 0;
  padding: 24px;
  background: #fff1f2;
}
p.lead {
  color: #6b7280;
}
.tag {
  display: inline-block;
  padding: 2px 10px;
  background: #fde68a;
}
.tag {
  background: #e5e7eb;
}
.card {
  margin-top: 16px;
  padding: 12px;
  background: #fff;
}
`,
        },
        tasks: [
            {
                id: "specificity",
                prompt: {
                    en: "`.lead` should be `#db2777`, but the rule `p.lead` is stronger than a plain class. Win the fight with a stronger selector, without `!important`.",
                    de: "`.lead` soll `#db2777` sein, aber die Regel `p.lead` ist stärker als eine einfache Klasse. Gewinne den Kampf mit einem stärkeren Selektor, ohne `!important`.",
                },
                checks: [{ kind: "style", sel: ".lead", prop: "color", is: "#db2777" }],
            },
            {
                id: "order",
                prompt: {
                    en: "The tags should be amber (`#fde68a`) but show grey. Both `.tag` rules are equally specific, so the later one wins. Fix it.",
                    de: "Die Tags sollen bernsteinfarben (`#fde68a`) sein, sind aber grau. Beide `.tag`-Regeln sind gleich spezifisch, also gewinnt die spätere. Behebe das.",
                },
                checks: [
                    { kind: "style", sel: ".tag", prop: "background-color", is: "#fde68a", nth: 0 },
                    { kind: "style", sel: ".tag", prop: "background-color", is: "#fde68a", nth: 1 },
                ],
            },
            {
                id: "inherit",
                prompt: {
                    en: "Make **all** text inside `.card` navy (`#1e3a8a`) with a single declaration on `.card`, not on `p` or `small`.",
                    de: "Mach **den ganzen** Text in `.card` marineblau (`#1e3a8a`), mit einer einzigen Deklaration an `.card`, nicht an `p` oder `small`.",
                },
                checks: [
                    { kind: "style", sel: ".card", prop: "color", is: "#1e3a8a" },
                    { kind: "style", sel: ".card p", prop: "color", is: "#1e3a8a" },
                    { kind: "style", sel: ".card small", prop: "color", is: "#1e3a8a" },
                ],
            },
        ],
        hints: [
            {
                en: "`.lead` (one class) loses against `p.lead` (a type plus a class). Give your rule at least as much weight.",
                de: "`.lead` (eine Klasse) verliert gegen `p.lead` (Typ plus Klasse). Gib deiner Regel mindestens so viel Gewicht.",
            },
            {
                en: "For the tags: with equal weight the last rule wins. Either change the value of the later rule or remove it.",
                de: "Bei den Tags: Bei gleichem Gewicht gewinnt die letzte Regel. Ändere den Wert der späteren oder entferne sie.",
            },
            {
                en: "`p.lead { color: #db2777; }` (or `body .lead`, written after it), change the second `.tag` rule to `#fde68a`, and `.card { color: #1e3a8a; }`.",
                de: "`p.lead { color: #db2777; }` (oder `body .lead`, danach geschrieben), ändere die zweite `.tag`-Regel auf `#fde68a`, und `.card { color: #1e3a8a; }`.",
            },
        ],
        solution: {
            css: `body {
  margin: 0;
  padding: 24px;
  background: #fff1f2;
}
p.lead {
  color: #db2777;
}
.tag {
  display: inline-block;
  padding: 2px 10px;
  background: #fde68a;
}
.card {
  margin-top: 16px;
  padding: 12px;
  background: #fff;
  color: #1e3a8a;
}
`,
        },
        wrong: [
            {
                css: `body { margin: 0; padding: 24px; background: #fff1f2; }
p.lead { color: #6b7280; }
.lead { color: #db2777; }
.tag { display: inline-block; padding: 2px 10px; background: #fde68a; }
.card { margin-top: 16px; padding: 12px; background: #fff; color: #1e3a8a; }
`,
                why: "a plain class is weaker than `p.lead`, order does not help",
            },
            {
                css: `body { margin: 0; padding: 24px; background: #fff1f2; }
p.lead { color: #db2777; }
.tag { background: #fde68a; }
.tag { display: inline-block; padding: 2px 10px; background: #e5e7eb; }
.card { margin-top: 16px; padding: 12px; background: #fff; color: #1e3a8a; }
`,
                why: "the grey rule is still the last one, so it still wins",
            },
            {
                css: `body { margin: 0; padding: 24px; background: #fff1f2; }
p.lead { color: #db2777; }
.tag { display: inline-block; padding: 2px 10px; background: #fde68a; }
.card { margin-top: 16px; padding: 12px; background: #fff; }
.card p { color: #1e3a8a; }
`,
                why: "only the p is coloured: the small element is not covered",
            },
        ],
    },

    // ── 8. text ───────────────────────────────────────────────────────────────────────────────────
    {
        id: "css-text",
        title: { en: "Typography: size, weight, spacing", de: "Typografie: Größe, Gewicht, Abstand" },
        goal: {
            en: "Style text: size, weight, line height, letter spacing, alignment and decoration.",
            de: "Text gestalten: Größe, Gewicht, Zeilenhöhe, Buchstabenabstand, Ausrichtung und Dekoration.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "A few properties do most of the work: `font-size` and `font-weight` (400 normal, 700 bold) set the look, `line-height` the vertical rhythm, `letter-spacing` the tracking, `text-align` the alignment.",
                    de: "Wenige Eigenschaften leisten das meiste: `font-size` und `font-weight` (400 normal, 700 fett) bestimmen den Look, `line-height` den vertikalen Rhythmus, `letter-spacing` den Buchstabenabstand, `text-align` die Ausrichtung.",
                },
            },
            {
                kind: "code",
                lang: "css",
                code: "h1 { font-size: 36px; font-weight: 700; }\np  { line-height: 1.6; text-align: center; }\na  { text-decoration: none; letter-spacing: 1px; }",
            },
            {
                kind: "tip",
                text: {
                    en: "Give `line-height` a unitless number like `1.6`: it is multiplied by each element's own font size, so it still fits when a child has a different size. Around `1.5` reads comfortably.",
                    de: "Gib `line-height` eine einheitenlose Zahl wie `1.6`: Sie wird mit der Schriftgröße des jeweiligen Elements multipliziert und passt deshalb auch bei Kindern mit anderer Größe. Um `1.5` liest sich angenehm.",
                },
            },
        ],
        starter: {
            html: `<article class="post">
  <h1 class="title">Hello, typography</h1>
  <p class="lead">Good type is mostly size, weight and room to breathe.</p>
  <a class="link" href="#more">Read more</a>
</article>`,
            css: `body {
  margin: 0;
  padding: 24px;
  background: #f0f9ff;
}
.post {
  max-width: 420px;
  padding: 20px;
  background: #fff;
}
.title {
  margin: 0 0 12px;
  font-size: 20px;
  font-weight: 400;
}
.lead {
  margin: 0 0 12px;
  font-size: 18px;
  line-height: normal;
}
.link {
  color: #0369a1;
}
`,
        },
        tasks: [
            {
                id: "heading",
                prompt: {
                    en: "Make `.title` big and bold: `font-size: 36px` and `font-weight: 700`.",
                    de: "Mach `.title` groß und fett: `font-size: 36px` und `font-weight: 700`.",
                },
                checks: [
                    { kind: "num", sel: ".title", prop: "font-size", value: 36 },
                    { kind: "style", sel: ".title", prop: "font-weight", is: "700" },
                ],
            },
            {
                id: "paragraph",
                prompt: {
                    en: "Open up `.lead`: `line-height: 1.6` (keep its `18px` font size) and centre the text.",
                    de: "Lockere `.lead` auf: `line-height: 1.6` (die Schriftgröße von `18px` bleibt) und zentriere den Text.",
                },
                checks: [
                    { kind: "num", sel: ".lead", prop: "font-size", value: 18 },
                    { kind: "num", sel: ".lead", prop: "line-height", value: 28.8 },
                    { kind: "style", sel: ".lead", prop: "text-align", is: "center" },
                ],
            },
            {
                id: "link",
                prompt: {
                    en: "Turn `.link` into a quiet link: no underline and `letter-spacing: 1px`.",
                    de: "Mach aus `.link` einen ruhigen Link: ohne Unterstreichung und mit `letter-spacing: 1px`.",
                },
                checks: [
                    { kind: "style", sel: ".link", prop: "text-decoration-line", is: "none" },
                    { kind: "num", sel: ".link", prop: "letter-spacing", value: 1 },
                ],
            },
        ],
        hints: [
            {
                en: "`font-weight` takes keywords (`bold`) or numbers from 100 to 900.",
                de: "`font-weight` nimmt Schlüsselwörter (`bold`) oder Zahlen von 100 bis 900.",
            },
            {
                en: "`line-height: 1.6` on an `18px` font gives lines `28.8px` apart. `text-decoration: none` removes the underline.",
                de: "`line-height: 1.6` bei `18px` Schrift ergibt `28.8px` Zeilenabstand. `text-decoration: none` entfernt die Unterstreichung.",
            },
            {
                en: "`.title { font-size: 36px; font-weight: 700; }`, `.lead { line-height: 1.6; text-align: center; }`, `.link { text-decoration: none; letter-spacing: 1px; }`",
                de: "`.title { font-size: 36px; font-weight: 700; }`, `.lead { line-height: 1.6; text-align: center; }`, `.link { text-decoration: none; letter-spacing: 1px; }`",
            },
        ],
        solution: {
            css: `body {
  margin: 0;
  padding: 24px;
  background: #f0f9ff;
}
.post {
  max-width: 420px;
  padding: 20px;
  background: #fff;
}
.title {
  margin: 0 0 12px;
  font-size: 36px;
  font-weight: 700;
}
.lead {
  margin: 0 0 12px;
  font-size: 18px;
  line-height: 1.6;
  text-align: center;
}
.link {
  color: #0369a1;
  text-decoration: none;
  letter-spacing: 1px;
}
`,
        },
        wrong: [
            {
                css: `body { margin: 0; padding: 24px; background: #f0f9ff; }
.post { max-width: 420px; padding: 20px; background: #fff; }
.title { margin: 0 0 12px; font-size: 36; font-weight: 700; }
.lead { margin: 0 0 12px; font-size: 18px; line-height: 1.6; text-align: center; }
.link { color: #0369a1; text-decoration: none; letter-spacing: 1px; }
`,
                why: "font-size needs a unit",
            },
            {
                css: `body { margin: 0; padding: 24px; background: #f0f9ff; }
.post { max-width: 420px; padding: 20px; background: #fff; }
.title { margin: 0 0 12px; font-size: 36px; font-weight: 700; }
.lead { margin: 0 0 12px; font-size: 18px; line-height: 1.6px; text-align: center; }
.link { color: #0369a1; text-decoration: none; letter-spacing: 1px; }
`,
                why: "`1.6px` is a 1.6 pixel line height: unitless means a multiplier",
            },
            {
                css: `body { margin: 0; padding: 24px; background: #f0f9ff; }
.post { max-width: 420px; padding: 20px; background: #fff; }
.title { margin: 0 0 12px; font-size: 36px; font-weight: 700; }
.lead { margin: 0 0 12px; font-size: 18px; line-height: 1.6; text-align: center; }
.link { color: #0369a1; text-decoration: underline; letter-spacing: 1px; }
`,
                why: "the underline is still there",
            },
        ],
    },

    // ── 9. units ──────────────────────────────────────────────────────────────────────────────────
    {
        id: "css-units",
        title: { en: "Units: px, rem, em, %, vw", de: "Einheiten: px, rem, em, %, vw" },
        goal: {
            en: "Choose the right unit and know what number it turns into.",
            de: "Die passende Einheit wählen und wissen, in welche Zahl sie sich verwandelt.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "Every length ends up as pixels. The unit decides what it is measured against:",
                    de: "Jede Länge wird am Ende zu Pixeln. Die Einheit bestimmt, woran gemessen wird:",
                },
            },
            {
                kind: "code",
                lang: "css",
                code: "px   fixed pixels\nrem  × the root font size (16px by default): 2rem = 32px\nem   × this element's own font size: 1.5em at 20px = 30px\n%    share of the parent (for width: its content width)\nvw   1% of the viewport width: 50vw = half the window",
                words: [
                    { en: "fixed pixels", de: "feste Pixel" },
                    {
                        en: "the root font size (16px by default): 2rem = 32px",
                        de: "Schriftgröße des Wurzelelements (Standard 16px): 2rem = 32px",
                    },
                    {
                        en: "this element's own font size: 1.5em at 20px = 30px",
                        de: "eigene Schriftgröße des Elements: 1.5em bei 20px = 30px",
                    },
                    {
                        en: "share of the parent (for width: its content width)",
                        de: "Anteil am Elternelement (bei width: dessen Inhaltsbreite)",
                    },
                    {
                        en: "1% of the viewport width: 50vw = half the window",
                        de: "1% der Viewport-Breite: 50vw = halbes Fenster",
                    },
                ],
            },
            {
                kind: "p",
                text: {
                    en: "`rem` scales with the user's font setting, which is why it is the good choice for spacing and text. `em` is handy for padding that should grow with the text of the same element.",
                    de: "`rem` skaliert mit der Schrifteinstellung des Nutzers und ist deshalb eine gute Wahl für Abstände und Text. `em` ist praktisch für Padding, das mit dem Text desselben Elements wachsen soll.",
                },
            },
            {
                kind: "tip",
                text: {
                    en: "`em` compounds: a `1.2em` list inside a `1.2em` list is `1.44` times the base size. When in doubt, use `rem` for font sizes.",
                    de: "`em` multipliziert sich beim Verschachteln: Eine `1.2em`-Liste in einer `1.2em`-Liste ist `1.44`-mal so groß wie die Basis. Im Zweifel nimm `rem` für Schriftgrößen.",
                },
            },
        ],
        starter: {
            html: `<div class="rem">rem</div>
<div class="em">em</div>
<div class="track"><div class="bar"></div></div>
<div class="vw"></div>`,
            css: `body {
  margin: 0;
  background: #ecfeff;
}
.rem {
  height: 40px;
  background: #a5f3fc;
}
.em {
  margin-top: 16px;
  font-size: 20px;
  background: #fde68a;
}
.track {
  width: 400px;
  height: 24px;
  margin-top: 16px;
  background: #cffafe;
}
.bar {
  height: 100%;
  background: #0891b2;
}
.vw {
  height: 24px;
  margin-top: 16px;
  background: #34d399;
}
`,
        },
        tasks: [
            {
                id: "rem",
                prompt: {
                    en: "Give `.rem` a `width` of `20rem`. With the default root size of `16px` that is `320px`.",
                    de: "Gib `.rem` eine `width` von `20rem`. Bei der Standard-Basisgröße von `16px` sind das `320px`.",
                },
                checks: [
                    { kind: "num", sel: ".rem", prop: "width", value: 320 },
                    { kind: "box", sel: ".rem", w: 320 },
                ],
            },
            {
                id: "em",
                prompt: {
                    en: "`.em` has `font-size: 20px`. Give it a `padding` of `1em` on all sides: it should come to `20px`, not `16px`.",
                    de: "`.em` hat `font-size: 20px`. Gib ihm ein `padding` von `1em` auf allen Seiten: Das ergibt `20px`, nicht `16px`.",
                },
                checks: [
                    { kind: "num", sel: ".em", prop: "font-size", value: 20 },
                    { kind: "num", sel: ".em", prop: "padding-top", value: 20 },
                    { kind: "num", sel: ".em", prop: "padding-left", value: 20 },
                ],
            },
            {
                id: "percent-vw",
                prompt: {
                    en: "`.bar` fills half of its `400px` track (`50%`), and `.vw` is half as wide as the `600px` preview (`50vw`).",
                    de: "`.bar` füllt die Hälfte seiner `400px` breiten Spur (`50%`), und `.vw` ist halb so breit wie die `600px` breite Vorschau (`50vw`).",
                },
                checks: [
                    { kind: "box", sel: ".bar", w: 200 },
                    { kind: "box", sel: ".vw", w: 300 },
                ],
            },
        ],
        hints: [
            {
                en: "`rem` and `em` are numbers followed by the unit, with no space: `20rem`.",
                de: "`rem` und `em` sind Zahlen direkt gefolgt von der Einheit, ohne Leerzeichen: `20rem`.",
            },
            {
                en: "Percentages are relative to the parent, viewport units to the window. `.bar` sits in a `400px` box.",
                de: "Prozent beziehen sich auf das Elternelement, Viewport-Einheiten auf das Fenster. `.bar` sitzt in einer `400px` breiten Box.",
            },
            {
                en: "`.rem { width: 20rem; }`, `.em { padding: 1em; }`, `.bar { width: 50%; }`, `.vw { width: 50vw; }`",
                de: "`.rem { width: 20rem; }`, `.em { padding: 1em; }`, `.bar { width: 50%; }`, `.vw { width: 50vw; }`",
            },
        ],
        solution: {
            css: `body {
  margin: 0;
  background: #ecfeff;
}
.rem {
  width: 20rem;
  height: 40px;
  background: #a5f3fc;
}
.em {
  margin-top: 16px;
  font-size: 20px;
  padding: 1em;
  background: #fde68a;
}
.track {
  width: 400px;
  height: 24px;
  margin-top: 16px;
  background: #cffafe;
}
.bar {
  width: 50%;
  height: 100%;
  background: #0891b2;
}
.vw {
  width: 50vw;
  height: 24px;
  margin-top: 16px;
  background: #34d399;
}
`,
        },
        wrong: [
            {
                css: `body { margin: 0; background: #ecfeff; }
.rem { width: 20rem; height: 40px; background: #a5f3fc; }
.em { margin-top: 16px; font-size: 20px; padding: 1rem; background: #fde68a; }
.track { width: 400px; height: 24px; margin-top: 16px; background: #cffafe; }
.bar { width: 50%; height: 100%; background: #0891b2; }
.vw { width: 50vw; height: 24px; margin-top: 16px; background: #34d399; }
`,
                why: "rem is measured against the root (16px), not against the element's own font size",
            },
            {
                css: `body { margin: 0; background: #ecfeff; }
.rem { width: 20rem; height: 40px; background: #a5f3fc; }
.em { margin-top: 16px; font-size: 20px; padding: 1em; background: #fde68a; }
.track { width: 400px; height: 24px; margin-top: 16px; background: #cffafe; }
.bar { width: 50vw; height: 100%; background: #0891b2; }
.vw { width: 50vw; height: 24px; margin-top: 16px; background: #34d399; }
`,
                why: "vw measures the window, not the parent: the bar would be 300px",
            },
            {
                css: `body { margin: 0; background: #ecfeff; }
.rem { width: 20px; height: 40px; background: #a5f3fc; }
.em { margin-top: 16px; font-size: 20px; padding: 1em; background: #fde68a; }
.track { width: 400px; height: 24px; margin-top: 16px; background: #cffafe; }
.bar { width: 50%; height: 100%; background: #0891b2; }
.vw { width: 50vw; height: 24px; margin-top: 16px; background: #34d399; }
`,
                why: "20px is not 20rem",
            },
        ],
    },

    // ── 10. display ───────────────────────────────────────────────────────────────────────────────
    {
        id: "css-display",
        title: { en: "How boxes flow: display", de: "Wie Boxen fließen: display" },
        goal: {
            en: "Choose between block, inline, inline-block and none, and know what each one allows.",
            de: "Zwischen block, inline, inline-block und none wählen und wissen, was jedes erlaubt.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "`display` decides how a box takes part in the page. A **block** (`div`, `p`) starts on a new line and fills the width. An **inline** element (`span`, `a`) flows inside the text and ignores `width`, `height` and vertical margins.",
                    de: "`display` bestimmt, wie eine Box an der Seite teilnimmt. Ein **Block** (`div`, `p`) beginnt in einer neuen Zeile und füllt die Breite. Ein **Inline**-Element (`span`, `a`) fließt im Text mit und ignoriert `width`, `height` und vertikale Margins.",
                },
            },
            {
                kind: "p",
                text: {
                    en: "**`inline-block`** is the mix: it sits in a line like text, but accepts a size. **`none`** removes the element from the page completely, so it takes no space.",
                    de: "**`inline-block`** ist die Mischung: Es steht in einer Zeile wie Text, nimmt aber eine Größe an. **`none`** nimmt das Element komplett aus der Seite, es braucht keinen Platz mehr.",
                },
            },
            {
                kind: "code",
                lang: "css",
                code: ".chip { display: inline-block; width: 80px; }\n.menu a { display: block; }\n.ad { display: none; }",
            },
            {
                kind: "tip",
                text: {
                    en: "`visibility: hidden` hides an element but keeps its space. `display: none` removes the space too.",
                    de: "`visibility: hidden` versteckt ein Element, behält aber seinen Platz. `display: none` entfernt auch den Platz.",
                },
            },
        ],
        starter: {
            html: `<div class="row">
  <span class="chip">A</span>
  <span class="chip">B</span>
  <span class="chip">C</span>
</div>
<div class="ad">Advert</div>
<nav class="menu">
  <a href="#profile">Profile</a>
  <a href="#settings">Settings</a>
</nav>`,
            css: `body {
  margin: 0;
  padding: 24px;
  background: #f8fafc;
}
.chip {
  width: 80px;
  height: 40px;
  background: #c7d2fe;
  color: #3730a3;
  text-align: center;
  line-height: 40px;
}
.ad {
  height: 48px;
  margin: 16px 0;
  background: #fecaca;
}
.menu {
  width: 300px;
}
.menu a {
  padding: 12px 16px;
  background: #e0e7ff;
  color: #3730a3;
  text-decoration: none;
}
`,
        },
        tasks: [
            {
                id: "chips",
                prompt: {
                    en: "The chips ignore their `80px` × `40px` because `span` is inline. Make them take the size and still sit side by side in one row.",
                    de: "Die Chips ignorieren ihre `80px` × `40px`, weil `span` inline ist. Sorge dafür, dass sie die Größe annehmen und trotzdem nebeneinander in einer Zeile stehen.",
                },
                checks: [
                    { kind: "box", sel: ".chip", w: 80, h: 40 },
                    { kind: "rel", a: ".chip", b: ".chip", rel: "right-of", nth: 1 },
                    { kind: "rel", a: ".chip", b: ".chip", rel: "same-row", nth: 1 },
                ],
            },
            {
                id: "hide",
                prompt: { en: "Remove `.ad` from the page completely.", de: "Nimm `.ad` komplett aus der Seite." },
                checks: [{ kind: "style", sel: ".ad", prop: "display", is: "none" }],
            },
            {
                id: "menu",
                prompt: {
                    en: "Make each link in `.menu` a block, so it fills the full `300px` of the menu and the links stack.",
                    de: "Mach jeden Link in `.menu` zum Block, sodass er die vollen `300px` des Menüs füllt und die Links untereinander stehen.",
                },
                checks: [
                    { kind: "box", sel: ".menu a", w: 300 },
                    { kind: "rel", a: ".menu a", b: ".menu a", rel: "below", nth: 1 },
                ],
            },
        ],
        hints: [
            {
                en: "Which `display` value is inline in a row, but obeys width and height?",
                de: "Welcher `display`-Wert steht in einer Zeile, gehorcht aber `width` und `height`?",
            },
            {
                en: "Blocks start on a new line and stretch to the width of the parent.",
                de: "Blöcke beginnen in einer neuen Zeile und strecken sich auf die Breite des Elternelements.",
            },
            {
                en: "`.chip { display: inline-block; }`, `.ad { display: none; }`, `.menu a { display: block; }`",
                de: "`.chip { display: inline-block; }`, `.ad { display: none; }`, `.menu a { display: block; }`",
            },
        ],
        solution: {
            css: `body {
  margin: 0;
  padding: 24px;
  background: #f8fafc;
}
.chip {
  display: inline-block;
  width: 80px;
  height: 40px;
  background: #c7d2fe;
  color: #3730a3;
  text-align: center;
  line-height: 40px;
}
.ad {
  display: none;
  height: 48px;
  margin: 16px 0;
  background: #fecaca;
}
.menu {
  width: 300px;
}
.menu a {
  display: block;
  padding: 12px 16px;
  background: #e0e7ff;
  color: #3730a3;
  text-decoration: none;
}
`,
        },
        wrong: [
            {
                css: `body { margin: 0; padding: 24px; background: #f8fafc; }
.chip { display: block; width: 80px; height: 40px; background: #c7d2fe; color: #3730a3; text-align: center; line-height: 40px; }
.ad { display: none; height: 48px; margin: 16px 0; background: #fecaca; }
.menu { width: 300px; }
.menu a { display: block; padding: 12px 16px; background: #e0e7ff; color: #3730a3; text-decoration: none; }
`,
                why: "block gives the size but stacks the chips instead of keeping them in a row",
            },
            {
                css: `body { margin: 0; padding: 24px; background: #f8fafc; }
.chip { display: inline-block; width: 80px; height: 40px; background: #c7d2fe; color: #3730a3; text-align: center; line-height: 40px; }
.ad { visibility: hidden; height: 48px; margin: 16px 0; background: #fecaca; }
.menu { width: 300px; }
.menu a { display: block; padding: 12px 16px; background: #e0e7ff; color: #3730a3; text-decoration: none; }
`,
                why: "visibility: hidden keeps the space; display must become none",
            },
            {
                css: `body { margin: 0; padding: 24px; background: #f8fafc; }
.chip { display: inline-block; width: 80px; height: 40px; background: #c7d2fe; color: #3730a3; text-align: center; line-height: 40px; }
.ad { display: none; height: 48px; margin: 16px 0; background: #fecaca; }
.menu { width: 300px; }
.menu a { display: inline-block; padding: 12px 16px; background: #e0e7ff; color: #3730a3; text-decoration: none; }
`,
                why: "inline-block still shrinks to the text and sits in a row",
            },
        ],
    },

    // ── 11. position ──────────────────────────────────────────────────────────────────────────────
    {
        id: "css-position",
        title: { en: "Placing things: position", de: "Dinge platzieren: position" },
        goal: {
            en: "Nudge a box with relative and pin a badge to a corner with absolute.",
            de: "Eine Box mit relative verschieben und ein Badge mit absolute in eine Ecke heften.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "By default boxes are `position: static`: they sit where the flow puts them. **`relative`** keeps the box in the flow but lets `top`, `left`, `right`, `bottom` shift it from its normal spot. The space it left stays reserved.",
                    de: "Standardmäßig haben Boxen `position: static`: Sie stehen, wo der Fluss sie hinsetzt. **`relative`** lässt die Box im Fluss, erlaubt aber, sie mit `top`, `left`, `right`, `bottom` von ihrem normalen Platz zu verschieben. Der freigemachte Platz bleibt reserviert.",
                },
            },
            {
                kind: "p",
                text: {
                    en: "**`absolute`** takes the box out of the flow and places it relative to the nearest ancestor that is itself positioned. That is why you almost always pair them: relative parent, absolute child.",
                    de: "**`absolute`** nimmt die Box aus dem Fluss und platziert sie relativ zum nächsten Vorfahren, der selbst positioniert ist. Deshalb kombiniert man sie fast immer: relativer Elternknoten, absolutes Kind.",
                },
            },
            {
                kind: "code",
                lang: "css",
                code: ".card  { position: relative; }\n.badge { position: absolute; top: 12px; right: 12px; }",
            },
            {
                kind: "tip",
                text: {
                    en: "Forgot `position: relative` on the parent? The badge then jumps to a corner of the whole page instead of the card.",
                    de: "`position: relative` am Elternelement vergessen? Dann springt das Badge in eine Ecke der ganzen Seite statt der Karte.",
                },
            },
        ],
        starter: {
            html: `<div class="card">
  <span class="badge">NEW</span>
  <div class="photo"></div>
  <p class="caption">Sunset</p>
</div>
<div class="stack">
  <div class="shift">Shift me</div>
  <div class="after">I stay</div>
</div>`,
            css: `body {
  margin: 0;
  padding: 24px;
  background: #fdf4ff;
}
.card {
  width: 300px;
  background: #fff;
  border: 1px solid #e9d5ff;
  border-radius: 12px;
}
.photo {
  height: 160px;
  background: linear-gradient(135deg, #f0abfc, #818cf8);
}
.caption {
  margin: 0;
  padding: 12px;
}
.badge {
  padding: 4px 10px;
  background: #f43f5e;
  color: #fff;
  font-size: 12px;
  border-radius: 999px;
}
.stack {
  margin-top: 24px;
}
.shift {
  width: 120px;
  height: 40px;
  background: #c4b5fd;
}
.after {
  width: 120px;
  height: 40px;
  background: #ddd6fe;
}
`,
        },
        tasks: [
            {
                id: "badge",
                prompt: {
                    en: "Pin `.badge` to the top right corner of `.card`, `12px` from the top and `12px` from the right. The card is the anchor.",
                    de: "Hefte `.badge` in die obere rechte Ecke von `.card`, `12px` vom oberen und `12px` vom rechten Rand. Die Karte ist der Anker.",
                },
                checks: [
                    { kind: "style", sel: ".card", prop: "position", is: "relative" },
                    { kind: "style", sel: ".badge", prop: "position", is: "absolute" },
                    { kind: "num", sel: ".badge", prop: "top", value: 12 },
                    { kind: "num", sel: ".badge", prop: "right", value: 12 },
                    { kind: "rel", a: ".badge", b: ".card", rel: "inside" },
                ],
            },
            {
                id: "nudge",
                prompt: {
                    en: "Nudge `.shift` `40px` to the right from its normal place, without moving `.after`. It stays in the flow.",
                    de: "Schiebe `.shift` `40px` nach rechts von seinem normalen Platz, ohne `.after` zu bewegen. Es bleibt im Fluss.",
                },
                checks: [
                    { kind: "style", sel: ".shift", prop: "position", is: "relative" },
                    { kind: "box", sel: ".shift", x: 64 },
                    { kind: "box", sel: ".after", x: 24 },
                ],
            },
        ],
        hints: [
            {
                en: "Two rules are needed for the badge: one makes the card an anchor, the other pins the badge.",
                de: "Für das Badge brauchst du zwei Regeln: Eine macht die Karte zum Anker, die andere heftet das Badge an.",
            },
            {
                en: "`position: relative` also works on `.shift`: then `left` pushes it away from where it would normally sit.",
                de: "`position: relative` funktioniert auch bei `.shift`: Dann schiebt `left` es von seinem normalen Platz weg.",
            },
            {
                en: "`.card { position: relative; }`, `.badge { position: absolute; top: 12px; right: 12px; }`, `.shift { position: relative; left: 40px; }`",
                de: "`.card { position: relative; }`, `.badge { position: absolute; top: 12px; right: 12px; }`, `.shift { position: relative; left: 40px; }`",
            },
        ],
        solution: {
            css: `body {
  margin: 0;
  padding: 24px;
  background: #fdf4ff;
}
.card {
  position: relative;
  width: 300px;
  background: #fff;
  border: 1px solid #e9d5ff;
  border-radius: 12px;
}
.photo {
  height: 160px;
  background: linear-gradient(135deg, #f0abfc, #818cf8);
}
.caption {
  margin: 0;
  padding: 12px;
}
.badge {
  position: absolute;
  top: 12px;
  right: 12px;
  padding: 4px 10px;
  background: #f43f5e;
  color: #fff;
  font-size: 12px;
  border-radius: 999px;
}
.stack {
  margin-top: 24px;
}
.shift {
  position: relative;
  left: 40px;
  width: 120px;
  height: 40px;
  background: #c4b5fd;
}
.after {
  width: 120px;
  height: 40px;
  background: #ddd6fe;
}
`,
        },
        wrong: [
            {
                css: `body { margin: 0; padding: 24px; background: #fdf4ff; }
.card { width: 300px; background: #fff; border: 1px solid #e9d5ff; border-radius: 12px; }
.photo { height: 160px; background: linear-gradient(135deg, #f0abfc, #818cf8); }
.caption { margin: 0; padding: 12px; }
.badge { position: absolute; top: 12px; right: 12px; padding: 4px 10px; background: #f43f5e; color: #fff; font-size: 12px; border-radius: 999px; }
.stack { margin-top: 24px; }
.shift { position: relative; left: 40px; width: 120px; height: 40px; background: #c4b5fd; }
.after { width: 120px; height: 40px; background: #ddd6fe; }
`,
                why: "the card is not positioned, so the badge is placed against the whole page",
            },
            {
                css: `body { margin: 0; padding: 24px; background: #fdf4ff; }
.card { position: relative; width: 300px; background: #fff; border: 1px solid #e9d5ff; border-radius: 12px; }
.photo { height: 160px; background: linear-gradient(135deg, #f0abfc, #818cf8); }
.caption { margin: 0; padding: 12px; }
.badge { position: absolute; top: 12px; right: 12px; padding: 4px 10px; background: #f43f5e; color: #fff; font-size: 12px; border-radius: 999px; }
.stack { margin-top: 24px; }
.shift { margin-left: 40px; width: 120px; height: 40px; background: #c4b5fd; }
.after { width: 120px; height: 40px; background: #ddd6fe; }
`,
                why: "margin-left moves it too, but that is not an offset: use position: relative",
            },
            {
                css: `body { margin: 0; padding: 24px; background: #fdf4ff; }
.card { position: relative; width: 300px; background: #fff; border: 1px solid #e9d5ff; border-radius: 12px; }
.photo { height: 160px; background: linear-gradient(135deg, #f0abfc, #818cf8); }
.caption { margin: 0; padding: 12px; }
.badge { position: relative; top: 12px; right: 12px; padding: 4px 10px; background: #f43f5e; color: #fff; font-size: 12px; border-radius: 999px; }
.stack { margin-top: 24px; }
.shift { position: absolute; left: 40px; width: 120px; height: 40px; background: #c4b5fd; }
.after { width: 120px; height: 40px; background: #ddd6fe; }
`,
                why: "relative and absolute swapped around",
            },
        ],
    },

    // ── overflow and scrolling ────────────────────────────────────────────────────────────────────
    {
        id: "css-overflow",
        title: { en: "Overflow and scrolling", de: "Überlauf und Scrollen" },
        goal: {
            en: "Decide what happens to content that does not fit: scroll it, cut it or shorten it with dots.",
            de: "Festlegen, was mit Inhalt passiert, der nicht passt: scrollen, abschneiden oder mit Punkten kürzen.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "A box with a fixed size can get more content than fits. By default (`overflow: visible`) it spills over whatever comes next. `hidden` cuts it off, `auto` shows a scrollbar only when needed, `scroll` always. `overflow-x` and `overflow-y` set one direction each.",
                    de: "Eine Box mit fester Größe kann mehr Inhalt bekommen, als hineinpasst. Standardmäßig (`overflow: visible`) quillt er über das, was danach kommt. `hidden` schneidet ihn ab, `auto` zeigt nur bei Bedarf eine Scrollleiste, `scroll` immer. `overflow-x` und `overflow-y` setzen je eine Richtung.",
                },
            },
            {
                kind: "code",
                lang: "css",
                code: ".chat { height: 200px; overflow-y: auto; }\n.name {\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n}",
            },
            {
                kind: "tip",
                text: {
                    en: "The `…` needs all three lines: the text may not wrap, the rest is cut off, and `text-overflow` says how. Do not use `overflow: hidden` to silence a layout bug: it may hide what people need.",
                    de: "Für das `…` braucht es alle drei Zeilen: Der Text darf nicht umbrechen, der Rest wird abgeschnitten, und `text-overflow` sagt wie. Nutze `overflow: hidden` nicht, um einen Layoutfehler zu verstecken: Es kann verstecken, was gebraucht wird.",
                },
            },
        ],
        starter: {
            html: `<div class="log">
  <p>09:00 Build started</p>
  <p>09:01 Installing</p>
  <p>09:03 Compiling</p>
  <p>09:05 Testing</p>
  <p>09:08 Uploading</p>
  <p>09:09 Done</p>
</div>
<p class="title">Holiday photos from the long trip to the northern lakes.zip</p>
<div class="strip">
  <div class="chip">HTML</div>
  <div class="chip">CSS</div>
  <div class="chip">Flex</div>
  <div class="chip">Grid</div>
  <div class="chip">Forms</div>
  <div class="chip">Motion</div>
  <div class="chip">Colour</div>
  <div class="chip">Type</div>
</div>`,
            css: `body {
  margin: 0;
  padding: 16px;
}
p {
  margin: 0;
}
.log {
  width: 260px;
  height: 100px;
  border: 1px solid #c4b5fd;
}
.title {
  width: 220px;
  margin: 16px 0;
  font-weight: 600;
}
.strip {
  display: flex;
  gap: 8px;
}
.chip {
  flex: none;
  width: 90px;
  padding: 8px 0;
  border-radius: 999px;
  background: #ede9fe;
  text-align: center;
}
`,
        },
        tasks: [
            {
                id: "log",
                prompt: {
                    en: "`.log` spills out of its box. Keep its height of `100px` and let it scroll inside.",
                    de: "`.log` quillt aus seiner Box. Behalte die Höhe von `100px` und lass den Inhalt darin scrollen.",
                },
                checks: [
                    { kind: "style", sel: ".log", prop: "overflow-y", match: "^(auto|scroll)$", want: "auto" },
                    { kind: "num", sel: ".log", prop: "height", value: 100 },
                ],
            },
            {
                id: "dots",
                prompt: {
                    en: "`.title` stays on one line, `220px` wide, and ends in `…`.",
                    de: "`.title` bleibt auf einer Zeile, `220px` breit, und endet mit `…`.",
                },
                checks: [
                    { kind: "style", sel: ".title", prop: "white-space", is: "nowrap" },
                    { kind: "style", sel: ".title", prop: "overflow-x", match: "^(hidden|clip)$", want: "hidden" },
                    { kind: "style", sel: ".title", prop: "text-overflow", is: "ellipsis" },
                    { kind: "box", sel: ".title", w: 220 },
                ],
            },
            {
                id: "strip",
                prompt: {
                    en: "The chips stay in one row. Now `.strip` scrolls sideways, and the page no longer does.",
                    de: "Die Chips bleiben in einer Reihe. Jetzt scrollt `.strip` seitwärts und die Seite nicht mehr.",
                },
                checks: [
                    { kind: "style", sel: ".strip", prop: "overflow-x", match: "^(auto|scroll)$", want: "auto" },
                    { kind: "rel", a: ".chip", nth: 7, b: ".chip", rel: "same-row" },
                    { kind: "no-overflow-x" },
                ],
            },
        ],
        hints: [
            {
                en: "All three tasks use `overflow`, on three different boxes.",
                de: "Alle drei Aufgaben brauchen `overflow`, an drei verschiedenen Boxen.",
            },
            {
                en: "For the dots: stop the wrapping (`white-space`), cut the rest (`overflow`), then `text-overflow`.",
                de: "Für die Punkte: Umbruch verhindern (`white-space`), den Rest abschneiden (`overflow`), dann `text-overflow`.",
            },
            {
                en: "`.log { overflow: auto; }`, `.title { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }`, `.strip { overflow-x: auto; }`",
                de: "`.log { overflow: auto; }`, `.title { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }`, `.strip { overflow-x: auto; }`",
            },
        ],
        solution: {
            css: `body {
  margin: 0;
  padding: 16px;
}
p {
  margin: 0;
}
.log {
  width: 260px;
  height: 100px;
  border: 1px solid #c4b5fd;
  overflow: auto;
}
.title {
  width: 220px;
  margin: 16px 0;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.strip {
  display: flex;
  gap: 8px;
  overflow-x: auto;
}
.chip {
  flex: none;
  width: 90px;
  padding: 8px 0;
  border-radius: 999px;
  background: #ede9fe;
  text-align: center;
}
`,
        },
        wrong: [
            {
                css: `body {
  margin: 0;
  padding: 16px;
}
p {
  margin: 0;
}
.log {
  width: 260px;
  height: 100px;
  border: 1px solid #c4b5fd;
  overflow: hidden;
}
.title {
  width: 220px;
  margin: 16px 0;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.strip {
  display: flex;
  gap: 8px;
  overflow-x: auto;
}
.chip {
  flex: none;
  width: 90px;
  padding: 8px 0;
  border-radius: 999px;
  background: #ede9fe;
  text-align: center;
}
`,
                why: "hidden cuts the log off instead of letting it scroll",
            },
            {
                css: `body {
  margin: 0;
  padding: 16px;
}
p {
  margin: 0;
}
.log {
  width: 260px;
  height: 100px;
  border: 1px solid #c4b5fd;
  overflow: auto;
}
.title {
  width: 220px;
  margin: 16px 0;
  font-weight: 600;
  text-overflow: ellipsis;
}
.strip {
  display: flex;
  gap: 8px;
  overflow-x: auto;
}
.chip {
  flex: none;
  width: 90px;
  padding: 8px 0;
  border-radius: 999px;
  background: #ede9fe;
  text-align: center;
}
`,
                why: "text-overflow alone does nothing: the text still wraps",
            },
            {
                css: `body {
  margin: 0;
  padding: 16px;
}
p {
  margin: 0;
}
.log {
  width: 260px;
  height: 100px;
  border: 1px solid #c4b5fd;
  overflow: auto;
}
.title {
  width: 220px;
  margin: 16px 0;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.strip {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}
.chip {
  flex: none;
  width: 90px;
  padding: 8px 0;
  border-radius: 999px;
  background: #ede9fe;
  text-align: center;
}
`,
                why: "the chips wrap instead of scrolling",
            },
        ],
    },

    // ── sticky and fixed ──────────────────────────────────────────────────────────────────────────
    {
        id: "css-sticky-fixed",
        title: { en: "Staying put: fixed and sticky", de: "An Ort und Stelle: fixed und sticky" },
        goal: {
            en: "Pin a bar and a button to the screen and let headings stick while their list scrolls.",
            de: "Eine Leiste und einen Button am Bildschirm festheften und Überschriften beim Scrollen kleben lassen.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "**`fixed`** takes a box out of the flow and pins it to the window: `top`, `right` and friends count from the edges of the screen, and it stays while the page scrolls. The room it had is gone, so content can slide under it.",
                    de: "**`fixed`** nimmt eine Box aus dem Fluss und heftet sie ans Fenster: `top`, `right` und Co. zählen von den Bildschirmrändern, und beim Scrollen bleibt sie stehen. Ihr Platz ist weg, also kann Inhalt darunterrutschen.",
                },
            },
            {
                kind: "p",
                text: {
                    en: "**`sticky`** stays in the flow and scrolls along until it reaches the edge you name, such as `top: 0`. There it holds, as long as its parent is still in view.",
                    de: "**`sticky`** bleibt im Fluss und scrollt mit, bis es die Kante erreicht, die du nennst, etwa `top: 0`. Dort bleibt es, solange sein Elternelement noch zu sehen ist.",
                },
            },
            {
                kind: "code",
                lang: "css",
                code: ".help  { position: fixed; right: 16px; bottom: 16px; }\n.month { position: sticky; top: 0; }",
            },
            {
                kind: "tip",
                text: {
                    en: "`sticky` without `top` (or another edge) does nothing. It sticks inside the nearest scrolling box, so `overflow: hidden` on a parent stops it from following the page.",
                    de: "`sticky` ohne `top` (oder eine andere Kante) bewirkt nichts. Es klebt in der nächsten scrollenden Box, deshalb hält `overflow: hidden` an einem Elternelement es davon ab, der Seite zu folgen.",
                },
            },
        ],
        starter: {
            html: `<div class="bar">Corner Café</div>
<main>
  <h1>Menu</h1>
  <div class="list">
    <section>
      <h2 class="head">Hot</h2>
      <p>Tea</p>
      <p>Coffee</p>
      <p>Cocoa</p>
    </section>
    <section>
      <h2 class="head">Cold</h2>
      <p>Juice</p>
      <p>Water</p>
      <p>Lemonade</p>
    </section>
  </div>
</main>
<button class="fab">+</button>`,
            css: `body {
  margin: 0;
}
.bar {
  height: 40px;
  line-height: 40px;
  background: #312e81;
  color: #fff;
  text-align: center;
}
main {
  padding: 0 16px;
}
h1 {
  margin: 0;
  font-size: 22px;
}
.list {
  height: 130px;
  overflow-y: auto;
  border: 1px solid #c7d2fe;
}
.head {
  margin: 0;
  padding: 4px 12px;
  background: #fde68a;
  font-size: 16px;
}
.list p {
  margin: 0;
  padding: 6px 12px;
}
.fab {
  width: 48px;
  height: 48px;
  border: 0;
  border-radius: 50%;
  background: #db2777;
  color: #fff;
  font-size: 24px;
}
`,
        },
        tasks: [
            {
                id: "bar",
                prompt: {
                    en: "`.bar` stays at the top of the screen across its whole width. Give `main` enough `padding-top` that `Menu` is not hidden under it.",
                    de: "`.bar` bleibt in voller Breite oben am Bildschirm. Gib `main` so viel `padding-top`, dass `Menu` nicht darunter verschwindet.",
                },
                checks: [
                    { kind: "style", sel: ".bar", prop: "position", is: "fixed" },
                    { kind: "num", sel: ".bar", prop: "top", value: 0 },
                    { kind: "box", sel: ".bar", x: 0, y: 0, w: { min: 560 } },
                    { kind: "rel", a: "h1", b: ".bar", rel: "below" },
                ],
            },
            {
                id: "heads",
                prompt: {
                    en: "Both `.head` headings stick to the top of the scrolling `.list`.",
                    de: "Beide `.head`-Überschriften bleiben oben in der scrollenden `.list` kleben.",
                },
                checks: [
                    { kind: "style", sel: ".head", prop: "position", is: "sticky" },
                    { kind: "num", sel: ".head", prop: "top", value: 0 },
                    { kind: "style", sel: ".head", nth: 1, prop: "position", is: "sticky" },
                    { kind: "num", sel: ".head", nth: 1, prop: "top", value: 0 },
                ],
            },
            {
                id: "fab",
                prompt: {
                    en: "Pin the round `.fab` button to the screen, `16px` from the right and from the bottom.",
                    de: "Hefte den runden `.fab`-Button an den Bildschirm, `16px` vom rechten und vom unteren Rand.",
                },
                checks: [
                    { kind: "style", sel: ".fab", prop: "position", is: "fixed" },
                    { kind: "num", sel: ".fab", prop: "right", value: 16 },
                    { kind: "num", sel: ".fab", prop: "bottom", value: 16 },
                ],
            },
        ],
        hints: [
            {
                en: "Two boxes belong to the screen (`fixed`), the headings belong to their list (`sticky`).",
                de: "Zwei Boxen gehören an den Bildschirm (`fixed`), die Überschriften zu ihrer Liste (`sticky`).",
            },
            {
                en: "A fixed bar is only as wide as its content unless you give it `left: 0; right: 0;`. It is `40px` high.",
                de: "Eine feste Leiste ist nur so breit wie ihr Inhalt, außer du gibst ihr `left: 0; right: 0;`. Sie ist `40px` hoch.",
            },
            {
                en: "`.bar { position: fixed; top: 0; left: 0; right: 0; }`, `main { padding-top: 48px; }`, `.head { position: sticky; top: 0; }`, `.fab { position: fixed; right: 16px; bottom: 16px; }`",
                de: "`.bar { position: fixed; top: 0; left: 0; right: 0; }`, `main { padding-top: 48px; }`, `.head { position: sticky; top: 0; }`, `.fab { position: fixed; right: 16px; bottom: 16px; }`",
            },
        ],
        solution: {
            css: `body {
  margin: 0;
}
.bar {
  height: 40px;
  line-height: 40px;
  background: #312e81;
  color: #fff;
  text-align: center;
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
}
main {
  padding: 0 16px;
  padding-top: 48px;
}
h1 {
  margin: 0;
  font-size: 22px;
}
.list {
  height: 130px;
  overflow-y: auto;
  border: 1px solid #c7d2fe;
}
.head {
  margin: 0;
  padding: 4px 12px;
  background: #fde68a;
  font-size: 16px;
  position: sticky;
  top: 0;
}
.list p {
  margin: 0;
  padding: 6px 12px;
}
.fab {
  width: 48px;
  height: 48px;
  border: 0;
  border-radius: 50%;
  background: #db2777;
  color: #fff;
  font-size: 24px;
  position: fixed;
  right: 16px;
  bottom: 16px;
}
`,
        },
        wrong: [
            {
                css: `body {
  margin: 0;
}
.bar {
  height: 40px;
  line-height: 40px;
  background: #312e81;
  color: #fff;
  text-align: center;
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
}
main {
  padding: 0 16px;
}
h1 {
  margin: 0;
  font-size: 22px;
}
.list {
  height: 130px;
  overflow-y: auto;
  border: 1px solid #c7d2fe;
}
.head {
  margin: 0;
  padding: 4px 12px;
  background: #fde68a;
  font-size: 16px;
  position: sticky;
  top: 0;
}
.list p {
  margin: 0;
  padding: 6px 12px;
}
.fab {
  width: 48px;
  height: 48px;
  border: 0;
  border-radius: 50%;
  background: #db2777;
  color: #fff;
  font-size: 24px;
  position: fixed;
  right: 16px;
  bottom: 16px;
}
`,
                why: "the content slides under the fixed bar",
            },
            {
                css: `body {
  margin: 0;
}
.bar {
  height: 40px;
  line-height: 40px;
  background: #312e81;
  color: #fff;
  text-align: center;
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
}
main {
  padding: 0 16px;
  padding-top: 48px;
}
h1 {
  margin: 0;
  font-size: 22px;
}
.list {
  height: 130px;
  overflow-y: auto;
  border: 1px solid #c7d2fe;
}
.head {
  margin: 0;
  padding: 4px 12px;
  background: #fde68a;
  font-size: 16px;
  position: sticky;
}
.list p {
  margin: 0;
  padding: 6px 12px;
}
.fab {
  width: 48px;
  height: 48px;
  border: 0;
  border-radius: 50%;
  background: #db2777;
  color: #fff;
  font-size: 24px;
  position: fixed;
  right: 16px;
  bottom: 16px;
}
`,
                why: "sticky without an offset never sticks",
            },
            {
                css: `body {
  margin: 0;
}
.bar {
  height: 40px;
  line-height: 40px;
  background: #312e81;
  color: #fff;
  text-align: center;
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
}
main {
  padding: 0 16px;
  padding-top: 48px;
}
h1 {
  margin: 0;
  font-size: 22px;
}
.list {
  height: 130px;
  overflow-y: auto;
  border: 1px solid #c7d2fe;
}
.head {
  margin: 0;
  padding: 4px 12px;
  background: #fde68a;
  font-size: 16px;
  position: sticky;
  top: 0;
}
.list p {
  margin: 0;
  padding: 6px 12px;
}
.fab {
  width: 48px;
  height: 48px;
  border: 0;
  border-radius: 50%;
  background: #db2777;
  color: #fff;
  font-size: 24px;
  position: absolute;
  right: 16px;
  bottom: 16px;
}
`,
                why: "absolute scrolls away with the page",
            },
        ],
    },

    // ── z-index and stacking ──────────────────────────────────────────────────────────────────────
    {
        id: "css-z-index",
        title: { en: "Who is on top: z-index", de: "Wer liegt oben: z-index" },
        goal: {
            en: "Control which box covers which, and understand why a big z-index sometimes loses.",
            de: "Steuern, welche Box welche verdeckt, und verstehen, warum ein großer z-index manchmal verliert.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "Positioned boxes can overlap. Without help, the one that comes later in the HTML is painted on top. `z-index` changes that: the higher number wins. It works on positioned elements (and on flex and grid items), not on a plain static box.",
                    de: "Positionierte Boxen können sich überlappen. Ohne Zutun wird die obenauf gezeichnet, die im HTML später kommt. `z-index` ändert das: Die höhere Zahl gewinnt. Er wirkt auf positionierte Elemente (und auf Flex- und Grid-Items), nicht auf eine gewöhnliche statische Box.",
                },
            },
            {
                kind: "p",
                text: {
                    en: "A positioned element with a `z-index` also opens a **stacking context**: its children are sorted among themselves and can never rise above what lies over their parent. `opacity` below 1 and `transform` open one too.",
                    de: "Ein positioniertes Element mit `z-index` eröffnet außerdem einen **Stacking Context**: Seine Kinder werden untereinander sortiert und kommen nie über etwas, das über ihrem Elternelement liegt. `opacity` unter 1 und `transform` eröffnen auch einen.",
                },
            },
            {
                kind: "code",
                lang: "css",
                code: ".menu { position: absolute; z-index: 10; }\n.art  { position: absolute; z-index: -1; }",
            },
            {
                kind: "tip",
                text: {
                    en: "`z-index: 9999` does not help inside a stacking context that lies too low. Look for the ancestor that has a `z-index` of its own. `-1` puts a decoration behind the text.",
                    de: "`z-index: 9999` hilft nicht in einem Stacking Context, der zu tief liegt. Such den Vorfahren, der selbst einen `z-index` hat. `-1` legt eine Dekoration hinter den Text.",
                },
            },
        ],
        starter: {
            html: `<div class="deck">
  <div class="card a">A</div>
  <div class="card b">B</div>
  <div class="card c">C</div>
</div>
<div class="box"><span class="tip">Tooltip</span></div>
<div class="next"></div>
<div class="hero">
  <div class="blob"></div>
  <h2 class="claim">Stay curious</h2>
</div>`,
            css: `body {
  margin: 0;
  padding: 16px;
}
.deck {
  position: relative;
  height: 80px;
}
.card {
  position: absolute;
  top: 0;
  width: 110px;
  height: 70px;
  border-radius: 10px;
  color: #fff;
  text-align: center;
  line-height: 70px;
}
.a {
  left: 0;
  background: #be123c;
}
.b {
  left: 70px;
  background: #15803d;
}
.c {
  left: 140px;
  background: #1d4ed8;
}
.box {
  position: relative;
  width: 240px;
  height: 40px;
  background: #e0e7ff;
  z-index: 1;
}
.tip {
  position: absolute;
  top: 24px;
  left: 120px;
  z-index: 100;
  padding: 8px 12px;
  background: #111827;
  color: #fff;
  border-radius: 6px;
}
.next {
  position: relative;
  width: 240px;
  height: 50px;
  background: #fde68a;
  z-index: 2;
}
.hero {
  margin-top: 16px;
}
.blob {
  position: absolute;
  width: 120px;
  height: 60px;
  border-radius: 999px;
  background: #f9a8d4;
}
.claim {
  margin: 0;
  padding: 16px 40px;
  font-size: 24px;
}
`,
        },
        tasks: [
            {
                id: "front",
                prompt: {
                    en: "Bring card `.b` to the front, over both neighbours.",
                    de: "Hol die Karte `.b` nach vorne, über beide Nachbarn.",
                },
                checks: [
                    { kind: "rel", a: ".b", b: ".a", rel: "on-top" },
                    { kind: "rel", a: ".b", b: ".c", rel: "on-top" },
                ],
            },
            {
                id: "trapped",
                prompt: {
                    en: "`.tip` has `z-index: 100` and still lies under the yellow `.next`. Find the reason and fix it.",
                    de: "`.tip` hat `z-index: 100` und liegt trotzdem unter dem gelben `.next`. Finde den Grund und behebe ihn.",
                },
                checks: [{ kind: "rel", a: ".tip", b: ".next", rel: "on-top" }],
            },
            {
                id: "behind",
                prompt: {
                    en: "The pink `.blob` covers the headline. Put it behind `.claim`.",
                    de: "Der pinke `.blob` verdeckt die Überschrift. Leg ihn hinter `.claim`.",
                },
                checks: [{ kind: "rel", a: ".claim", b: ".blob", rel: "on-top" }],
            },
        ],
        hints: [
            {
                en: "For the tooltip, look at its parent: which `z-index` does `.box` have, and which `.next`?",
                de: "Schau beim Tooltip auf sein Elternelement: Welchen `z-index` hat `.box`, welchen `.next`?",
            },
            {
                en: "`.box` with `z-index: 1` traps the tooltip below `.next` with `2`. Remove the parent's `z-index` or raise it above 2.",
                de: "`.box` mit `z-index: 1` hält den Tooltip unter `.next` mit `2` fest. Entferne den `z-index` des Elternelements oder heb ihn über 2.",
            },
            {
                en: "`.b { z-index: 1; }`, `.box { z-index: 3; }`, `.blob { z-index: -1; }`",
                de: "`.b { z-index: 1; }`, `.box { z-index: 3; }`, `.blob { z-index: -1; }`",
            },
        ],
        solution: {
            css: `body {
  margin: 0;
  padding: 16px;
}
.deck {
  position: relative;
  height: 80px;
}
.card {
  position: absolute;
  top: 0;
  width: 110px;
  height: 70px;
  border-radius: 10px;
  color: #fff;
  text-align: center;
  line-height: 70px;
}
.a {
  left: 0;
  background: #be123c;
}
.b {
  left: 70px;
  background: #15803d;
  z-index: 1;
}
.c {
  left: 140px;
  background: #1d4ed8;
}
.box {
  position: relative;
  width: 240px;
  height: 40px;
  background: #e0e7ff;
  z-index: 3;
}
.tip {
  position: absolute;
  top: 24px;
  left: 120px;
  z-index: 100;
  padding: 8px 12px;
  background: #111827;
  color: #fff;
  border-radius: 6px;
}
.next {
  position: relative;
  width: 240px;
  height: 50px;
  background: #fde68a;
  z-index: 2;
}
.hero {
  margin-top: 16px;
}
.blob {
  position: absolute;
  width: 120px;
  height: 60px;
  border-radius: 999px;
  background: #f9a8d4;
  z-index: -1;
}
.claim {
  margin: 0;
  padding: 16px 40px;
  font-size: 24px;
}
`,
        },
        wrong: [
            {
                css: `body {
  margin: 0;
  padding: 16px;
}
.deck {
  position: relative;
  height: 80px;
}
.card {
  position: absolute;
  top: 0;
  width: 110px;
  height: 70px;
  border-radius: 10px;
  color: #fff;
  text-align: center;
  line-height: 70px;
}
.a {
  left: 0;
  background: #be123c;
}
.b {
  left: 70px;
  background: #15803d;
  z-index: 1;
}
.c {
  left: 140px;
  background: #1d4ed8;
}
.box {
  position: relative;
  width: 240px;
  height: 40px;
  background: #e0e7ff;
  z-index: 1;
}
.tip {
  position: absolute;
  top: 24px;
  left: 120px;
  z-index: 9999;
  padding: 8px 12px;
  background: #111827;
  color: #fff;
  border-radius: 6px;
}
.next {
  position: relative;
  width: 240px;
  height: 50px;
  background: #fde68a;
  z-index: 2;
}
.hero {
  margin-top: 16px;
}
.blob {
  position: absolute;
  width: 120px;
  height: 60px;
  border-radius: 999px;
  background: #f9a8d4;
  z-index: -1;
}
.claim {
  margin: 0;
  padding: 16px 40px;
  font-size: 24px;
}
`,
                why: "a bigger number on the trapped tooltip changes nothing",
            },
            {
                css: `body {
  margin: 0;
  padding: 16px;
}
.deck {
  position: relative;
  height: 80px;
}
.card {
  position: absolute;
  top: 0;
  width: 110px;
  height: 70px;
  border-radius: 10px;
  color: #fff;
  text-align: center;
  line-height: 70px;
}
.a {
  left: 0;
  background: #be123c;
}
.b {
  left: 70px;
  background: #15803d;
  z-index: 1;
}
.c {
  left: 140px;
  background: #1d4ed8;
}
.box {
  position: relative;
  width: 240px;
  height: 40px;
  background: #e0e7ff;
  z-index: 3;
}
.tip {
  position: absolute;
  top: 24px;
  left: 120px;
  z-index: 100;
  padding: 8px 12px;
  background: #111827;
  color: #fff;
  border-radius: 6px;
}
.next {
  position: relative;
  width: 240px;
  height: 50px;
  background: #fde68a;
  z-index: 2;
}
.hero {
  margin-top: 16px;
}
.blob {
  position: absolute;
  width: 120px;
  height: 60px;
  border-radius: 999px;
  background: #f9a8d4;
  z-index: 1;
}
.claim {
  margin: 0;
  padding: 16px 40px;
  font-size: 24px;
}
`,
                why: "the decoration still covers the headline",
            },
        ],
    },

    // ── 12. backgrounds ───────────────────────────────────────────────────────────────────────────
    {
        id: "css-backgrounds",
        title: { en: "Backgrounds and gradients", de: "Hintergründe und Verläufe" },
        goal: {
            en: "Paint gradients, tile a pattern and make hard colour stripes.",
            de: "Verläufe malen, ein Muster kacheln und harte Farbstreifen erzeugen.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "`background-color` fills the box. `background-image` paints on top of it: a `url(...)` or a **gradient**, which the browser draws for you. `background-size` sets how big the image is, and an image smaller than the box tiles by default.",
                    de: "`background-color` füllt die Box. `background-image` malt darüber: ein `url(...)` oder ein **Verlauf**, den der Browser für dich zeichnet. `background-size` legt fest, wie groß das Bild ist, und ein Bild, das kleiner als die Box ist, wird standardmäßig gekachelt.",
                },
            },
            {
                kind: "code",
                lang: "css",
                code: ".hero  { background-image: linear-gradient(135deg, #6366f1, #ec4899); }\n.dots  { background-size: 20px 20px; }\n.band  { background-image: linear-gradient(90deg, #f43f5e 50%, #0ea5e9 50%); }",
            },
            {
                kind: "tip",
                text: {
                    en: "Two colour stops at the same position make a hard edge instead of a blend: `red 50%, blue 50%`. And watch the shorthand: `background: url(...)` also resets `background-color`.",
                    de: "Zwei Farbstopps an derselben Position ergeben eine harte Kante statt eines Übergangs: `red 50%, blue 50%`. Und Vorsicht bei der Kurzschreibweise: `background: url(...)` setzt auch `background-color` zurück.",
                },
            },
        ],
        starter: {
            html: `<div class="hero">Gradient</div>
<div class="dots"></div>
<div class="band"></div>`,
            css: `body {
  margin: 0;
  padding: 24px;
  background: #fff;
}
.hero {
  height: 120px;
  padding: 24px;
  background-color: #6366f1;
  color: #fff;
  font-size: 24px;
}
.dots {
  height: 100px;
  margin-top: 16px;
  background-color: #eef2ff;
  background-image: radial-gradient(circle, #6366f1 3px, transparent 4px);
}
.band {
  height: 60px;
  margin-top: 16px;
  background-color: #f43f5e;
}
`,
        },
        tasks: [
            {
                id: "gradient",
                prompt: {
                    en: "Paint `.hero` with `linear-gradient(135deg, #6366f1, #ec4899)` as its `background-image`.",
                    de: "Male `.hero` mit `linear-gradient(135deg, #6366f1, #ec4899)` als `background-image`.",
                },
                checks: [
                    {
                        kind: "style",
                        sel: ".hero",
                        prop: "background-image",
                        // The stops may carry their default positions: `#6366f1 0%, #ec4899 100%` is the same picture.
                        match: "^linear-gradient\\(135deg, rgb\\(99, 102, 241\\)(?: 0(?:%|px))?, rgb\\(236, 72, 153\\)(?: 100%)?\\)$",
                        want: "linear-gradient(135deg, #6366f1, #ec4899)",
                    },
                ],
            },
            {
                id: "tile",
                prompt: {
                    en: "`.dots` shows one big dot. Make the pattern repeat every `20px` in both directions with `background-size`.",
                    de: "`.dots` zeigt einen großen Punkt. Lass das Muster mit `background-size` alle `20px` in beide Richtungen wiederholen.",
                },
                checks: [{ kind: "style", sel: ".dots", prop: "background-size", is: "20px 20px" }],
            },
            {
                id: "stripe",
                prompt: {
                    en: "Split `.band` in two hard halves with `linear-gradient(90deg, #f43f5e 50%, #0ea5e9 50%)`.",
                    de: "Teile `.band` mit `linear-gradient(90deg, #f43f5e 50%, #0ea5e9 50%)` in zwei harte Hälften.",
                },
                checks: [
                    {
                        kind: "style",
                        sel: ".band",
                        prop: "background-image",
                        // `to right` is 90deg, and a second stop at `0` snaps to the first one: the same two hard halves.
                        match: "^linear-gradient\\((?:90deg|to right), rgb\\(244, 63, 94\\)(?: 0(?:%|px))?(?:, rgb\\(244, 63, 94\\))? 50%, rgb\\(14, 165, 233\\) (?:50%|0%|0px)(?:, rgb\\(14, 165, 233\\))?(?: 100%)?\\)$",
                        want: "linear-gradient(90deg, #f43f5e 50%, #0ea5e9 50%)",
                    },
                ],
            },
        ],
        hints: [
            {
                en: "A gradient is a value of `background-image`, not of `background-color`.",
                de: "Ein Verlauf ist ein Wert von `background-image`, nicht von `background-color`.",
            },
            {
                en: "`background-size` takes a width and a height: `20px 20px`.",
                de: "`background-size` nimmt eine Breite und eine Höhe: `20px 20px`.",
            },
            {
                en: "`.hero { background-image: linear-gradient(135deg, #6366f1, #ec4899); }`, `.dots { background-size: 20px 20px; }`, `.band { background-image: linear-gradient(90deg, #f43f5e 50%, #0ea5e9 50%); }`",
                de: "`.hero { background-image: linear-gradient(135deg, #6366f1, #ec4899); }`, `.dots { background-size: 20px 20px; }`, `.band { background-image: linear-gradient(90deg, #f43f5e 50%, #0ea5e9 50%); }`",
            },
        ],
        solution: {
            css: `body {
  margin: 0;
  padding: 24px;
  background: #fff;
}
.hero {
  height: 120px;
  padding: 24px;
  background-color: #6366f1;
  background-image: linear-gradient(135deg, #6366f1, #ec4899);
  color: #fff;
  font-size: 24px;
}
.dots {
  height: 100px;
  margin-top: 16px;
  background-color: #eef2ff;
  background-image: radial-gradient(circle, #6366f1 3px, transparent 4px);
  background-size: 20px 20px;
}
.band {
  height: 60px;
  margin-top: 16px;
  background-color: #f43f5e;
  background-image: linear-gradient(90deg, #f43f5e 50%, #0ea5e9 50%);
}
`,
        },
        wrong: [
            {
                css: `body { margin: 0; padding: 24px; background: #fff; }
.hero { height: 120px; padding: 24px; background-color: linear-gradient(135deg, #6366f1, #ec4899); color: #fff; font-size: 24px; }
.dots { height: 100px; margin-top: 16px; background-color: #eef2ff; background-image: radial-gradient(circle, #6366f1 3px, transparent 4px); background-size: 20px 20px; }
.band { height: 60px; margin-top: 16px; background-color: #f43f5e; background-image: linear-gradient(90deg, #f43f5e 50%, #0ea5e9 50%); }
`,
                why: "a gradient is an image: background-color rejects it",
            },
            {
                css: `body { margin: 0; padding: 24px; background: #fff; }
.hero { height: 120px; padding: 24px; background-color: #6366f1; background-image: linear-gradient(135deg, #6366f1, #ec4899); color: #fff; font-size: 24px; }
.dots { height: 100px; margin-top: 16px; background-color: #eef2ff; background-image: radial-gradient(circle, #6366f1 3px, transparent 4px); background-size: 20px; }
.band { height: 60px; margin-top: 16px; background-color: #f43f5e; background-image: linear-gradient(90deg, #f43f5e 50%, #0ea5e9 50%); }
`,
                why: "one value only sets the width: the height stays auto and the dots do not tile",
            },
            {
                css: `body { margin: 0; padding: 24px; background: #fff; }
.hero { height: 120px; padding: 24px; background-color: #6366f1; background-image: linear-gradient(135deg, #6366f1, #ec4899); color: #fff; font-size: 24px; }
.dots { height: 100px; margin-top: 16px; background-color: #eef2ff; background-image: radial-gradient(circle, #6366f1 3px, transparent 4px); background-size: 20px 20px; }
.band { height: 60px; margin-top: 16px; background-color: #f43f5e; background-image: linear-gradient(90deg, #f43f5e, #0ea5e9); }
`,
                why: "without the repeated 50% stops the colours blend instead of splitting",
            },
        ],
    },

    // ── 13. shadows ───────────────────────────────────────────────────────────────────────────────
    {
        id: "css-shadows",
        title: { en: "Depth: box-shadow and text-shadow", de: "Tiefe: box-shadow und text-shadow" },
        goal: {
            en: "Lift a card off the page, add a hard text shadow and draw a ring with a spread-only shadow.",
            de: "Eine Karte von der Seite abheben, einen harten Textschatten setzen und mit einem reinen Spread-Schatten einen Ring zeichnen.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "A shadow is `x-offset y-offset blur spread colour`. Only the first two numbers are required. Shadows take no space and never move other elements.",
                    de: "Ein Schatten ist `x-Versatz y-Versatz Unschärfe Spread Farbe`. Nur die ersten beiden Zahlen sind Pflicht. Schatten brauchen keinen Platz und verschieben nie andere Elemente.",
                },
            },
            {
                kind: "code",
                lang: "css",
                code: ".card  { box-shadow: 0 8px 24px rgb(0 0 0 / 0.15); }\n.title { text-shadow: 2px 2px 0 #1e1b4b; }\n.ring  { box-shadow: 0 0 0 3px #a5b4fc; }",
            },
            {
                kind: "tip",
                text: {
                    en: "Soft and realistic means: a translucent colour, a blur larger than the offset, and a small vertical offset. A blur of `0` gives a hard graphic shadow, and a shadow with only spread (`0 0 0 3px`) is an outline that follows the border-radius.",
                    de: "Weich und realistisch heißt: eine durchsichtige Farbe, eine Unschärfe größer als der Versatz und ein kleiner vertikaler Versatz. Unschärfe `0` ergibt einen harten grafischen Schatten, und ein Schatten nur mit Spread (`0 0 0 3px`) ist eine Kontur, die dem border-radius folgt.",
                },
            },
        ],
        starter: {
            html: `<div class="card">Soft shadow</div>
<h2 class="title">Hard text shadow</h2>
<span class="chip">Ring</span>`,
            css: `body {
  margin: 0;
  padding: 24px;
  background: #eef2ff;
}
.card {
  width: 240px;
  padding: 20px;
  background: #fff;
  border-radius: 12px;
}
.title {
  margin: 32px 0 0;
  padding: 20px;
  background: #6366f1;
  color: #fff;
  font-size: 28px;
}
.chip {
  display: inline-block;
  width: 120px;
  height: 40px;
  margin-top: 32px;
  background: #fff;
  border-radius: 999px;
  text-align: center;
  line-height: 40px;
}
`,
        },
        tasks: [
            {
                id: "card",
                prompt: {
                    en: "Lift `.card`: `box-shadow` with `0` x-offset, `8px` y-offset, `24px` blur and a translucent black.",
                    de: "Hebe `.card` ab: `box-shadow` mit `0` x-Versatz, `8px` y-Versatz, `24px` Unschärfe und einem durchsichtigen Schwarz.",
                },
                checks: [
                    {
                        kind: "style",
                        sel: ".card",
                        prop: "box-shadow",
                        match: "^rgba\\(0, 0, 0, 0?\\.\\d+\\) 0px 8px 24px(?![^,]*inset)",
                        want: "0 8px 24px rgb(0 0 0 / 0.15)",
                    },
                ],
            },
            {
                id: "text",
                prompt: {
                    en: "Give `.title` a hard shadow: `text-shadow: 2px 2px 0 #1e1b4b`.",
                    de: "Gib `.title` einen harten Schatten: `text-shadow: 2px 2px 0 #1e1b4b`.",
                },
                checks: [
                    {
                        kind: "style",
                        sel: ".title",
                        prop: "text-shadow",
                        match: "^rgb\\(30, 27, 75\\) 2px 2px 0px$",
                        want: "2px 2px 0 #1e1b4b",
                    },
                ],
            },
            {
                id: "ring",
                prompt: {
                    en: "Draw a `3px` ring in `#a5b4fc` around `.chip` with a shadow that has no offset and no blur, only spread. The chip stays `120px` wide.",
                    de: "Zeichne mit einem Schatten ohne Versatz und ohne Unschärfe, nur mit Spread, einen `3px` breiten Ring in `#a5b4fc` um `.chip`. Der Chip bleibt `120px` breit.",
                },
                checks: [
                    {
                        kind: "style",
                        sel: ".chip",
                        prop: "box-shadow",
                        match: "^rgb\\(165, 180, 252\\) 0px 0px 0px 3px$",
                        want: "0 0 0 3px #a5b4fc",
                    },
                    { kind: "box", sel: ".chip", w: 120 },
                ],
            },
        ],
        hints: [
            {
                en: "Order inside a shadow: horizontal offset, vertical offset, blur, (spread,) colour.",
                de: "Reihenfolge im Schatten: horizontaler Versatz, vertikaler Versatz, Unschärfe, (Spread,) Farbe.",
            },
            {
                en: "`text-shadow` has no spread. For the ring the fourth number (spread) is what draws the line: `0 0 0 3px`.",
                de: "`text-shadow` kennt keinen Spread. Beim Ring zeichnet die vierte Zahl (Spread) die Linie: `0 0 0 3px`.",
            },
            {
                en: "`.card { box-shadow: 0 8px 24px rgb(0 0 0 / 0.15); }`, `.title { text-shadow: 2px 2px 0 #1e1b4b; }`, `.chip { box-shadow: 0 0 0 3px #a5b4fc; }`",
                de: "`.card { box-shadow: 0 8px 24px rgb(0 0 0 / 0.15); }`, `.title { text-shadow: 2px 2px 0 #1e1b4b; }`, `.chip { box-shadow: 0 0 0 3px #a5b4fc; }`",
            },
        ],
        solution: {
            css: `body {
  margin: 0;
  padding: 24px;
  background: #eef2ff;
}
.card {
  width: 240px;
  padding: 20px;
  background: #fff;
  border-radius: 12px;
  box-shadow: 0 8px 24px rgb(0 0 0 / 0.15);
}
.title {
  margin: 32px 0 0;
  padding: 20px;
  background: #6366f1;
  color: #fff;
  font-size: 28px;
  text-shadow: 2px 2px 0 #1e1b4b;
}
.chip {
  display: inline-block;
  width: 120px;
  height: 40px;
  margin-top: 32px;
  background: #fff;
  border-radius: 999px;
  text-align: center;
  line-height: 40px;
  box-shadow: 0 0 0 3px #a5b4fc;
}
`,
        },
        wrong: [
            {
                css: `body { margin: 0; padding: 24px; background: #eef2ff; }
.card { width: 240px; padding: 20px; background: #fff; border-radius: 12px; box-shadow: 0 -8px 24px rgb(0 0 0 / 0.15); }
.title { margin: 32px 0 0; padding: 20px; background: #6366f1; color: #fff; font-size: 28px; text-shadow: 2px 2px 0 #1e1b4b; }
.chip { display: inline-block; width: 120px; height: 40px; margin-top: 32px; background: #fff; border-radius: 999px; text-align: center; line-height: 40px; box-shadow: 0 0 0 3px #a5b4fc; }
`,
                why: "a negative y-offset casts the shadow upwards",
            },
            {
                css: `body { margin: 0; padding: 24px; background: #eef2ff; }
.card { width: 240px; padding: 20px; background: #fff; border-radius: 12px; box-shadow: 0 8px 24px rgb(0 0 0 / 0.15); }
.title { margin: 32px 0 0; padding: 20px; background: #6366f1; color: #fff; font-size: 28px; text-shadow: 2px 2px 0 #1e1b4b; }
.chip { display: inline-block; width: 120px; height: 40px; margin-top: 32px; background: #fff; border-radius: 999px; text-align: center; line-height: 40px; border: 3px solid #a5b4fc; }
`,
                why: "a border is not a shadow, and it makes the chip wider",
            },
            {
                css: `body { margin: 0; padding: 24px; background: #eef2ff; }
.card { width: 240px; padding: 20px; background: #fff; border-radius: 12px; box-shadow: 0 8px 24px rgb(0 0 0 / 0.15); }
.title { margin: 32px 0 0; padding: 20px; background: #6366f1; color: #fff; font-size: 28px; text-shadow: 2px 2px 4px #1e1b4b; }
.chip { display: inline-block; width: 120px; height: 40px; margin-top: 32px; background: #fff; border-radius: 999px; text-align: center; line-height: 40px; box-shadow: 0 0 3px #a5b4fc; }
`,
                why: "a blur of 4px / 3px is not a hard shadow, and the third number of box-shadow is blur, not spread",
            },
            {
                css: `body { margin: 0; padding: 24px; background: #eef2ff; }
.card { width: 240px; padding: 20px; background: #fff; border-radius: 12px; box-shadow: inset 0 8px 24px rgb(0 0 0 / 0.15); }
.title { margin: 32px 0 0; padding: 20px; background: #6366f1; color: #fff; font-size: 28px; text-shadow: 2px 2px 0 #1e1b4b; }
.chip { display: inline-block; width: 120px; height: 40px; margin-top: 32px; background: #fff; border-radius: 999px; text-align: center; line-height: 40px; box-shadow: 0 0 0 3px #a5b4fc; }
`,
                why: "an inset shadow presses the card in instead of lifting it",
            },
        ],
    },

    // ── 14. hover, focus, structure ───────────────────────────────────────────────────────────────
    {
        id: "css-hover-focus",
        title: { en: "Hover, focus and nth-child", de: "Hover, Fokus und nth-child" },
        goal: {
            en: "React to the pointer and the keyboard, and style list items by their place.",
            de: "Auf Zeiger und Tastatur reagieren und Listeneinträge nach ihrer Position gestalten.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "A **pseudo-class** adds a condition to a selector. `:hover` matches while the pointer is over the element. `:focus-visible` matches when the keyboard focus is on it and the browser wants to show it, which is the right moment for a focus ring.",
                    de: "Eine **Pseudo-Klasse** fügt einem Selektor eine Bedingung hinzu. `:hover` trifft zu, solange der Zeiger über dem Element ist. `:focus-visible` trifft zu, wenn der Tastaturfokus darauf liegt und der Browser ihn zeigen will. Genau der richtige Moment für einen Fokusring.",
                },
            },
            {
                kind: "p",
                text: {
                    en: "Other pseudo-classes depend on position: `:first-child`, `:last-child` and `:nth-child(even)` pick list items by their place among their siblings.",
                    de: "Andere Pseudo-Klassen hängen von der Position ab: `:first-child`, `:last-child` und `:nth-child(even)` wählen Listeneinträge nach ihrem Platz unter den Geschwistern.",
                },
            },
            {
                kind: "code",
                lang: "css",
                code: ".btn:hover { background: #4338ca; }\n.field:focus-visible { outline: 3px solid #f59e0b; }\nli:first-child { font-weight: 700; }\nli:nth-child(even) { background: #f3f4f6; }",
            },
            {
                kind: "tip",
                text: {
                    en: "Never remove the focus outline (`outline: none`) without giving keyboard users something else to see. Write the normal state first, then the hover state, so the later rule can win.",
                    de: "Entferne den Fokusrahmen nie (`outline: none`), ohne Tastaturnutzern etwas anderes zu zeigen. Schreibe erst den Normalzustand, dann den Hover-Zustand, damit die spätere Regel gewinnen kann.",
                },
            },
        ],
        starter: {
            html: `<button class="btn">Save</button>
<input class="field" placeholder="Your name">
<ul class="list">
  <li>Mon</li>
  <li>Tue</li>
  <li>Wed</li>
  <li>Thu</li>
</ul>`,
            css: `body {
  margin: 0;
  padding: 24px;
  background: #f8fafc;
}
.btn {
  padding: 10px 18px;
  background: #6366f1;
  color: #fff;
  border: 0;
  border-radius: 8px;
  font: inherit;
}
.field {
  display: block;
  width: 240px;
  margin-top: 16px;
  padding: 10px;
  border: 2px solid #c7d2fe;
  border-radius: 8px;
  outline: none;
  font: inherit;
}
.list {
  width: 240px;
  margin: 16px 0 0;
  padding: 0;
  list-style: none;
}
.list li {
  padding: 8px 12px;
}
`,
        },
        tasks: [
            {
                id: "hover",
                prompt: {
                    en: "On hover the background of `.btn` turns `#4338ca`. Without hover it stays `#6366f1`.",
                    de: "Beim Hovern wird der Hintergrund von `.btn` zu `#4338ca`. Ohne Hover bleibt er `#6366f1`.",
                },
                checks: [
                    { kind: "state", state: "hover", sel: ".btn", prop: "background-color", is: "#4338ca" },
                    { kind: "style", sel: ".btn", prop: "background-color", is: "#6366f1" },
                ],
            },
            {
                id: "focus",
                prompt: {
                    en: "When `.field` has keyboard focus (`:focus-visible`) it shows a `3px` solid outline in `#f59e0b`.",
                    de: "Wenn `.field` Tastaturfokus hat (`:focus-visible`), zeigt es eine `3px` breite durchgezogene Kontur in `#f59e0b`.",
                },
                checks: [
                    { kind: "state", state: "focus-visible", sel: ".field", prop: "outline-style", is: "solid" },
                    { kind: "state", state: "focus-visible", sel: ".field", prop: "outline-width", is: "3px" },
                    { kind: "state", state: "focus-visible", sel: ".field", prop: "outline-color", is: "#f59e0b" },
                    { kind: "style", sel: ".field", prop: "outline-style", is: "none" },
                ],
            },
            {
                id: "structure",
                prompt: {
                    en: "In `.list`, the first `li` is bold (`700`), and every even `li` gets the background `#e0e7ff`. The odd ones stay transparent.",
                    de: "In `.list` ist der erste `li` fett (`700`), und jeder gerade `li` bekommt den Hintergrund `#e0e7ff`. Die ungeraden bleiben transparent.",
                },
                checks: [
                    { kind: "style", sel: ".list li", prop: "font-weight", is: "700", nth: 0 },
                    { kind: "style", sel: ".list li", prop: "font-weight", is: "400", nth: 1 },
                    { kind: "style", sel: ".list li", prop: "background-color", is: "#e0e7ff", nth: 1 },
                    { kind: "style", sel: ".list li", prop: "background-color", is: "#e0e7ff", nth: 3 },
                    { kind: "style", sel: ".list li", prop: "background-color", is: "rgba(0, 0, 0, 0)", nth: 2 },
                ],
            },
        ],
        hints: [
            {
                en: "Add the pseudo-class to the selector without a space: `.btn:hover`.",
                de: "Hänge die Pseudo-Klasse ohne Leerzeichen an den Selektor: `.btn:hover`.",
            },
            {
                en: "`nth-child(even)` counts from 1: the 2nd and 4th children are even.",
                de: "`nth-child(even)` zählt ab 1: Das 2. und 4. Kind sind gerade.",
            },
            {
                en: "`.btn:hover { background: #4338ca; }`, `.field:focus-visible { outline: 3px solid #f59e0b; }`, `.list li:first-child { font-weight: 700; }`, `.list li:nth-child(even) { background: #e0e7ff; }`",
                de: "`.btn:hover { background: #4338ca; }`, `.field:focus-visible { outline: 3px solid #f59e0b; }`, `.list li:first-child { font-weight: 700; }`, `.list li:nth-child(even) { background: #e0e7ff; }`",
            },
        ],
        solution: {
            css: `body {
  margin: 0;
  padding: 24px;
  background: #f8fafc;
}
.btn {
  padding: 10px 18px;
  background: #6366f1;
  color: #fff;
  border: 0;
  border-radius: 8px;
  font: inherit;
}
.btn:hover {
  background: #4338ca;
}
.field {
  display: block;
  width: 240px;
  margin-top: 16px;
  padding: 10px;
  border: 2px solid #c7d2fe;
  border-radius: 8px;
  outline: none;
  font: inherit;
}
.field:focus-visible {
  outline: 3px solid #f59e0b;
}
.list {
  width: 240px;
  margin: 16px 0 0;
  padding: 0;
  list-style: none;
}
.list li {
  padding: 8px 12px;
}
.list li:first-child {
  font-weight: 700;
}
.list li:nth-child(even) {
  background: #e0e7ff;
}
`,
        },
        wrong: [
            {
                css: `body { margin: 0; padding: 24px; background: #f8fafc; }
.btn { padding: 10px 18px; background: #4338ca; color: #fff; border: 0; border-radius: 8px; font: inherit; }
.field { display: block; width: 240px; margin-top: 16px; padding: 10px; border: 2px solid #c7d2fe; border-radius: 8px; outline: none; font: inherit; }
.field:focus-visible { outline: 3px solid #f59e0b; }
.list { width: 240px; margin: 16px 0 0; padding: 0; list-style: none; }
.list li { padding: 8px 12px; }
.list li:first-child { font-weight: 700; }
.list li:nth-child(even) { background: #e0e7ff; }
`,
                why: "the new colour is set on the button itself, not on its :hover state",
            },
            {
                css: `body { margin: 0; padding: 24px; background: #f8fafc; }
.btn { padding: 10px 18px; background: #6366f1; color: #fff; border: 0; border-radius: 8px; font: inherit; }
.btn:hover { background: #4338ca; }
.field { display: block; width: 240px; margin-top: 16px; padding: 10px; border: 2px solid #c7d2fe; border-radius: 8px; outline: none; font: inherit; }
.field:focus { outline: 3px solid #f59e0b; }
.list { width: 240px; margin: 16px 0 0; padding: 0; list-style: none; }
.list li { padding: 8px 12px; }
.list li:first-child { font-weight: 700; }
.list li:nth-child(even) { background: #e0e7ff; }
`,
                why: ":focus matches on every focus, the task asks for :focus-visible",
            },
            {
                css: `body { margin: 0; padding: 24px; background: #f8fafc; }
.btn { padding: 10px 18px; background: #6366f1; color: #fff; border: 0; border-radius: 8px; font: inherit; }
.btn:hover { background: #4338ca; }
.field { display: block; width: 240px; margin-top: 16px; padding: 10px; border: 2px solid #c7d2fe; border-radius: 8px; outline: none; font: inherit; }
.field:focus-visible { outline: 3px solid #f59e0b; }
.list { width: 240px; margin: 16px 0 0; padding: 0; list-style: none; }
.list li { padding: 8px 12px; }
.list li:first-child { font-weight: 700; }
.list li:nth-child(odd) { background: #e0e7ff; }
`,
                why: "odd instead of even",
            },
        ],
    },
    // ── keyframes ─────────────────────────────────────────────────────────────────────────────────
    {
        id: "css-keyframes",
        title: { en: "Animations: @keyframes", de: "Animationen: @keyframes" },
        goal: {
            en: "Build a spinner, a sliding message and pulsing dots with your own keyframes.",
            de: "Mit eigenen Keyframes einen Spinner, eine hereingleitende Meldung und pulsierende Punkte bauen.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "`@keyframes` names the stations of a movement: `from` and `to`, or percentages. The `animation` property plays them: name, duration, then if you like a timing, a delay and a count such as `infinite`. An animation starts by itself, without a hover.",
                    de: "`@keyframes` benennt die Stationen einer Bewegung: `from` und `to` oder Prozente. Die Eigenschaft `animation` spielt sie ab: Name, Dauer, dann nach Wunsch Zeitverlauf, Verzögerung und eine Anzahl wie `infinite`. Eine Animation startet von selbst, ohne Hover.",
                },
            },
            {
                kind: "code",
                lang: "css",
                code: "@keyframes blink {\n  50% { opacity: 0.2; }\n}\n.live {\n  animation: blink 1s ease-in-out infinite;\n}",
            },
            {
                kind: "p",
                text: {
                    en: "A station you leave out is the element's normal style. Animate `transform`, `translate`, `rotate`, `scale` and `opacity`: the browser can move those without laying out the page again.",
                    de: "Eine Station, die du weglässt, ist der normale Stil des Elements. Animiere `transform`, `translate`, `rotate`, `scale` und `opacity`: Die kann der Browser bewegen, ohne die Seite neu zu berechnen.",
                },
            },
            {
                kind: "tip",
                text: {
                    en: "Motion makes some people dizzy. Put big movements inside `@media (prefers-reduced-motion: no-preference) { … }`, so people who ask for less motion get none.",
                    de: "Bewegung macht manchen schwindlig. Setz große Bewegungen in `@media (prefers-reduced-motion: no-preference) { … }`, dann bekommt keine, wer weniger Bewegung wünscht.",
                },
            },
        ],
        starter: {
            html: `<div class="spinner"></div>
<div class="toast">Changes saved</div>
<div>
  <span class="dot"></span><span class="dot"></span><span class="dot"></span>
</div>`,
            css: `body {
  margin: 0;
  padding: 24px;
}
.spinner {
  width: 36px;
  height: 36px;
  border: 5px solid #e0e7ff;
  border-top-color: #4338ca;
  border-radius: 50%;
}
.toast {
  width: 160px;
  margin: 24px 0;
  padding: 10px 16px;
  border-radius: 8px;
  background: #065f46;
  color: #fff;
}
.dot {
  display: inline-block;
  width: 12px;
  height: 12px;
  margin-right: 8px;
  border-radius: 50%;
  background: #db2777;
}
`,
        },
        tasks: [
            {
                id: "spin",
                prompt: {
                    en: "`.spinner` turns clockwise forever: keyframes `spin` ending at `rotate(360deg)`, `1s`, `linear`, `infinite`.",
                    de: "`.spinner` dreht sich endlos im Uhrzeigersinn: Keyframes `spin` bis `rotate(360deg)`, `1s`, `linear`, `infinite`.",
                },
                checks: [
                    { kind: "style", sel: ".spinner", prop: "animation-name", is: "spin" },
                    { kind: "style", sel: ".spinner", prop: "animation-duration", is: "1s" },
                    { kind: "style", sel: ".spinner", prop: "animation-timing-function", is: "linear" },
                    { kind: "style", sel: ".spinner", prop: "animation-iteration-count", is: "infinite" },
                    {
                        kind: "animated",
                        sel: ".spinner",
                        progress: 0.25,
                        values: { transform: "rotate(90deg)", rotate: "90deg" },
                    },
                ],
            },
            {
                id: "toast",
                prompt: {
                    en: "`.toast` slides in once: keyframes `slide-in` starting at `opacity: 0` and `translateY(20px)`, `400ms` long.",
                    de: "`.toast` gleitet einmal herein: Keyframes `slide-in`, die bei `opacity: 0` und `translateY(20px)` beginnen, `400ms` lang.",
                },
                checks: [
                    { kind: "style", sel: ".toast", prop: "animation-name", is: "slide-in" },
                    { kind: "style", sel: ".toast", prop: "animation-duration", is: "0.4s" },
                    { kind: "style", sel: ".toast", prop: "animation-iteration-count", is: "1" },
                    { kind: "animated", sel: ".toast", progress: 0, values: { opacity: "0" } },
                    {
                        kind: "animated",
                        sel: ".toast",
                        progress: 0,
                        values: { transform: "translateY(20px)", translate: "0px 20px" },
                    },
                    { kind: "animated", sel: ".toast", progress: 1, values: { opacity: "1" } },
                ],
            },
            {
                id: "pulse",
                prompt: {
                    en: "The `.dot`s pulse in turn: keyframes `pulse` with `scale: 1.4` at `50%`, `1s`, `infinite`. The second starts `0.2s` later, the third `0.4s`.",
                    de: "Die `.dot`s pulsieren nacheinander: Keyframes `pulse` mit `scale: 1.4` bei `50%`, `1s`, `infinite`. Der zweite startet `0.2s` später, der dritte `0.4s`.",
                },
                checks: [
                    { kind: "style", sel: ".dot", prop: "animation-name", is: "pulse" },
                    { kind: "style", sel: ".dot", prop: "animation-duration", is: "1s" },
                    { kind: "style", sel: ".dot", prop: "animation-iteration-count", is: "infinite" },
                    { kind: "animated", sel: ".dot", progress: 0.5, values: { scale: "1.4", transform: "scale(1.4)" } },
                    { kind: "style", sel: ".dot", nth: 1, prop: "animation-delay", is: "0.2s" },
                    { kind: "style", sel: ".dot", nth: 2, prop: "animation-delay", is: "0.4s" },
                ],
            },
        ],
        hints: [
            {
                en: "Each movement is two things: an `@keyframes` rule with a name, and `animation` on the element with that name.",
                de: "Jede Bewegung besteht aus zwei Dingen: einer `@keyframes`-Regel mit Namen und `animation` am Element mit diesem Namen.",
            },
            {
                en: "`.dot:nth-child(2) { animation-delay: 0.2s; }` delays one dot. Write it after the `animation` shorthand.",
                de: "`.dot:nth-child(2) { animation-delay: 0.2s; }` verzögert einen Punkt. Schreib es nach die Kurzschreibweise `animation`.",
            },
            {
                en: "`@keyframes spin { to { transform: rotate(360deg); } }` with `.spinner { animation: spin 1s linear infinite; }`",
                de: "`@keyframes spin { to { transform: rotate(360deg); } }` mit `.spinner { animation: spin 1s linear infinite; }`",
            },
        ],
        solution: {
            css: `body {
  margin: 0;
  padding: 24px;
}
.spinner {
  width: 36px;
  height: 36px;
  border: 5px solid #e0e7ff;
  border-top-color: #4338ca;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}
.toast {
  width: 160px;
  margin: 24px 0;
  padding: 10px 16px;
  border-radius: 8px;
  background: #065f46;
  color: #fff;
  animation: slide-in 400ms ease-out;
}
.dot {
  display: inline-block;
  width: 12px;
  height: 12px;
  margin-right: 8px;
  border-radius: 50%;
  background: #db2777;
  animation: pulse 1s infinite;
}
.dot:nth-child(2) {
  animation-delay: 0.2s;
}
.dot:nth-child(3) {
  animation-delay: 0.4s;
}
@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
@keyframes slide-in {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
}
@keyframes pulse {
  50% {
    scale: 1.4;
  }
}
`,
        },
        wrong: [
            {
                css: `body {
  margin: 0;
  padding: 24px;
}
.spinner {
  width: 36px;
  height: 36px;
  border: 5px solid #e0e7ff;
  border-top-color: #4338ca;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}
.toast {
  width: 160px;
  margin: 24px 0;
  padding: 10px 16px;
  border-radius: 8px;
  background: #065f46;
  color: #fff;
  animation: slide-in 400ms ease-out;
}
.dot {
  display: inline-block;
  width: 12px;
  height: 12px;
  margin-right: 8px;
  border-radius: 50%;
  background: #db2777;
  animation: pulse 1s infinite;
}
.dot:nth-child(2) {
  animation-delay: 0.2s;
}
.dot:nth-child(3) {
  animation-delay: 0.4s;
}
`,
                why: "the animations have no keyframes to play",
            },
            {
                css: `body {
  margin: 0;
  padding: 24px;
}
.spinner {
  width: 36px;
  height: 36px;
  border: 5px solid #e0e7ff;
  border-top-color: #4338ca;
  border-radius: 50%;
  animation: spin 1s;
}
.toast {
  width: 160px;
  margin: 24px 0;
  padding: 10px 16px;
  border-radius: 8px;
  background: #065f46;
  color: #fff;
  animation: slide-in 400ms ease-out;
}
.dot {
  display: inline-block;
  width: 12px;
  height: 12px;
  margin-right: 8px;
  border-radius: 50%;
  background: #db2777;
  animation: pulse 1s infinite;
}
.dot:nth-child(2) {
  animation-delay: 0.2s;
}
.dot:nth-child(3) {
  animation-delay: 0.4s;
}
@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
@keyframes slide-in {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
}
@keyframes pulse {
  50% {
    scale: 1.4;
  }
}
`,
                why: "without linear and infinite the spinner stops and stutters",
            },
            {
                css: `body {
  margin: 0;
  padding: 24px;
}
.spinner {
  width: 36px;
  height: 36px;
  border: 5px solid #e0e7ff;
  border-top-color: #4338ca;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}
.toast {
  width: 160px;
  margin: 24px 0;
  padding: 10px 16px;
  border-radius: 8px;
  background: #065f46;
  color: #fff;
  animation: slide-in 400ms ease-out;
}
.dot {
  display: inline-block;
  width: 12px;
  height: 12px;
  margin-right: 8px;
  border-radius: 50%;
  background: #db2777;
  animation: pulse 1s infinite;
}
@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
@keyframes slide-in {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
}
@keyframes pulse {
  50% {
    scale: 1.4;
  }
}
`,
                why: "all three dots pulse at once",
            },
        ],
    },
];

/** Bigger builds for the final exam only (ids start with `exam-`; nothing is saved for them). */
export const CSS_BASICS_CAPSTONES: readonly LevelContent[] = [
    // ── Capstone 1: a profile card ────────────────────────────────────────────────────────────────
    {
        id: "exam-css-basics-1",
        title: { en: "Build a profile card", de: "Baue eine Profilkarte" },
        goal: {
            en: "Turn bare markup into a finished profile card with the whole toolbox of the course.",
            de: "Aus nacktem Markup eine fertige Profilkarte machen, mit dem ganzen Werkzeugkasten des Kurses.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "The markup is done, the styling is yours. Work through the tasks from the outside in: the card shell, the avatar, the corner badge, the text and finally the button.",
                    de: "Das Markup steht, das Styling ist deins. Arbeite die Aufgaben von außen nach innen ab: Kartenrahmen, Avatar, Eck-Badge, Text und zuletzt der Button.",
                },
            },
            {
                kind: "tip",
                text: {
                    en: "Think in boxes: padding inside, margin outside, `box-sizing` for the real width, `position` for the badge.",
                    de: "Denk in Boxen: Padding innen, Margin außen, `box-sizing` für die echte Breite, `position` für das Badge.",
                },
            },
        ],
        starter: {
            html: `<article class="profile">
  <span class="badge">PRO</span>
  <div class="avatar"></div>
  <h2 class="name">Mika Stone</h2>
  <p class="role">Frontend developer</p>
  <a class="follow" href="#follow">Follow</a>
</article>`,
            css: `body {
  margin: 0;
  padding: 32px 0;
  background: #eef2ff;
}
.profile {
  background: #fff;
}
`,
        },
        tasks: [
            {
                id: "shell",
                prompt: {
                    en: "The card shell: `.profile` is exactly `320px` wide **including** its padding and border, has `24px` padding, a `1px` border, `16px` rounded corners, a soft shadow (`0 8px 24px` in a translucent black) and sits in the horizontal centre of the page.",
                    de: "Der Kartenrahmen: `.profile` ist genau `320px` breit **inklusive** Padding und Rand, hat `24px` Padding, `1px` Rand, `16px` Rundung, einen weichen Schatten (`0 8px 24px` in durchsichtigem Schwarz) und steht horizontal mittig auf der Seite.",
                },
                checks: [
                    { kind: "box", sel: ".profile", w: 320 },
                    { kind: "num", sel: ".profile", prop: "padding-left", value: 24 },
                    { kind: "num", sel: ".profile", prop: "border-top-width", value: 1 },
                    { kind: "num", sel: ".profile", prop: "border-top-left-radius", value: 16 },
                    {
                        kind: "style",
                        sel: ".profile",
                        prop: "box-shadow",
                        match: "^rgba\\(0, 0, 0, 0?\\.\\d+\\) 0px 8px 24px(?![^,]*inset)",
                        want: "0 8px 24px rgb(0 0 0 / 0.15)",
                    },
                    { kind: "rel", a: ".profile", b: "body", rel: "centered-x" },
                ],
            },
            {
                id: "avatar",
                prompt: {
                    en: "The avatar: `.avatar` is a `96px` × `96px` circle with a `linear-gradient` background, centred in the card, with a `16px` bottom margin.",
                    de: "Der Avatar: `.avatar` ist ein Kreis von `96px` × `96px` mit einem `linear-gradient` als Hintergrund, mittig in der Karte und mit `16px` Außenabstand (margin) unten.",
                },
                checks: [
                    { kind: "box", sel: ".avatar", w: 96, h: 96 },
                    {
                        kind: "style",
                        sel: ".avatar",
                        prop: "border-top-left-radius",
                        match: "^((?:[5-9]\\d|100)(?:\\.\\d+)?%|(?:[4-9]\\d|\\d{3,})(?:\\.\\d+)?px|\\d(?:\\.\\d+)?e\\+\\d+px)$",
                        want: "50%",
                    },
                    {
                        kind: "style",
                        sel: ".avatar",
                        prop: "background-image",
                        match: "^linear-gradient",
                        want: "linear-gradient(…)",
                    },
                    { kind: "rel", a: ".avatar", b: ".profile", rel: "centered-x" },
                    { kind: "num", sel: ".avatar", prop: "margin-bottom", value: 16 },
                ],
            },
            {
                id: "badge",
                prompt: {
                    en: "The badge: `.badge` is amber (`#f59e0b`) with white text and pinned `16px` from the top and `16px` from the right of the card.",
                    de: "Das Badge: `.badge` ist bernsteinfarben (`#f59e0b`) mit weißem Text und sitzt `16px` vom oberen und `16px` vom rechten Rand der Karte.",
                },
                checks: [
                    { kind: "style", sel: ".profile", prop: "position", is: "relative" },
                    { kind: "style", sel: ".badge", prop: "position", is: "absolute" },
                    { kind: "style", sel: ".badge", prop: "background-color", is: "#f59e0b" },
                    { kind: "style", sel: ".badge", prop: "color", is: "#ffffff" },
                    { kind: "num", sel: ".badge", prop: "top", value: 16 },
                    { kind: "num", sel: ".badge", prop: "right", value: 16 },
                ],
            },
            {
                id: "text",
                prompt: {
                    en: "The text: everything in the card is centred. `.name` is `24px` and bold (`700`), `.role` is grey (`#6b7280`).",
                    de: "Der Text: Alles in der Karte ist zentriert. `.name` ist `24px` groß und fett (`700`), `.role` ist grau (`#6b7280`).",
                },
                checks: [
                    { kind: "style", sel: ".name", prop: "text-align", is: "center" },
                    { kind: "style", sel: ".role", prop: "text-align", is: "center" },
                    { kind: "num", sel: ".name", prop: "font-size", value: 24 },
                    { kind: "style", sel: ".name", prop: "font-weight", is: "700" },
                    { kind: "style", sel: ".role", prop: "color", is: "#6b7280" },
                ],
            },
            {
                id: "button",
                prompt: {
                    en: "The button: `.follow` is an `inline-block` pill: `10px` / `24px` padding, `#6366f1` background, white text, no underline, `999px` radius. On hover the background turns `#4f46e5`.",
                    de: "Der Button: `.follow` ist eine `inline-block`-Pille: `10px` / `24px` Padding, Hintergrund `#6366f1`, weißer Text, ohne Unterstreichung, `999px` Radius. Beim Hovern wird der Hintergrund zu `#4f46e5`.",
                },
                checks: [
                    { kind: "num", sel: ".follow", prop: "padding-top", value: 10 },
                    { kind: "num", sel: ".follow", prop: "padding-left", value: 24 },
                    { kind: "style", sel: ".follow", prop: "background-color", is: "#6366f1" },
                    { kind: "style", sel: ".follow", prop: "color", is: "#ffffff" },
                    { kind: "style", sel: ".follow", prop: "text-decoration-line", is: "none" },
                    { kind: "state", state: "hover", sel: ".follow", prop: "background-color", is: "#4f46e5" },
                ],
            },
        ],
        hints: [
            {
                en: "Start with the shell. `box-sizing: border-box` makes `width: 320px` the real width, and `margin: 0 auto` centres a block of fixed width.",
                de: "Beginne mit dem Rahmen. `box-sizing: border-box` macht `width: 320px` zur echten Breite, und `margin: 0 auto` zentriert einen Block fester Breite.",
            },
            {
                en: "The badge needs a positioned parent: `.profile { position: relative; }`. `text-align: center` on `.profile` is inherited by the text inside.",
                de: "Das Badge braucht ein positioniertes Elternelement: `.profile { position: relative; }`. `text-align: center` an `.profile` wird vom Text darin geerbt.",
            },
            {
                en: "The avatar is a block, so it centres with `margin: 0 auto 16px`. The button is `display: inline-block` so that `text-align` centres it.",
                de: "Der Avatar ist ein Block und zentriert sich mit `margin: 0 auto 16px`. Der Button ist `display: inline-block`, damit `text-align` ihn zentriert.",
            },
        ],
        solution: {
            css: `body {
  margin: 0;
  padding: 32px 0;
  background: #eef2ff;
}
.profile {
  position: relative;
  box-sizing: border-box;
  width: 320px;
  margin: 0 auto;
  padding: 24px;
  background: #fff;
  border: 1px solid #e0e7ff;
  border-radius: 16px;
  box-shadow: 0 8px 24px rgb(0 0 0 / 0.12);
  text-align: center;
}
.avatar {
  width: 96px;
  height: 96px;
  margin: 0 auto 16px;
  border-radius: 50%;
  background-image: linear-gradient(135deg, #6366f1, #ec4899);
}
.badge {
  position: absolute;
  top: 16px;
  right: 16px;
  padding: 2px 8px;
  background: #f59e0b;
  color: #fff;
  font-size: 12px;
  border-radius: 999px;
}
.name {
  margin: 0;
  font-size: 24px;
  font-weight: 700;
}
.role {
  margin: 4px 0 20px;
  color: #6b7280;
}
.follow {
  display: inline-block;
  padding: 10px 24px;
  background: #6366f1;
  color: #fff;
  border-radius: 999px;
  text-decoration: none;
}
.follow:hover {
  background: #4f46e5;
}
`,
        },
        wrong: [
            {
                css: `body { margin: 0; padding: 32px 0; background: #eef2ff; }
.profile { box-sizing: border-box; width: 320px; margin: 0 auto; padding: 24px; background: #fff; border: 1px solid #e0e7ff; border-radius: 16px; box-shadow: 0 8px 24px rgb(0 0 0 / 0.12); text-align: center; }
.avatar { width: 96px; height: 96px; margin: 0 auto 16px; border-radius: 50%; background-image: linear-gradient(135deg, #6366f1, #ec4899); }
.badge { position: absolute; top: 16px; right: 16px; padding: 2px 8px; background: #f59e0b; color: #fff; font-size: 12px; border-radius: 999px; }
.name { margin: 0; font-size: 24px; font-weight: 700; }
.role { margin: 4px 0 20px; color: #6b7280; }
.follow { display: inline-block; padding: 10px 24px; background: #6366f1; color: #fff; border-radius: 999px; text-decoration: none; }
.follow:hover { background: #4f46e5; }
`,
                why: "no position: relative on the card, so the badge is placed against the page",
            },
            {
                css: `body { margin: 0; padding: 32px 0; background: #eef2ff; }
.profile { position: relative; width: 320px; margin: 0 auto; padding: 24px; background: #fff; border: 1px solid #e0e7ff; border-radius: 16px; box-shadow: 0 8px 24px rgb(0 0 0 / 0.12); text-align: center; }
.avatar { width: 96px; height: 96px; margin: 0 auto 16px; border-radius: 50%; background-image: linear-gradient(135deg, #6366f1, #ec4899); }
.badge { position: absolute; top: 16px; right: 16px; padding: 2px 8px; background: #f59e0b; color: #fff; font-size: 12px; border-radius: 999px; }
.name { margin: 0; font-size: 24px; font-weight: 700; }
.role { margin: 4px 0 20px; color: #6b7280; }
.follow { display: inline-block; padding: 10px 24px; background: #6366f1; color: #fff; border-radius: 999px; text-decoration: none; }
.follow:hover { background: #4f46e5; }
`,
                why: "content-box: the card is 370px wide on screen, not 320px",
            },
            {
                css: `body { margin: 0; padding: 32px 0; background: #eef2ff; }
.profile { position: relative; box-sizing: border-box; width: 320px; margin: 0 auto; padding: 24px; background: #fff; border: 1px solid #e0e7ff; border-radius: 16px; box-shadow: 0 8px 24px rgb(0 0 0 / 0.12); text-align: center; }
.avatar { width: 96px; height: 96px; margin: 0 auto 16px; border-radius: 50%; background-image: linear-gradient(135deg, #6366f1, #ec4899); }
.badge { position: absolute; top: 16px; right: 16px; padding: 2px 8px; background: #f59e0b; color: #fff; font-size: 12px; border-radius: 999px; }
.name { margin: 0; font-size: 24px; font-weight: 700; }
.role { margin: 4px 0 20px; color: #6b7280; }
.follow { display: inline-block; padding: 10px 24px; background: #6366f1; color: #fff; border-radius: 999px; text-decoration: none; }
.follow { background: #4f46e5; }
`,
                why: "the hover colour replaced the normal one instead of living in :hover",
            },
        ],
    },

    // ── Capstone 2: pricing plans ─────────────────────────────────────────────────────────────────
    {
        id: "exam-css-basics-2",
        title: { en: "Build a pricing table", de: "Baue eine Preistabelle" },
        goal: {
            en: "Lay out two plan cards in a row and style the featured one with selectors, the cascade and states.",
            de: "Zwei Tarifkarten in eine Reihe setzen und die hervorgehobene mit Selektoren, Kaskade und Zuständen gestalten.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "Two plans, one of them `.featured`. The stylesheet already has a rule `.plans .plan` for the base look: remember that it is more specific than a plain class.",
                    de: "Zwei Tarife, einer davon `.featured`. Das Stylesheet hat schon eine Regel `.plans .plan` für das Grundaussehen: Denk daran, dass sie spezifischer ist als eine einfache Klasse.",
                },
            },
            {
                kind: "tip",
                text: {
                    en: "Inline-blocks sit in a row but align on the text baseline by default. `vertical-align: top` lines them up at the top.",
                    de: "Inline-Blöcke stehen in einer Reihe, richten sich aber standardmäßig an der Text-Grundlinie aus. `vertical-align: top` richtet sie oben aus.",
                },
            },
        ],
        starter: {
            html: `<section class="plans">
  <div class="plan">
    <h3 class="plan-name">Free</h3>
    <p class="price"><span class="amount">0</span> / month</p>
    <ul class="features">
      <li>1 project</li>
      <li>Community help</li>
      <li>Basic stats</li>
    </ul>
    <a class="cta" href="#free">Choose Free</a>
  </div>
  <div class="plan featured">
    <h3 class="plan-name">Pro</h3>
    <p class="price"><span class="amount">12</span> / month</p>
    <ul class="features">
      <li>Unlimited projects</li>
      <li>Priority help</li>
      <li>Advanced stats</li>
    </ul>
    <a class="cta" href="#pro">Choose Pro</a>
  </div>
</section>`,
            css: `body {
  margin: 0;
  padding: 24px;
  background: #f1f5f9;
}
.plans .plan {
  background: #fff;
  border: 1px solid #e5e7eb;
}
`,
        },
        tasks: [
            {
                id: "row",
                prompt: {
                    en: "Put the two `.plan` cards side by side, top-aligned: each is exactly `240px` wide **including** its `20px` padding and the border.",
                    de: "Setze die beiden `.plan`-Karten nebeneinander, oben bündig: Jede ist genau `240px` breit, `20px` Padding und Rand **eingerechnet**.",
                },
                checks: [
                    { kind: "box", sel: ".plan", w: 240 },
                    { kind: "box", sel: ".plan", w: 240, nth: 1 },
                    { kind: "num", sel: ".plan", prop: "padding-left", value: 20 },
                    { kind: "rel", a: ".plan", b: ".plan", rel: "right-of", nth: 1 },
                    { kind: "rel", a: ".plan", b: ".plan", rel: "same-row", nth: 1 },
                ],
            },
            {
                id: "features",
                prompt: {
                    en: "Style the feature lists: no bullets, no list padding, each `li` has `8px` padding top and bottom and a `1px` bottom border `#e5e7eb`, except the last one.",
                    de: "Gestalte die Feature-Listen: keine Aufzählungspunkte, kein Listen-Padding, jeder `li` hat `8px` Padding oben und unten und einen `1px` Rand unten in `#e5e7eb`, nur der letzte nicht.",
                },
                checks: [
                    { kind: "style", sel: ".features", prop: "list-style-type", is: "none" },
                    { kind: "num", sel: ".features", prop: "padding-left", value: 0 },
                    { kind: "num", sel: ".features li", prop: "padding-top", value: 8 },
                    { kind: "num", sel: ".features li", prop: "border-bottom-width", value: 1, nth: 0 },
                    { kind: "num", sel: ".features li", prop: "border-bottom-width", value: 0, nth: 2 },
                    { kind: "style", sel: ".features li", prop: "border-bottom-color", is: "#e5e7eb", nth: 0 },
                ],
            },
            {
                id: "featured",
                prompt: {
                    en: "Highlight `.featured`: a `2px` solid border in `#6366f1` and a box-shadow. The free plan keeps its `1px` grey border and has no shadow.",
                    de: "Hebe `.featured` hervor: ein `2px` breiter durchgezogener Rand in `#6366f1` und ein box-shadow. Der Free-Tarif behält seinen `1px` grauen Rand und hat keinen Schatten.",
                },
                checks: [
                    { kind: "num", sel: ".featured", prop: "border-top-width", value: 2 },
                    { kind: "style", sel: ".featured", prop: "border-top-color", is: "#6366f1" },
                    { kind: "style", sel: ".featured", prop: "box-shadow", not: "none" },
                    { kind: "num", sel: ".plan", prop: "border-top-width", value: 1, nth: 0 },
                    { kind: "style", sel: ".plan", prop: "box-shadow", is: "none", nth: 0 },
                ],
            },
            {
                id: "cta",
                prompt: {
                    en: "Style the prices and buttons: `.amount` is `2.5rem` bold. `.cta` is a block with centred, undecorated text, `#e0e7ff` background and `#c7d2fe` on hover.",
                    de: "Gestalte Preise und Buttons: `.amount` ist `2.5rem` groß und fett. `.cta` ist ein Block mit zentriertem Text ohne Dekoration, Hintergrund `#e0e7ff` und beim Hovern `#c7d2fe`.",
                },
                checks: [
                    { kind: "num", sel: ".amount", prop: "font-size", value: 40 },
                    { kind: "style", sel: ".amount", prop: "font-weight", is: "700" },
                    { kind: "style", sel: ".cta", prop: "display", is: "block" },
                    { kind: "style", sel: ".cta", prop: "text-align", is: "center" },
                    { kind: "style", sel: ".cta", prop: "text-decoration-line", is: "none" },
                    { kind: "style", sel: ".cta", prop: "background-color", is: "#e0e7ff", nth: 0 },
                    { kind: "state", state: "hover", sel: ".cta", prop: "background-color", is: "#c7d2fe", nth: 0 },
                ],
            },
            {
                id: "featured-cta",
                prompt: {
                    en: "And finally: the `.cta` inside `.featured` is `#6366f1` with white text, while the free plan's button keeps its light colours.",
                    de: "Und zum Schluss: Der `.cta` in `.featured` ist `#6366f1` mit weißem Text, während der Button des Free-Tarifs seine hellen Farben behält.",
                },
                checks: [
                    { kind: "style", sel: ".featured .cta", prop: "background-color", is: "#6366f1" },
                    { kind: "style", sel: ".featured .cta", prop: "color", is: "#ffffff" },
                    { kind: "style", sel: ".plan .cta", prop: "background-color", is: "#e0e7ff", nth: 0 },
                ],
            },
        ],
        hints: [
            {
                en: "Cards in a row: `display: inline-block` plus `vertical-align: top`, and `box-sizing: border-box` so that `width: 240px` is the real width.",
                de: "Karten in einer Reihe: `display: inline-block` plus `vertical-align: top` und `box-sizing: border-box`, damit `width: 240px` die echte Breite ist.",
            },
            {
                en: "`.featured { border: … }` loses against `.plans .plan { border: … }` because it is less specific. Make your selector at least as strong and write it after it: `.plan.featured`.",
                de: "`.featured { border: … }` verliert gegen `.plans .plan { border: … }`, weil es weniger spezifisch ist. Mach deinen Selektor mindestens so stark und schreibe ihn danach: `.plan.featured`.",
            },
            {
                en: "`.features li:last-child { border-bottom: 0; }` removes the last line. `.featured .cta` wins over `.cta` by being more specific.",
                de: "`.features li:last-child { border-bottom: 0; }` entfernt die letzte Linie. `.featured .cta` gewinnt gegen `.cta`, weil es spezifischer ist.",
            },
        ],
        solution: {
            css: `body {
  margin: 0;
  padding: 24px;
  background: #f1f5f9;
}
.plans .plan {
  display: inline-block;
  vertical-align: top;
  box-sizing: border-box;
  width: 240px;
  margin: 0 8px;
  padding: 20px;
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
}
.plan-name {
  margin: 0 0 8px;
  font-size: 18px;
}
.price {
  margin: 0 0 16px;
  color: #6b7280;
}
.amount {
  font-size: 2.5rem;
  font-weight: 700;
  color: #111827;
}
.features {
  margin: 0 0 20px;
  padding: 0;
  list-style: none;
}
.features li {
  padding: 8px 0;
  border-bottom: 1px solid #e5e7eb;
}
.features li:last-child {
  border-bottom: 0;
}
.plan.featured {
  border: 2px solid #6366f1;
  box-shadow: 0 8px 24px rgb(99 102 241 / 0.25);
}
.cta {
  display: block;
  padding: 10px 0;
  background: #e0e7ff;
  color: #3730a3;
  border-radius: 8px;
  text-align: center;
  text-decoration: none;
}
.cta:hover {
  background: #c7d2fe;
}
.featured .cta {
  background: #6366f1;
  color: #fff;
}
`,
        },
        wrong: [
            {
                css: `body { margin: 0; padding: 24px; background: #f1f5f9; }
.plans .plan { display: inline-block; vertical-align: top; box-sizing: border-box; width: 240px; margin: 0 8px; padding: 20px; background: #fff; border: 1px solid #e5e7eb; border-radius: 12px; }
.amount { font-size: 2.5rem; font-weight: 700; }
.features { margin: 0 0 20px; padding: 0; list-style: none; }
.features li { padding: 8px 0; border-bottom: 1px solid #e5e7eb; }
.features li:last-child { border-bottom: 0; }
.featured { border: 2px solid #6366f1; box-shadow: 0 8px 24px rgb(99 102 241 / 0.25); }
.cta { display: block; padding: 10px 0; background: #e0e7ff; color: #3730a3; border-radius: 8px; text-align: center; text-decoration: none; }
.cta:hover { background: #c7d2fe; }
.featured .cta { background: #6366f1; color: #fff; }
`,
                why: "`.featured` is less specific than `.plans .plan`: its border loses",
            },
            {
                css: `body { margin: 0; padding: 24px; background: #f1f5f9; }
.plans .plan { box-sizing: border-box; width: 240px; margin: 0 8px; padding: 20px; background: #fff; border: 1px solid #e5e7eb; border-radius: 12px; }
.amount { font-size: 2.5rem; font-weight: 700; }
.features { margin: 0 0 20px; padding: 0; list-style: none; }
.features li { padding: 8px 0; border-bottom: 1px solid #e5e7eb; }
.features li:last-child { border-bottom: 0; }
.plan.featured { border: 2px solid #6366f1; box-shadow: 0 8px 24px rgb(99 102 241 / 0.25); }
.cta { display: block; padding: 10px 0; background: #e0e7ff; color: #3730a3; border-radius: 8px; text-align: center; text-decoration: none; }
.cta:hover { background: #c7d2fe; }
.featured .cta { background: #6366f1; color: #fff; }
`,
                why: "the cards are blocks, so they stack instead of sitting in a row",
            },
            {
                css: `body { margin: 0; padding: 24px; background: #f1f5f9; }
.plans .plan { display: inline-block; vertical-align: top; box-sizing: border-box; width: 240px; margin: 0 8px; padding: 20px; background: #fff; border: 1px solid #e5e7eb; border-radius: 12px; }
.amount { font-size: 2.5rem; font-weight: 700; }
.features { margin: 0 0 20px; padding: 0; list-style: none; }
.features li { padding: 8px 0; border-bottom: 1px solid #e5e7eb; }
.plan.featured { border: 2px solid #6366f1; box-shadow: 0 8px 24px rgb(99 102 241 / 0.25); }
.cta { display: block; padding: 10px 0; background: #e0e7ff; color: #3730a3; border-radius: 8px; text-align: center; text-decoration: none; }
.cta:hover { background: #c7d2fe; }
.cta { background: #6366f1; color: #fff; }
`,
                why: "a last line under every item, and a later .cta rule that paints every button the same colour",
            },
            {
                css: `body { margin: 0; padding: 24px; background: #f1f5f9; }
.plans .plan { display: inline-block; vertical-align: top; box-sizing: border-box; width: 240px; margin: 0 8px; padding: 20px; background: #fff; border: 1px solid #e5e7eb; border-radius: 12px; }
.plan-name { margin: 0 0 8px; font-size: 18px; }
.price { margin: 0 0 16px; color: #6b7280; }
.amount { font-size: 2.5rem; font-weight: 700; color: #111827; }
.features { margin: 0 0 20px; padding: 0; list-style: none; }
.features li { padding: 8px 0; border-bottom: 1px solid #e5e7eb; }
.features li:last-child { border-bottom: 0; }
.plan.featured { border: 2px solid #6366f1; box-shadow: 0 8px 24px rgb(99 102 241 / 0.25); }
.cta { display: block; padding: 10px 0; background: #e0e7ff; color: #3730a3; border-radius: 8px; text-align: center; }
.cta:hover { background: #c7d2fe; }
.featured .cta { background: #6366f1; color: #fff; }
`,
                why: "the links keep their underline",
            },
            {
                css: `body { margin: 0; padding: 24px; background: #f1f5f9; }
.plans .plan { display: inline-block; vertical-align: top; box-sizing: border-box; width: 240px; margin: 0 8px; padding: 20px; background: #fff; border: 1px solid #e5e7eb; border-radius: 12px; }
.plan-name { margin: 0 0 8px; font-size: 18px; }
.price { margin: 0 0 16px; color: #6b7280; }
.amount { font-size: 2.5rem; font-weight: 700; color: #111827; }
.features { margin: 0 0 20px; padding: 0; list-style: none; }
.features li { padding: 8px 0; border-bottom: 1px solid; }
.features li:last-child { border-bottom: 0; }
.plan.featured { border: 2px solid #6366f1; box-shadow: 0 8px 24px rgb(99 102 241 / 0.25); }
.cta { display: block; padding: 10px 0; background: #e0e7ff; color: #3730a3; border-radius: 8px; text-align: center; text-decoration: none; }
.cta:hover { background: #c7d2fe; }
.featured .cta { background: #6366f1; color: #fff; }
`,
                why: "the lines take the text colour instead of `#e5e7eb`",
            },
        ],
    },
];
