import type { LevelContent } from "./types";

/** Course 4: Tailwind CSS v4, utility classes. */

// Theme colours of the default palette (Tailwind v4.3), for colour checks.
const C = {
    white: "#fff",
    slate200: "oklch(92.9% 0.013 255.508)",
    slate300: "oklch(86.9% 0.022 252.894)",
    slate500: "oklch(55.4% 0.046 257.417)",
    slate900: "oklch(20.8% 0.042 265.755)",
    sky100: "oklch(95.1% 0.026 236.824)",
    sky500: "oklch(68.5% 0.169 237.323)",
    sky900: "oklch(39.1% 0.09 240.876)",
    pink500: "oklch(65.6% 0.241 354.308)",
    pink600: "oklch(59.2% 0.249 0.584)",
    indigo500: "oklch(58.5% 0.233 277.117)",
    indigo600: "oklch(51.1% 0.262 276.966)",
    indigo700: "oklch(45.7% 0.24 277.023)",
    emerald500: "oklch(69.6% 0.17 162.48)",
} as const;

export const TAILWIND: readonly LevelContent[] = [
    // ── 1 ── spacing ──────────────────────────────────────────────────────────────────────────────
    {
        id: "tw-padding",
        title: { en: "The spacing scale: p-, m-, gap-", de: "Die Spacing-Skala: p-, m-, gap-" },
        goal: {
            en: "Space boxes with padding, margin and gap utilities from Tailwind's spacing scale.",
            de: "Boxen mit Padding-, Margin- und Gap-Utilities aus Tailwinds Spacing-Skala verteilen.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "Tailwind has one small class per job, combined in the `class` attribute. Spacing utilities take a number from the **spacing scale**: in v4 every step is `0.25rem` (4px), so `p-6` is `6 × 4px = 24px` of padding and `m-2` is 8px of margin. The number is a multiplier, not pixels.",
                    de: "Tailwind hat pro Aufgabe eine kleine Klasse, kombiniert im `class`-Attribut. Spacing-Utilities nehmen eine Zahl aus der **Spacing-Skala**: In v4 ist jeder Schritt `0.25rem` (4px), also ist `p-6` gleich `6 × 4px = 24px` Padding und `m-2` 8px Margin. Die Zahl ist ein Faktor, keine Pixel.",
                },
            },
            {
                kind: "code",
                lang: "html",
                code: '<div class="p-6 mt-8">…</div>\n<div class="px-4 py-2">…</div>\n<div class="flex gap-3">…</div>',
            },
            {
                kind: "tip",
                text: {
                    en: "Sides work like in CSS: `px-` left and right, `py-` top and bottom, `pt-`, `pr-`, `pb-`, `pl-` for one side. `mx-auto` centres a block, `-mt-2` pulls it up. `gap-` spaces the children of a flex or grid container.",
                    de: "Seiten funktionieren wie in CSS: `px-` links und rechts, `py-` oben und unten, `pt-`, `pr-`, `pb-`, `pl-` für eine Seite. `mx-auto` zentriert einen Block, `-mt-2` zieht ihn hoch. `gap-` verteilt die Kinder eines Flex- oder Grid-Containers.",
                },
            },
        ],
        starter: {
            html: '<div class="card rounded-xl bg-pink-100 text-pink-900">Hello Tailwind</div>\n<p class="note text-sm text-slate-600">A note below the card.</p>\n<div class="chips mt-6 flex">\n  <span class="chip h-8 w-16 rounded-full bg-pink-300"></span>\n  <span class="chip h-8 w-16 rounded-full bg-pink-400"></span>\n  <span class="chip h-8 w-16 rounded-full bg-pink-500"></span>\n</div>',
            css: "",
        },
        tasks: [
            {
                id: "pad",
                prompt: {
                    en: "Give `.card` `24px` of padding on every side.",
                    de: "Gib `.card` auf jeder Seite `24px` Padding.",
                },
                checks: [
                    { kind: "num", sel: ".card", prop: "padding-top", value: 24 },
                    { kind: "num", sel: ".card", prop: "padding-right", value: 24 },
                    { kind: "num", sel: ".card", prop: "padding-bottom", value: 24 },
                    { kind: "num", sel: ".card", prop: "padding-left", value: 24 },
                ],
            },
            {
                id: "margin",
                prompt: {
                    en: "Push `.note` `32px` away from the card with a top margin.",
                    de: "Schiebe `.note` mit einem Margin oben `32px` von der Karte weg.",
                },
                checks: [{ kind: "rel", a: ".note", b: ".card", rel: "gap-y", value: 32 }],
            },
            {
                id: "gap",
                prompt: {
                    en: "Put `12px` of space between the chips in `.chips`.",
                    de: "Setze `12px` Abstand zwischen die Chips in `.chips`.",
                },
                checks: [
                    { kind: "rel", a: ".chip:nth-child(2)", b: ".chip:nth-child(1)", rel: "gap-x", value: 12 },
                    { kind: "rel", a: ".chip:nth-child(3)", b: ".chip:nth-child(2)", rel: "gap-x", value: 12 },
                ],
            },
        ],
        hints: [
            {
                en: "Divide the pixels by 4 to get the scale number: 24px is step 6.",
                de: "Teile die Pixel durch 4, dann hast du die Zahl der Skala: 24px ist Stufe 6.",
            },
            {
                en: "`p-6` on the card, `mt-8` on the note, `gap-3` on `.chips`.",
                de: "`p-6` auf die Karte, `mt-8` auf die Notiz, `gap-3` auf `.chips`.",
            },
        ],
        solution: {
            html: '<div class="card rounded-xl bg-pink-100 p-6 text-pink-900">Hello Tailwind</div>\n<p class="note mt-8 text-sm text-slate-600">A note below the card.</p>\n<div class="chips mt-6 flex gap-3">\n  <span class="chip h-8 w-16 rounded-full bg-pink-300"></span>\n  <span class="chip h-8 w-16 rounded-full bg-pink-400"></span>\n  <span class="chip h-8 w-16 rounded-full bg-pink-500"></span>\n</div>',
        },
        wrong: [
            {
                html: '<div class="card rounded-xl bg-pink-100 p-4 text-pink-900">Hello Tailwind</div>\n<p class="note mt-8 text-sm text-slate-600">A note below the card.</p>\n<div class="chips mt-6 flex gap-3">\n  <span class="chip h-8 w-16 rounded-full bg-pink-300"></span>\n  <span class="chip h-8 w-16 rounded-full bg-pink-400"></span>\n  <span class="chip h-8 w-16 rounded-full bg-pink-500"></span>\n</div>',
                why: "p-4 is 16px, not 24px",
            },
            {
                html: '<div class="card m-6 rounded-xl bg-pink-100 text-pink-900">Hello Tailwind</div>\n<p class="note mt-32 text-sm text-slate-600">A note below the card.</p>\n<div class="chips mt-6 flex gap-12">\n  <span class="chip h-8 w-16 rounded-full bg-pink-300"></span>\n  <span class="chip h-8 w-16 rounded-full bg-pink-400"></span>\n  <span class="chip h-8 w-16 rounded-full bg-pink-500"></span>\n</div>',
                why: "margin instead of padding, and pixel numbers used as scale steps",
            },
        ],
    },

    // ── 2 ── colours ──────────────────────────────────────────────────────────────────────────────
    {
        id: "tw-colors",
        title: { en: "Colours and opacity", de: "Farben und Deckkraft" },
        goal: {
            en: "Colour text, backgrounds and borders from the palette and make a colour see-through with `/50`.",
            de: "Text, Hintergründe und Rahmen aus der Palette färben und eine Farbe mit `/50` durchsichtig machen.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "Every colour utility is **property-colour-shade**: `bg-sky-100`, `text-sky-900`, `border-sky-500`. Shades run from `50` (almost white) to `950` (almost black). Light backgrounds with dark text of the same hue read well.",
                    de: "Jede Farb-Utility ist **Eigenschaft-Farbe-Stufe**: `bg-sky-100`, `text-sky-900`, `border-sky-500`. Die Stufen gehen von `50` (fast weiß) bis `950` (fast schwarz). Helle Hintergründe mit dunklem Text im selben Farbton sind gut lesbar.",
                },
            },
            {
                kind: "code",
                lang: "html",
                code: '<div class="border-2 border-sky-500 bg-sky-100 text-sky-900">…</div>\n<span class="bg-black/50 text-white">…</span>',
            },
            {
                kind: "p",
                text: {
                    en: "A slash sets the opacity of just that colour: `bg-black/50` is black at 50%. The v3 classes `bg-opacity-50` and `text-opacity-*` are gone in v4.",
                    de: "Ein Schrägstrich setzt die Deckkraft nur dieser Farbe: `bg-black/50` ist Schwarz mit 50 %. Die v3-Klassen `bg-opacity-50` und `text-opacity-*` gibt es in v4 nicht mehr.",
                },
            },
            {
                kind: "tip",
                text: {
                    en: "In v4 a plain `border` uses `currentColor`, the text colour. Always pick a border colour.",
                    de: "In v4 nimmt ein einfaches `border` `currentColor`, also die Textfarbe. Wähle immer eine Rahmenfarbe.",
                },
            },
        ],
        starter: {
            html: '<div class="alert rounded-lg border-2 p-4">\n  <p class="font-semibold">Heads up!</p>\n  <p class="text-sm">Your trial ends in 3 days.</p>\n</div>\n<div class="photo relative mt-6 h-32 overflow-hidden rounded-lg bg-linear-to-r from-amber-300 to-pink-500">\n  <span class="caption absolute inset-x-0 bottom-0 p-3 text-white">Sunset</span>\n</div>',
            css: "",
        },
        tasks: [
            {
                id: "alert",
                prompt: {
                    en: "Make `.alert` light blue: background `sky-100`, text `sky-900`, border `sky-500`.",
                    de: "Mach `.alert` hellblau: Hintergrund `sky-100`, Text `sky-900`, Rahmen `sky-500`.",
                },
                checks: [
                    { kind: "style", sel: ".alert", prop: "background-color", is: C.sky100 },
                    { kind: "style", sel: ".alert", prop: "color", is: C.sky900 },
                    { kind: "style", sel: ".alert", prop: "border-top-color", is: C.sky500 },
                ],
            },
            {
                id: "overlay",
                prompt: {
                    en: "Give `.caption` a black background at 50% opacity, so the gradient shows through.",
                    de: "Gib `.caption` einen schwarzen Hintergrund mit 50 % Deckkraft, damit der Verlauf durchscheint.",
                },
                checks: [{ kind: "style", sel: ".caption", prop: "background-color", is: "rgb(0 0 0 / 0.5)" }],
            },
        ],
        hints: [
            {
                en: "Three classes on `.alert`, one per property: `bg-…`, `text-…`, `border-…`.",
                de: "Drei Klassen auf `.alert`, eine pro Eigenschaft: `bg-…`, `text-…`, `border-…`.",
            },
            {
                en: "`bg-sky-100 text-sky-900 border-sky-500`, and `bg-black/50` on the caption.",
                de: "`bg-sky-100 text-sky-900 border-sky-500` und `bg-black/50` auf der Caption.",
            },
        ],
        solution: {
            html: '<div class="alert rounded-lg border-2 border-sky-500 bg-sky-100 p-4 text-sky-900">\n  <p class="font-semibold">Heads up!</p>\n  <p class="text-sm">Your trial ends in 3 days.</p>\n</div>\n<div class="photo relative mt-6 h-32 overflow-hidden rounded-lg bg-linear-to-r from-amber-300 to-pink-500">\n  <span class="caption absolute inset-x-0 bottom-0 bg-black/50 p-3 text-white">Sunset</span>\n</div>',
        },
        wrong: [
            {
                html: '<div class="alert rounded-lg border-2 border-sky-500 bg-sky-100 p-4 text-sky-900">\n  <p class="font-semibold">Heads up!</p>\n  <p class="text-sm">Your trial ends in 3 days.</p>\n</div>\n<div class="photo relative mt-6 h-32 overflow-hidden rounded-lg bg-linear-to-r from-amber-300 to-pink-500">\n  <span class="caption absolute inset-x-0 bottom-0 bg-black bg-opacity-50 p-3 text-white">Sunset</span>\n</div>',
                why: "bg-opacity-50 is v3 and does not exist in v4",
            },
            {
                html: '<div class="alert rounded-lg border-2 bg-sky-900 p-4 text-sky-100">\n  <p class="font-semibold">Heads up!</p>\n  <p class="text-sm">Your trial ends in 3 days.</p>\n</div>\n<div class="photo relative mt-6 h-32 overflow-hidden rounded-lg bg-linear-to-r from-amber-300 to-pink-500">\n  <span class="caption absolute inset-x-0 bottom-0 bg-black/50 p-3 text-white">Sunset</span>\n</div>',
                why: "shades swapped and no border colour",
            },
        ],
    },

    // ── 3 ── typography ───────────────────────────────────────────────────────────────────────────
    {
        id: "tw-typography",
        title: { en: "Typography utilities", de: "Typografie-Utilities" },
        goal: {
            en: "Set font size, weight, line height, letter spacing and alignment with classes.",
            de: "Schriftgröße, -stärke, Zeilenhöhe, Laufweite und Ausrichtung mit Klassen setzen.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "`text-xs` … `text-9xl` set the **font size and a matching line height** together: `text-3xl` is 30px on 36px lines. `font-normal`, `font-semibold`, `font-bold` set the weight (400, 600, 700).",
                    de: "`text-xs` … `text-9xl` setzen **Schriftgröße und eine passende Zeilenhöhe** zusammen: `text-3xl` ist 30px auf 36px Zeilen. `font-normal`, `font-semibold`, `font-bold` setzen die Stärke (400, 600, 700).",
                },
            },
            {
                kind: "code",
                lang: "html",
                code: '<h1 class="text-3xl font-bold">Title</h1>\n<p class="leading-relaxed">Body text…</p>\n<p class="text-sm uppercase tracking-widest text-center">Meta</p>',
            },
            {
                kind: "p",
                text: {
                    en: "`leading-*` overrides the line height (`leading-relaxed` is 1.625, `leading-6` is 24px). `tracking-*` is letter spacing (`tracking-widest` is 0.1em). `text-left`, `text-center`, `text-right` align, `uppercase` changes the case.",
                    de: "`leading-*` überschreibt die Zeilenhöhe (`leading-relaxed` ist 1.625, `leading-6` ist 24px). `tracking-*` ist die Laufweite (`tracking-widest` ist 0.1em). `text-left`, `text-center`, `text-right` richten aus, `uppercase` ändert die Schreibweise.",
                },
            },
            {
                kind: "tip",
                text: {
                    en: "`text-` is both size and colour: `text-xl` is a size, `text-slate-500` a colour. Tailwind tells them apart by the value.",
                    de: "`text-` ist Größe und Farbe: `text-xl` ist eine Größe, `text-slate-500` eine Farbe. Tailwind unterscheidet sie am Wert.",
                },
            },
        ],
        starter: {
            html: '<article class="post p-6">\n  <h1 class="title text-slate-900">Utility-first typography</h1>\n  <p class="lead mt-2 text-slate-600">Font size, weight and line height are classes too, so you never leave your markup to set them.</p>\n  <p class="meta mt-4 text-sm text-slate-500">5 min read</p>\n</article>',
            css: "",
        },
        tasks: [
            {
                id: "title",
                prompt: {
                    en: "Make `.title` `30px` (`text-3xl`) and bold (`700`).",
                    de: "Mach `.title` `30px` groß (`text-3xl`) und fett (`700`).",
                },
                checks: [
                    { kind: "num", sel: ".title", prop: "font-size", value: 30 },
                    { kind: "style", sel: ".title", prop: "font-weight", is: "700" },
                ],
            },
            {
                id: "lead",
                prompt: {
                    en: "Give `.lead` a relaxed line height of `1.625` (26px).",
                    de: "Gib `.lead` eine entspannte Zeilenhöhe von `1.625` (26px).",
                },
                checks: [{ kind: "num", sel: ".lead", prop: "line-height", value: 26 }],
            },
            {
                id: "meta",
                prompt: {
                    en: "Turn `.meta` into centred capitals with the widest letter spacing (`0.1em`).",
                    de: "Mach aus `.meta` zentrierte Großbuchstaben mit der weitesten Laufweite (`0.1em`).",
                },
                checks: [
                    { kind: "style", sel: ".meta", prop: "text-transform", is: "uppercase" },
                    { kind: "num", sel: ".meta", prop: "letter-spacing", value: { approx: 1.4, tol: 0.1 } },
                    { kind: "style", sel: ".meta", prop: "text-align", is: "center" },
                ],
            },
        ],
        hints: [
            {
                en: "Size is `text-…`, weight `font-…`, line height `leading-…`, letter spacing `tracking-…`.",
                de: "Größe ist `text-…`, Stärke `font-…`, Zeilenhöhe `leading-…`, Laufweite `tracking-…`.",
            },
            {
                en: "`text-3xl font-bold`, `leading-relaxed`, and `uppercase tracking-widest text-center`.",
                de: "`text-3xl font-bold`, `leading-relaxed` und `uppercase tracking-widest text-center`.",
            },
        ],
        solution: {
            html: '<article class="post p-6">\n  <h1 class="title text-3xl font-bold text-slate-900">Utility-first typography</h1>\n  <p class="lead mt-2 leading-relaxed text-slate-600">Font size, weight and line height are classes too, so you never leave your markup to set them.</p>\n  <p class="meta mt-4 text-center text-sm uppercase tracking-widest text-slate-500">5 min read</p>\n</article>',
        },
        wrong: [
            {
                html: '<article class="post p-6">\n  <h1 class="title text-3xl font-semibold text-slate-900">Utility-first typography</h1>\n  <p class="lead mt-2 leading-relaxed text-slate-600">Font size, weight and line height are classes too, so you never leave your markup to set them.</p>\n  <p class="meta mt-4 text-center text-sm uppercase tracking-widest text-slate-500">5 min read</p>\n</article>',
                why: "font-semibold is 600, not bold",
            },
            {
                html: '<article class="post p-6">\n  <h1 class="title text-3xl font-bold text-slate-900">Utility-first typography</h1>\n  <p class="lead mt-2 leading-loose text-slate-600">Font size, weight and line height are classes too, so you never leave your markup to set them.</p>\n  <p class="meta mt-4 text-sm uppercase tracking-wide text-slate-500">5 min read</p>\n</article>',
                why: "leading-loose is 2, tracking-wide too narrow, not centred",
            },
        ],
    },

    // ── 4 ── sizing ───────────────────────────────────────────────────────────────────────────────
    {
        id: "tw-sizing",
        title: { en: "Width, height and size", de: "Breite, Höhe und size" },
        goal: {
            en: "Size boxes with `w-`, `h-`, `size-`, fractions and `max-w-`.",
            de: "Boxen mit `w-`, `h-`, `size-`, Brüchen und `max-w-` bemessen.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "`w-16` and `h-16` use the spacing scale (64px). `size-16` sets **both at once**, perfect for avatars and icons. Fractions are percentages of the parent: `w-1/2` is 50%, `w-2/3` is 66.67%, `w-full` is 100%.",
                    de: "`w-16` und `h-16` nutzen die Spacing-Skala (64px). `size-16` setzt **beides auf einmal**, ideal für Avatare und Icons. Brüche sind Prozent des Elternelements: `w-1/2` ist 50 %, `w-2/3` ist 66,67 %, `w-full` ist 100 %.",
                },
            },
            {
                kind: "code",
                lang: "html",
                code: '<div class="size-16 rounded-full"></div>\n<div class="w-1/2 h-3"></div>\n<div class="max-w-sm mx-auto"></div>',
            },
            {
                kind: "p",
                text: {
                    en: "`max-w-sm` (24rem, 384px) … `max-w-7xl` cap a box that otherwise fills its parent. With `mx-auto` the capped box sits in the middle.",
                    de: "`max-w-sm` (24rem, 384px) … `max-w-7xl` begrenzen eine Box, die sonst ihr Elternelement füllt. Mit `mx-auto` sitzt die begrenzte Box in der Mitte.",
                },
            },
            {
                kind: "tip",
                text: {
                    en: "`min-h-screen` is `100vh`, which on phones includes the area behind the browser bars. `min-h-dvh` follows the visible height.",
                    de: "`min-h-screen` ist `100vh` und zählt auf Handys den Bereich hinter den Browserleisten mit. `min-h-dvh` folgt der sichtbaren Höhe.",
                },
            },
        ],
        starter: {
            html: '<div class="wrap bg-slate-100 p-4">\n  <div class="avatar rounded-full bg-indigo-500"></div>\n  <div class="bar mt-4 h-3 rounded-full bg-emerald-500"></div>\n  <div class="panel mt-4 h-24 rounded-xl bg-white"></div>\n</div>',
            css: "",
        },
        tasks: [
            {
                id: "avatar",
                prompt: {
                    en: "Make `.avatar` a `64 × 64px` circle with one class.",
                    de: "Mach `.avatar` mit einer Klasse zu einem Kreis von `64 × 64px`.",
                },
                checks: [{ kind: "box", sel: ".avatar", w: 64, h: 64 }],
            },
            {
                id: "bar",
                prompt: {
                    en: "Make `.bar` half as wide as its parent's content.",
                    de: "Mach `.bar` halb so breit wie der Inhalt des Elternelements.",
                },
                checks: [{ kind: "box", sel: ".bar", w: { approx: 284, tol: 1 } }],
            },
            {
                id: "panel",
                prompt: {
                    en: "Cap `.panel` at `384px` (`max-w-sm`) and centre it in `.wrap`.",
                    de: "Begrenze `.panel` auf `384px` (`max-w-sm`) und zentriere es in `.wrap`.",
                },
                checks: [
                    { kind: "box", sel: ".panel", w: 384 },
                    { kind: "rel", a: ".panel", b: ".wrap", rel: "centered-x" },
                ],
            },
        ],
        hints: [
            {
                en: "One class for width and height is `size-…`; half is a fraction; centring a block is auto margins.",
                de: "Eine Klasse für Breite und Höhe ist `size-…`; die Hälfte ist ein Bruch; einen Block zentrierst du mit Auto-Margins.",
            },
            { en: "`size-16`, `w-1/2`, `max-w-sm mx-auto`.", de: "`size-16`, `w-1/2`, `max-w-sm mx-auto`." },
        ],
        solution: {
            html: '<div class="wrap bg-slate-100 p-4">\n  <div class="avatar size-16 rounded-full bg-indigo-500"></div>\n  <div class="bar mt-4 h-3 w-1/2 rounded-full bg-emerald-500"></div>\n  <div class="panel mx-auto mt-4 h-24 max-w-sm rounded-xl bg-white"></div>\n</div>',
        },
        wrong: [
            {
                html: '<div class="wrap bg-slate-100 p-4">\n  <div class="avatar w-16 rounded-full bg-indigo-500"></div>\n  <div class="bar mt-4 h-3 w-1/2 rounded-full bg-emerald-500"></div>\n  <div class="panel mx-auto mt-4 h-24 max-w-sm rounded-xl bg-white"></div>\n</div>',
                why: "w-16 alone leaves the height at 0",
            },
            {
                html: '<div class="wrap bg-slate-100 p-4">\n  <div class="avatar size-16 rounded-full bg-indigo-500"></div>\n  <div class="bar mt-4 h-3 w-50 rounded-full bg-emerald-500"></div>\n  <div class="panel mt-4 h-24 w-96 rounded-xl bg-white"></div>\n</div>',
                why: "w-50 is 200px, not 50 %; and the panel is not centred",
            },
        ],
    },

    // ── 5 ── borders ──────────────────────────────────────────────────────────────────────────────
    {
        id: "tw-borders",
        title: { en: "Borders, radius, rings and dividers", de: "Rahmen, Radius, Ringe und Trenner" },
        goal: {
            en: "Outline boxes with `border`, round them with `rounded-`, add focus rings and dividers.",
            de: "Boxen mit `border` umranden, mit `rounded-` abrunden, Ringe und Trennlinien setzen.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "`border` is a 1px solid border, `border-2` is 2px, `border-t` only the top. Add a colour like `border-slate-200`. Corners: `rounded-xs` (2px), `rounded-sm` (4px), `rounded-md` (6px), `rounded-lg` (8px), `rounded-xl` (12px), `rounded-full`.",
                    de: "`border` ist ein 1px durchgezogener Rahmen, `border-2` 2px, `border-t` nur oben. Dazu eine Farbe wie `border-slate-200`. Ecken: `rounded-xs` (2px), `rounded-sm` (4px), `rounded-md` (6px), `rounded-lg` (8px), `rounded-xl` (12px), `rounded-full`.",
                },
            },
            {
                kind: "code",
                lang: "html",
                code: '<div class="rounded-xl border border-slate-200">…</div>\n<button class="ring-2 ring-indigo-500">…</button>\n<ul class="divide-y divide-slate-200">…</ul>',
            },
            {
                kind: "p",
                text: {
                    en: "A **ring** is a box-shadow that looks like a border but takes no space. In v4 `ring` alone is 1px (it was 3px in v3); use `ring-2` for 2px. `divide-y` draws a line between children, not around them.",
                    de: "Ein **Ring** ist ein box-shadow, der wie ein Rahmen aussieht, aber keinen Platz braucht. In v4 ist `ring` allein 1px (in v3 waren es 3px); `ring-2` sind 2px. `divide-y` zieht Linien zwischen den Kindern, nicht um sie herum.",
                },
            },
        ],
        starter: {
            html: '<div class="space-y-4 bg-slate-50 p-6">\n  <div class="card bg-white p-4">Card</div>\n  <button class="btn rounded-md bg-white px-4 py-2">Focus me</button>\n  <ul class="list rounded-lg bg-white">\n    <li class="px-4 py-2">Apples</li>\n    <li class="px-4 py-2">Pears</li>\n    <li class="px-4 py-2">Plums</li>\n  </ul>\n</div>',
            css: "",
        },
        tasks: [
            {
                id: "card",
                prompt: {
                    en: "Give `.card` a 1px `slate-200` border and `12px` rounded corners.",
                    de: "Gib `.card` einen 1px Rahmen in `slate-200` und `12px` runde Ecken.",
                },
                checks: [
                    { kind: "num", sel: ".card", prop: "border-top-width", value: 1 },
                    { kind: "style", sel: ".card", prop: "border-top-style", is: "solid" },
                    { kind: "style", sel: ".card", prop: "border-top-color", is: C.slate200 },
                    { kind: "num", sel: ".card", prop: "border-top-left-radius", value: 12 },
                ],
            },
            {
                id: "ring",
                prompt: {
                    en: "Put a `2px` `indigo-500` ring around `.btn`.",
                    de: "Leg einen `2px` Ring in `indigo-500` um `.btn`.",
                },
                checks: [
                    {
                        kind: "style",
                        sel: ".btn",
                        prop: "box-shadow",
                        match: "oklch\\(0\\.585 0\\.233 277\\.117\\) 0px 0px 0px 2px",
                        want: "0 0 0 2px indigo-500",
                    },
                    { kind: "num", sel: ".btn", prop: "border-top-width", value: 0 },
                ],
            },
            {
                id: "divide",
                prompt: {
                    en: "Draw 1px `slate-200` lines between the items of `.list`, but not after the last one.",
                    de: "Zieh 1px Linien in `slate-200` zwischen die Einträge von `.list`, aber nicht nach dem letzten.",
                },
                checks: [
                    { kind: "num", sel: ".list li:nth-child(1)", prop: "border-bottom-width", value: 1 },
                    { kind: "style", sel: ".list li:nth-child(1)", prop: "border-bottom-color", is: C.slate200 },
                    { kind: "num", sel: ".list li:nth-child(1)", prop: "border-top-width", value: 0 },
                    { kind: "num", sel: ".list li:nth-child(3)", prop: "border-bottom-width", value: 0 },
                ],
            },
        ],
        hints: [
            {
                en: "Width and colour are separate classes; the ring has its own `ring-` colour; dividers go on the parent.",
                de: "Breite und Farbe sind getrennte Klassen; der Ring hat eine eigene `ring-`-Farbe; Trenner kommen aufs Elternelement.",
            },
            {
                en: "`border border-slate-200 rounded-xl`, `ring-2 ring-indigo-500`, `divide-y divide-slate-200` on the `ul`.",
                de: "`border border-slate-200 rounded-xl`, `ring-2 ring-indigo-500`, `divide-y divide-slate-200` aufs `ul`.",
            },
        ],
        solution: {
            html: '<div class="space-y-4 bg-slate-50 p-6">\n  <div class="card rounded-xl border border-slate-200 bg-white p-4">Card</div>\n  <button class="btn rounded-md bg-white px-4 py-2 ring-2 ring-indigo-500">Focus me</button>\n  <ul class="list divide-y divide-slate-200 rounded-lg bg-white">\n    <li class="px-4 py-2">Apples</li>\n    <li class="px-4 py-2">Pears</li>\n    <li class="px-4 py-2">Plums</li>\n  </ul>\n</div>',
        },
        wrong: [
            {
                html: '<div class="space-y-4 bg-slate-50 p-6">\n  <div class="card rounded-lg border border-slate-200 bg-white p-4">Card</div>\n  <button class="btn rounded-md bg-white px-4 py-2 ring ring-indigo-500">Focus me</button>\n  <ul class="list divide-y divide-slate-200 rounded-lg bg-white">\n    <li class="px-4 py-2">Apples</li>\n    <li class="px-4 py-2">Pears</li>\n    <li class="px-4 py-2">Plums</li>\n  </ul>\n</div>',
                why: "rounded-lg is 8px; ring is 1px in v4",
            },
            {
                html: '<div class="space-y-4 bg-slate-50 p-6">\n  <div class="card rounded-xl border border-slate-200 bg-white p-4">Card</div>\n  <button class="btn rounded-md border-2 border-indigo-500 bg-white px-4 py-2">Focus me</button>\n  <ul class="list rounded-lg bg-white">\n    <li class="border-b border-slate-200 px-4 py-2">Apples</li>\n    <li class="border-b border-slate-200 px-4 py-2">Pears</li>\n    <li class="border-b border-slate-200 px-4 py-2">Plums</li>\n  </ul>\n</div>',
                why: "a border instead of a ring, and a line after the last item too",
            },
            {
                html: '<div class="space-y-4 bg-slate-50 p-6">\n  <div class="card rounded-xl border border-slate-200 bg-white p-4">Card</div>\n  <button class="btn rounded-md bg-white px-4 py-2 ring-2">Focus me</button>\n  <ul class="list divide-y divide-slate-200 rounded-lg bg-white">\n    <li class="px-4 py-2">Apples</li>\n    <li class="px-4 py-2">Pears</li>\n    <li class="px-4 py-2">Plums</li>\n  </ul>\n</div>',
                why: "a ring without a colour takes the text colour, not indigo-500",
            },
        ],
    },

    // ── 6 ── shadows ──────────────────────────────────────────────────────────────────────────────
    {
        id: "tw-shadows",
        title: { en: "Shadows, the v4 scale", de: "Schatten, die v4-Skala" },
        goal: {
            en: "Lift elements with the v4 shadow scale and deepen a shadow on hover.",
            de: "Elemente mit der Schatten-Skala von v4 anheben und den Schatten beim Hovern vertiefen.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "The scale runs `shadow-2xs`, `shadow-xs`, `shadow-sm`, `shadow-md`, `shadow-lg`, `shadow-xl`, `shadow-2xl`. v4 **shifted the small names**: v3's `shadow-sm` is now `shadow-xs`, and v3's plain `shadow` is now `shadow-sm`.",
                    de: "Die Skala geht `shadow-2xs`, `shadow-xs`, `shadow-sm`, `shadow-md`, `shadow-lg`, `shadow-xl`, `shadow-2xl`. v4 hat **die kleinen Namen verschoben**: Das `shadow-sm` aus v3 heißt jetzt `shadow-xs`, das einfache `shadow` aus v3 heißt jetzt `shadow-sm`.",
                },
            },
            {
                kind: "code",
                lang: "html",
                code: '<div class="shadow-lg hover:shadow-xl">Card</div>\n<span class="shadow-xs">Chip</span>',
            },
            {
                kind: "tip",
                text: {
                    en: "Shadows look best on a light grey page with white cards. Big soft shadows for floating things (menus, dialogs), tiny ones for chips and inputs.",
                    de: "Schatten wirken am besten auf einer hellgrauen Seite mit weißen Karten. Große weiche Schatten für schwebende Dinge (Menüs, Dialoge), winzige für Chips und Eingabefelder.",
                },
            },
        ],
        starter: {
            html: '<div class="bg-slate-100 p-8">\n  <div class="card h-32 rounded-2xl bg-white p-6">Card</div>\n  <span class="chip mt-6 inline-block rounded-md bg-white px-3 py-1 text-sm">Chip</span>\n</div>',
            css: "",
        },
        tasks: [
            {
                id: "card",
                prompt: {
                    en: "Give `.card` a large shadow (`shadow-lg`) that grows to `shadow-xl` on hover.",
                    de: "Gib `.card` einen großen Schatten (`shadow-lg`), der beim Hovern zu `shadow-xl` wächst.",
                },
                checks: [
                    {
                        kind: "style",
                        sel: ".card",
                        prop: "box-shadow",
                        match: "0px 10px 15px -3px",
                        want: "0 10px 15px -3px",
                    },
                    {
                        kind: "state",
                        state: "hover",
                        sel: ".card",
                        prop: "box-shadow",
                        match: "0px 20px 25px -5px",
                        want: "0 20px 25px -5px",
                    },
                ],
            },
            {
                id: "chip",
                prompt: {
                    en: "Give `.chip` the tiny `0 1px 2px` shadow (it was `shadow-sm` in v3).",
                    de: "Gib `.chip` den winzigen `0 1px 2px` Schatten (in v3 hieß er `shadow-sm`).",
                },
                checks: [
                    { kind: "style", sel: ".chip", prop: "box-shadow", match: "0px 1px 2px 0px", want: "0 1px 2px" },
                ],
            },
        ],
        hints: [
            {
                en: "A state goes in front of the class with a colon: `hover:…`. The small v3 names moved one step down.",
                de: "Ein Zustand kommt mit Doppelpunkt vor die Klasse: `hover:…`. Die kleinen v3-Namen sind eine Stufe nach unten gerutscht.",
            },
            {
                en: "`shadow-lg hover:shadow-xl` on the card, `shadow-xs` on the chip.",
                de: "`shadow-lg hover:shadow-xl` auf die Karte, `shadow-xs` auf den Chip.",
            },
        ],
        solution: {
            html: '<div class="bg-slate-100 p-8">\n  <div class="card h-32 rounded-2xl bg-white p-6 shadow-lg hover:shadow-xl">Card</div>\n  <span class="chip mt-6 inline-block rounded-md bg-white px-3 py-1 text-sm shadow-xs">Chip</span>\n</div>',
        },
        wrong: [
            {
                html: '<div class="bg-slate-100 p-8">\n  <div class="card h-32 rounded-2xl bg-white p-6 shadow-lg hover:shadow-xl">Card</div>\n  <span class="chip mt-6 inline-block rounded-md bg-white px-3 py-1 text-sm shadow-sm">Chip</span>\n</div>',
                why: "shadow-sm is v3's shadow-sm only by name; in v4 it is bigger",
            },
            {
                html: '<div class="bg-slate-100 p-8">\n  <div class="card h-32 rounded-2xl bg-white p-6 shadow-xl hover:shadow-lg">Card</div>\n  <span class="chip mt-6 inline-block rounded-md bg-white px-3 py-1 text-sm shadow-xs">Chip</span>\n</div>',
                why: "the shadow shrinks on hover",
            },
        ],
    },

    // ── 7 ── flex ─────────────────────────────────────────────────────────────────────────────────
    {
        id: "tw-flex",
        title: { en: "Flexbox with utilities", de: "Flexbox mit Utilities" },
        goal: {
            en: "Lay out a navigation bar and a row of tiles with `flex`, `items-`, `justify-` and `gap-`.",
            de: "Eine Navigationsleiste und eine Reihe Kacheln mit `flex`, `items-`, `justify-` und `gap-` anordnen.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "`flex` turns a box into a flex container: its children sit in a row. `items-center` centres them across (vertically in a row), `justify-between` pushes them to the ends, `justify-center` groups them in the middle, `gap-4` spaces them.",
                    de: "`flex` macht eine Box zum Flex-Container: Ihre Kinder stehen in einer Reihe. `items-center` zentriert sie quer (in einer Reihe also vertikal), `justify-between` schiebt sie an die Enden, `justify-center` sammelt sie in der Mitte, `gap-4` setzt Abstand.",
                },
            },
            {
                kind: "code",
                lang: "html",
                code: '<header class="flex items-center justify-between">\n  <div>Logo</div>\n  <nav class="flex gap-4">…</nav>\n</header>',
            },
            {
                kind: "tip",
                text: {
                    en: "`items-*` and `justify-*` do nothing without `flex` (or `grid`) on the same element. They belong on the **parent**, not on the children.",
                    de: "`items-*` und `justify-*` bewirken nichts ohne `flex` (oder `grid`) am selben Element. Sie gehören aufs **Elternelement**, nicht auf die Kinder.",
                },
            },
        ],
        starter: {
            html: '<header class="bar h-16 bg-slate-900 px-4">\n  <div class="logo h-8 w-24 rounded bg-pink-500"></div>\n  <nav class="links flex gap-4">\n    <a class="link h-8 w-16 rounded bg-slate-700" href="#"></a>\n    <a class="link h-8 w-16 rounded bg-slate-700" href="#"></a>\n    <a class="link h-8 w-16 rounded bg-slate-700" href="#"></a>\n  </nav>\n</header>\n<div class="row mt-6 bg-slate-100 py-4">\n  <div class="tile size-20 rounded-lg bg-indigo-300"></div>\n  <div class="tile size-20 rounded-lg bg-indigo-400"></div>\n  <div class="tile size-20 rounded-lg bg-indigo-500"></div>\n</div>',
            css: "",
        },
        tasks: [
            {
                id: "bar",
                prompt: {
                    en: "In `.bar`, put the logo left and the nav right, both vertically centred.",
                    de: "Setz in `.bar` das Logo nach links und die Navigation nach rechts, beide vertikal zentriert.",
                },
                checks: [
                    { kind: "style", sel: ".bar", prop: "display", is: "flex" },
                    { kind: "rel", a: ".logo", b: ".bar", rel: "centered-y" },
                    { kind: "rel", a: ".links", b: ".bar", rel: "centered-y" },
                    { kind: "box", sel: ".links", x: 360 },
                ],
            },
            {
                id: "row",
                prompt: {
                    en: "Put the tiles of `.row` in one row, centred horizontally, `8px` apart.",
                    de: "Stell die Kacheln von `.row` in eine Reihe, horizontal zentriert, `8px` auseinander.",
                },
                checks: [
                    { kind: "rel", a: ".tile:nth-child(2)", b: ".tile:nth-child(1)", rel: "gap-x", value: 8 },
                    { kind: "rel", a: ".tile:nth-child(2)", b: ".row", rel: "centered-x" },
                ],
            },
        ],
        hints: [
            {
                en: "Both parents need `flex` first. Then `items-` for the cross axis, `justify-` for the main axis.",
                de: "Beide Eltern brauchen zuerst `flex`. Dann `items-` für die Querachse, `justify-` für die Hauptachse.",
            },
            {
                en: "`.bar`: `flex items-center justify-between`. `.row`: `flex justify-center gap-2`.",
                de: "`.bar`: `flex items-center justify-between`. `.row`: `flex justify-center gap-2`.",
            },
        ],
        solution: {
            html: '<header class="bar flex h-16 items-center justify-between bg-slate-900 px-4">\n  <div class="logo h-8 w-24 rounded bg-pink-500"></div>\n  <nav class="links flex gap-4">\n    <a class="link h-8 w-16 rounded bg-slate-700" href="#"></a>\n    <a class="link h-8 w-16 rounded bg-slate-700" href="#"></a>\n    <a class="link h-8 w-16 rounded bg-slate-700" href="#"></a>\n  </nav>\n</header>\n<div class="row mt-6 flex justify-center gap-2 bg-slate-100 py-4">\n  <div class="tile size-20 rounded-lg bg-indigo-300"></div>\n  <div class="tile size-20 rounded-lg bg-indigo-400"></div>\n  <div class="tile size-20 rounded-lg bg-indigo-500"></div>\n</div>',
        },
        wrong: [
            {
                html: '<header class="bar h-16 items-center justify-between bg-slate-900 px-4">\n  <div class="logo h-8 w-24 rounded bg-pink-500"></div>\n  <nav class="links flex gap-4">\n    <a class="link h-8 w-16 rounded bg-slate-700" href="#"></a>\n    <a class="link h-8 w-16 rounded bg-slate-700" href="#"></a>\n    <a class="link h-8 w-16 rounded bg-slate-700" href="#"></a>\n  </nav>\n</header>\n<div class="row mt-6 flex justify-center gap-2 bg-slate-100 py-4">\n  <div class="tile size-20 rounded-lg bg-indigo-300"></div>\n  <div class="tile size-20 rounded-lg bg-indigo-400"></div>\n  <div class="tile size-20 rounded-lg bg-indigo-500"></div>\n</div>',
                why: "flex missing on the bar",
            },
            {
                html: '<header class="bar flex h-16 justify-between bg-slate-900 px-4">\n  <div class="logo h-8 w-24 rounded bg-pink-500"></div>\n  <nav class="links flex gap-4">\n    <a class="link h-8 w-16 rounded bg-slate-700" href="#"></a>\n    <a class="link h-8 w-16 rounded bg-slate-700" href="#"></a>\n    <a class="link h-8 w-16 rounded bg-slate-700" href="#"></a>\n  </nav>\n</header>\n<div class="row mt-6 flex items-center gap-2 bg-slate-100 py-4">\n  <div class="tile size-20 rounded-lg bg-indigo-300"></div>\n  <div class="tile size-20 rounded-lg bg-indigo-400"></div>\n  <div class="tile size-20 rounded-lg bg-indigo-500"></div>\n</div>',
                why: "items- and justify- mixed up",
            },
        ],
    },

    // ── 8 ── grid ─────────────────────────────────────────────────────────────────────────────────
    {
        id: "tw-grid",
        title: { en: "Grid: columns and spans", de: "Grid: Spalten und Spans" },
        goal: {
            en: "Build a three-column grid and let one item span two columns.",
            de: "Ein dreispaltiges Grid bauen und ein Element über zwei Spalten ziehen.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "`grid` makes a grid container, `grid-cols-3` gives it three equal columns (`repeat(3, minmax(0, 1fr))`), and `gap-4` spaces rows and columns. The children fill the cells in order.",
                    de: "`grid` macht einen Grid-Container, `grid-cols-3` gibt ihm drei gleiche Spalten (`repeat(3, minmax(0, 1fr))`), und `gap-4` setzt Abstand zwischen Zeilen und Spalten. Die Kinder füllen die Zellen der Reihe nach.",
                },
            },
            {
                kind: "code",
                lang: "html",
                code: '<div class="grid grid-cols-3 gap-4">\n  <div class="col-span-2">wide</div>\n  <div>…</div>\n</div>',
            },
            {
                kind: "tip",
                text: {
                    en: "`col-span-2` lets a child take two columns, `col-span-full` all of them. `gap-x-4` and `gap-y-4` set only one direction.",
                    de: "`col-span-2` lässt ein Kind zwei Spalten belegen, `col-span-full` alle. `gap-x-4` und `gap-y-4` setzen nur eine Richtung.",
                },
            },
        ],
        starter: {
            html: '<div class="cells p-4">\n  <div class="c1 h-20 rounded-lg bg-violet-600"></div>\n  <div class="c2 h-20 rounded-lg bg-violet-500"></div>\n  <div class="c3 h-20 rounded-lg bg-violet-400"></div>\n  <div class="c4 h-20 rounded-lg bg-violet-300"></div>\n  <div class="c5 h-20 rounded-lg bg-violet-200"></div>\n  <div class="c6 h-20 rounded-lg bg-violet-100"></div>\n</div>',
            css: "",
        },
        tasks: [
            {
                id: "grid",
                prompt: {
                    en: "Lay `.cells` out as three equal columns with `16px` between rows and columns.",
                    de: "Ordne `.cells` in drei gleich breiten Spalten an, mit `16px` zwischen Zeilen und Spalten.",
                },
                checks: [
                    { kind: "box", sel: ".c4", w: { approx: 178.67, tol: 1 } },
                    { kind: "rel", a: ".c5", b: ".c4", rel: "gap-x", value: 16 },
                    { kind: "rel", a: ".c6", b: ".c3", rel: "gap-y", value: 16 },
                ],
            },
            {
                id: "span",
                prompt: {
                    en: "Let `.c1` span two columns, with `.c2` next to it.",
                    de: "Lass `.c1` zwei Spalten belegen, mit `.c2` daneben.",
                },
                checks: [
                    { kind: "box", sel: ".c1", w: { approx: 373.33, tol: 1 } },
                    { kind: "rel", a: ".c2", b: ".c1", rel: "same-row" },
                ],
            },
        ],
        hints: [
            {
                en: "The container needs `grid` and a column count; the span goes on the child.",
                de: "Der Container braucht `grid` und eine Spaltenzahl; der Span kommt aufs Kind.",
            },
            {
                en: "`grid grid-cols-3 gap-4` on `.cells`, `col-span-2` on `.c1`.",
                de: "`grid grid-cols-3 gap-4` auf `.cells`, `col-span-2` auf `.c1`.",
            },
        ],
        solution: {
            html: '<div class="cells grid grid-cols-3 gap-4 p-4">\n  <div class="c1 col-span-2 h-20 rounded-lg bg-violet-600"></div>\n  <div class="c2 h-20 rounded-lg bg-violet-500"></div>\n  <div class="c3 h-20 rounded-lg bg-violet-400"></div>\n  <div class="c4 h-20 rounded-lg bg-violet-300"></div>\n  <div class="c5 h-20 rounded-lg bg-violet-200"></div>\n  <div class="c6 h-20 rounded-lg bg-violet-100"></div>\n</div>',
        },
        wrong: [
            {
                html: '<div class="cells grid-cols-3 gap-4 p-4">\n  <div class="c1 col-span-2 h-20 rounded-lg bg-violet-600"></div>\n  <div class="c2 h-20 rounded-lg bg-violet-500"></div>\n  <div class="c3 h-20 rounded-lg bg-violet-400"></div>\n  <div class="c4 h-20 rounded-lg bg-violet-300"></div>\n  <div class="c5 h-20 rounded-lg bg-violet-200"></div>\n  <div class="c6 h-20 rounded-lg bg-violet-100"></div>\n</div>',
                why: "grid missing on the container",
            },
            {
                html: '<div class="cells grid grid-cols-3 gap-x-4 p-4">\n  <div class="c1 h-20 rounded-lg bg-violet-600"></div>\n  <div class="c2 col-span-2 h-20 rounded-lg bg-violet-500"></div>\n  <div class="c3 h-20 rounded-lg bg-violet-400"></div>\n  <div class="c4 h-20 rounded-lg bg-violet-300"></div>\n  <div class="c5 h-20 rounded-lg bg-violet-200"></div>\n  <div class="c6 h-20 rounded-lg bg-violet-100"></div>\n</div>',
                why: "only column gaps, and the span on the wrong cell",
            },
        ],
    },

    // ── 9 ── position ─────────────────────────────────────────────────────────────────────────────
    {
        id: "tw-position",
        title: { en: "Positioning and layers", de: "Positionierung und Ebenen" },
        goal: {
            en: "Pin a badge in a corner and stretch an overlay with `relative`, `absolute`, `inset-0` and `z-`.",
            de: "Ein Badge in eine Ecke heften und ein Overlay aufspannen mit `relative`, `absolute`, `inset-0` und `z-`.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "`absolute` takes an element out of the flow and places it with `top-`, `right-`, `bottom-`, `left-` against the nearest **positioned** ancestor. Mark that ancestor with `relative`, or the element flies off to the page corner.",
                    de: "`absolute` nimmt ein Element aus dem Fluss und platziert es mit `top-`, `right-`, `bottom-`, `left-` relativ zum nächsten **positionierten** Vorfahren. Markier diesen Vorfahren mit `relative`, sonst fliegt das Element in die Ecke der Seite.",
                },
            },
            {
                kind: "code",
                lang: "html",
                code: '<div class="relative">\n  <span class="absolute top-3 right-3 z-10">New</span>\n  <div class="absolute inset-0 bg-black/30"></div>\n</div>',
            },
            {
                kind: "tip",
                text: {
                    en: "`inset-0` is `top`, `right`, `bottom` and `left` 0 at once: the element covers its container. Later positioned elements paint on top; `z-10` lifts an earlier one above them.",
                    de: "`inset-0` ist `top`, `right`, `bottom` und `left` 0 auf einmal: Das Element deckt seinen Container ab. Später positionierte Elemente liegen oben; `z-10` hebt ein früheres darüber.",
                },
            },
        ],
        starter: {
            html: '<div class="p-6">\n  <div class="card w-72 overflow-hidden rounded-xl bg-white shadow-md">\n    <span class="badge h-6 w-16 rounded-full bg-amber-400"></span>\n    <div class="media h-40 bg-linear-to-br from-sky-400 to-indigo-500">\n      <div class="shade bg-black/30"></div>\n    </div>\n    <div class="p-4">Mountain cabin</div>\n  </div>\n</div>',
            css: "",
        },
        tasks: [
            {
                id: "badge",
                prompt: {
                    en: "Pin `.badge` `12px` from the top and right edge of `.card`.",
                    de: "Hefte `.badge` `12px` vom oberen und rechten Rand von `.card` fest.",
                },
                checks: [
                    { kind: "style", sel: ".badge", prop: "position", is: "absolute" },
                    { kind: "box", sel: ".badge", x: 236, y: 36 },
                ],
            },
            {
                id: "shade",
                prompt: {
                    en: "Stretch `.shade` over exactly the whole `.media`.",
                    de: "Spann `.shade` genau über die ganze `.media`.",
                },
                checks: [
                    { kind: "rel", a: ".shade", b: ".media", rel: "same-width" },
                    { kind: "rel", a: ".shade", b: ".media", rel: "same-height" },
                    { kind: "box", sel: ".shade", x: 24, y: 24 },
                ],
            },
            {
                id: "layer",
                prompt: {
                    en: "The shade now covers the badge. Lift `.badge` above it with `z-10`.",
                    de: "Das Overlay verdeckt jetzt das Badge. Heb `.badge` mit `z-10` darüber.",
                },
                checks: [{ kind: "num", sel: ".badge", prop: "z-index", value: { min: 1 } }],
            },
        ],
        hints: [
            {
                en: "Each absolute element needs a `relative` parent: the card for the badge, the media for the shade.",
                de: "Jedes absolute Element braucht ein `relative` Elternteil: die Karte für das Badge, die Media für das Overlay.",
            },
            {
                en: "`.card`: `relative`. `.badge`: `absolute top-3 right-3 z-10`. `.media`: `relative`. `.shade`: `absolute inset-0`.",
                de: "`.card`: `relative`. `.badge`: `absolute top-3 right-3 z-10`. `.media`: `relative`. `.shade`: `absolute inset-0`.",
            },
        ],
        solution: {
            html: '<div class="p-6">\n  <div class="card relative w-72 overflow-hidden rounded-xl bg-white shadow-md">\n    <span class="badge absolute top-3 right-3 z-10 h-6 w-16 rounded-full bg-amber-400"></span>\n    <div class="media relative h-40 bg-linear-to-br from-sky-400 to-indigo-500">\n      <div class="shade absolute inset-0 bg-black/30"></div>\n    </div>\n    <div class="p-4">Mountain cabin</div>\n  </div>\n</div>',
        },
        wrong: [
            {
                html: '<div class="p-6">\n  <div class="card w-72 overflow-hidden rounded-xl bg-white shadow-md">\n    <span class="badge absolute top-3 right-3 z-10 h-6 w-16 rounded-full bg-amber-400"></span>\n    <div class="media relative h-40 bg-linear-to-br from-sky-400 to-indigo-500">\n      <div class="shade absolute inset-0 bg-black/30"></div>\n    </div>\n    <div class="p-4">Mountain cabin</div>\n  </div>\n</div>',
                why: "relative missing on the card: the badge goes to the page corner",
            },
            {
                html: '<div class="p-6">\n  <div class="card relative w-72 overflow-hidden rounded-xl bg-white shadow-md">\n    <span class="badge absolute top-3 right-3 h-6 w-16 rounded-full bg-amber-400"></span>\n    <div class="media h-40 bg-linear-to-br from-sky-400 to-indigo-500">\n      <div class="shade absolute inset-0 bg-black/30"></div>\n    </div>\n    <div class="p-4">Mountain cabin</div>\n  </div>\n</div>',
                why: "the shade covers the whole card, and no z-index",
            },
        ],
    },

    // ── 10 ── states ──────────────────────────────────────────────────────────────────────────────
    {
        id: "tw-states",
        title: { en: "States: hover, focus-visible, disabled", de: "Zustände: hover, focus-visible, disabled" },
        goal: {
            en: "Style interaction states with variant prefixes like `hover:` and `focus-visible:`.",
            de: "Interaktionszustände mit Varianten-Präfixen wie `hover:` und `focus-visible:` gestalten.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "A **variant** in front of a class applies it only in that state: `hover:bg-indigo-700` darkens on hover, `active:scale-95` shrinks while pressed, `disabled:opacity-50` fades a disabled button. Stack as many as you need on one element.",
                    de: "Eine **Variante** vor einer Klasse wendet sie nur in diesem Zustand an: `hover:bg-indigo-700` dunkelt beim Hovern ab, `active:scale-95` schrumpft beim Drücken, `disabled:opacity-50` blasst einen deaktivierten Button aus. Stapel so viele, wie du brauchst.",
                },
            },
            {
                kind: "code",
                lang: "html",
                code: '<button class="bg-indigo-600 hover:bg-indigo-700\n  focus-visible:outline-2 focus-visible:outline-offset-2\n  disabled:opacity-50">Save</button>',
            },
            {
                kind: "tip",
                text: {
                    en: "Use `focus-visible:` for focus outlines: keyboard users see them, but a mouse click on a button does not show one. In v4, `hover:` only applies on devices that can hover, so phones do not get stuck hover styles.",
                    de: "Nimm `focus-visible:` für Fokus-Umrandungen: Wer die Tastatur benutzt, sieht sie, aber ein Mausklick auf einen Button zeigt keine. In v4 greift `hover:` nur auf Geräten, die hovern können, damit Handys keine hängenden Hover-Styles bekommen.",
                },
            },
        ],
        starter: {
            html: '<div class="flex gap-4 p-6">\n  <button class="btn rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white">Save</button>\n  <button class="btn-off rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white" disabled>Send</button>\n</div>',
            css: "",
        },
        tasks: [
            {
                id: "hover",
                prompt: {
                    en: "`.btn` turns `indigo-700` on hover and stays `indigo-600` otherwise.",
                    de: "`.btn` wird beim Hovern `indigo-700` und bleibt sonst `indigo-600`.",
                },
                checks: [
                    { kind: "style", sel: ".btn", prop: "background-color", is: C.indigo600 },
                    { kind: "state", state: "hover", sel: ".btn", prop: "background-color", is: C.indigo700 },
                ],
            },
            {
                id: "focus",
                prompt: {
                    en: "For keyboard focus, `.btn` shows a `2px` solid outline `2px` away from it.",
                    de: "Beim Tastaturfokus zeigt `.btn` eine `2px` durchgezogene Umrandung mit `2px` Abstand.",
                },
                checks: [
                    { kind: "state", state: "focus-visible", sel: ".btn", prop: "outline-style", is: "solid" },
                    { kind: "state", state: "focus-visible", sel: ".btn", prop: "outline-width", is: "2px" },
                    { kind: "state", state: "focus-visible", sel: ".btn", prop: "outline-offset", is: "2px" },
                ],
            },
            {
                id: "disabled",
                prompt: {
                    en: "Disabled buttons fade to 50% opacity with a `not-allowed` cursor. Write it as a variant on `.btn-off`.",
                    de: "Deaktivierte Buttons blassen auf 50 % Deckkraft ab und zeigen den Cursor `not-allowed`. Schreib es als Variante auf `.btn-off`.",
                },
                checks: [
                    { kind: "num", sel: ".btn-off", prop: "opacity", value: 0.5 },
                    { kind: "style", sel: ".btn-off", prop: "cursor", is: "not-allowed" },
                    { kind: "num", sel: ".btn", prop: "opacity", value: 1 },
                    { kind: "class", sel: ".btn-off", lacks: ["opacity-50", "cursor-not-allowed"] },
                ],
            },
        ],
        hints: [
            {
                en: "Write the state, a colon, then the normal class: `hover:…`, `focus-visible:…`, `disabled:…`.",
                de: "Schreib den Zustand, einen Doppelpunkt, dann die normale Klasse: `hover:…`, `focus-visible:…`, `disabled:…`.",
            },
            {
                en: "`hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2` and `disabled:opacity-50 disabled:cursor-not-allowed`.",
                de: "`hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2` und `disabled:opacity-50 disabled:cursor-not-allowed`.",
            },
        ],
        solution: {
            html: '<div class="flex gap-4 p-6">\n  <button class="btn rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:cursor-not-allowed disabled:opacity-50">Save</button>\n  <button class="btn-off rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50" disabled>Send</button>\n</div>',
        },
        wrong: [
            {
                html: '<div class="flex gap-4 p-6">\n  <button class="btn rounded-lg bg-indigo-700 px-4 py-2 font-semibold text-white focus:outline-2 focus:outline-offset-2">Save</button>\n  <button class="btn-off rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50" disabled>Send</button>\n</div>',
                why: "the hover colour without hover:, and focus: instead of focus-visible:",
            },
            {
                html: '<div class="flex gap-4 p-6">\n  <button class="btn rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 opacity-50">Save</button>\n  <button class="btn-off rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white" disabled>Send</button>\n</div>',
                why: "opacity on the wrong button, without disabled:",
            },
            {
                html: '<div class="flex gap-4 p-6">\n  <button class="btn rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:cursor-not-allowed disabled:opacity-50">Save</button>\n  <button class="btn-off rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white hover:bg-indigo-700 cursor-not-allowed opacity-50" disabled>Send</button>\n</div>',
                why: "plain classes instead of the disabled: variant",
            },
        ],
    },

    // ── 11 ── responsive ──────────────────────────────────────────────────────────────────────────
    {
        id: "tw-responsive",
        title: { en: "Responsive: mobile first", de: "Responsive: Mobile First" },
        goal: {
            en: "Change a layout at breakpoints with `sm:`, `md:` and `lg:`, starting from the phone.",
            de: "Ein Layout an Breakpoints mit `sm:`, `md:` und `lg:` ändern, ausgehend vom Handy.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "Classes without a prefix apply at **every** width. A breakpoint prefix applies from that width **upwards**: `sm:` from 40rem (640px), `md:` from 48rem (768px), `lg:` from 64rem (1024px), `xl:` from 80rem. So you write the phone layout first and add the bigger ones.",
                    de: "Klassen ohne Präfix gelten bei **jeder** Breite. Ein Breakpoint-Präfix gilt ab dieser Breite **aufwärts**: `sm:` ab 40rem (640px), `md:` ab 48rem (768px), `lg:` ab 64rem (1024px), `xl:` ab 80rem. Du schreibst also zuerst das Handy-Layout und ergänzt die größeren.",
                },
            },
            {
                kind: "code",
                lang: "html",
                code: '<div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">…</div>\n<h2 class="text-2xl md:text-4xl">…</h2>',
            },
            {
                kind: "tip",
                text: {
                    en: '`sm:` does not mean "on small screens". It means "from small upwards". For a range use two: `md:max-lg:hidden`. Switch the preview between phone, tablet and desktop to watch it.',
                    de: "`sm:` heißt nicht „auf kleinen Bildschirmen“, sondern „ab klein aufwärts“. Für einen Bereich kombinierst du zwei: `md:max-lg:hidden`. Schalte die Vorschau zwischen Handy, Tablet und Desktop um.",
                },
            },
        ],
        starter: {
            html: '<section class="p-4">\n  <h2 class="heading font-bold text-slate-900">Our plans</h2>\n  <div class="cards mt-4 grid gap-4">\n    <div class="c1 h-24 rounded-xl bg-emerald-200"></div>\n    <div class="c2 h-24 rounded-xl bg-emerald-300"></div>\n    <div class="c3 h-24 rounded-xl bg-emerald-400"></div>\n  </div>\n</section>',
            css: "",
        },
        responsive: true,
        tasks: [
            {
                id: "columns",
                prompt: {
                    en: "`.cards`: one column on phones, two from `sm` (640px), three from `lg` (1024px).",
                    de: "`.cards`: eine Spalte auf dem Handy, zwei ab `sm` (640px), drei ab `lg` (1024px).",
                },
                checks: [
                    { kind: "rel", a: ".c2", b: ".c1", rel: "below", at: { width: 375 } },
                    { kind: "rel", a: ".c2", b: ".c1", rel: "gap-x", value: 16, at: { width: 700 } },
                    { kind: "rel", a: ".c3", b: ".c1", rel: "below", at: { width: 700 } },
                    { kind: "rel", a: ".c3", b: ".c2", rel: "gap-x", value: 16, at: { width: 1100 } },
                ],
            },
            {
                id: "heading",
                prompt: {
                    en: "`.heading` is `24px` (`text-2xl`) on phones and `36px` (`text-4xl`) from `md`.",
                    de: "`.heading` ist auf dem Handy `24px` (`text-2xl`) und ab `md` `36px` (`text-4xl`).",
                },
                checks: [
                    { kind: "num", sel: ".heading", prop: "font-size", value: 24, at: { width: 375 } },
                    { kind: "num", sel: ".heading", prop: "font-size", value: 36, at: { width: 900 } },
                ],
            },
        ],
        hints: [
            {
                en: "The grid already has one column. Add the bigger layouts with prefixes; never prefix the phone layout.",
                de: "Das Grid hat schon eine Spalte. Ergänze die größeren Layouts mit Präfixen; das Handy-Layout bekommt nie ein Präfix.",
            },
            {
                en: "`sm:grid-cols-2 lg:grid-cols-3` on `.cards`, `text-2xl md:text-4xl` on the heading.",
                de: "`sm:grid-cols-2 lg:grid-cols-3` auf `.cards`, `text-2xl md:text-4xl` auf die Überschrift.",
            },
        ],
        solution: {
            html: '<section class="p-4">\n  <h2 class="heading text-2xl font-bold text-slate-900 md:text-4xl">Our plans</h2>\n  <div class="cards mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">\n    <div class="c1 h-24 rounded-xl bg-emerald-200"></div>\n    <div class="c2 h-24 rounded-xl bg-emerald-300"></div>\n    <div class="c3 h-24 rounded-xl bg-emerald-400"></div>\n  </div>\n</section>',
        },
        wrong: [
            {
                html: '<section class="p-4">\n  <h2 class="heading text-2xl font-bold text-slate-900 md:text-4xl">Our plans</h2>\n  <div class="cards mt-4 grid grid-cols-2 gap-4 lg:grid-cols-3">\n    <div class="c1 h-24 rounded-xl bg-emerald-200"></div>\n    <div class="c2 h-24 rounded-xl bg-emerald-300"></div>\n    <div class="c3 h-24 rounded-xl bg-emerald-400"></div>\n  </div>\n</section>',
                why: "two columns on phones too",
            },
            {
                html: '<section class="p-4">\n  <h2 class="heading font-bold text-slate-900 md:text-4xl">Our plans</h2>\n  <div class="cards mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">\n    <div class="c1 h-24 rounded-xl bg-emerald-200"></div>\n    <div class="c2 h-24 rounded-xl bg-emerald-300"></div>\n    <div class="c3 h-24 rounded-xl bg-emerald-400"></div>\n  </div>\n</section>',
                why: "md: starts at 768px, not 640px; and the phone size is missing",
            },
        ],
    },

    // ── 12 ── arbitrary values ────────────────────────────────────────────────────────────────────
    {
        id: "tw-arbitrary",
        title: { en: "Arbitrary values: [ ] and ( )", de: "Beliebige Werte: [ ] und ( )" },
        goal: {
            en: "Use exact values the theme does not have, and CSS variables, right in a class.",
            de: "Exakte Werte, die das Theme nicht hat, und CSS-Variablen direkt in einer Klasse nutzen.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "Square brackets take any CSS value: `w-[137px]`, `bg-[#ff4f9a]`, `top-[3px]`. Spaces are not allowed inside a class, so write an underscore: `grid-cols-[1fr_2fr]` becomes `grid-template-columns: 1fr 2fr`.",
                    de: "Eckige Klammern nehmen jeden CSS-Wert: `w-[137px]`, `bg-[#ff4f9a]`, `top-[3px]`. Leerzeichen sind in einer Klasse nicht erlaubt, also schreibst du einen Unterstrich: `grid-cols-[1fr_2fr]` wird zu `grid-template-columns: 1fr 2fr`.",
                },
            },
            {
                kind: "code",
                lang: "html",
                code: '<div class="w-[137px] bg-[#ff4f9a]"></div>\n<div class="grid grid-cols-[1fr_2fr]"></div>\n<div class="bg-(--accent)"></div>',
            },
            {
                kind: "p",
                text: {
                    en: "Round brackets read a CSS variable: `bg-(--accent)` is `background-color: var(--accent)`. v3's `bg-[--accent]` no longer wraps the variable in `var()`.",
                    de: "Runde Klammern lesen eine CSS-Variable: `bg-(--accent)` ist `background-color: var(--accent)`. Das `bg-[--accent]` aus v3 packt die Variable nicht mehr in `var()`.",
                },
            },
            {
                kind: "tip",
                text: {
                    en: "Arbitrary values are an escape hatch. If you use the same one three times, it belongs in the theme (next levels).",
                    de: "Beliebige Werte sind ein Notausgang. Brauchst du denselben dreimal, gehört er ins Theme (nächste Level).",
                },
            },
        ],
        starter: {
            html: '<div class="p-4">\n  <div class="logo rounded bg-slate-800"></div>\n  <span class="tag mt-4 inline-block rounded-full px-3 py-1 text-white">New</span>\n  <div class="layout mt-4 grid gap-4">\n    <aside class="side h-24 rounded-lg bg-slate-200"></aside>\n    <main class="main h-24 rounded-lg bg-slate-300"></main>\n  </div>\n  <div class="swatch mt-4 h-12 rounded-lg"></div>\n</div>',
            css: ":root {\n  --accent: #10b981;\n}\n",
        },
        tasks: [
            {
                id: "exact",
                prompt: {
                    en: "`.logo` is exactly `137 × 42px`, and `.tag` has the background `#ff4f9a`.",
                    de: "`.logo` ist genau `137 × 42px`, und `.tag` hat den Hintergrund `#ff4f9a`.",
                },
                checks: [
                    { kind: "box", sel: ".logo", w: 137, h: 42 },
                    { kind: "style", sel: ".tag", prop: "background-color", is: "#ff4f9a" },
                ],
            },
            {
                id: "tracks",
                prompt: {
                    en: "`.layout` has two columns in the ratio `1fr 2fr`.",
                    de: "`.layout` hat zwei Spalten im Verhältnis `1fr 2fr`.",
                },
                checks: [
                    { kind: "box", sel: ".side", w: { approx: 184, tol: 1 } },
                    { kind: "box", sel: ".main", w: { approx: 368, tol: 1 } },
                    { kind: "rel", a: ".main", b: ".side", rel: "same-row" },
                ],
            },
            {
                id: "var",
                prompt: {
                    en: "`.swatch` takes its background from the CSS variable `--accent` (see the CSS tab).",
                    de: "`.swatch` nimmt seinen Hintergrund aus der CSS-Variable `--accent` (siehe CSS-Tab).",
                },
                checks: [{ kind: "style", sel: ".swatch", prop: "background-color", is: "#10b981" }],
            },
        ],
        hints: [
            {
                en: "Square brackets for literal values with `_` for spaces, round brackets for a variable.",
                de: "Eckige Klammern für feste Werte mit `_` statt Leerzeichen, runde Klammern für eine Variable.",
            },
            {
                en: "`w-[137px] h-[42px]`, `bg-[#ff4f9a]`, `grid-cols-[1fr_2fr]`, `bg-(--accent)`.",
                de: "`w-[137px] h-[42px]`, `bg-[#ff4f9a]`, `grid-cols-[1fr_2fr]`, `bg-(--accent)`.",
            },
        ],
        solution: {
            html: '<div class="p-4">\n  <div class="logo h-[42px] w-[137px] rounded bg-slate-800"></div>\n  <span class="tag mt-4 inline-block rounded-full bg-[#ff4f9a] px-3 py-1 text-white">New</span>\n  <div class="layout mt-4 grid grid-cols-[1fr_2fr] gap-4">\n    <aside class="side h-24 rounded-lg bg-slate-200"></aside>\n    <main class="main h-24 rounded-lg bg-slate-300"></main>\n  </div>\n  <div class="swatch mt-4 h-12 rounded-lg bg-(--accent)"></div>\n</div>',
        },
        wrong: [
            {
                html: '<div class="p-4">\n  <div class="logo h-42 w-137 rounded bg-slate-800"></div>\n  <span class="tag mt-4 inline-block rounded-full bg-[#ff4f9a] px-3 py-1 text-white">New</span>\n  <div class="layout mt-4 grid grid-cols-[1fr 2fr] gap-4">\n    <aside class="side h-24 rounded-lg bg-slate-200"></aside>\n    <main class="main h-24 rounded-lg bg-slate-300"></main>\n  </div>\n  <div class="swatch mt-4 h-12 rounded-lg bg-(--accent)"></div>\n</div>',
                why: "w-137 is 137 scale steps (548px), and a space splits the grid class",
            },
            {
                html: '<div class="p-4">\n  <div class="logo h-[42px] w-[137px] rounded bg-slate-800"></div>\n  <span class="tag mt-4 inline-block rounded-full bg-[ff4f9a] px-3 py-1 text-white">New</span>\n  <div class="layout mt-4 grid grid-cols-[1fr_2fr] gap-4">\n    <aside class="side h-24 rounded-lg bg-slate-200"></aside>\n    <main class="main h-24 rounded-lg bg-slate-300"></main>\n  </div>\n  <div class="swatch mt-4 h-12 rounded-lg bg-[--accent]"></div>\n</div>',
                why: "the hex colour without #, and v3's bg-[--accent]",
            },
        ],
    },

    // ── 13 ── group / peer / has ──────────────────────────────────────────────────────────────────
    {
        id: "tw-group-peer",
        title: { en: "Styling by relatives: group, peer, has", de: "Styling über Verwandte: group, peer, has" },
        goal: {
            en: "Style an element by the state of its parent, its sibling or its children.",
            de: "Ein Element nach dem Zustand seines Elternelements, Geschwisters oder seiner Kinder stylen.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "Mark a parent with `group`, then `group-hover:` on a child reacts when the **parent** is hovered. Mark an element with `peer`, and `peer-checked:` on a **later sibling** reacts to its state: a styled switch next to a checkbox.",
                    de: "Markier ein Elternelement mit `group`, dann reagiert `group-hover:` an einem Kind, wenn das **Elternelement** gehovert wird. Markier ein Element mit `peer`, und `peer-checked:` an einem **späteren Geschwister** reagiert auf dessen Zustand: ein gestalteter Schalter neben einer Checkbox.",
                },
            },
            {
                kind: "code",
                lang: "html",
                code: '<a class="group">\n  <h3 class="group-hover:text-pink-600">…</h3>\n</a>\n<input type="checkbox" class="peer">\n<label class="peer-checked:bg-emerald-500"></label>\n<label class="has-[:checked]:border-indigo-500">\n  <input type="radio">…\n</label>',
            },
            {
                kind: "tip",
                text: {
                    en: "`peer` only looks **forward**: the peer must come before the styled element. `has-[:checked]:` (or `has-checked:`) goes the other way and styles a parent by what is inside it.",
                    de: "`peer` schaut nur **nach vorn**: Der Peer muss vor dem gestylten Element stehen. `has-[:checked]:` (oder `has-checked:`) geht andersherum und stylt ein Elternelement nach seinem Inhalt.",
                },
            },
        ],
        starter: {
            html: '<div class="space-y-6 p-6">\n  <a href="#" class="card block rounded-xl bg-white p-4 shadow-md">\n    <h3 class="title font-semibold text-slate-900">Read the docs</h3>\n    <p class="text-sm text-slate-500">Everything about variants.</p>\n  </a>\n  <div class="flex items-center gap-3">\n    <input id="news" type="checkbox" class="toggle size-5" checked>\n    <label for="news" class="switch h-6 w-11 rounded-full bg-slate-300"></label>\n  </div>\n  <label class="option flex items-center gap-2 rounded-lg border-2 border-slate-200 p-3">\n    <input type="radio" name="plan" checked> Pro plan\n  </label>\n</div>',
            css: "",
        },
        tasks: [
            {
                id: "group",
                prompt: {
                    en: "When the whole `.card` is hovered, `.title` turns `pink-600`.",
                    de: "Wenn die ganze `.card` gehovert wird, wird `.title` `pink-600`.",
                },
                checks: [
                    { kind: "class", sel: ".card", has: ["group"] },
                    { kind: "style", sel: ".title", prop: "color", is: C.slate900 },
                    { kind: "state", state: "hover", sel: ".title", prop: "color", is: C.pink600 },
                    { kind: "class", sel: ".title", lacks: ["hover:text-pink-600"] },
                ],
            },
            {
                id: "peer",
                prompt: {
                    en: "`.switch` turns `emerald-500` while the checkbox before it is checked.",
                    de: "`.switch` wird `emerald-500`, solange die Checkbox davor angehakt ist.",
                },
                checks: [
                    { kind: "class", sel: ".toggle", has: ["peer"] },
                    { kind: "class", sel: ".switch", lacks: ["bg-emerald-500"] },
                    { kind: "style", sel: ".switch", prop: "background-color", is: C.emerald500 },
                ],
            },
            {
                id: "has",
                prompt: {
                    en: "`.option` gets an `indigo-500` border when the radio inside it is checked.",
                    de: "`.option` bekommt einen Rahmen in `indigo-500`, wenn das Radio darin ausgewählt ist.",
                },
                checks: [
                    { kind: "class", sel: ".option", lacks: ["border-indigo-500"] },
                    { kind: "style", sel: ".option", prop: "border-top-color", is: C.indigo500 },
                ],
            },
        ],
        hints: [
            {
                en: "The marker class goes on the element that has the state (`group`, `peer`); the variant goes on the element that changes.",
                de: "Die Marker-Klasse kommt aufs Element mit dem Zustand (`group`, `peer`); die Variante aufs Element, das sich ändert.",
            },
            {
                en: "`group` + `group-hover:text-pink-600`, `peer` + `peer-checked:bg-emerald-500`, `has-[:checked]:border-indigo-500`.",
                de: "`group` + `group-hover:text-pink-600`, `peer` + `peer-checked:bg-emerald-500`, `has-[:checked]:border-indigo-500`.",
            },
        ],
        solution: {
            html: '<div class="space-y-6 p-6">\n  <a href="#" class="card group block rounded-xl bg-white p-4 shadow-md">\n    <h3 class="title font-semibold text-slate-900 group-hover:text-pink-600">Read the docs</h3>\n    <p class="text-sm text-slate-500">Everything about variants.</p>\n  </a>\n  <div class="flex items-center gap-3">\n    <input id="news" type="checkbox" class="toggle peer size-5" checked>\n    <label for="news" class="switch h-6 w-11 rounded-full bg-slate-300 peer-checked:bg-emerald-500"></label>\n  </div>\n  <label class="option flex items-center gap-2 rounded-lg border-2 border-slate-200 p-3 has-[:checked]:border-indigo-500">\n    <input type="radio" name="plan" checked> Pro plan\n  </label>\n</div>',
        },
        wrong: [
            {
                html: '<div class="space-y-6 p-6">\n  <a href="#" class="card block rounded-xl bg-white p-4 shadow-md">\n    <h3 class="title font-semibold text-slate-900 hover:text-pink-600">Read the docs</h3>\n    <p class="text-sm text-slate-500">Everything about variants.</p>\n  </a>\n  <div class="flex items-center gap-3">\n    <input id="news" type="checkbox" class="toggle size-5" checked>\n    <label for="news" class="switch h-6 w-11 rounded-full bg-slate-300 checked:bg-emerald-500"></label>\n  </div>\n  <label class="option flex items-center gap-2 rounded-lg border-2 border-slate-200 p-3 has-[:checked]:border-indigo-500">\n    <input type="radio" name="plan" checked> Pro plan\n  </label>\n</div>',
                why: "hover: on the title instead of group-hover:, checked: on a label that cannot be checked",
            },
            {
                html: '<div class="space-y-6 p-6">\n  <a href="#" class="card group block rounded-xl bg-white p-4 shadow-md">\n    <h3 class="title font-semibold text-slate-900 group-hover:text-pink-600">Read the docs</h3>\n    <p class="text-sm text-slate-500">Everything about variants.</p>\n  </a>\n  <div class="flex items-center gap-3">\n    <input id="news" type="checkbox" class="toggle peer size-5" checked>\n    <label for="news" class="switch h-6 w-11 rounded-full bg-slate-300 peer-checked:bg-emerald-500"></label>\n  </div>\n  <label class="option flex items-center gap-2 rounded-lg border-2 border-slate-200 p-3 focus-within:border-indigo-500">\n    <input type="radio" name="plan" checked> Pro plan\n  </label>\n</div>',
                why: "focus-within: is about focus, not about being checked",
            },
            {
                html: '<div class="space-y-6 p-6">\n  <a href="#" class="card group block rounded-xl bg-white p-4 shadow-md">\n    <h3 class="title font-semibold text-slate-900 hover:text-pink-600">Read the docs</h3>\n    <p class="text-sm text-slate-500">Everything about variants.</p>\n  </a>\n  <div class="flex items-center gap-3">\n    <input id="news" type="checkbox" class="toggle peer size-5" checked>\n    <label for="news" class="switch h-6 w-11 rounded-full bg-emerald-500"></label>\n  </div>\n  <label class="option flex items-center gap-2 rounded-lg border-2 border-indigo-500 p-3">\n    <input type="radio" name="plan" checked> Pro plan\n  </label>\n</div>',
                why: "markers are there, but the colours are set without a variant: it only looks right while everything is checked",
            },
        ],
    },

    // ── 14 ── container queries ───────────────────────────────────────────────────────────────────
    {
        id: "tw-container-queries",
        title: { en: "Container queries: @container, @md:", de: "Container Queries: @container, @md:" },
        goal: {
            en: "Make a component adapt to the space it gets, not to the screen.",
            de: "Eine Komponente an den Platz anpassen, den sie bekommt, nicht an den Bildschirm.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "`md:` asks how wide the **screen** is. But the same profile card may sit in a narrow sidebar and a wide main column on one screen. Mark the wrapper with `@container`, and `@md:` on anything inside asks how wide **that container** is (28rem, 448px, for `@md`).",
                    de: "`md:` fragt, wie breit der **Bildschirm** ist. Dieselbe Profilkarte kann aber auf einem Bildschirm in einer schmalen Sidebar und in einer breiten Hauptspalte stehen. Markier den Wrapper mit `@container`, und `@md:` an allem darin fragt, wie breit **dieser Container** ist (28rem, 448px, bei `@md`).",
                },
            },
            {
                kind: "code",
                lang: "html",
                code: '<aside class="@container">\n  <div class="flex flex-col @md:flex-row">…</div>\n</aside>',
            },
            {
                kind: "tip",
                text: {
                    en: "Container queries are built into v4, no plugin. The query looks at the nearest `@container` **ancestor**, never at the element itself. Sizes: `@xs` 20rem, `@sm` 24rem, `@md` 28rem, `@lg` 32rem …",
                    de: "Container Queries sind in v4 eingebaut, ohne Plugin. Die Abfrage schaut auf den nächsten `@container`-**Vorfahren**, nie auf das Element selbst. Größen: `@xs` 20rem, `@sm` 24rem, `@md` 28rem, `@lg` 32rem …",
                },
            },
        ],
        starter: {
            html: '<div class="flex gap-4 p-4">\n  <aside class="narrow w-56 shrink-0 rounded-xl bg-slate-100 p-3">\n    <div class="profile flex flex-col gap-3">\n      <div class="avatar size-16 shrink-0 rounded-full bg-pink-400"></div>\n      <div class="info h-16 w-32 rounded bg-slate-300"></div>\n    </div>\n  </aside>\n  <main class="wide flex-1 rounded-xl bg-slate-100 p-3">\n    <div class="profile flex flex-col gap-3">\n      <div class="avatar size-16 shrink-0 rounded-full bg-pink-400"></div>\n      <div class="info h-16 w-32 rounded bg-slate-300"></div>\n    </div>\n  </main>\n</div>',
            css: "",
        },
        previewWidth: 800,
        responsive: true,
        tasks: [
            {
                id: "container",
                prompt: {
                    en: "Make `.narrow` and `.wide` containers, and let both `.profile`s switch to a row once their container is at least `@md` (448px) wide.",
                    de: "Mach `.narrow` und `.wide` zu Containern und lass beide `.profile` in eine Reihe wechseln, sobald ihr Container mindestens `@md` (448px) breit ist.",
                },
                checks: [
                    { kind: "rel", a: ".wide .info", b: ".wide .avatar", rel: "right-of" },
                    { kind: "rel", a: ".narrow .info", b: ".narrow .avatar", rel: "below" },
                    { kind: "rel", a: ".wide .info", b: ".wide .avatar", rel: "below", at: { width: 600 } },
                ],
            },
        ],
        hints: [
            {
                en: "`@container` goes on the wrapper (`aside`, `main`), `@md:flex-row` on the `.profile` inside.",
                de: "`@container` kommt auf den Wrapper (`aside`, `main`), `@md:flex-row` auf das `.profile` darin.",
            },
            {
                en: '`class="narrow @container …"`, `class="wide @container …"` and `profile flex flex-col gap-3 @md:flex-row` twice.',
                de: '`class="narrow @container …"`, `class="wide @container …"` und zweimal `profile flex flex-col gap-3 @md:flex-row`.',
            },
        ],
        solution: {
            html: '<div class="flex gap-4 p-4">\n  <aside class="narrow @container w-56 shrink-0 rounded-xl bg-slate-100 p-3">\n    <div class="profile flex flex-col gap-3 @md:flex-row">\n      <div class="avatar size-16 shrink-0 rounded-full bg-pink-400"></div>\n      <div class="info h-16 w-32 rounded bg-slate-300"></div>\n    </div>\n  </aside>\n  <main class="wide @container flex-1 rounded-xl bg-slate-100 p-3">\n    <div class="profile flex flex-col gap-3 @md:flex-row">\n      <div class="avatar size-16 shrink-0 rounded-full bg-pink-400"></div>\n      <div class="info h-16 w-32 rounded bg-slate-300"></div>\n    </div>\n  </main>\n</div>',
        },
        wrong: [
            {
                html: '<div class="flex gap-4 p-4">\n  <aside class="narrow w-56 shrink-0 rounded-xl bg-slate-100 p-3">\n    <div class="profile flex flex-col gap-3 md:flex-row">\n      <div class="avatar size-16 shrink-0 rounded-full bg-pink-400"></div>\n      <div class="info h-16 w-32 rounded bg-slate-300"></div>\n    </div>\n  </aside>\n  <main class="wide flex-1 rounded-xl bg-slate-100 p-3">\n    <div class="profile flex flex-col gap-3 md:flex-row">\n      <div class="avatar size-16 shrink-0 rounded-full bg-pink-400"></div>\n      <div class="info h-16 w-32 rounded bg-slate-300"></div>\n    </div>\n  </main>\n</div>',
                why: "md: follows the screen, so the narrow sidebar turns into a row too",
            },
            {
                html: '<div class="flex gap-4 p-4">\n  <aside class="narrow w-56 shrink-0 rounded-xl bg-slate-100 p-3">\n    <div class="profile @container flex flex-col gap-3 @md:flex-row">\n      <div class="avatar size-16 shrink-0 rounded-full bg-pink-400"></div>\n      <div class="info h-16 w-32 rounded bg-slate-300"></div>\n    </div>\n  </aside>\n  <main class="wide flex-1 rounded-xl bg-slate-100 p-3">\n    <div class="profile @container flex flex-col gap-3 @md:flex-row">\n      <div class="avatar size-16 shrink-0 rounded-full bg-pink-400"></div>\n      <div class="info h-16 w-32 rounded bg-slate-300"></div>\n    </div>\n  </main>\n</div>',
                why: "@container on the element itself: the query needs a container ancestor",
            },
        ],
    },

    // ── 15 ── @theme ──────────────────────────────────────────────────────────────────────────────
    {
        id: "tw-theme",
        title: { en: "Your own theme with @theme", de: "Dein eigenes Theme mit @theme" },
        goal: {
            en: "Add brand colours and fonts to the theme in CSS and use them as classes.",
            de: "Markenfarben und Schriften im CSS zum Theme hinzufügen und als Klassen nutzen.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "v4 is configured in CSS, not in `tailwind.config.js`. Every variable in an `@theme` block becomes a design token **and** creates utilities: `--color-brand` gives you `bg-brand`, `text-brand`, `border-brand`, `bg-brand/50`; `--font-display` gives you `font-display`.",
                    de: "v4 wird in CSS konfiguriert, nicht in `tailwind.config.js`. Jede Variable in einem `@theme`-Block wird ein Design-Token **und** erzeugt Utilities: `--color-brand` ergibt `bg-brand`, `text-brand`, `border-brand`, `bg-brand/50`; `--font-display` ergibt `font-display`.",
                },
            },
            {
                kind: "code",
                lang: "css",
                code: '@theme {\n  --color-brand: #ff4f9a;\n  --font-display: "Georgia", serif;\n}',
            },
            {
                kind: "tip",
                text: {
                    en: "The prefix (namespace) decides the utilities: `--color-*`, `--font-*`, `--text-*`, `--radius-*`, `--shadow-*`, `--breakpoint-*`. A variable in `:root` is just a variable and makes no classes.",
                    de: "Das Präfix (der Namespace) bestimmt die Utilities: `--color-*`, `--font-*`, `--text-*`, `--radius-*`, `--shadow-*`, `--breakpoint-*`. Eine Variable in `:root` ist nur eine Variable und erzeugt keine Klassen.",
                },
            },
        ],
        starter: {
            html: '<div class="p-6">\n  <h1 class="heading text-4xl text-slate-900">Brand new</h1>\n  <button class="btn mt-4 rounded-lg bg-slate-400 px-4 py-2 font-semibold text-white">Join</button>\n</div>',
            css: "@theme {\n  \n}\n",
        },
        editable: ["html", "css"],
        tasks: [
            {
                id: "color",
                prompt: {
                    en: "Add the theme colour `brand` (`#ff4f9a`) and give `.btn` the class `bg-brand` instead of `bg-slate-400`.",
                    de: "Füg die Theme-Farbe `brand` (`#ff4f9a`) hinzu und gib `.btn` die Klasse `bg-brand` statt `bg-slate-400`.",
                },
                checks: [
                    { kind: "class", sel: ".btn", has: ["bg-brand"] },
                    { kind: "style", sel: ".btn", prop: "background-color", is: "#ff4f9a" },
                ],
            },
            {
                id: "font",
                prompt: {
                    en: 'Add the theme font `display` (`"Georgia", serif`) and use it on `.heading` with `font-display`.',
                    de: 'Füg die Theme-Schrift `display` (`"Georgia", serif`) hinzu und nutze sie mit `font-display` auf `.heading`.',
                },
                checks: [
                    { kind: "class", sel: ".heading", has: ["font-display"] },
                    { kind: "style", sel: ".heading", prop: "font-family", match: "georgia", want: '"Georgia", serif' },
                ],
            },
        ],
        hints: [
            {
                en: "Inside `@theme`, the name is namespace plus your word: `--color-…`, `--font-…`.",
                de: "In `@theme` ist der Name Namespace plus dein Wort: `--color-…`, `--font-…`.",
            },
            {
                en: '`@theme { --color-brand: #ff4f9a; --font-display: "Georgia", serif; }`, then `bg-brand` and `font-display`.',
                de: '`@theme { --color-brand: #ff4f9a; --font-display: "Georgia", serif; }`, dann `bg-brand` und `font-display`.',
            },
        ],
        solution: {
            html: '<div class="p-6">\n  <h1 class="heading font-display text-4xl text-slate-900">Brand new</h1>\n  <button class="btn mt-4 rounded-lg bg-brand px-4 py-2 font-semibold text-white">Join</button>\n</div>',
            css: '@theme {\n  --color-brand: #ff4f9a;\n  --font-display: "Georgia", serif;\n}\n',
        },
        wrong: [
            {
                html: '<div class="p-6">\n  <h1 class="heading font-display text-4xl text-slate-900">Brand new</h1>\n  <button class="btn mt-4 rounded-lg bg-brand px-4 py-2 font-semibold text-white">Join</button>\n</div>',
                css: ':root {\n  --color-brand: #ff4f9a;\n  --font-display: "Georgia", serif;\n}\n',
                why: "variables in :root create no utilities",
            },
            {
                html: '<div class="p-6">\n  <h1 class="heading text-4xl text-slate-900 font-[Georgia]">Brand new</h1>\n  <button class="btn mt-4 rounded-lg bg-[#ff4f9a] px-4 py-2 font-semibold text-white">Join</button>\n</div>',
                css: "@theme {\n  \n}\n",
                why: "arbitrary values instead of theme tokens",
            },
        ],
    },

    // ── 16 ── @apply ──────────────────────────────────────────────────────────────────────────────
    {
        id: "tw-apply",
        title: { en: "Extracting components with @apply", de: "Komponenten extrahieren mit @apply" },
        goal: {
            en: "Bundle a repeated set of utilities into one class with `@apply`, and know when not to.",
            de: "Einen wiederholten Satz Utilities mit `@apply` in einer Klasse bündeln und wissen, wann besser nicht.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "When the same ten classes sit on every button, `@apply` copies them into your own CSS class. Variants work too: `@apply hover:bg-indigo-700`.",
                    de: "Wenn dieselben zehn Klassen auf jedem Button stehen, kopiert `@apply` sie in deine eigene CSS-Klasse. Varianten gehen auch: `@apply hover:bg-indigo-700`.",
                },
            },
            {
                kind: "code",
                lang: "css",
                code: ".btn {\n  @apply rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white hover:bg-indigo-700;\n}",
            },
            {
                kind: "tip",
                text: {
                    en: "Use it sparingly. In a component framework, a `<Button>` component that holds the classes is usually better: one place to change, and you keep seeing the styles in the markup. `@apply` shines for things you cannot put classes on, like generated HTML.",
                    de: "Sparsam einsetzen. In einem Komponenten-Framework ist meist eine `<Button>`-Komponente mit den Klassen besser: ein Ort zum Ändern, und die Styles bleiben im Markup sichtbar. `@apply` glänzt bei Dingen, an die du keine Klassen schreiben kannst, wie generiertem HTML.",
                },
            },
        ],
        starter: {
            html: '<div class="flex gap-3 p-6">\n  <button class="btn">Save</button>\n  <button class="btn">Edit</button>\n  <button class="btn">Share</button>\n</div>',
            css: ".btn {\n  \n}\n",
        },
        editable: ["html", "css"],
        tasks: [
            {
                id: "apply",
                prompt: {
                    en: "With `@apply` in `.btn`: `8px 16px` padding, `8px` radius, `indigo-600` background, white semibold text.",
                    de: "Mit `@apply` in `.btn`: Padding `8px 16px`, Radius `8px`, Hintergrund `indigo-600`, weißer halbfetter Text.",
                },
                checks: [
                    { kind: "num", sel: ".btn", prop: "padding-top", value: 8, nth: 2 },
                    { kind: "num", sel: ".btn", prop: "padding-left", value: 16, nth: 2 },
                    { kind: "num", sel: ".btn", prop: "border-top-left-radius", value: 8, nth: 2 },
                    { kind: "style", sel: ".btn", prop: "background-color", is: C.indigo600, nth: 2 },
                    { kind: "style", sel: ".btn", prop: "font-weight", is: "600", nth: 2 },
                    { kind: "style", sel: ".btn", prop: "color", is: C.white, nth: 2 },
                ],
            },
            {
                id: "hover",
                prompt: {
                    en: "Every `.btn` turns `indigo-700` on hover, also via `@apply`.",
                    de: "Jeder `.btn` wird beim Hovern `indigo-700`, ebenfalls über `@apply`.",
                },
                checks: [
                    { kind: "state", state: "hover", sel: ".btn", prop: "background-color", is: C.indigo700, nth: 1 },
                ],
            },
        ],
        hints: [
            {
                en: "Write `@apply` followed by the utilities, separated by spaces, ending with `;`.",
                de: "Schreib `@apply` und dann die Utilities mit Leerzeichen getrennt, am Ende `;`.",
            },
            {
                en: "`@apply rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white hover:bg-indigo-700;`",
                de: "`@apply rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white hover:bg-indigo-700;`",
            },
        ],
        solution: {
            css: ".btn {\n  @apply rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white hover:bg-indigo-700;\n}\n",
        },
        wrong: [
            {
                css: ".btn {\n  @apply rounded bg-indigo-600 p-4 font-semibold text-white hover:bg-indigo-700;\n}\n",
                why: "rounded is 4px and p-4 pads 16px on all sides",
            },
            {
                css: ".btn {\n  @apply rounded-lg bg-indigo-600 px-4 py-2 font-bold text-white;\n}\n",
                why: "bold instead of semibold, and no hover",
            },
            {
                css: `.btn { @apply rounded-lg bg-indigo-600 px-4 py-2 font-semibold hover:bg-indigo-700; }
`,
                why: "no white text",
            },
        ],
    },

    // ── 17 ── dark mode + motion ──────────────────────────────────────────────────────────────────
    {
        id: "tw-dark-motion",
        title: { en: "Dark mode and reduced motion", de: "Dark Mode und reduzierte Bewegung" },
        goal: {
            en: "Add dark-mode colours with `dark:` and animate only for people who want motion.",
            de: "Dark-Mode-Farben mit `dark:` ergänzen und nur für Menschen animieren, die Bewegung wollen.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "`dark:` applies a class when the system is in dark mode (`prefers-color-scheme: dark`). Keep the light classes and add the dark ones next to them: `bg-white dark:bg-slate-900`. A site that wants a toggle redefines it with `@custom-variant dark (&:where(.dark, .dark *));`.",
                    de: "`dark:` wendet eine Klasse an, wenn das System im Dark Mode ist (`prefers-color-scheme: dark`). Behalte die hellen Klassen und schreib die dunklen daneben: `bg-white dark:bg-slate-900`. Eine Seite mit Umschalter definiert es neu mit `@custom-variant dark (&:where(.dark, .dark *));`.",
                },
            },
            {
                kind: "code",
                lang: "html",
                code: '<div class="bg-white text-slate-900 dark:bg-slate-900 dark:text-white">\n  <span class="motion-safe:animate-bounce"></span>\n</div>',
            },
            {
                kind: "p",
                text: {
                    en: 'Some people get dizzy from motion and turn on "reduce motion". `motion-safe:` applies only when they have **not**, `motion-reduce:` only when they have. Put decorative animations behind `motion-safe:`.',
                    de: "Manche Menschen bekommen von Bewegung Schwindel und schalten „Bewegung reduzieren“ ein. `motion-safe:` gilt nur, wenn sie das **nicht** getan haben, `motion-reduce:` nur, wenn doch. Deko-Animationen gehören hinter `motion-safe:`.",
                },
            },
            {
                kind: "tip",
                text: {
                    en: "The preview cannot switch your system to dark mode, so this level checks the classes themselves. Try it for real by switching your OS theme.",
                    de: "Die Vorschau kann dein System nicht in den Dark Mode schalten, deshalb prüft dieses Level die Klassen selbst. Probier es echt aus, indem du das Theme deines Systems umstellst.",
                },
            },
        ],
        starter: {
            html: '<div class="p-6">\n  <div class="card rounded-xl bg-white p-6 text-slate-900 shadow-md">\n    <p class="font-semibold">Night shift</p>\n    <span class="dot mt-4 block size-4 rounded-full bg-pink-500"></span>\n  </div>\n</div>',
            css: "",
        },
        tasks: [
            {
                id: "dark",
                prompt: {
                    en: "In dark mode `.card` gets a `slate-900` background and white text. In light mode it stays white.",
                    de: "Im Dark Mode bekommt `.card` einen Hintergrund in `slate-900` und weißen Text. Im Light Mode bleibt sie weiß.",
                },
                checks: [
                    { kind: "class", sel: ".card", has: ["dark:bg-slate-900", "dark:text-white"] },
                    { kind: "style", sel: ".card", prop: "background-color", is: C.white },
                    { kind: "style", sel: ".card", prop: "color", is: C.slate900 },
                ],
            },
            {
                id: "motion",
                prompt: {
                    en: "`.dot` bounces (`animate-bounce`), but only for people who have not asked for reduced motion.",
                    de: "`.dot` hüpft (`animate-bounce`), aber nur für Menschen, die keine reduzierte Bewegung eingestellt haben.",
                },
                checks: [
                    {
                        kind: "class",
                        sel: ".dot",
                        anyOf: ["motion-safe:animate-bounce", "motion-reduce:animate-none"],
                    },
                    { kind: "style", sel: ".dot", prop: "animation-name", is: "bounce" },
                ],
            },
        ],
        hints: [
            {
                en: "Keep `bg-white text-slate-900` and add prefixed classes next to them.",
                de: "Behalte `bg-white text-slate-900` und schreib Klassen mit Präfix daneben.",
            },
            {
                en: "`dark:bg-slate-900 dark:text-white` on the card, `motion-safe:animate-bounce` on the dot.",
                de: "`dark:bg-slate-900 dark:text-white` auf die Karte, `motion-safe:animate-bounce` auf den Punkt.",
            },
        ],
        solution: {
            html: '<div class="p-6">\n  <div class="card rounded-xl bg-white p-6 text-slate-900 shadow-md dark:bg-slate-900 dark:text-white">\n    <p class="font-semibold">Night shift</p>\n    <span class="dot mt-4 block size-4 rounded-full bg-pink-500 motion-safe:animate-bounce"></span>\n  </div>\n</div>',
        },
        wrong: [
            {
                html: '<div class="p-6">\n  <div class="card rounded-xl bg-slate-900 p-6 text-white shadow-md">\n    <p class="font-semibold">Night shift</p>\n    <span class="dot mt-4 block size-4 rounded-full bg-pink-500 motion-safe:animate-bounce"></span>\n  </div>\n</div>',
                why: "dark colours without dark: replace the light ones",
            },
            {
                html: '<div class="p-6">\n  <div class="card rounded-xl bg-white p-6 text-slate-900 shadow-md dark:bg-slate-900 dark:text-white">\n    <p class="font-semibold">Night shift</p>\n    <span class="dot mt-4 block size-4 rounded-full bg-pink-500 animate-bounce"></span>\n  </div>\n</div>',
                why: "the animation runs for everyone",
            },
        ],
    },

    // ── 18 ── project: product card ───────────────────────────────────────────────────────────────
    {
        id: "tw-card-project",
        title: { en: "Project: a product card", de: "Projekt: eine Produktkarte" },
        goal: {
            en: "Compose a complete product card from sizing, colour, gradient, shadow, flex and states.",
            de: "Eine komplette Produktkarte aus Größe, Farbe, Verlauf, Schatten, Flex und Zuständen bauen.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "Time to put it together. Real components are just many small decisions: a fixed width, a rounded white surface with a shadow, a colourful header, comfortable padding, a footer row that pushes the price and the button apart.",
                    de: "Zeit, alles zusammenzusetzen. Echte Komponenten sind nur viele kleine Entscheidungen: eine feste Breite, eine abgerundete weiße Fläche mit Schatten, ein bunter Kopf, bequemes Padding, eine Fußzeile, die Preis und Button auseinanderschiebt.",
                },
            },
            { kind: "code", lang: "html", code: '<div class="bg-linear-to-r from-pink-500 to-violet-500"></div>' },
            {
                kind: "tip",
                text: {
                    en: "Gradients in v4 are `bg-linear-to-r` (v3: `bg-gradient-to-r`) with `from-*` and `to-*`. `overflow-hidden` on the card clips the header to the rounded corners.",
                    de: "Verläufe heißen in v4 `bg-linear-to-r` (v3: `bg-gradient-to-r`) mit `from-*` und `to-*`. `overflow-hidden` auf der Karte schneidet den Kopf an den runden Ecken ab.",
                },
            },
        ],
        starter: {
            html: '<div class="bg-slate-100 p-8">\n  <article class="card">\n    <div class="media"></div>\n    <div class="body">\n      <h3 class="name text-lg font-semibold text-slate-900">Trail sneaker</h3>\n      <div class="footer mt-4">\n        <span class="price text-xl font-bold text-slate-900">€89</span>\n        <button class="buy rounded-lg bg-pink-500 px-4 py-2 text-sm font-semibold text-white">Add to cart</button>\n      </div>\n    </div>\n  </article>\n</div>',
            css: "",
        },
        tasks: [
            {
                id: "card",
                prompt: {
                    en: "`.card`: `288px` wide (`w-72`), white, `16px` corners that clip its content, a large shadow.",
                    de: "`.card`: `288px` breit (`w-72`), weiß, `16px` Ecken, die den Inhalt abschneiden, ein großer Schatten.",
                },
                checks: [
                    { kind: "box", sel: ".card", w: 288 },
                    { kind: "style", sel: ".card", prop: "background-color", is: C.white },
                    { kind: "num", sel: ".card", prop: "border-top-left-radius", value: 16 },
                    { kind: "style", sel: ".card", prop: "overflow-x", is: ["hidden", "clip"] },
                    {
                        kind: "style",
                        sel: ".card",
                        prop: "box-shadow",
                        match: "0px 10px 15px -3px",
                        want: "0 10px 15px -3px",
                    },
                ],
            },
            {
                id: "media",
                prompt: {
                    en: "`.media`: `160px` tall with a left-to-right gradient from `pink-500` to `violet-500`.",
                    de: "`.media`: `160px` hoch mit einem Verlauf von links nach rechts, von `pink-500` zu `violet-500`.",
                },
                checks: [
                    { kind: "box", sel: ".media", h: 160 },
                    {
                        kind: "style",
                        sel: ".media",
                        prop: "background-image",
                        match: "^linear-gradient\\((?:to right|90deg)(?: in [a-z ]+)?, oklch\\(0\\.656 0\\.241 354\\.308\\)(?: 0%)?, oklch\\(0\\.606 0\\.25 292\\.717\\)(?: 100%)?\\)$",
                        want: "linear-gradient(to right, pink-500, violet-500)",
                    },
                ],
            },
            {
                id: "footer",
                prompt: {
                    en: "`.body` gets `20px` padding; in `.footer` the price sits left and the button right, centred on one line; `.buy` turns `pink-600` on hover.",
                    de: "`.body` bekommt `20px` Padding; in `.footer` steht der Preis links und der Button rechts, mittig in einer Zeile; `.buy` wird beim Hovern `pink-600`.",
                },
                checks: [
                    { kind: "num", sel: ".body", prop: "padding-left", value: 20 },
                    { kind: "rel", a: ".buy", b: ".price", rel: "right-of" },
                    { kind: "box", sel: ".buy", x: { min: 150 } },
                    { kind: "rel", a: ".price", b: ".footer", rel: "centered-y" },
                    { kind: "rel", a: ".buy", b: ".footer", rel: "centered-y" },
                    { kind: "state", state: "hover", sel: ".buy", prop: "background-color", is: C.pink600 },
                ],
            },
        ],
        hints: [
            {
                en: "Work top-down: the card shell, then the media, then the body and its footer row.",
                de: "Arbeite von oben nach unten: die Kartenhülle, dann die Media, dann der Body und seine Fußzeile.",
            },
            {
                en: "`.card`: `w-72 overflow-hidden rounded-2xl bg-white shadow-lg`. `.media`: `h-40 bg-linear-to-r from-pink-500 to-violet-500`. `.body`: `p-5`. `.footer`: `flex items-center justify-between`. `.buy`: `hover:bg-pink-600`.",
                de: "`.card`: `w-72 overflow-hidden rounded-2xl bg-white shadow-lg`. `.media`: `h-40 bg-linear-to-r from-pink-500 to-violet-500`. `.body`: `p-5`. `.footer`: `flex items-center justify-between`. `.buy`: `hover:bg-pink-600`.",
            },
        ],
        solution: {
            html: '<div class="bg-slate-100 p-8">\n  <article class="card w-72 overflow-hidden rounded-2xl bg-white shadow-lg">\n    <div class="media h-40 bg-linear-to-r from-pink-500 to-violet-500"></div>\n    <div class="body p-5">\n      <h3 class="name text-lg font-semibold text-slate-900">Trail sneaker</h3>\n      <div class="footer mt-4 flex items-center justify-between">\n        <span class="price text-xl font-bold text-slate-900">€89</span>\n        <button class="buy rounded-lg bg-pink-500 px-4 py-2 text-sm font-semibold text-white hover:bg-pink-600">Add to cart</button>\n      </div>\n    </div>\n  </article>\n</div>',
        },
        wrong: [
            {
                html: '<div class="bg-slate-100 p-8">\n  <article class="card w-72 rounded-2xl bg-white shadow-lg">\n    <div class="media h-40 bg-linear-to-r from-pink-500 to-violet-500"></div>\n    <div class="body p-5">\n      <h3 class="name text-lg font-semibold text-slate-900">Trail sneaker</h3>\n      <div class="footer mt-4 flex items-center justify-between">\n        <span class="price text-xl font-bold text-slate-900">€89</span>\n        <button class="buy rounded-lg bg-pink-500 px-4 py-2 text-sm font-semibold text-white hover:bg-pink-600">Add to cart</button>\n      </div>\n    </div>\n  </article>\n</div>',
                why: "without overflow-hidden the header pokes out of the rounded corners",
            },
            {
                html: '<div class="bg-slate-100 p-8">\n  <article class="card w-72 overflow-hidden rounded-2xl bg-white shadow-lg">\n    <div class="media h-40 bg-linear-to-r from-pink-500 to-violet-500"></div>\n    <div class="body p-5">\n      <h3 class="name text-lg font-semibold text-slate-900">Trail sneaker</h3>\n      <div class="footer mt-4 items-center justify-between">\n        <span class="price text-xl font-bold text-slate-900">€89</span>\n        <button class="buy rounded-lg bg-pink-500 px-4 py-2 text-sm font-semibold text-white hover:bg-pink-600">Add to cart</button>\n      </div>\n    </div>\n  </article>\n</div>',
                why: "flex missing on the footer",
            },
            {
                html: '<div class="bg-slate-100 p-8">\n  <article class="card w-72 overflow-hidden rounded-2xl bg-white shadow-lg">\n    <div class="media h-40 bg-linear-to-b from-pink-500 to-violet-500"></div>\n    <div class="body p-5">\n      <h3 class="name text-lg font-semibold text-slate-900">Trail sneaker</h3>\n      <div class="footer mt-4 flex items-center justify-between">\n        <span class="price text-xl font-bold text-slate-900">€89</span>\n        <button class="buy rounded-lg bg-pink-500 px-4 py-2 text-sm font-semibold text-white hover:bg-pink-600">Add to cart</button>\n      </div>\n    </div>\n  </article>\n</div>',
                why: "the gradient runs top to bottom",
            },
            {
                html: '<div class="bg-slate-100 p-8">\n  <article class="card w-72 overflow-hidden rounded-2xl bg-white shadow-lg">\n    <div class="media h-40 bg-linear-to-r from-sky-500 to-emerald-500"></div>\n    <div class="body p-5">\n      <h3 class="name text-lg font-semibold text-slate-900">Trail sneaker</h3>\n      <div class="footer mt-4 flex items-center justify-between">\n        <span class="price text-xl font-bold text-slate-900">€89</span>\n        <button class="buy rounded-lg bg-pink-500 px-4 py-2 text-sm font-semibold text-white hover:bg-pink-600">Add to cart</button>\n      </div>\n    </div>\n  </article>\n</div>',
                why: "other colours than pink-500 and violet-500",
            },
            {
                html: '<div class="bg-slate-100 p-8">\n  <article class="card w-72 overflow-hidden rounded-2xl bg-white shadow-lg">\n    <div class="media h-40 bg-linear-to-r from-pink-500 to-violet-500"></div>\n    <div class="body p-5">\n      <h3 class="name text-lg font-semibold text-slate-900">Trail sneaker</h3>\n      <div class="footer mt-4 flex items-center gap-2">\n        <span class="price text-xl font-bold text-slate-900">€89</span>\n        <button class="buy rounded-lg bg-pink-500 px-4 py-2 text-sm font-semibold text-white hover:bg-pink-600">Add to cart</button>\n      </div>\n    </div>\n  </article>\n</div>',
                why: "the button sticks to the price instead of sitting on the right",
            },
        ],
    },
];

/** Bigger builds for the final exam only (ids start with `exam-`; nothing is saved for them). */
export const TAILWIND_CAPSTONES: readonly LevelContent[] = [
    // ── Pricing card ──────────────────────────────────────────────────────────────────────────────
    {
        id: "exam-tailwind-1",
        title: { en: "Exam: a pricing card", de: "Prüfung: eine Preiskarte" },
        goal: {
            en: "Build a centred pricing card with a big price, a feature list and a full-width call to action.",
            de: "Eine zentrierte Preiskarte mit großem Preis, Feature-Liste und breitem Call-to-Action bauen.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "The markup is there, only the classes are missing. Style it with everything from the course: sizing, spacing, typography, rings, shadows and states.",
                    de: "Das Markup steht, nur die Klassen fehlen. Gestalte es mit allem aus dem Kurs: Größen, Abstände, Typografie, Ringe, Schatten und Zustände.",
                },
            },
            {
                kind: "tip",
                text: {
                    en: "`space-y-3` on a list puts the same gap between all its items.",
                    de: "`space-y-3` an einer Liste setzt denselben Abstand zwischen alle Einträge.",
                },
            },
        ],
        starter: {
            html: '<div class="page bg-slate-100 p-8">\n  <div class="plan">\n    <p class="label font-semibold text-indigo-600">Pro</p>\n    <p class="price mt-2">\n      <span class="amount text-slate-900">€19</span>\n      <span class="per">/month</span>\n    </p>\n    <ul class="features">\n      <li class="feat h-6">Unlimited projects</li>\n      <li class="feat h-6">Priority support</li>\n      <li class="feat h-6">Custom domains</li>\n    </ul>\n    <a href="#" class="cta">Start free trial</a>\n  </div>\n</div>',
            css: "",
        },
        tasks: [
            {
                id: "shell",
                prompt: {
                    en: "`.plan` is `320px` wide, centred in `.page`, white, `32px` padding, `24px` corners, a 1px `slate-200` ring and an extra-large shadow.",
                    de: "`.plan` ist `320px` breit, in `.page` zentriert, weiß, mit `32px` Padding, `24px` Ecken, einem 1px Ring in `slate-200` und einem extragroßen Schatten.",
                },
                checks: [
                    { kind: "box", sel: ".plan", w: 320 },
                    { kind: "style", sel: ".plan", prop: "background-color", is: C.white },
                    { kind: "rel", a: ".plan", b: ".page", rel: "centered-x" },
                    { kind: "num", sel: ".plan", prop: "padding-left", value: 32 },
                    { kind: "num", sel: ".plan", prop: "border-top-left-radius", value: 24 },
                    {
                        kind: "style",
                        sel: ".plan",
                        prop: "box-shadow",
                        match: "oklch\\(0\\.929 0\\.013 255\\.508\\) 0px 0px 0px 1px.*0px 20px 25px -5px",
                        want: "0 0 0 1px slate-200, 0 20px 25px -5px",
                    },
                ],
            },
            {
                id: "content",
                prompt: {
                    en: "`.amount` is `48px` bold, `.per` is `14px` `slate-500`; `.features` starts `24px` below the price with `12px` between the items.",
                    de: "`.amount` ist `48px` fett, `.per` `14px` in `slate-500`; `.features` beginnt `24px` unter dem Preis, mit `12px` zwischen den Einträgen.",
                },
                checks: [
                    { kind: "num", sel: ".amount", prop: "font-size", value: 48 },
                    { kind: "style", sel: ".amount", prop: "font-weight", is: "700" },
                    { kind: "num", sel: ".per", prop: "font-size", value: 14 },
                    { kind: "style", sel: ".per", prop: "color", is: C.slate500 },
                    { kind: "rel", a: ".features", b: ".price", rel: "gap-y", value: 24 },
                    { kind: "rel", a: ".feat:nth-child(2)", b: ".feat:nth-child(1)", rel: "gap-y", value: 12 },
                ],
            },
            {
                id: "cta",
                prompt: {
                    en: "`.cta` is a block filling the card's content width, `32px` below the list, `indigo-600` with centred white text, `indigo-700` on hover.",
                    de: "`.cta` ist ein Block über die ganze Inhaltsbreite der Karte, `32px` unter der Liste, `indigo-600` mit zentriertem weißem Text, beim Hovern `indigo-700`.",
                },
                checks: [
                    { kind: "box", sel: ".cta", w: 256 },
                    { kind: "rel", a: ".cta", b: ".features", rel: "gap-y", value: 32 },
                    { kind: "style", sel: ".cta", prop: "text-align", is: "center" },
                    { kind: "style", sel: ".cta", prop: "color", is: C.white },
                    { kind: "style", sel: ".cta", prop: "background-color", is: C.indigo600 },
                    { kind: "state", state: "hover", sel: ".cta", prop: "background-color", is: C.indigo700 },
                ],
            },
        ],
        hints: [
            {
                en: "`w-80 mx-auto` for the shell. `ring-1` and `shadow-xl` work together: neither replaces the other. `mt-6` and `space-y-3` on the list.",
                de: "`w-80 mx-auto` für die Hülle. `ring-1` und `shadow-xl` wirken zusammen: Keins ersetzt das andere. `mt-6` und `space-y-3` an die Liste.",
            },
            {
                en: "`.plan`: `mx-auto w-80 rounded-3xl bg-white p-8 shadow-xl ring-1 ring-slate-200`. `.amount`: `text-5xl font-bold`. `.per`: `text-sm text-slate-500`. `.cta`: `mt-8 block rounded-xl bg-indigo-600 py-3 text-center text-white hover:bg-indigo-700`.",
                de: "`.plan`: `mx-auto w-80 rounded-3xl bg-white p-8 shadow-xl ring-1 ring-slate-200`. `.amount`: `text-5xl font-bold`. `.per`: `text-sm text-slate-500`. `.cta`: `mt-8 block rounded-xl bg-indigo-600 py-3 text-center text-white hover:bg-indigo-700`.",
            },
        ],
        solution: {
            html: '<div class="page bg-slate-100 p-8">\n  <div class="plan mx-auto w-80 rounded-3xl bg-white p-8 shadow-xl ring-1 ring-slate-200">\n    <p class="label font-semibold text-indigo-600">Pro</p>\n    <p class="price mt-2">\n      <span class="amount text-5xl font-bold text-slate-900">€19</span>\n      <span class="per text-sm text-slate-500">/month</span>\n    </p>\n    <ul class="features mt-6 space-y-3">\n      <li class="feat h-6">Unlimited projects</li>\n      <li class="feat h-6">Priority support</li>\n      <li class="feat h-6">Custom domains</li>\n    </ul>\n    <a href="#" class="cta mt-8 block rounded-xl bg-indigo-600 py-3 text-center font-semibold text-white hover:bg-indigo-700">Start free trial</a>\n  </div>\n</div>',
        },
        wrong: [
            {
                html: '<div class="page bg-slate-100 p-8">\n  <div class="plan w-80 rounded-3xl bg-white p-8 shadow-xl ring-1 ring-slate-200">\n    <p class="label font-semibold text-indigo-600">Pro</p>\n    <p class="price mt-2">\n      <span class="amount text-5xl font-bold text-slate-900">€19</span>\n      <span class="per text-sm text-slate-500">/month</span>\n    </p>\n    <ul class="features mt-6 space-y-3">\n      <li class="feat h-6">Unlimited projects</li>\n      <li class="feat h-6">Priority support</li>\n      <li class="feat h-6">Custom domains</li>\n    </ul>\n    <a href="#" class="cta mt-8 inline-block rounded-xl bg-indigo-600 px-6 py-3 text-center font-semibold text-white hover:bg-indigo-700">Start free trial</a>\n  </div>\n</div>',
                why: "not centred, and the button is inline-block instead of full width",
            },
            {
                html: '<div class="page bg-slate-100 p-8">\n  <div class="plan mx-auto w-80 rounded-3xl bg-white p-8 shadow-xl">\n    <p class="label font-semibold text-indigo-600">Pro</p>\n    <p class="price mt-2">\n      <span class="amount text-5xl font-bold text-slate-900">€19</span>\n      <span class="per text-sm text-slate-500">/month</span>\n    </p>\n    <ul class="features mt-6">\n      <li class="feat h-6 space-y-3">Unlimited projects</li>\n      <li class="feat h-6 space-y-3">Priority support</li>\n      <li class="feat h-6 space-y-3">Custom domains</li>\n    </ul>\n    <a href="#" class="cta mt-8 block rounded-xl bg-indigo-600 py-3 text-center font-semibold text-white hover:bg-indigo-700">Start free trial</a>\n  </div>\n</div>',
                why: "no ring, and space-y on the items instead of the list",
            },
            {
                html: '<div class="page bg-slate-100 p-8">\n  <div class="plan mx-auto w-80 rounded-3xl bg-white p-8 shadow-xl ring-1 ring-red-500">\n    <p class="label font-semibold text-indigo-600">Pro</p>\n    <p class="price mt-2">\n      <span class="amount text-5xl font-bold text-slate-900">€19</span>\n      <span class="per text-sm text-slate-500">/month</span>\n    </p>\n    <ul class="features mt-6 space-y-3">\n      <li class="feat h-6">Unlimited projects</li>\n      <li class="feat h-6">Priority support</li>\n      <li class="feat h-6">Custom domains</li>\n    </ul>\n    <a href="#" class="cta mt-8 block rounded-xl bg-indigo-600 py-3 text-center font-semibold text-white hover:bg-indigo-700">Start free trial</a>\n  </div>\n</div>',
                why: "the ring has the wrong colour",
            },
            {
                html: '<div class="page bg-slate-100 p-8">\n  <div class="plan mx-auto w-80 rounded-3xl bg-white p-8 shadow-xl ring-1 ring-slate-200">\n    <p class="label font-semibold text-indigo-600">Pro</p>\n    <p class="price mt-2">\n      <span class="amount text-5xl font-bold text-slate-900">€19</span>\n      <span class="per text-sm text-slate-500">/month</span>\n    </p>\n    <ul class="features mt-6 space-y-3">\n      <li class="feat h-6">Unlimited projects</li>\n      <li class="feat h-6">Priority support</li>\n      <li class="feat h-6">Custom domains</li>\n    </ul>\n    <a href="#" class="cta mt-8 block rounded-xl bg-indigo-600 py-3 text-center font-semibold hover:bg-indigo-700">Start free trial</a>\n  </div>\n</div>',
                why: "the button text is not white",
            },
        ],
    },

    // ── Responsive navbar ─────────────────────────────────────────────────────────────────────────
    {
        id: "exam-tailwind-2",
        title: { en: "Exam: a responsive navbar", de: "Prüfung: eine responsive Navigationsleiste" },
        goal: {
            en: "Build a navbar that shows links on wide screens and a menu button on phones.",
            de: "Eine Navigationsleiste bauen, die auf breiten Bildschirmen Links und auf dem Handy einen Menü-Button zeigt.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "Mobile first: the phone sees the logo and a menu button. From `md` (768px) the links appear and the button goes away. The hero below gets more room on big screens.",
                    de: "Mobile First: Auf dem Handy sieht man Logo und Menü-Button. Ab `md` (768px) erscheinen die Links und der Button verschwindet. Der Hero darunter bekommt auf großen Bildschirmen mehr Platz.",
                },
            },
            {
                kind: "tip",
                text: {
                    en: "`hidden md:flex` hides on phones and shows as flex from `md`. `md:hidden` does the opposite.",
                    de: "`hidden md:flex` versteckt auf dem Handy und zeigt ab `md` als Flex. `md:hidden` macht das Gegenteil.",
                },
            },
        ],
        starter: {
            html: '<header class="nav">\n  <div class="logo h-8 w-28 rounded bg-indigo-600"></div>\n  <nav class="links">\n    <a class="link h-8 w-20 rounded bg-slate-200" href="#"></a>\n    <a class="link h-8 w-20 rounded bg-slate-200" href="#"></a>\n    <a class="link h-8 w-20 rounded bg-slate-200" href="#"></a>\n  </nav>\n  <button class="menu size-10 rounded-lg bg-slate-200" aria-label="Menu"></button>\n</header>\n<main class="hero bg-indigo-50 px-6">\n  <h1 class="text-3xl font-bold text-slate-900">Ship faster</h1>\n</main>',
            css: "",
        },
        responsive: true,
        tasks: [
            {
                id: "bar",
                prompt: {
                    en: "`.nav` is a `64px` tall white flex row with `24px` side padding, items vertically centred and pushed to both ends.",
                    de: "`.nav` ist eine `64px` hohe weiße Flex-Reihe mit `24px` Padding an den Seiten, Elemente vertikal zentriert und an beide Enden geschoben.",
                },
                checks: [
                    { kind: "style", sel: ".nav", prop: "display", is: "flex" },
                    { kind: "box", sel: ".nav", h: 64 },
                    { kind: "style", sel: ".nav", prop: "background-color", is: C.white },
                    { kind: "num", sel: ".nav", prop: "padding-left", value: 24 },
                    { kind: "rel", a: ".logo", b: ".nav", rel: "centered-y" },
                    { kind: "box", sel: ".menu", x: 375 - 24 - 40, at: { width: 375 } },
                ],
            },
            {
                id: "switch",
                prompt: {
                    en: "Phones show `.menu` and hide `.links`. From `md`, `.links` is a flex row with `24px` gaps and `.menu` is hidden.",
                    de: "Handys zeigen `.menu` und verstecken `.links`. Ab `md` ist `.links` eine Flex-Reihe mit `24px` Abständen und `.menu` ist versteckt.",
                },
                checks: [
                    { kind: "style", sel: ".links", prop: "display", is: "none", at: { width: 375 } },
                    { kind: "style", sel: ".menu", prop: "display", not: "none", at: { width: 375 } },
                    { kind: "style", sel: ".links", prop: "display", is: "flex", at: { width: 900 } },
                    {
                        kind: "rel",
                        a: ".link:nth-child(2)",
                        b: ".link:nth-child(1)",
                        rel: "gap-x",
                        value: 24,
                        at: { width: 900 },
                    },
                    { kind: "style", sel: ".menu", prop: "display", is: "none", at: { width: 900 } },
                ],
            },
            {
                id: "hero",
                prompt: {
                    en: "`.hero` has `48px` vertical padding on phones and `96px` from `md`.",
                    de: "`.hero` hat auf dem Handy `48px` Padding oben und unten, ab `md` `96px`.",
                },
                checks: [
                    { kind: "num", sel: ".hero", prop: "padding-top", value: 48, at: { width: 375 } },
                    { kind: "num", sel: ".hero", prop: "padding-bottom", value: 48, at: { width: 375 } },
                    { kind: "num", sel: ".hero", prop: "padding-top", value: 96, at: { width: 900 } },
                ],
            },
        ],
        hints: [
            {
                en: "Unprefixed classes are the phone layout; `md:` classes change it from 768px.",
                de: "Klassen ohne Präfix sind das Handy-Layout; `md:`-Klassen ändern es ab 768px.",
            },
            {
                en: "`.nav`: `flex h-16 items-center justify-between bg-white px-6`. `.links`: `hidden gap-6 md:flex`. `.menu`: `md:hidden`. `.hero`: `py-12 md:py-24`.",
                de: "`.nav`: `flex h-16 items-center justify-between bg-white px-6`. `.links`: `hidden gap-6 md:flex`. `.menu`: `md:hidden`. `.hero`: `py-12 md:py-24`.",
            },
        ],
        solution: {
            html: '<header class="nav flex h-16 items-center justify-between bg-white px-6 shadow-sm">\n  <div class="logo h-8 w-28 rounded bg-indigo-600"></div>\n  <nav class="links hidden gap-6 md:flex">\n    <a class="link h-8 w-20 rounded bg-slate-200" href="#"></a>\n    <a class="link h-8 w-20 rounded bg-slate-200" href="#"></a>\n    <a class="link h-8 w-20 rounded bg-slate-200" href="#"></a>\n  </nav>\n  <button class="menu size-10 rounded-lg bg-slate-200 md:hidden" aria-label="Menu"></button>\n</header>\n<main class="hero bg-indigo-50 px-6 py-12 md:py-24">\n  <h1 class="text-3xl font-bold text-slate-900">Ship faster</h1>\n</main>',
        },
        wrong: [
            {
                html: '<header class="nav flex h-16 items-center justify-between bg-white px-6 shadow-sm">\n  <div class="logo h-8 w-28 rounded bg-indigo-600"></div>\n  <nav class="links flex gap-6 md:hidden">\n    <a class="link h-8 w-20 rounded bg-slate-200" href="#"></a>\n    <a class="link h-8 w-20 rounded bg-slate-200" href="#"></a>\n    <a class="link h-8 w-20 rounded bg-slate-200" href="#"></a>\n  </nav>\n  <button class="menu hidden size-10 rounded-lg bg-slate-200 md:block" aria-label="Menu"></button>\n</header>\n<main class="hero bg-indigo-50 px-6 py-24 md:py-12">\n  <h1 class="text-3xl font-bold text-slate-900">Ship faster</h1>\n</main>',
                why: "desktop-first thinking: everything is the wrong way round",
            },
            {
                html: '<header class="nav flex h-16 items-center justify-between bg-white px-6 shadow-sm">\n  <div class="logo h-8 w-28 rounded bg-indigo-600"></div>\n  <nav class="links hidden gap-6 md:block">\n    <a class="link h-8 w-20 rounded bg-slate-200" href="#"></a>\n    <a class="link h-8 w-20 rounded bg-slate-200" href="#"></a>\n    <a class="link h-8 w-20 rounded bg-slate-200" href="#"></a>\n  </nav>\n  <button class="menu size-10 rounded-lg bg-slate-200 md:hidden" aria-label="Menu"></button>\n</header>\n<main class="hero bg-indigo-50 px-6 py-12 md:py-24">\n  <h1 class="text-3xl font-bold text-slate-900">Ship faster</h1>\n</main>',
                why: "md:block instead of md:flex: the gap does nothing",
            },
            {
                html: '<header class="nav flex h-16 items-center justify-between px-6 shadow-sm">\n  <div class="logo h-8 w-28 rounded bg-indigo-600"></div>\n  <nav class="links hidden gap-6 md:flex">\n    <a class="link h-8 w-20 rounded bg-slate-200" href="#"></a>\n    <a class="link h-8 w-20 rounded bg-slate-200" href="#"></a>\n    <a class="link h-8 w-20 rounded bg-slate-200" href="#"></a>\n  </nav>\n  <button class="menu size-10 rounded-lg bg-slate-200 md:hidden" aria-label="Menu"></button>\n</header>\n<main class="hero bg-indigo-50 px-6 py-12 md:py-24">\n  <h1 class="text-3xl font-bold text-slate-900">Ship faster</h1>\n</main>',
                why: "the bar is not white",
            },
        ],
    },

    // ── Sign-up form ──────────────────────────────────────────────────────────────────────────────
    {
        id: "exam-tailwind-3",
        title: { en: "Exam: a sign-up form", de: "Prüfung: ein Anmeldeformular" },
        goal: {
            en: "Lay out and style a responsive form with clear focus states.",
            de: "Ein responsives Formular mit klaren Fokus-Zuständen anordnen und gestalten.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "Forms are where utilities shine: a narrow centred column, fields that sit side by side only when there is room, inputs that fill their width and show a clear ring on focus.",
                    de: "Bei Formularen glänzen Utilities: eine schmale zentrierte Spalte, Felder, die nur bei genug Platz nebeneinander stehen, Eingabefelder über die volle Breite mit klarem Ring beim Fokus.",
                },
            },
            {
                kind: "tip",
                text: {
                    en: "`focus:outline-hidden` hides the browser outline but keeps it in forced-colours mode; always replace it with a visible ring.",
                    de: "`focus:outline-hidden` versteckt die Browser-Umrandung, behält sie aber im Modus mit erzwungenen Farben; ersetze sie immer durch einen sichtbaren Ring.",
                },
            },
        ],
        starter: {
            html: '<form class="form">\n  <div class="names">\n    <label class="field block text-sm font-medium text-slate-700">First name\n      <input class="in in1">\n    </label>\n    <label class="field block text-sm font-medium text-slate-700">Last name\n      <input class="in in2">\n    </label>\n  </div>\n  <label class="email block text-sm font-medium text-slate-700">Email\n    <input class="in in3" type="email">\n  </label>\n  <button class="submit">Sign up</button>\n</form>',
            css: "",
        },
        responsive: true,
        tasks: [
            {
                id: "layout",
                prompt: {
                    en: "`.form` is at most `448px` wide (`max-w-md`), centred, `24px` padding, `16px` between its groups. In `.names` the two fields stack on phones and sit side by side from `sm` with a `16px` gap.",
                    de: "`.form` ist höchstens `448px` breit (`max-w-md`), zentriert, mit `24px` Padding und `16px` zwischen den Gruppen. In `.names` stehen die zwei Felder auf dem Handy untereinander und ab `sm` nebeneinander mit `16px` Abstand.",
                },
                checks: [
                    { kind: "box", sel: ".form", x: 76, w: 448 },
                    { kind: "num", sel: ".form", prop: "padding-left", value: 24 },
                    { kind: "rel", a: ".email", b: ".names", rel: "gap-y", value: 16 },
                    {
                        kind: "rel",
                        a: ".field:nth-child(2)",
                        b: ".field:nth-child(1)",
                        rel: "below",
                        at: { width: 375 },
                    },
                    {
                        kind: "rel",
                        a: ".field:nth-child(2)",
                        b: ".field:nth-child(1)",
                        rel: "gap-x",
                        value: 16,
                        at: { width: 700 },
                    },
                ],
            },
            {
                id: "inputs",
                prompt: {
                    en: "Every `.in` is a full-width block with a 1px `slate-300` border, `6px` corners and `12px` side padding. On focus: an `indigo-500` border and a `2px` ring instead of the outline.",
                    de: "Jedes `.in` ist ein Block über die volle Breite mit 1px Rahmen in `slate-300`, `6px` Ecken und `12px` Padding an den Seiten. Beim Fokus: Rahmen in `indigo-500` und ein `2px` Ring statt der Umrandung.",
                },
                checks: [
                    { kind: "rel", a: ".in3", b: ".email", rel: "same-width" },
                    { kind: "num", sel: ".in3", prop: "border-top-width", value: 1 },
                    { kind: "style", sel: ".in3", prop: "border-top-color", is: C.slate300 },
                    { kind: "num", sel: ".in3", prop: "padding-left", value: 12 },
                    { kind: "num", sel: ".in3", prop: "border-top-left-radius", value: 6 },
                    { kind: "state", state: "focus", sel: ".in3", prop: "border-top-color", is: C.indigo500 },
                    {
                        kind: "state",
                        state: "focus",
                        sel: ".in3",
                        prop: "box-shadow",
                        match: "0px 0px 0px 2px",
                        want: "0 0 0 2px",
                    },
                ],
            },
            {
                id: "submit",
                prompt: {
                    en: "`.submit` fills the width, is `indigo-600` with white text, and turns `indigo-700` on hover.",
                    de: "`.submit` füllt die Breite, ist `indigo-600` mit weißem Text und wird beim Hovern `indigo-700`.",
                },
                checks: [
                    { kind: "rel", a: ".submit", b: ".in3", rel: "same-width" },
                    { kind: "style", sel: ".submit", prop: "background-color", is: C.indigo600 },
                    { kind: "style", sel: ".submit", prop: "color", is: C.white },
                    { kind: "state", state: "hover", sel: ".submit", prop: "background-color", is: C.indigo700 },
                ],
            },
        ],
        hints: [
            {
                en: "`mx-auto max-w-md space-y-4 p-6` for the form; `grid gap-4 sm:grid-cols-2` for the names; inputs need `block w-full`.",
                de: "`mx-auto max-w-md space-y-4 p-6` fürs Formular; `grid gap-4 sm:grid-cols-2` für die Namen; Eingabefelder brauchen `block w-full`.",
            },
            {
                en: "`.in`: `mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 focus:border-indigo-500 focus:outline-hidden focus:ring-2 focus:ring-indigo-200`. `.submit`: `w-full rounded-md bg-indigo-600 py-2.5 font-semibold text-white hover:bg-indigo-700`.",
                de: "`.in`: `mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 focus:border-indigo-500 focus:outline-hidden focus:ring-2 focus:ring-indigo-200`. `.submit`: `w-full rounded-md bg-indigo-600 py-2.5 font-semibold text-white hover:bg-indigo-700`.",
            },
        ],
        solution: {
            html: '<form class="form mx-auto max-w-md space-y-4 p-6">\n  <div class="names grid gap-4 sm:grid-cols-2">\n    <label class="field block text-sm font-medium text-slate-700">First name\n      <input class="in in1 mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-hidden">\n    </label>\n    <label class="field block text-sm font-medium text-slate-700">Last name\n      <input class="in in2 mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-hidden">\n    </label>\n  </div>\n  <label class="email block text-sm font-medium text-slate-700">Email\n    <input class="in in3 mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-hidden" type="email">\n  </label>\n  <button class="submit w-full rounded-md bg-indigo-600 py-2.5 font-semibold text-white hover:bg-indigo-700">Sign up</button>\n</form>',
        },
        wrong: [
            {
                html: '<form class="form mx-auto max-w-md space-y-4 p-6">\n  <div class="names grid grid-cols-2 gap-4">\n    <label class="field block text-sm font-medium text-slate-700">First name\n      <input class="in in1 mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-hidden">\n    </label>\n    <label class="field block text-sm font-medium text-slate-700">Last name\n      <input class="in in2 mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-hidden">\n    </label>\n  </div>\n  <label class="email block text-sm font-medium text-slate-700">Email\n    <input class="in in3 mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-hidden" type="email">\n  </label>\n  <button class="submit w-full rounded-md bg-indigo-600 py-2.5 font-semibold text-white hover:bg-indigo-700">Sign up</button>\n</form>',
                why: "two columns on phones as well",
            },
            {
                html: '<form class="form mx-auto max-w-md space-y-4 p-6">\n  <div class="names grid gap-4 sm:grid-cols-2">\n    <label class="field block text-sm font-medium text-slate-700">First name\n      <input class="in in1 mt-1 rounded-md border border-slate-300 px-3 py-2 ring-2 ring-indigo-200">\n    </label>\n    <label class="field block text-sm font-medium text-slate-700">Last name\n      <input class="in in2 mt-1 rounded-md border border-slate-300 px-3 py-2 ring-2 ring-indigo-200">\n    </label>\n  </div>\n  <label class="email block text-sm font-medium text-slate-700">Email\n    <input class="in in3 mt-1 rounded-md border border-slate-300 px-3 py-2 ring-2 ring-indigo-200" type="email">\n  </label>\n  <button class="submit rounded-md bg-indigo-600 px-4 py-2.5 font-semibold text-white hover:bg-indigo-700">Sign up</button>\n</form>',
                why: "inputs not full width, and the ring is always on instead of on focus",
            },
            {
                html: '<form class="form mx-auto max-w-md space-y-4 p-6">\n  <div class="names grid gap-4 sm:grid-cols-2">\n    <label class="field block text-sm font-medium text-slate-700">First name\n      <input class="in in1 mt-1 block w-full rounded-md border border-red-500 px-3 py-2 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-hidden">\n    </label>\n    <label class="field block text-sm font-medium text-slate-700">Last name\n      <input class="in in2 mt-1 block w-full rounded-md border border-red-500 px-3 py-2 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-hidden">\n    </label>\n  </div>\n  <label class="email block text-sm font-medium text-slate-700">Email\n    <input class="in in3 mt-1 block w-full rounded-md border border-red-500 px-3 py-2 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-hidden" type="email">\n  </label>\n  <button class="submit w-full rounded-md bg-indigo-600 py-2.5 font-semibold text-white hover:bg-indigo-700">Sign up</button>\n</form>',
                why: "the border is not slate-300",
            },
        ],
    },
];
