import type { LevelContent } from "./types";

/**
 * Course 2, advanced: Flexbox, Grid and media queries.
 *
 * Every starter resets `box-sizing` and the body margin, and gives its boxes explicit px sizes, so the
 * checks read geometry (`box`, `rel`) that does not depend on text metrics.
 */

const RESET = `* {
  box-sizing: border-box;
}
body {
  margin: 0;
}
`;

/** Three tints for `.box` items, by position. */
const COLORS = `.box:nth-child(3n + 1) {
  background: #d6246e;
}
.box:nth-child(3n + 2) {
  background: #1f6fb8;
}
.box:nth-child(3n) {
  background: #2e8b3d;
}
`;

/** The look of a plain 80 x 50 item. */
const BOX = `.box {
  width: 80px;
  height: 50px;
  border-radius: 6px;
  color: #fff;
  font-weight: 600;
  line-height: 50px;
  text-align: center;
}
`;

export const CSS_LAYOUT: readonly LevelContent[] = [
    // ── Flexbox ──────────────────────────────────────────────────────────────────────────────────
    {
        id: "flex-basics",
        title: { en: "Flexbox: a row of items", de: "Flexbox: eine Reihe von Items" },
        goal: {
            en: "Line elements up in a row with display: flex.",
            de: "Elemente mit display: flex in eine Reihe bringen.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "Block elements normally stack, one per line. Put `display: flex` on the **parent** and its children line up in a row. The parent is the **flex container**, the children are the **flex items**.",
                    de: "Block-Elemente stapeln sich normalerweise untereinander. Setze `display: flex` auf das **Elternelement**, und die Kinder reihen sich nebeneinander auf. Das Elternelement ist der **Flex-Container**, die Kinder sind die **Flex-Items**.",
                },
            },
            { kind: "code", lang: "css", code: ".row {\n  display: flex;\n}" },
            {
                kind: "tip",
                text: {
                    en: "You style the container, not the items. If nothing moves, check that `display: flex` sits on the parent.",
                    de: "Du stylst den Container, nicht die Items. Wenn sich nichts bewegt, prüfe, ob `display: flex` am Elternelement steht.",
                },
            },
        ],
        starter: {
            html: `<div class="row">
  <div class="box a">1</div>
  <div class="box b">2</div>
  <div class="box c">3</div>
</div>`,
            css: `${RESET}.row {
  background: #f3f0ff;
}
${BOX}${COLORS}`,
        },
        tasks: [
            {
                id: "row",
                prompt: {
                    en: "Make `.row` a flex container so the three boxes sit side by side.",
                    de: "Mach `.row` zu einem Flex-Container, damit die drei Boxen nebeneinander stehen.",
                },
                checks: [
                    { kind: "style", sel: ".row", prop: "display", is: "flex" },
                    { kind: "rel", a: ".b", b: ".a", rel: "right-of" },
                    { kind: "rel", a: ".c", b: ".b", rel: "right-of" },
                    { kind: "rel", a: ".c", b: ".a", rel: "same-row" },
                ],
            },
        ],
        hints: [
            {
                en: "Which element is the parent of the three boxes? That is the one that needs the property.",
                de: "Welches Element ist das Elternelement der drei Boxen? Genau dort gehört die Eigenschaft hin.",
            },
            { en: "Add `display: flex;` to the `.row` rule.", de: "Füge `display: flex;` zur Regel `.row` hinzu." },
        ],
        solution: {
            css: `${RESET}.row {
  display: flex;
  background: #f3f0ff;
}
${BOX}${COLORS}`,
        },
        wrong: [
            {
                css: `${RESET}.row {
  background: #f3f0ff;
}
.box {
  display: flex;
  width: 80px;
  height: 50px;
  color: #fff;
  background: #d6246e;
}
`,
                why: "display: flex on the items instead of the parent",
            },
            {
                css: `${RESET}.row {
  flex-direction: row;
  background: #f3f0ff;
}
${BOX}${COLORS}`,
                why: "flex-direction without display: flex does nothing",
            },
        ],
    },
    {
        id: "flex-direction",
        title: { en: "Flexbox: direction", de: "Flexbox: Richtung" },
        goal: {
            en: "Choose the main axis with flex-direction.",
            de: "Mit flex-direction die Hauptachse wählen.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "A flex container has a **main axis**, the direction items are laid out in. `flex-direction` sets it: `row` (the default, left to right), `column` (top to bottom), and `row-reverse` / `column-reverse` which flip the order.",
                    de: "Ein Flex-Container hat eine **Hauptachse**, die Richtung, in der die Items angeordnet werden. `flex-direction` legt sie fest: `row` (Standard, von links nach rechts), `column` (von oben nach unten) sowie `row-reverse` / `column-reverse`, die die Reihenfolge umdrehen.",
                },
            },
            {
                kind: "code",
                lang: "css",
                code: ".menu {\n  display: flex;\n  flex-direction: column;\n}\n.tabs {\n  display: flex;\n  flex-direction: row-reverse;\n}",
            },
            {
                kind: "tip",
                text: {
                    en: "The reverse values only change the visual order. Keyboard and screen readers still follow the HTML order.",
                    de: "Die reverse-Werte ändern nur die optische Reihenfolge. Tastatur und Screenreader folgen weiter der HTML-Reihenfolge.",
                },
            },
        ],
        starter: {
            html: `<div class="stack">
  <div class="box a">A</div>
  <div class="box b">B</div>
  <div class="box c">C</div>
</div>
<div class="rev">
  <div class="box a">A</div>
  <div class="box b">B</div>
  <div class="box c">C</div>
</div>`,
            css: `${RESET}.stack,
.rev {
  display: flex;
  margin-bottom: 16px;
  background: #f3f0ff;
}
${BOX}${COLORS}`,
        },
        tasks: [
            {
                id: "column",
                prompt: {
                    en: "Stack the boxes of `.stack` vertically with `flex-direction: column`.",
                    de: "Staple die Boxen von `.stack` mit `flex-direction: column` untereinander.",
                },
                checks: [
                    { kind: "style", sel: ".stack", prop: "flex-direction", is: "column" },
                    { kind: "rel", a: ".stack .b", b: ".stack .a", rel: "below" },
                    { kind: "rel", a: ".stack .c", b: ".stack .b", rel: "below" },
                    { kind: "rel", a: ".stack .c", b: ".stack .a", rel: "same-column" },
                ],
            },
            {
                id: "reverse",
                prompt: {
                    en: "Let `.rev` run from right to left: `flex-direction: row-reverse`, so A ends up on the right.",
                    de: "Lass `.rev` von rechts nach links laufen: `flex-direction: row-reverse`, sodass A ganz rechts steht.",
                },
                checks: [
                    { kind: "style", sel: ".rev", prop: "flex-direction", is: "row-reverse" },
                    { kind: "rel", a: ".rev .a", b: ".rev .b", rel: "right-of" },
                    { kind: "rel", a: ".rev .b", b: ".rev .c", rel: "right-of" },
                    { kind: "rel", a: ".rev .a", b: ".rev .c", rel: "same-row" },
                ],
            },
        ],
        hints: [
            {
                en: "Both containers are already `display: flex`. Each needs just one more property. It is the same property for both, but with different values.",
                de: "Beide Container sind schon `display: flex`. Jedem fehlt nur noch eine Eigenschaft. Sie ist bei beiden dieselbe, nur der Wert ist ein anderer.",
            },
            {
                en: "Write one rule per container: `.stack { flex-direction: … }` and `.rev { flex-direction: … }`.",
                de: "Schreib pro Container eine Regel: `.stack { flex-direction: … }` und `.rev { flex-direction: … }`.",
            },
        ],
        solution: {
            css: `${RESET}.stack,
.rev {
  display: flex;
  margin-bottom: 16px;
  background: #f3f0ff;
}
.stack {
  flex-direction: column;
}
.rev {
  flex-direction: row-reverse;
}
${BOX}${COLORS}`,
        },
        wrong: [
            {
                css: `${RESET}.stack,
.rev {
  display: flex;
  margin-bottom: 16px;
  background: #f3f0ff;
}
.stack {
  flex-direction: row-reverse;
}
.rev {
  flex-direction: column;
}
${BOX}${COLORS}`,
                why: "the two directions swapped",
            },
            {
                css: `${RESET}.stack,
.rev {
  display: flex;
  margin-bottom: 16px;
  background: #f3f0ff;
}
.stack {
  flex-direction: column-reverse;
}
.rev {
  direction: rtl;
}
${BOX}${COLORS}`,
                why: "column-reverse puts A at the bottom, and direction: rtl is not flex-direction",
            },
        ],
    },
    {
        id: "flex-justify",
        title: { en: "Flexbox: justify-content", de: "Flexbox: justify-content" },
        goal: {
            en: "Distribute items along the main axis.",
            de: "Items entlang der Hauptachse verteilen.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "`justify-content` decides what happens with the **free space** along the main axis. `flex-start` (default), `center` and `flex-end` push the group around. `space-between` sticks the first and last item to the edges; `space-evenly` makes every gap equal, including the outer ones.",
                    de: "`justify-content` bestimmt, was mit dem **freien Platz** entlang der Hauptachse passiert. `flex-start` (Standard), `center` und `flex-end` schieben die Gruppe. `space-between` setzt erstes und letztes Item an die Ränder; `space-evenly` macht alle Abstände gleich groß, auch die äußeren.",
                },
            },
            { kind: "code", lang: "css", code: ".bar {\n  display: flex;\n  justify-content: space-between;\n}" },
            {
                kind: "tip",
                text: {
                    en: "In a row, `justify-content` is horizontal. With `flex-direction: column` it turns vertical, because it always follows the main axis.",
                    de: "In einer Reihe wirkt `justify-content` horizontal. Mit `flex-direction: column` wird es vertikal, denn es folgt immer der Hauptachse.",
                },
            },
        ],
        starter: {
            html: `<div class="bar one"><div class="box">1</div><div class="box">2</div><div class="box">3</div></div>
<div class="bar two"><div class="box">1</div><div class="box">2</div><div class="box">3</div></div>
<div class="bar three"><div class="box">1</div><div class="box">2</div><div class="box">3</div></div>`,
            css: `${RESET}.bar {
  display: flex;
  width: 500px;
  height: 80px;
  margin-bottom: 16px;
  background: #f3f0ff;
}
${BOX}${COLORS}`,
        },
        tasks: [
            {
                id: "center",
                prompt: {
                    en: "Centre the items of `.one` along the row with `justify-content: center`.",
                    de: "Zentriere die Items von `.one` in der Reihe mit `justify-content: center`.",
                },
                checks: [
                    { kind: "style", sel: ".one", prop: "justify-content", is: "center" },
                    { kind: "box", sel: ".one .box", nth: 0, x: 130 },
                    { kind: "box", sel: ".one .box", nth: 2, x: 290 },
                ],
            },
            {
                id: "between",
                prompt: {
                    en: "In `.two` the first item must touch the left edge and the last one the right edge: `space-between`.",
                    de: "In `.two` soll das erste Item am linken und das letzte am rechten Rand kleben: `space-between`.",
                },
                checks: [
                    { kind: "style", sel: ".two", prop: "justify-content", is: "space-between" },
                    { kind: "box", sel: ".two .box", nth: 0, x: 0 },
                    { kind: "box", sel: ".two .box", nth: 2, x: 420 },
                ],
            },
            {
                id: "evenly",
                prompt: {
                    en: "In `.three` all four gaps (two outer, two inner) must be equal: `space-evenly`.",
                    de: "In `.three` sollen alle vier Abstände (zwei außen, zwei innen) gleich groß sein: `space-evenly`.",
                },
                checks: [
                    { kind: "style", sel: ".three", prop: "justify-content", is: "space-evenly" },
                    { kind: "box", sel: ".three .box", nth: 0, x: 65 },
                    { kind: "box", sel: ".three .box", nth: 1, x: 210 },
                    { kind: "box", sel: ".three .box", nth: 2, x: 355 },
                ],
            },
        ],
        hints: [
            {
                en: "Each bar is a flex container already. Look at which values of `justify-content` fit: center, space-between, space-evenly.",
                de: "Jede Leiste ist schon ein Flex-Container. Überlege, welche `justify-content`-Werte passen: center, space-between, space-evenly.",
            },
            {
                en: "`.one { justify-content: center; }` and so on, one rule per bar.",
                de: "`.one { justify-content: center; }` und so weiter, eine Regel pro Leiste.",
            },
        ],
        solution: {
            css: `${RESET}.bar {
  display: flex;
  width: 500px;
  height: 80px;
  margin-bottom: 16px;
  background: #f3f0ff;
}
.one {
  justify-content: center;
}
.two {
  justify-content: space-between;
}
.three {
  justify-content: space-evenly;
}
${BOX}${COLORS}`,
        },
        wrong: [
            {
                css: `${RESET}.bar {
  display: flex;
  align-items: center;
  width: 500px;
  height: 80px;
  margin-bottom: 16px;
  background: #f3f0ff;
}
${BOX}${COLORS}`,
                why: "align-items works on the cross axis, not along the row",
            },
            {
                css: `${RESET}.bar {
  display: flex;
  width: 500px;
  height: 80px;
  margin-bottom: 16px;
  background: #f3f0ff;
}
.one {
  justify-content: center;
}
.two {
  justify-content: space-between;
}
.three {
  justify-content: space-around;
}
${BOX}${COLORS}`,
                why: "space-around halves the outer gaps, it is not space-evenly",
            },
        ],
    },
    {
        id: "flex-align",
        title: { en: "Flexbox: align-items", de: "Flexbox: align-items" },
        goal: {
            en: "Align items on the cross axis, and one item on its own.",
            de: "Items auf der Querachse ausrichten, und ein einzelnes für sich.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "The **cross axis** runs at a right angle to the main axis (vertical in a row). `align-items` aligns all items on it: `flex-start`, `center`, `flex-end`, or `stretch` (the default, which only stretches items without a fixed height).",
                    de: "Die **Querachse** steht im rechten Winkel zur Hauptachse (in einer Reihe also vertikal). `align-items` richtet alle Items darauf aus: `flex-start`, `center`, `flex-end` oder `stretch` (Standard, streckt nur Items ohne feste Höhe).",
                },
            },
            {
                kind: "code",
                lang: "css",
                code: ".bar {\n  display: flex;\n  align-items: center;\n}\n.bar .special {\n  align-self: flex-end;\n}",
            },
            {
                kind: "tip",
                text: {
                    en: "`justify-` is for the main axis, `align-` for the cross axis. `align-self` lets a single item break the rule of its container.",
                    de: "`justify-` gehört zur Hauptachse, `align-` zur Querachse. Mit `align-self` schert ein einzelnes Item aus der Regel seines Containers aus.",
                },
            },
        ],
        starter: {
            html: `<div class="bar one"><div class="box s">S</div><div class="box m">M</div><div class="box l">L</div></div>
<div class="bar two"><div class="box s">S</div><div class="box m">M</div><div class="box l">L</div></div>
<div class="bar three"><div class="box s">S</div><div class="box m">M</div><div class="box l">L</div></div>`,
            css: `${RESET}.bar {
  display: flex;
  gap: 8px;
  width: 500px;
  height: 120px;
  margin-bottom: 12px;
  background: #f3f0ff;
}
.box {
  width: 80px;
  border-radius: 6px;
  color: #fff;
  font-weight: 600;
  text-align: center;
}
.s {
  height: 40px;
}
.m {
  height: 60px;
}
.l {
  height: 80px;
}
${COLORS}`,
        },
        tasks: [
            {
                id: "center",
                prompt: {
                    en: "Centre the items of `.one` vertically with `align-items: center`.",
                    de: "Zentriere die Items von `.one` vertikal mit `align-items: center`.",
                },
                checks: [
                    { kind: "style", sel: ".one", prop: "align-items", is: "center" },
                    { kind: "rel", a: ".one .box", nth: 0, b: ".one", rel: "centered-y" },
                    { kind: "rel", a: ".one .box", nth: 2, b: ".one", rel: "centered-y" },
                ],
            },
            {
                id: "end",
                prompt: {
                    en: "Let the items of `.two` sit on the bottom edge: `align-items: flex-end`.",
                    de: "Lass die Items von `.two` auf dem unteren Rand stehen: `align-items: flex-end`.",
                },
                checks: [
                    { kind: "box", sel: ".two .s", y: 212 },
                    { kind: "box", sel: ".two .m", y: 192 },
                    { kind: "box", sel: ".two .l", y: 172 },
                ],
            },
            {
                id: "self",
                prompt: {
                    en: "In `.three` only the middle box `.m` drops to the bottom: give it `align-self: flex-end`. The others stay at the top.",
                    de: "In `.three` rutscht nur die mittlere Box `.m` nach unten: gib ihr `align-self: flex-end`. Die anderen bleiben oben.",
                },
                checks: [
                    {
                        kind: "style",
                        sel: ".three .m",
                        prop: "align-self",
                        // Newer Chrome computes `flex-end` as `flow-end`.
                        is: ["flex-end", "end", "self-end", "flow-end"],
                        want: "flex-end",
                    },
                    { kind: "box", sel: ".three .m", y: 324 },
                    { kind: "box", sel: ".three .s", y: 264 },
                    { kind: "box", sel: ".three .l", y: 264 },
                ],
            },
        ],
        hints: [
            {
                en: "The two axes are easy to mix up. Items are in a row, so up and down is the cross axis: that is `align-…`.",
                de: "Die beiden Achsen verwechselt man leicht. Die Items stehen in einer Reihe, also ist oben und unten die Querachse: das ist `align-…`.",
            },
            {
                en: "`.one { align-items: center; }`, `.two { align-items: flex-end; }` and `.three .m { align-self: flex-end; }`",
                de: "`.one { align-items: center; }`, `.two { align-items: flex-end; }` und `.three .m { align-self: flex-end; }`",
            },
        ],
        solution: {
            css: `${RESET}.bar {
  display: flex;
  gap: 8px;
  width: 500px;
  height: 120px;
  margin-bottom: 12px;
  background: #f3f0ff;
}
.one {
  align-items: center;
}
.two {
  align-items: flex-end;
}
.three .m {
  align-self: flex-end;
}
.box {
  width: 80px;
  border-radius: 6px;
  color: #fff;
  font-weight: 600;
  text-align: center;
}
.s {
  height: 40px;
}
.m {
  height: 60px;
}
.l {
  height: 80px;
}
${COLORS}`,
        },
        wrong: [
            {
                css: `${RESET}.bar {
  display: flex;
  justify-content: center;
  gap: 8px;
  width: 500px;
  height: 120px;
  margin-bottom: 12px;
  background: #f3f0ff;
}
.box {
  width: 80px;
  border-radius: 6px;
  color: #fff;
  font-weight: 600;
  text-align: center;
}
.s {
  height: 40px;
}
.m {
  height: 60px;
}
.l {
  height: 80px;
}
${COLORS}`,
                why: "justify-content moves along the row, not up and down",
            },
            {
                css: `${RESET}.bar {
  display: flex;
  gap: 8px;
  width: 500px;
  height: 120px;
  margin-bottom: 12px;
  background: #f3f0ff;
}
.one {
  align-items: center;
}
.two,
.three {
  align-items: flex-end;
}
.box {
  width: 80px;
  border-radius: 6px;
  color: #fff;
  font-weight: 600;
  text-align: center;
}
.s {
  height: 40px;
}
.m {
  height: 60px;
}
.l {
  height: 80px;
}
${COLORS}`,
                why: "align-items on the whole container moves every item, align-self moves just one",
            },
        ],
    },
    {
        id: "flex-gap-wrap",
        title: { en: "Flexbox: gap and wrap", de: "Flexbox: gap und wrap" },
        goal: {
            en: "Space items with gap and let them wrap onto new lines.",
            de: "Items mit gap abstandhalten und in neue Zeilen umbrechen lassen.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "`gap` adds space **between** items, never around the outside: no margin hacks, no extra space after the last one. `column-gap` and `row-gap` set each direction on its own.",
                    de: "`gap` fügt Abstand **zwischen** den Items ein, nie außen herum: keine Margin-Tricks, kein Rest nach dem letzten. `column-gap` und `row-gap` setzen jede Richtung einzeln.",
                },
            },
            { kind: "code", lang: "css", code: ".tags {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 12px;\n}" },
            {
                kind: "p",
                text: {
                    en: "By default items never wrap: they shrink to stay in one line. `flex-wrap: wrap` lets them move to a new line when the next one does not fit.",
                    de: "Standardmäßig brechen Items nie um: sie schrumpfen, um in einer Zeile zu bleiben. `flex-wrap: wrap` lässt sie in eine neue Zeile rutschen, wenn das nächste nicht mehr passt.",
                },
            },
        ],
        starter: {
            html: `<div class="row">
  <div class="box b1">1</div><div class="box b2">2</div><div class="box b3">3</div>
</div>
<div class="tags">
  <div class="box t1">1</div><div class="box t2">2</div><div class="box t3">3</div>
  <div class="box t4">4</div><div class="box t5">5</div><div class="box t6">6</div>
</div>`,
            css: `${RESET}.row,
.tags {
  display: flex;
  margin-bottom: 24px;
  background: #f3f0ff;
}
.row {
  width: 400px;
}
.tags {
  width: 340px;
}
.box {
  width: 100px;
  height: 50px;
  border-radius: 6px;
  color: #fff;
  font-weight: 600;
  line-height: 50px;
  text-align: center;
}
${COLORS}`,
        },
        tasks: [
            {
                id: "gap",
                prompt: {
                    en: "Put `16px` of `gap` between the boxes of `.row`.",
                    de: "Setze `16px` `gap` zwischen die Boxen von `.row`.",
                },
                checks: [
                    { kind: "num", sel: ".row", prop: "column-gap", value: 16 },
                    { kind: "rel", a: ".b2", b: ".b1", rel: "gap-x", value: 16 },
                    { kind: "rel", a: ".b3", b: ".b2", rel: "gap-x", value: 16 },
                ],
            },
            {
                id: "wrap",
                prompt: {
                    en: "`.tags` is only `340px` wide. Let the boxes wrap into rows of three, with `12px` gap in both directions.",
                    de: "`.tags` ist nur `340px` breit. Lass die Boxen in Dreier-Zeilen umbrechen, mit `12px` gap in beide Richtungen.",
                },
                checks: [
                    { kind: "style", sel: ".tags", prop: "flex-wrap", is: "wrap" },
                    { kind: "rel", a: ".t3", b: ".t1", rel: "same-row" },
                    { kind: "rel", a: ".t4", b: ".t1", rel: "same-column" },
                    { kind: "rel", a: ".t2", b: ".t1", rel: "gap-x", value: 12 },
                    { kind: "rel", a: ".t4", b: ".t1", rel: "gap-y", value: 12 },
                ],
            },
        ],
        hints: [
            {
                en: "`gap` goes on the container, not on the boxes. One value sets both directions.",
                de: "`gap` gehört an den Container, nicht an die Boxen. Ein Wert setzt beide Richtungen.",
            },
            {
                en: "`.row { gap: 16px; }` and `.tags { flex-wrap: wrap; gap: 12px; }`",
                de: "`.row { gap: 16px; }` und `.tags { flex-wrap: wrap; gap: 12px; }`",
            },
        ],
        solution: {
            css: `${RESET}.row,
.tags {
  display: flex;
  margin-bottom: 24px;
  background: #f3f0ff;
}
.row {
  width: 400px;
  gap: 16px;
}
.tags {
  width: 340px;
  flex-wrap: wrap;
  gap: 12px;
}
.box {
  width: 100px;
  height: 50px;
  border-radius: 6px;
  color: #fff;
  font-weight: 600;
  line-height: 50px;
  text-align: center;
}
${COLORS}`,
        },
        wrong: [
            {
                css: `${RESET}.row,
.tags {
  display: flex;
  margin-bottom: 24px;
  background: #f3f0ff;
}
.row {
  width: 400px;
  gap: 16px;
}
.tags {
  width: 340px;
  flex-wrap: wrap;
}
.box {
  width: 100px;
  height: 50px;
  border-radius: 6px;
  color: #fff;
  font-weight: 600;
  line-height: 50px;
  text-align: center;
}
${COLORS}`,
                why: "wrapping without the gap",
            },
            {
                css: `${RESET}.row,
.tags {
  display: flex;
  margin-bottom: 24px;
  background: #f3f0ff;
}
.row {
  width: 400px;
  gap: 16px;
}
.tags {
  width: 340px;
  flex-wrap: nowrap;
  gap: 12px;
}
.box {
  width: 100px;
  height: 50px;
  border-radius: 6px;
  color: #fff;
  font-weight: 600;
  line-height: 50px;
  text-align: center;
}
${COLORS}`,
                why: "nowrap squeezes all six boxes into one line",
            },
        ],
    },
    {
        id: "flex-grow",
        title: { en: "Flexbox: grow and shrink", de: "Flexbox: grow und shrink" },
        goal: {
            en: "Let items share space with flex-grow, flex-shrink and the flex shorthand.",
            de: "Items mit flex-grow, flex-shrink und der flex-Kurzform den Platz teilen lassen.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "`flex-grow` hands out the leftover space: an item with `flex-grow: 1` swallows it, and with several growing items the numbers are the shares (`2` gets twice as much as `1`). `flex-shrink: 0` forbids an item to shrink when space runs out.",
                    de: "`flex-grow` verteilt den übrigen Platz: Ein Item mit `flex-grow: 1` schluckt ihn, und bei mehreren wachsenden Items sind die Zahlen die Anteile (`2` bekommt doppelt so viel wie `1`). `flex-shrink: 0` verbietet einem Item zu schrumpfen, wenn der Platz knapp wird.",
                },
            },
            {
                kind: "code",
                lang: "css",
                code: ".main {\n  flex: 1;\n}\n.logo {\n  flex: 0 0 120px; /* grow shrink basis */\n}",
            },
            {
                kind: "tip",
                text: {
                    en: "`flex: 1` is short for `1 1 0`: grow, shrink, and start from a size of 0, so the items share the space by ratio alone.",
                    de: "`flex: 1` ist die Kurzform für `1 1 0`: wachsen, schrumpfen und bei einer Größe von 0 starten. So teilen die Items den Platz allein nach Verhältnis.",
                },
            },
        ],
        starter: {
            html: `<div class="row one"><div class="side">Side</div><div class="main">Main</div><div class="aside">Aside</div></div>
<div class="row two"><div class="p">1</div><div class="q">2</div><div class="r">1</div></div>
<div class="row three"><div class="f1">Fixed</div><div class="f2">Other</div></div>`,
            css: `${RESET}.row {
  display: flex;
  width: 500px;
  height: 60px;
  margin-bottom: 16px;
  background: #f3f0ff;
}
.row > div {
  background: #1f6fb8;
  color: #fff;
  font-weight: 600;
  text-align: center;
  line-height: 60px;
  box-shadow: inset -2px 0 #f3f0ff;
}
.side,
.aside {
  width: 100px;
  background: #d6246e;
}
.three {
  width: 300px;
}
.f1,
.f2 {
  width: 200px;
}
.f1 {
  background: #2e8b3d;
}
`,
        },
        tasks: [
            {
                id: "fill",
                prompt: {
                    en: "`.main` should fill all the space between the two fixed `100px` columns: give it `flex-grow: 1`.",
                    de: "`.main` soll den ganzen Platz zwischen den beiden festen `100px`-Spalten füllen: gib ihm `flex-grow: 1`.",
                },
                checks: [
                    { kind: "num", sel: ".main", prop: "flex-grow", value: { min: 1 } },
                    { kind: "box", sel: ".main", w: 300 },
                    { kind: "box", sel: ".side", w: 100 },
                    { kind: "box", sel: ".aside", w: 100 },
                ],
            },
            {
                id: "ratio",
                prompt: {
                    en: "In `.two` the boxes share the row in the ratio 1 : 2 : 1: `.p` and `.r` get `flex: 1`, `.q` gets `flex: 2`.",
                    de: "In `.two` teilen sich die Boxen die Reihe im Verhältnis 1 : 2 : 1: `.p` und `.r` bekommen `flex: 1`, `.q` bekommt `flex: 2`.",
                },
                checks: [
                    { kind: "box", sel: ".p", w: 125 },
                    { kind: "box", sel: ".q", w: 250 },
                    { kind: "box", sel: ".r", w: 125 },
                ],
            },
            {
                id: "shrink",
                prompt: {
                    en: "`.three` is `300px` wide, but both boxes want `200px`. Keep `.f1` at its full `200px` with `flex-shrink: 0`; `.f2` takes what is left.",
                    de: "`.three` ist `300px` breit, aber beide Boxen wollen `200px`. Halte `.f1` mit `flex-shrink: 0` bei vollen `200px`; `.f2` nimmt den Rest.",
                },
                checks: [
                    { kind: "style", sel: ".f1", prop: "flex-shrink", is: "0" },
                    { kind: "box", sel: ".f1", w: 200 },
                    { kind: "box", sel: ".f2", w: 100 },
                ],
            },
        ],
        hints: [
            {
                en: "Three different rules: grow for `.main`, ratios for `.p .q .r`, shrink for `.f1`. Do not put `flex` on `.side` and `.aside`, they stay fixed.",
                de: "Drei verschiedene Regeln: grow für `.main`, Verhältnisse für `.p .q .r`, shrink für `.f1`. Gib `.side` und `.aside` kein `flex`, die bleiben fix.",
            },
            {
                en: "`.main { flex-grow: 1; }` `.p, .r { flex: 1; }` `.q { flex: 2; }` `.f1 { flex-shrink: 0; }`",
                de: "`.main { flex-grow: 1; }` `.p, .r { flex: 1; }` `.q { flex: 2; }` `.f1 { flex-shrink: 0; }`",
            },
        ],
        solution: {
            css: `${RESET}.row {
  display: flex;
  width: 500px;
  height: 60px;
  margin-bottom: 16px;
  background: #f3f0ff;
}
.row > div {
  background: #1f6fb8;
  color: #fff;
  font-weight: 600;
  text-align: center;
  line-height: 60px;
  box-shadow: inset -2px 0 #f3f0ff;
}
.side,
.aside {
  width: 100px;
  background: #d6246e;
}
.main {
  flex-grow: 1;
}
.p,
.r {
  flex: 1;
}
.q {
  flex: 2;
}
.three {
  width: 300px;
}
.f1,
.f2 {
  width: 200px;
}
.f1 {
  flex-shrink: 0;
  background: #2e8b3d;
}
`,
        },
        wrong: [
            {
                css: `${RESET}.row {
  display: flex;
  width: 500px;
  height: 60px;
  margin-bottom: 16px;
  background: #f3f0ff;
}
.row > div {
  flex: 1;
  background: #1f6fb8;
  color: #fff;
  font-weight: 600;
  text-align: center;
  line-height: 60px;
  box-shadow: inset -2px 0 #f3f0ff;
}
.side,
.aside {
  width: 100px;
  background: #d6246e;
}
.three {
  width: 300px;
}
.f1,
.f2 {
  width: 200px;
}
.f1 {
  background: #2e8b3d;
}
`,
                why: "flex: 1 on every item: nobody keeps their fixed width and the ratio is 1 : 1 : 1",
            },
            {
                css: `${RESET}.row {
  display: flex;
  width: 500px;
  height: 60px;
  margin-bottom: 16px;
  background: #f3f0ff;
}
.row > div {
  background: #1f6fb8;
  color: #fff;
  font-weight: 600;
  text-align: center;
  line-height: 60px;
  box-shadow: inset -2px 0 #f3f0ff;
}
.side,
.aside {
  width: 100px;
  background: #d6246e;
}
.main {
  width: 300px;
}
.p,
.q,
.r {
  flex: 1;
}
.three {
  width: 300px;
}
.f1,
.f2 {
  width: 200px;
}
.f1 {
  flex-shrink: 0;
  background: #2e8b3d;
}
`,
                why: "a hard-coded width instead of flex-grow, and flex: 1 for the 2 as well",
            },
        ],
    },
    {
        id: "flex-center",
        title: { en: "Flexbox: centring and push-right", de: "Flexbox: Zentrieren und nach rechts schieben" },
        goal: {
            en: "Centre a box in a box, and build a nav bar with auto margins.",
            de: "Eine Box in einer Box zentrieren und eine Navigationsleiste mit auto-Margins bauen.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "Centring in both directions is two lines: `justify-content: center` for the main axis and `align-items: center` for the cross axis. In CSS that is the whole trick that used to be so hard.",
                    de: "Das Zentrieren in beide Richtungen sind zwei Zeilen: `justify-content: center` für die Hauptachse und `align-items: center` für die Querachse. Mehr braucht es nicht für den Trick, der früher so schwer war.",
                },
            },
            {
                kind: "code",
                lang: "css",
                code: ".stage {\n  display: flex;\n  justify-content: center;\n  align-items: center;\n}",
            },
            {
                kind: "p",
                text: {
                    en: "An `auto` margin on a flex item soaks up all the free space on its side. `margin-left: auto` shoves that item, and everything after it, to the far end: the classic logo-left, login-right bar.",
                    de: "Ein `auto`-Margin an einem Flex-Item saugt allen freien Platz auf seiner Seite auf. `margin-left: auto` schiebt dieses Item und alles danach ganz ans Ende: die klassische Leiste mit Logo links und Login rechts.",
                },
            },
        ],
        starter: {
            html: `<div class="stage"><div class="dot"></div></div>
<div class="nav">
  <a href="#" class="logo">Logo</a>
  <a href="#" class="l1">Docs</a>
  <a href="#" class="l2">Blog</a>
  <a href="#" class="login">Login</a>
</div>`,
            css: `${RESET}.stage {
  width: 300px;
  height: 200px;
  margin-bottom: 16px;
  background: #ffe8f1;
}
.dot {
  width: 60px;
  height: 60px;
  border-radius: 50%;
  background: #d6246e;
}
.nav {
  width: 500px;
  height: 56px;
  padding: 0 16px;
  gap: 8px;
  background: #1f2937;
}
.nav a {
  display: block;
  width: 70px;
  height: 32px;
  border-radius: 6px;
  background: #374151;
  color: #fff;
  font-size: 14px;
  line-height: 32px;
  text-align: center;
  text-decoration: none;
}
.nav .login {
  background: #d6246e;
}
`,
        },
        tasks: [
            {
                id: "centre",
                prompt: {
                    en: "Centre `.dot` in the middle of `.stage`, horizontally and vertically, with flexbox.",
                    de: "Zentriere `.dot` mit Flexbox horizontal und vertikal in der Mitte von `.stage`.",
                },
                checks: [
                    { kind: "style", sel: ".stage", prop: "display", is: "flex" },
                    { kind: "rel", a: ".dot", b: ".stage", rel: "centered" },
                    { kind: "box", sel: ".dot", w: 60, h: 60 },
                ],
            },
            {
                id: "nav",
                prompt: {
                    en: "Make `.nav` a row of flex items, vertically centred. The links keep their `8px` gap, only `.login` jumps to the far right edge (inside the `16px` padding).",
                    de: "Mach `.nav` zu einer Reihe von Flex-Items, vertikal zentriert. Die Links behalten `8px` Abstand, nur `.login` springt ganz an den rechten Rand (innerhalb des `16px`-Paddings).",
                },
                checks: [
                    { kind: "style", sel: ".nav", prop: "display", is: "flex" },
                    { kind: "rel", a: ".logo", b: ".nav", rel: "centered-y" },
                    { kind: "rel", a: ".l1", b: ".logo", rel: "gap-x", value: 8 },
                    { kind: "rel", a: ".l2", b: ".l1", rel: "gap-x", value: 8 },
                    { kind: "box", sel: ".login", x: 414, w: 70 },
                ],
            },
        ],
        hints: [
            {
                en: "The stage needs `display: flex` plus the two centring properties. For the nav, only one item gets a margin.",
                de: "Die Bühne braucht `display: flex` und die beiden Zentrier-Eigenschaften. In der Nav bekommt nur ein Item ein Margin.",
            },
            {
                en: "`.stage { display: flex; justify-content: center; align-items: center; }` and `.nav { display: flex; align-items: center; }` `.login { margin-left: auto; }`",
                de: "`.stage { display: flex; justify-content: center; align-items: center; }` und `.nav { display: flex; align-items: center; }` `.login { margin-left: auto; }`",
            },
        ],
        solution: {
            css: `${RESET}.stage {
  display: flex;
  justify-content: center;
  align-items: center;
  width: 300px;
  height: 200px;
  margin-bottom: 16px;
  background: #ffe8f1;
}
.dot {
  width: 60px;
  height: 60px;
  border-radius: 50%;
  background: #d6246e;
}
.nav {
  display: flex;
  align-items: center;
  width: 500px;
  height: 56px;
  padding: 0 16px;
  gap: 8px;
  background: #1f2937;
}
.nav a {
  display: block;
  width: 70px;
  height: 32px;
  border-radius: 6px;
  background: #374151;
  color: #fff;
  font-size: 14px;
  line-height: 32px;
  text-align: center;
  text-decoration: none;
}
.nav .login {
  margin-left: auto;
  background: #d6246e;
}
`,
        },
        wrong: [
            {
                css: `${RESET}.stage {
  display: flex;
  justify-content: center;
  width: 300px;
  height: 200px;
  margin-bottom: 16px;
  background: #ffe8f1;
}
.dot {
  width: 60px;
  height: 60px;
  border-radius: 50%;
  background: #d6246e;
}
.nav {
  display: flex;
  align-items: center;
  width: 500px;
  height: 56px;
  padding: 0 16px;
  gap: 8px;
  background: #1f2937;
}
.nav a {
  display: block;
  width: 70px;
  height: 32px;
  border-radius: 6px;
  background: #374151;
  color: #fff;
  font-size: 14px;
  line-height: 32px;
  text-align: center;
  text-decoration: none;
}
.nav .login {
  margin-left: auto;
  background: #d6246e;
}
`,
                why: "only justify-content: the dot is centred horizontally but sticks to the top",
            },
            {
                css: `${RESET}.stage {
  display: flex;
  justify-content: center;
  align-items: center;
  width: 300px;
  height: 200px;
  margin-bottom: 16px;
  background: #ffe8f1;
}
.dot {
  width: 60px;
  height: 60px;
  border-radius: 50%;
  background: #d6246e;
}
.nav {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 500px;
  height: 56px;
  padding: 0 16px;
  gap: 8px;
  background: #1f2937;
}
.nav a {
  display: block;
  width: 70px;
  height: 32px;
  border-radius: 6px;
  background: #374151;
  color: #fff;
  font-size: 14px;
  line-height: 32px;
  text-align: center;
  text-decoration: none;
}
.nav .login {
  background: #d6246e;
}
`,
                why: "space-between spreads all four links apart instead of pushing only the last one",
            },
        ],
    },

    // ── Grid ─────────────────────────────────────────────────────────────────────────────────────
    {
        id: "grid-basics",
        title: { en: "Grid: columns and rows", de: "Grid: Spalten und Zeilen" },
        goal: {
            en: "Lay out items in a two-dimensional grid.",
            de: "Items in einem zweidimensionalen Raster anordnen.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "Flexbox lays out one line at a time. **Grid** lays out rows *and* columns together. Make the parent a grid with `display: grid`, then describe its tracks: `grid-template-columns` lists the width of each column, `grid-template-rows` the height of each row.",
                    de: "Flexbox ordnet jeweils eine Linie an. **Grid** ordnet Zeilen *und* Spalten zusammen an. Mach das Elternelement mit `display: grid` zum Grid und beschreibe dann seine Spuren: `grid-template-columns` listet die Breite jeder Spalte, `grid-template-rows` die Höhe jeder Zeile.",
                },
            },
            {
                kind: "code",
                lang: "css",
                code: ".grid {\n  display: grid;\n  grid-template-columns: 100px 200px 100px;\n  grid-template-rows: 40px 80px;\n}",
            },
            {
                kind: "tip",
                text: {
                    en: "The children are placed automatically, left to right, then onto the next row. Values are separated by spaces, not commas.",
                    de: "Die Kinder werden automatisch platziert, von links nach rechts und dann in die nächste Zeile. Die Werte werden mit Leerzeichen getrennt, nicht mit Kommas.",
                },
            },
        ],
        starter: {
            html: `<div class="grid one">
  <div class="cell">1</div><div class="cell">2</div><div class="cell">3</div>
  <div class="cell">4</div><div class="cell">5</div><div class="cell">6</div>
</div>
<div class="grid two">
  <div class="cell">1</div><div class="cell">2</div>
  <div class="cell">3</div><div class="cell">4</div>
</div>`,
            css: `${RESET}.grid {
  margin-bottom: 20px;
  background: #f3f0ff;
}
.one {
  width: 420px;
}
.one .cell {
  height: 50px;
}
.two {
  width: 240px;
}
.cell {
  background: #1f6fb8;
  color: #fff;
  font-weight: 600;
  text-align: center;
  border: 2px solid #f3f0ff;
}
`,
        },
        tasks: [
            {
                id: "columns",
                prompt: {
                    en: "Make `.one` a grid with three columns: `100px`, `200px` and `100px`.",
                    de: "Mach `.one` zu einem Grid mit drei Spalten: `100px`, `200px` und `100px`.",
                },
                checks: [
                    { kind: "style", sel: ".one", prop: "display", is: "grid" },
                    { kind: "box", sel: ".one .cell", nth: 0, w: 100 },
                    { kind: "box", sel: ".one .cell", nth: 1, w: 200 },
                    { kind: "box", sel: ".one .cell", nth: 2, w: 100 },
                    { kind: "rel", a: ".one .cell", nth: 3, b: ".one .cell", rel: "same-column" },
                ],
            },
            {
                id: "rows",
                prompt: {
                    en: "Make `.two` a grid too: two columns of `120px` and two rows, the first `40px` and the second `80px` tall.",
                    de: "Mach auch `.two` zum Grid: zwei Spalten à `120px` und zwei Zeilen, die erste `40px` und die zweite `80px` hoch.",
                },
                checks: [
                    { kind: "style", sel: ".two", prop: "display", is: "grid" },
                    { kind: "rel", a: ".two .cell", nth: 1, b: ".two .cell", rel: "same-row" },
                    { kind: "box", sel: ".two .cell", nth: 0, w: 120, h: 40 },
                    { kind: "box", sel: ".two .cell", nth: 3, w: 120, h: 80 },
                ],
            },
        ],
        hints: [
            {
                en: "Start with `display: grid` on `.one` and `.two`, then one `grid-template-…` line each (the rows only for `.two`).",
                de: "Beginne mit `display: grid` bei `.one` und `.two`, dann je eine `grid-template-…`-Zeile (Zeilen nur bei `.two`).",
            },
            {
                en: "`grid-template-columns: 100px 200px 100px;` and for `.two` also `grid-template-columns: 120px 120px; grid-template-rows: 40px 80px;`",
                de: "`grid-template-columns: 100px 200px 100px;` und bei `.two` außerdem `grid-template-columns: 120px 120px; grid-template-rows: 40px 80px;`",
            },
        ],
        solution: {
            css: `${RESET}.grid {
  display: grid;
  margin-bottom: 20px;
  background: #f3f0ff;
}
.one {
  grid-template-columns: 100px 200px 100px;
  width: 420px;
}
.one .cell {
  height: 50px;
}
.two {
  grid-template-columns: 120px 120px;
  grid-template-rows: 40px 80px;
  width: 240px;
}
.cell {
  background: #1f6fb8;
  color: #fff;
  font-weight: 600;
  text-align: center;
  border: 2px solid #f3f0ff;
}
`,
        },
        wrong: [
            {
                css: `${RESET}.grid {
  display: grid;
  margin-bottom: 20px;
  background: #f3f0ff;
}
.one {
  grid-template-columns: 100px, 200px, 100px;
  width: 420px;
}
.one .cell {
  height: 50px;
}
.two {
  grid-template-columns: 120px, 120px;
  grid-template-rows: 40px, 80px;
  width: 240px;
}
.cell {
  background: #1f6fb8;
  color: #fff;
  font-weight: 600;
  text-align: center;
  border: 2px solid #f3f0ff;
}
`,
                why: "commas make the value invalid, so the browser ignores it",
            },
            {
                css: `${RESET}.grid {
  margin-bottom: 20px;
  background: #f3f0ff;
}
.one {
  grid-template-columns: 100px 200px 100px;
  width: 420px;
}
.one .cell {
  height: 50px;
}
.two {
  grid-template-columns: 120px 120px;
  grid-template-rows: 40px 80px;
  width: 240px;
}
.cell {
  background: #1f6fb8;
  color: #fff;
  font-weight: 600;
  text-align: center;
  border: 2px solid #f3f0ff;
}
`,
                why: "grid-template-columns does nothing without display: grid",
            },
        ],
    },
    {
        id: "grid-fr-gap",
        title: { en: "Grid: fr units and gap", de: "Grid: fr-Einheiten und gap" },
        goal: {
            en: "Share space in ratios with fr and add gutters with gap.",
            de: "Platz mit fr im Verhältnis teilen und mit gap Abstände setzen.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "The `fr` unit is a **share of the free space**. `1fr 2fr` makes the second column twice as wide as the first, whatever the container's width. `repeat(3, 1fr)` is the short way to say three equal columns.",
                    de: "Die Einheit `fr` ist ein **Anteil am freien Platz**. `1fr 2fr` macht die zweite Spalte doppelt so breit wie die erste, egal wie breit der Container ist. `repeat(3, 1fr)` ist die Kurzschreibweise für drei gleich breite Spalten.",
                },
            },
            {
                kind: "code",
                lang: "css",
                code: ".cards {\n  display: grid;\n  grid-template-columns: repeat(3, 1fr);\n  column-gap: 16px;\n  row-gap: 8px;\n}",
            },
            {
                kind: "tip",
                text: {
                    en: "`gap` works in grid like in flex and is taken off *before* the `fr` shares are computed. `gap: 8px 16px` is row-gap first, then column-gap.",
                    de: "`gap` funktioniert im Grid wie in Flex und wird abgezogen, *bevor* die `fr`-Anteile berechnet werden. `gap: 8px 16px` heißt erst row-gap, dann column-gap.",
                },
            },
        ],
        starter: {
            html: `<div class="layout"><div class="cell a">1fr</div><div class="cell b">2fr</div></div>
<div class="cards">
  <div class="cell c1">1</div><div class="cell c2">2</div><div class="cell c3">3</div>
  <div class="cell c4">4</div><div class="cell c5">5</div><div class="cell c6">6</div>
</div>`,
            css: `${RESET}.layout,
.cards {
  display: grid;
  width: 540px;
  margin-bottom: 24px;
  background: #f3f0ff;
}
.cell {
  height: 50px;
  border-radius: 6px;
  background: #1f6fb8;
  color: #fff;
  font-weight: 600;
  line-height: 50px;
  text-align: center;
}
`,
        },
        tasks: [
            {
                id: "fr",
                prompt: {
                    en: "`.layout` gets two columns, the second twice as wide as the first (`1fr 2fr`), with `20px` gap between them.",
                    de: "`.layout` bekommt zwei Spalten, die zweite doppelt so breit wie die erste (`1fr 2fr`), mit `20px` gap dazwischen.",
                },
                checks: [
                    { kind: "box", sel: ".layout .a", w: { approx: 173.3, tol: 1 } },
                    { kind: "box", sel: ".layout .b", w: { approx: 346.7, tol: 1 } },
                    { kind: "rel", a: ".layout .b", b: ".layout .a", rel: "gap-x", value: 20 },
                ],
            },
            {
                id: "cards",
                prompt: {
                    en: "`.cards` shows three equal columns (`repeat(3, 1fr)`) with `16px` between columns but only `8px` between rows.",
                    de: "`.cards` zeigt drei gleich breite Spalten (`repeat(3, 1fr)`) mit `16px` zwischen den Spalten, aber nur `8px` zwischen den Zeilen.",
                },
                checks: [
                    { kind: "box", sel: ".cards .c2", w: { approx: 169.3, tol: 1 } },
                    { kind: "rel", a: ".c3", b: ".c1", rel: "same-row" },
                    { kind: "rel", a: ".c2", b: ".c1", rel: "gap-x", value: 16 },
                    { kind: "rel", a: ".c4", b: ".c1", rel: "gap-y", value: 8 },
                ],
            },
        ],
        hints: [
            {
                en: "Both are already `display: grid`. Columns first, then the gap. `fr` values are plain numbers followed by `fr`.",
                de: "Beide sind schon `display: grid`. Erst die Spalten, dann der Abstand. `fr`-Werte sind einfache Zahlen mit `fr` dahinter.",
            },
            {
                en: "`.layout { grid-template-columns: 1fr 2fr; gap: 20px; }` `.cards { grid-template-columns: repeat(3, 1fr); gap: 8px 16px; }`",
                de: "`.layout { grid-template-columns: 1fr 2fr; gap: 20px; }` `.cards { grid-template-columns: repeat(3, 1fr); gap: 8px 16px; }`",
            },
        ],
        solution: {
            css: `${RESET}.layout,
.cards {
  display: grid;
  width: 540px;
  margin-bottom: 24px;
  background: #f3f0ff;
}
.layout {
  grid-template-columns: 1fr 2fr;
  gap: 20px;
}
.cards {
  grid-template-columns: repeat(3, 1fr);
  gap: 8px 16px;
}
.cell {
  height: 50px;
  border-radius: 6px;
  background: #1f6fb8;
  color: #fff;
  font-weight: 600;
  line-height: 50px;
  text-align: center;
}
`,
        },
        wrong: [
            {
                css: `${RESET}.layout,
.cards {
  display: grid;
  width: 540px;
  margin-bottom: 24px;
  background: #f3f0ff;
}
.layout {
  grid-template-columns: 2fr 1fr;
  gap: 20px;
}
.cards {
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
}
.cell {
  height: 50px;
  border-radius: 6px;
  background: #1f6fb8;
  color: #fff;
  font-weight: 600;
  line-height: 50px;
  text-align: center;
}
`,
                why: "2fr 1fr is the wrong way round, and gap: 16px also makes the row gap 16px",
            },
            {
                css: `${RESET}.layout,
.cards {
  display: grid;
  width: 540px;
  margin-bottom: 24px;
  background: #f3f0ff;
}
.layout {
  grid-template-columns: 1fr 2fr;
  gap: 20px;
}
.cards {
  grid-template-columns: 1fr 1fr;
  gap: 8px 16px;
}
.cell {
  height: 50px;
  border-radius: 6px;
  background: #1f6fb8;
  color: #fff;
  font-weight: 600;
  line-height: 50px;
  text-align: center;
}
`,
                why: "two columns instead of three",
            },
        ],
    },
    {
        id: "grid-areas",
        title: { en: "Grid: template areas", de: "Grid: Template Areas" },
        goal: {
            en: "Draw a page layout with named grid areas.",
            de: "Ein Seitenlayout mit benannten Grid-Bereichen zeichnen.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "`grid-template-areas` lets you draw the layout as text: each quoted string is a row, each word a cell. Repeating a name makes that area span several cells. Then every child claims its area by name with `grid-area`.",
                    de: "Mit `grid-template-areas` zeichnest du das Layout als Text: Jeder String in Anführungszeichen ist eine Zeile, jedes Wort eine Zelle. Ein wiederholter Name lässt den Bereich mehrere Zellen überspannen. Dann beansprucht jedes Kind seinen Bereich per `grid-area` beim Namen.",
                },
            },
            {
                kind: "code",
                lang: "css",
                code: '.page {\n  grid-template-areas:\n    "top top"\n    "nav body";\n}\n.menu { grid-area: nav; }',
            },
            {
                kind: "tip",
                text: {
                    en: "Every row needs the same number of words and areas must be rectangles. Because items go where their name says, the HTML order does not matter. Use `.` for an empty cell.",
                    de: "Jede Zeile braucht gleich viele Wörter und Bereiche müssen Rechtecke sein. Weil die Items dorthin gehen, wo ihr Name es sagt, spielt die HTML-Reihenfolge keine Rolle. Mit `.` bleibt eine Zelle leer.",
                },
            },
        ],
        starter: {
            html: `<div class="page">
  <header class="hd">Header</header>
  <main class="mn">Main</main>
  <aside class="sb">Sidebar</aside>
  <footer class="ft">Footer</footer>
</div>`,
            css: `${RESET}.page {
  display: grid;
  grid-template-columns: 160px 1fr;
  grid-template-rows: 60px 1fr 50px;
  gap: 8px;
  width: 560px;
  height: 300px;
}
.page > * {
  padding: 8px;
  border-radius: 6px;
  color: #fff;
  font-weight: 600;
}
.hd {
  background: #d6246e;
}
.sb {
  background: #6b46c1;
}
.mn {
  background: #1f6fb8;
}
.ft {
  background: #2e8b3d;
}
`,
        },
        tasks: [
            {
                id: "areas",
                prompt: {
                    en: "Draw the page: the header spans the full top row, the sidebar sits left of the main area, the footer spans the bottom. Name the areas `header`, `sidebar`, `main`, `footer` and give each child its `grid-area`.",
                    de: "Zeichne die Seite: Der Header geht über die ganze obere Zeile, die Sidebar steht links neben dem Main-Bereich, der Footer geht über die untere Zeile. Nenne die Bereiche `header`, `sidebar`, `main`, `footer` und gib jedem Kind seine `grid-area`.",
                },
                checks: [
                    { kind: "box", sel: ".hd", x: 0, y: 0, w: 560, h: 60 },
                    { kind: "box", sel: ".sb", x: 0, y: 68, w: 160, h: 174 },
                    { kind: "box", sel: ".mn", x: 168, y: 68, w: 392, h: 174 },
                    { kind: "box", sel: ".ft", x: 0, y: 250, w: 560, h: 50 },
                ],
            },
        ],
        hints: [
            {
                en: "Three rows of text, two words each: row 1 is the header twice, row 2 has sidebar and main, row 3 is the footer twice.",
                de: "Drei Textzeilen mit je zwei Wörtern: Zeile 1 ist zweimal der Header, Zeile 2 hat Sidebar und Main, Zeile 3 ist zweimal der Footer.",
            },
            {
                en: 'Add `grid-template-areas: "header header" "sidebar main" "footer footer";` to `.page`, then `.hd { grid-area: header; }` and the same for `.sb`, `.mn`, `.ft`.',
                de: 'Füge `grid-template-areas: "header header" "sidebar main" "footer footer";` zu `.page` hinzu, dann `.hd { grid-area: header; }` und genauso für `.sb`, `.mn`, `.ft`.',
            },
        ],
        solution: {
            css: `${RESET}.page {
  display: grid;
  grid-template-columns: 160px 1fr;
  grid-template-rows: 60px 1fr 50px;
  grid-template-areas:
    "header header"
    "sidebar main"
    "footer footer";
  gap: 8px;
  width: 560px;
  height: 300px;
}
.page > * {
  padding: 8px;
  border-radius: 6px;
  color: #fff;
  font-weight: 600;
}
.hd {
  grid-area: header;
  background: #d6246e;
}
.sb {
  grid-area: sidebar;
  background: #6b46c1;
}
.mn {
  grid-area: main;
  background: #1f6fb8;
}
.ft {
  grid-area: footer;
  background: #2e8b3d;
}
`,
        },
        wrong: [
            {
                css: `${RESET}.page {
  display: grid;
  grid-template-columns: 160px 1fr;
  grid-template-rows: 60px 1fr 50px;
  grid-template-areas:
    "header header"
    "sidebar main"
    "footer footer";
  gap: 8px;
  width: 560px;
  height: 300px;
}
.page > * {
  padding: 8px;
  border-radius: 6px;
  color: #fff;
  font-weight: 600;
}
.hd {
  background: #d6246e;
}
.sb {
  background: #6b46c1;
}
.mn {
  background: #1f6fb8;
}
.ft {
  background: #2e8b3d;
}
`,
                why: "the map exists, but the children never claim their areas with grid-area",
            },
            {
                css: `${RESET}.page {
  display: grid;
  grid-template-columns: 160px 1fr;
  grid-template-rows: 60px 1fr 50px;
  grid-template-areas:
    "header header"
    "main sidebar"
    "footer footer";
  gap: 8px;
  width: 560px;
  height: 300px;
}
.page > * {
  padding: 8px;
  border-radius: 6px;
  color: #fff;
  font-weight: 600;
}
.hd {
  grid-area: header;
  background: #d6246e;
}
.sb {
  grid-area: sidebar;
  background: #6b46c1;
}
.mn {
  grid-area: main;
  background: #1f6fb8;
}
.ft {
  grid-area: footer;
  background: #2e8b3d;
}
`,
                why: "main and sidebar swapped: the narrow sidebar column now holds main",
            },
        ],
    },
    {
        id: "grid-place",
        title: { en: "Grid: placing items", de: "Grid: Items platzieren" },
        goal: {
            en: "Align items inside their grid cells with place-items and the -self properties.",
            de: "Items in ihren Grid-Zellen mit place-items und den -self-Eigenschaften ausrichten.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "A grid item can be smaller than its cell. `justify-items` aligns items **horizontally** inside their cells, `align-items` **vertically**, and `place-items` sets both at once. `place-items: center` is the shortest way to centre something in CSS.",
                    de: "Ein Grid-Item kann kleiner sein als seine Zelle. `justify-items` richtet Items **horizontal** in ihren Zellen aus, `align-items` **vertikal**, und `place-items` setzt beides auf einmal. `place-items: center` ist der kürzeste Weg, etwas in CSS zu zentrieren.",
                },
            },
            {
                kind: "code",
                lang: "css",
                code: ".stage {\n  display: grid;\n  place-items: center;\n}\n.item {\n  justify-self: end;   /* horizontal, one item */\n  align-self: center;  /* vertical, one item */\n}",
                words: [
                    { en: "horizontal, one item", de: "waagerecht, ein Item" },
                    { en: "vertical, one item", de: "senkrecht, ein Item" },
                ],
            },
            {
                kind: "tip",
                text: {
                    en: "Unlike flexbox, in grid `justify-` always means horizontal and `align-` vertical, for all items and for single ones (`-self`).",
                    de: "Anders als bei Flexbox heißt im Grid `justify-` immer horizontal und `align-` vertikal, für alle Items wie für einzelne (`-self`).",
                },
            },
        ],
        starter: {
            html: `<div class="stage"><div class="dot"></div></div>
<div class="board">
  <div class="k k1">1</div><div class="k k2">2</div>
  <div class="k k3">3</div><div class="k k4">4</div>
</div>`,
            css: `${RESET}.stage {
  display: grid;
  width: 300px;
  height: 200px;
  margin-bottom: 16px;
  background: #ffe8f1;
}
.dot {
  width: 60px;
  height: 60px;
  border-radius: 50%;
  background: #d6246e;
}
.board {
  display: grid;
  grid-template-columns: 150px 150px;
  grid-template-rows: 100px 100px;
  width: 300px;
  background: #e8f1ff;
}
.k {
  width: 50px;
  height: 50px;
  border-radius: 6px;
  background: #1f6fb8;
  color: #fff;
  font-weight: 600;
  line-height: 50px;
  text-align: center;
}
`,
        },
        tasks: [
            {
                id: "centre",
                prompt: {
                    en: "Centre `.dot` in `.stage` with a single property on `.stage`.",
                    de: "Zentriere `.dot` in `.stage` mit einer einzigen Eigenschaft an `.stage`.",
                },
                checks: [
                    { kind: "style", sel: ".stage", prop: "display", is: "grid" },
                    { kind: "rel", a: ".dot", b: ".stage", rel: "centered" },
                ],
            },
            {
                id: "self",
                prompt: {
                    en: "On `.board`: `.k2` is centred horizontally in its cell (`justify-self`), `.k3` vertically (`align-self`), and `.k4` sits in the bottom right corner of its cell (`place-self: end`).",
                    de: "Auf `.board`: `.k2` ist horizontal in seiner Zelle zentriert (`justify-self`), `.k3` vertikal (`align-self`) und `.k4` sitzt unten rechts in seiner Zelle (`place-self: end`).",
                },
                checks: [
                    { kind: "box", sel: ".k1", x: 0, y: 216 },
                    { kind: "box", sel: ".k2", x: 200, y: 216 },
                    { kind: "box", sel: ".k3", x: 0, y: 341 },
                    { kind: "box", sel: ".k4", x: 250, y: 366 },
                ],
            },
        ],
        hints: [
            {
                en: "`.dot` is a grid item already, so `.stage` only needs one alignment property that covers both directions. For the board, each item gets its own `-self` property.",
                de: "`.dot` ist schon ein Grid-Item, also braucht `.stage` nur eine Ausrichtungs-Eigenschaft für beide Richtungen. Auf dem Board bekommt jedes Item seine eigene `-self`-Eigenschaft.",
            },
            {
                en: "`.stage { place-items: center; }` `.k2 { justify-self: center; }` `.k3 { align-self: center; }` `.k4 { place-self: end; }`",
                de: "`.stage { place-items: center; }` `.k2 { justify-self: center; }` `.k3 { align-self: center; }` `.k4 { place-self: end; }`",
            },
        ],
        solution: {
            css: `${RESET}.stage {
  display: grid;
  place-items: center;
  width: 300px;
  height: 200px;
  margin-bottom: 16px;
  background: #ffe8f1;
}
.dot {
  width: 60px;
  height: 60px;
  border-radius: 50%;
  background: #d6246e;
}
.board {
  display: grid;
  grid-template-columns: 150px 150px;
  grid-template-rows: 100px 100px;
  width: 300px;
  background: #e8f1ff;
}
.k {
  width: 50px;
  height: 50px;
  border-radius: 6px;
  background: #1f6fb8;
  color: #fff;
  font-weight: 600;
  line-height: 50px;
  text-align: center;
}
.k2 {
  justify-self: center;
}
.k3 {
  align-self: center;
}
.k4 {
  place-self: end;
}
`,
        },
        wrong: [
            {
                css: `${RESET}.stage {
  display: grid;
  align-items: center;
  width: 300px;
  height: 200px;
  margin-bottom: 16px;
  background: #ffe8f1;
}
.dot {
  width: 60px;
  height: 60px;
  border-radius: 50%;
  background: #d6246e;
}
.board {
  display: grid;
  grid-template-columns: 150px 150px;
  grid-template-rows: 100px 100px;
  width: 300px;
  background: #e8f1ff;
}
.k {
  width: 50px;
  height: 50px;
  border-radius: 6px;
  background: #1f6fb8;
  color: #fff;
  font-weight: 600;
  line-height: 50px;
  text-align: center;
}
.k2 {
  justify-self: center;
}
.k3 {
  align-self: center;
}
.k4 {
  place-self: end;
}
`,
                why: "align-items only centres vertically; the dot also needs justify-items",
            },
            {
                css: `${RESET}.stage {
  display: grid;
  place-items: center;
  width: 300px;
  height: 200px;
  margin-bottom: 16px;
  background: #ffe8f1;
}
.dot {
  width: 60px;
  height: 60px;
  border-radius: 50%;
  background: #d6246e;
}
.board {
  display: grid;
  grid-template-columns: 150px 150px;
  grid-template-rows: 100px 100px;
  width: 300px;
  background: #e8f1ff;
}
.k {
  width: 50px;
  height: 50px;
  border-radius: 6px;
  background: #1f6fb8;
  color: #fff;
  font-weight: 600;
  line-height: 50px;
  text-align: center;
}
.k2 {
  align-self: center;
}
.k3 {
  justify-self: center;
}
.k4 {
  place-self: end;
}
`,
                why: "justify-self and align-self swapped on k2 and k3",
            },
        ],
    },
    {
        id: "grid-auto-fit",
        title: { en: "Grid: auto-fit and minmax", de: "Grid: auto-fit und minmax" },
        goal: {
            en: "Build a grid that adapts its column count by itself, without media queries.",
            de: "Ein Grid bauen, das seine Spaltenzahl selbst anpasst, ganz ohne Media Queries.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "`minmax(140px, 1fr)` means: a column is at least `140px` wide, and may grow to share the free space. Combine it with `repeat(auto-fit, …)` and the browser fits as many columns as there is room for.",
                    de: "`minmax(140px, 1fr)` heißt: Eine Spalte ist mindestens `140px` breit und darf wachsen, um den freien Platz zu teilen. Kombiniere es mit `repeat(auto-fit, …)`, und der Browser setzt so viele Spalten, wie Platz haben.",
                },
            },
            {
                kind: "code",
                lang: "css",
                code: ".gallery {\n  display: grid;\n  grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));\n  gap: 16px;\n}",
            },
            {
                kind: "tip",
                text: {
                    en: "On a phone you get one or two columns, on a desktop six or more: a responsive grid in one line. Do not write `auto-fit, 1fr` without `minmax`, that is not valid.",
                    de: "Auf dem Handy bekommst du ein oder zwei Spalten, am Desktop sechs oder mehr: ein responsives Grid in einer Zeile. Schreib nicht `auto-fit, 1fr` ohne `minmax`, das ist ungültig.",
                },
            },
        ],
        starter: {
            html: `<div class="gallery">
  <div class="tile t1">1</div><div class="tile t2">2</div><div class="tile t3">3</div><div class="tile t4">4</div>
  <div class="tile t5">5</div><div class="tile t6">6</div><div class="tile t7">7</div><div class="tile t8">8</div>
</div>`,
            css: `${RESET}.gallery {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
}
.tile {
  height: 80px;
  border-radius: 8px;
  color: #fff;
  font-weight: 600;
  line-height: 80px;
  text-align: center;
}
.tile:nth-child(3n + 1) {
  background: #d6246e;
}
.tile:nth-child(3n + 2) {
  background: #1f6fb8;
}
.tile:nth-child(3n) {
  background: #2e8b3d;
}
`,
        },
        responsive: true,
        tasks: [
            {
                id: "fit",
                prompt: {
                    en: "Give `.gallery` a `16px` gap and columns that are at least `140px` wide and share the rest: `repeat(auto-fit, minmax(140px, 1fr))`. At 600px that makes three columns.",
                    de: "Gib `.gallery` `16px` gap und Spalten, die mindestens `140px` breit sind und den Rest teilen: `repeat(auto-fit, minmax(140px, 1fr))`. Bei 600px sind das drei Spalten.",
                },
                checks: [
                    { kind: "rel", a: ".t3", b: ".t1", rel: "same-row" },
                    { kind: "rel", a: ".t4", b: ".t1", rel: "below" },
                    { kind: "rel", a: ".t2", b: ".t1", rel: "gap-x", value: 16 },
                    { kind: "rel", a: ".t4", b: ".t1", rel: "gap-y", value: 16 },
                ],
            },
            {
                id: "adapt",
                prompt: {
                    en: "No media query allowed to do the work: the same rule must give two columns at 320px and six columns at 960px, without sideways scrolling.",
                    de: "Keine Media Query darf die Arbeit machen: dieselbe Regel muss bei 320px zwei Spalten und bei 960px sechs Spalten ergeben, ohne seitliches Scrollen.",
                },
                checks: [
                    { kind: "rel", a: ".t2", b: ".t1", rel: "same-row", at: { width: 320 } },
                    { kind: "rel", a: ".t3", b: ".t1", rel: "below", at: { width: 320 } },
                    { kind: "box", sel: ".t1", w: 152, at: { width: 320 } },
                    { kind: "rel", a: ".t6", b: ".t1", rel: "same-row", at: { width: 960 } },
                    { kind: "rel", a: ".t7", b: ".t1", rel: "below", at: { width: 960 } },
                ],
            },
        ],
        hints: [
            {
                en: "One `grid-template-columns` line with `repeat(…)` and `minmax(…)` inside it. Do not forget the gap.",
                de: "Eine `grid-template-columns`-Zeile mit `repeat(…)` und `minmax(…)` darin. Den gap nicht vergessen.",
            },
            {
                en: "`grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 16px;`",
                de: "`grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 16px;`",
            },
        ],
        solution: {
            css: `${RESET}.gallery {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
  gap: 16px;
}
.tile {
  height: 80px;
  border-radius: 8px;
  color: #fff;
  font-weight: 600;
  line-height: 80px;
  text-align: center;
}
.tile:nth-child(3n + 1) {
  background: #d6246e;
}
.tile:nth-child(3n + 2) {
  background: #1f6fb8;
}
.tile:nth-child(3n) {
  background: #2e8b3d;
}
`,
        },
        wrong: [
            {
                css: `${RESET}.gallery {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
}
.tile {
  height: 80px;
  border-radius: 8px;
  color: #fff;
  font-weight: 600;
  line-height: 80px;
  text-align: center;
}
.tile:nth-child(3n + 1) {
  background: #d6246e;
}
.tile:nth-child(3n + 2) {
  background: #1f6fb8;
}
.tile:nth-child(3n) {
  background: #2e8b3d;
}
`,
                why: "a fixed three columns never adapts to 320px or 960px",
            },
            {
                css: `${RESET}.gallery {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 16px;
}
.tile {
  height: 80px;
  border-radius: 8px;
  color: #fff;
  font-weight: 600;
  line-height: 80px;
  text-align: center;
}
.tile:nth-child(3n + 1) {
  background: #d6246e;
}
.tile:nth-child(3n + 2) {
  background: #1f6fb8;
}
.tile:nth-child(3n) {
  background: #2e8b3d;
}
`,
                why: "a minimum of 300px is too wide, there are only one or two columns",
            },
        ],
    },
    {
        id: "grid-span",
        title: { en: "Grid: spanning cells", de: "Grid: Zellen überspannen" },
        goal: {
            en: "Make items span several columns and rows to build a dashboard.",
            de: "Items über mehrere Spalten und Zeilen spannen lassen und ein Dashboard bauen.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "An item can cover more than one cell. `grid-column: span 2` makes it two columns wide, `grid-row: span 2` two rows tall. To run from the first to the last grid line, use `grid-column: 1 / -1`: the line numbers count from the left, negative ones from the right.",
                    de: "Ein Item kann mehr als eine Zelle abdecken. `grid-column: span 2` macht es zwei Spalten breit, `grid-row: span 2` zwei Zeilen hoch. Um von der ersten bis zur letzten Rasterlinie zu reichen, nimm `grid-column: 1 / -1`: Die Linien werden von links gezählt, negative Zahlen von rechts.",
                },
            },
            {
                kind: "code",
                lang: "css",
                code: ".big {\n  grid-column: span 2;\n  grid-row: span 2;\n}\n.banner {\n  grid-column: 1 / -1;\n}",
            },
            {
                kind: "tip",
                text: {
                    en: "Write `span 2`, not just `2`: plain `grid-column: 2` means *start at line 2* and the item stays one cell wide.",
                    de: "Schreib `span 2`, nicht nur `2`: `grid-column: 2` bedeutet *beginne bei Linie 2*, und das Item bleibt eine Zelle breit.",
                },
            },
        ],
        starter: {
            html: `<div class="dash">
  <div class="tile hero">Hero</div>
  <div class="tile a">A</div>
  <div class="tile b">B</div>
  <div class="tile c">C</div>
  <div class="tile d">D</div>
  <div class="tile banner">Banner</div>
</div>`,
            css: `${RESET}.dash {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  grid-auto-rows: 80px;
  gap: 10px;
  width: 560px;
}
.tile {
  border-radius: 8px;
  background: #1f6fb8;
  color: #fff;
  font-weight: 600;
  padding: 8px;
}
.hero {
  background: #d6246e;
}
.banner {
  background: #2e8b3d;
}
`,
        },
        tasks: [
            {
                id: "hero",
                prompt: {
                    en: "Let `.hero` take a block of two columns by two rows.",
                    de: "Lass `.hero` einen Block aus zwei Spalten mal zwei Zeilen belegen.",
                },
                checks: [
                    { kind: "box", sel: ".hero", x: 0, y: 0, w: { approx: 275, tol: 1 }, h: 170 },
                    { kind: "box", sel: ".a", x: { approx: 285, tol: 1 }, y: 0 },
                    { kind: "box", sel: ".d", x: { approx: 427.5, tol: 1 }, y: 90 },
                ],
            },
            {
                id: "banner",
                prompt: {
                    en: "`.banner` must run across all four columns, from the first to the last line.",
                    de: "`.banner` muss über alle vier Spalten laufen, von der ersten bis zur letzten Linie.",
                },
                checks: [{ kind: "box", sel: ".banner", x: 0, y: 180, w: 560, h: 80 }],
            },
        ],
        hints: [
            {
                en: "`span` is the keyword you need, for the hero in both directions. For the banner, think of line numbers, or `span 4`.",
                de: "`span` ist das Schlüsselwort, das du brauchst, beim Hero in beide Richtungen. Beim Banner denk an Linien-Nummern oder `span 4`.",
            },
            {
                en: "`.hero { grid-column: span 2; grid-row: span 2; }` `.banner { grid-column: 1 / -1; }`",
                de: "`.hero { grid-column: span 2; grid-row: span 2; }` `.banner { grid-column: 1 / -1; }`",
            },
        ],
        solution: {
            css: `${RESET}.dash {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  grid-auto-rows: 80px;
  gap: 10px;
  width: 560px;
}
.tile {
  border-radius: 8px;
  background: #1f6fb8;
  color: #fff;
  font-weight: 600;
  padding: 8px;
}
.hero {
  grid-column: span 2;
  grid-row: span 2;
  background: #d6246e;
}
.banner {
  grid-column: 1 / -1;
  background: #2e8b3d;
}
`,
        },
        wrong: [
            {
                css: `${RESET}.dash {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  grid-auto-rows: 80px;
  gap: 10px;
  width: 560px;
}
.tile {
  border-radius: 8px;
  background: #1f6fb8;
  color: #fff;
  font-weight: 600;
  padding: 8px;
}
.hero {
  grid-column: 2;
  grid-row: 2;
  background: #d6246e;
}
.banner {
  grid-column: 1 / -1;
  background: #2e8b3d;
}
`,
                why: "without span, 2 only picks the start line: the hero stays one cell and moves",
            },
            {
                css: `${RESET}.dash {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  grid-auto-rows: 80px;
  gap: 10px;
  width: 560px;
}
.tile {
  border-radius: 8px;
  background: #1f6fb8;
  color: #fff;
  font-weight: 600;
  padding: 8px;
}
.hero {
  grid-column: span 2;
  grid-row: span 2;
  background: #d6246e;
}
.banner {
  grid-column: span 3;
  background: #2e8b3d;
}
`,
                why: "span 3 leaves the banner one column short of the full width",
            },
        ],
    },

    // ── Responsive ───────────────────────────────────────────────────────────────────────────────
    {
        id: "responsive-media",
        title: { en: "Media queries", de: "Media Queries" },
        goal: {
            en: "Change the layout at a screen width with @media.",
            de: "Das Layout ab einer bestimmten Bildschirmbreite mit @media ändern.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "A **media query** wraps rules that only apply when a condition about the screen is true. `max-width: 480px` means *480px wide or narrower*, `min-width: 481px` means *481px or wider*. Use the phone/tablet/desktop switch above the preview to try it.",
                    de: "Eine **Media Query** umschließt Regeln, die nur gelten, wenn eine Bedingung zum Bildschirm wahr ist. `max-width: 480px` heißt *480px breit oder schmaler*, `min-width: 481px` heißt *481px oder breiter*. Probiere es mit dem Handy/Tablet/Desktop-Schalter über der Vorschau aus.",
                },
            },
            {
                kind: "code",
                lang: "css",
                code: "@media (max-width: 480px) {\n  .cards {\n    flex-direction: column;\n  }\n}",
            },
            {
                kind: "tip",
                text: {
                    en: "The units are required: `480px`, not `480`. And the rules inside the braces are normal rules with a selector, they just win when the condition holds.",
                    de: "Die Einheit ist Pflicht: `480px`, nicht `480`. Und die Regeln in den Klammern sind ganz normale Regeln mit Selektor, die nur gewinnen, wenn die Bedingung stimmt.",
                },
            },
        ],
        responsive: true,
        starter: {
            html: `<h1 class="title">Dashboard</h1>
<div class="cards">
  <div class="card c1">One</div>
  <div class="card c2">Two</div>
  <div class="card c3">Three</div>
</div>`,
            css: `${RESET}body {
  padding: 16px;
}
.title {
  margin: 0 0 12px;
  font-size: 32px;
}
.cards {
  display: flex;
  gap: 12px;
}
.card {
  flex: 1;
  min-height: 80px;
  padding: 12px;
  border-radius: 8px;
  background: #1f6fb8;
  color: #fff;
  font-weight: 600;
}
.c2 {
  background: #6b46c1;
}
.c3 {
  background: #2e8b3d;
}
`,
        },
        tasks: [
            {
                id: "stack",
                prompt: {
                    en: "On screens up to and including `480px` the cards must stack in one column. Above that they stay in a row.",
                    de: "Auf Bildschirmen bis einschließlich `480px` sollen die Karten in einer Spalte untereinander stehen. Darüber bleiben sie in einer Reihe.",
                },
                checks: [
                    { kind: "rel", a: ".c2", b: ".c1", rel: "same-row", at: { width: 600 } },
                    { kind: "rel", a: ".c2", b: ".c1", rel: "same-row", at: { width: 481 } },
                    { kind: "rel", a: ".c2", b: ".c1", rel: "below", at: { width: 480 } },
                    { kind: "rel", a: ".c3", b: ".c2", rel: "below", at: { width: 375 } },
                    { kind: "rel", a: ".c3", b: ".c1", rel: "same-column", at: { width: 375 } },
                ],
            },
            {
                id: "title",
                prompt: {
                    en: "In the same narrow case `.title` shrinks to `font-size: 20px`. Wider than that it keeps its `32px`.",
                    de: "Im selben schmalen Fall schrumpft `.title` auf `font-size: 20px`. Breiter bleibt es bei `32px`.",
                },
                checks: [
                    { kind: "num", sel: ".title", prop: "font-size", value: 20, at: { width: 375 } },
                    { kind: "num", sel: ".title", prop: "font-size", value: 20, at: { width: 480 } },
                    { kind: "num", sel: ".title", prop: "font-size", value: 32, at: { width: 600 } },
                ],
            },
        ],
        hints: [
            {
                en: "Wrap the changes in one `@media (…) { … }` block placed after the normal rules. Narrow or equal means `max-width`.",
                de: "Pack die Änderungen in einen `@media (…) { … }`-Block nach den normalen Regeln. Schmaler oder gleich bedeutet `max-width`.",
            },
            {
                en: "`@media (max-width: 480px) { .cards { flex-direction: column; } .title { font-size: 20px; } }`",
                de: "`@media (max-width: 480px) { .cards { flex-direction: column; } .title { font-size: 20px; } }`",
            },
        ],
        solution: {
            css: `${RESET}body {
  padding: 16px;
}
.title {
  margin: 0 0 12px;
  font-size: 32px;
}
.cards {
  display: flex;
  gap: 12px;
}
.card {
  flex: 1;
  min-height: 80px;
  padding: 12px;
  border-radius: 8px;
  background: #1f6fb8;
  color: #fff;
  font-weight: 600;
}
.c2 {
  background: #6b46c1;
}
.c3 {
  background: #2e8b3d;
}
@media (max-width: 480px) {
  .cards {
    flex-direction: column;
  }
  .title {
    font-size: 20px;
  }
}
`,
        },
        wrong: [
            {
                css: `${RESET}body {
  padding: 16px;
}
.title {
  margin: 0 0 12px;
  font-size: 32px;
}
.cards {
  display: flex;
  gap: 12px;
}
.card {
  flex: 1;
  min-height: 80px;
  padding: 12px;
  border-radius: 8px;
  background: #1f6fb8;
  color: #fff;
  font-weight: 600;
}
.c2 {
  background: #6b46c1;
}
.c3 {
  background: #2e8b3d;
}
@media (min-width: 480px) {
  .cards {
    flex-direction: column;
  }
  .title {
    font-size: 20px;
  }
}
`,
                why: "min-width applies to wide screens: it is the wrong side",
            },
            {
                css: `${RESET}body {
  padding: 16px;
}
.title {
  margin: 0 0 12px;
  font-size: 32px;
}
.cards {
  display: flex;
  gap: 12px;
}
.card {
  flex: 1;
  min-height: 80px;
  padding: 12px;
  border-radius: 8px;
  background: #1f6fb8;
  color: #fff;
  font-weight: 600;
}
.c2 {
  background: #6b46c1;
}
.c3 {
  background: #2e8b3d;
}
@media (max-width: 480) {
  .cards {
    flex-direction: column;
  }
  .title {
    font-size: 20px;
  }
}
`,
                why: "a media feature without a unit is invalid, the whole query never matches",
            },
            {
                css: `${RESET}body {
  padding: 16px;
}
.title {
  margin: 0 0 12px;
  font-size: 32px;
}
.cards {
  display: flex;
  gap: 12px;
}
.card {
  flex: 1;
  min-height: 80px;
  padding: 12px;
  border-radius: 8px;
  background: #1f6fb8;
  color: #fff;
  font-weight: 600;
}
.c2 {
  background: #6b46c1;
}
.c3 {
  background: #2e8b3d;
}
@media (max-width: 400px) {
  .cards {
    flex-direction: column;
  }
  .title {
    font-size: 20px;
  }
}
`,
                why: "400px is too narrow: at exactly 480px the cards still sit in a row",
            },
        ],
    },
    {
        id: "responsive-mobile-first",
        title: { en: "Mobile first", de: "Mobile first" },
        goal: {
            en: "Write the phone layout as the default and add the wide layout with min-width.",
            de: "Das Handy-Layout als Standard schreiben und das breite mit min-width ergänzen.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "**Mobile first** means the plain rules are the small-screen layout, and you add `min-width` queries that upgrade it as the screen grows. Small screens get simple CSS, big ones get the extras, and your queries all point the same direction.",
                    de: "**Mobile first** heißt: Die normalen Regeln sind das Layout für kleine Bildschirme, und du ergänzt `min-width`-Queries, die es aufwerten, wenn der Bildschirm wächst. Kleine Bildschirme bekommen einfaches CSS, große die Extras, und alle deine Queries zeigen in dieselbe Richtung.",
                },
            },
            {
                kind: "code",
                lang: "css",
                code: ".menu {\n  display: flex;\n  flex-direction: column; /* phone */\n}\n@media (min-width: 600px) {\n  .menu {\n    flex-direction: row;  /* wider */\n  }\n}",
                words: [
                    { en: "phone", de: "Handy", context: "the layout on a phone" },
                    { en: "wider", de: "breiter", context: "the layout on wider screens" },
                ],
            },
            {
                kind: "tip",
                text: {
                    en: "`min-width: 600px` already includes 600px. Switch the preview between phone and desktop to see the nav change.",
                    de: "`min-width: 600px` schließt 600px schon ein. Schalte die Vorschau zwischen Handy und Desktop um, um die Nav wechseln zu sehen.",
                },
            },
        ],
        responsive: true,
        starter: {
            html: `<nav class="menu">
  <a href="#" class="m1">Home</a>
  <a href="#" class="m2">Docs</a>
  <a href="#" class="m3">Blog</a>
  <a href="#" class="cta">Sign up</a>
</nav>`,
            css: `${RESET}.menu {
  display: flex;
  flex-direction: row;
  gap: 8px;
  padding: 12px 16px;
  background: #1f2937;
}
.menu a {
  display: block;
  width: 100px;
  height: 40px;
  border-radius: 6px;
  background: #374151;
  color: #fff;
  line-height: 40px;
  text-align: center;
  text-decoration: none;
}
.cta {
  background: #d6246e;
}
`,
        },
        tasks: [
            {
                id: "base",
                prompt: {
                    en: "The default (no media query) is the phone layout: the links of `.menu` stack in a column. Check it at 375px and 599px.",
                    de: "Der Standard (ohne Media Query) ist das Handy-Layout: Die Links von `.menu` stehen in einer Spalte. Prüfe bei 375px und 599px.",
                },
                checks: [
                    { kind: "rel", a: ".m2", b: ".m1", rel: "below", at: { width: 375 } },
                    { kind: "rel", a: ".cta", b: ".m3", rel: "below", at: { width: 375 } },
                    { kind: "rel", a: ".m2", b: ".m1", rel: "same-column", at: { width: 375 } },
                    { kind: "rel", a: ".m2", b: ".m1", rel: "below", at: { width: 599 } },
                ],
            },
            {
                id: "wide",
                prompt: {
                    en: "From `600px` up (use `min-width`) the menu becomes a row, and `.cta` jumps to the right edge, `16px` from it.",
                    de: "Ab `600px` aufwärts (nimm `min-width`) wird das Menü eine Reihe, und `.cta` springt an den rechten Rand, `16px` davon entfernt.",
                },
                checks: [
                    { kind: "rel", a: ".m2", b: ".m1", rel: "same-row", at: { width: 600 } },
                    { kind: "rel", a: ".m2", b: ".m1", rel: "gap-x", value: 8, at: { width: 600 } },
                    { kind: "box", sel: ".cta", x: 484, at: { width: 600 } },
                    { kind: "box", sel: ".cta", x: 784, at: { width: 900 } },
                ],
            },
        ],
        hints: [
            {
                en: "Two steps: first change the plain `.menu` rule so it is right for phones. Then add one `@media (min-width: …)` block for everything that changes.",
                de: "Zwei Schritte: Ändere zuerst die normale `.menu`-Regel, sodass sie für Handys stimmt. Dann ergänze einen `@media (min-width: …)`-Block für alles, was sich ändert.",
            },
            {
                en: "`.menu { flex-direction: column; }` and `@media (min-width: 600px) { .menu { flex-direction: row; } .cta { margin-left: auto; } }`",
                de: "`.menu { flex-direction: column; }` und `@media (min-width: 600px) { .menu { flex-direction: row; } .cta { margin-left: auto; } }`",
            },
        ],
        solution: {
            css: `${RESET}.menu {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px 16px;
  background: #1f2937;
}
.menu a {
  display: block;
  width: 100px;
  height: 40px;
  border-radius: 6px;
  background: #374151;
  color: #fff;
  line-height: 40px;
  text-align: center;
  text-decoration: none;
}
.cta {
  background: #d6246e;
}
@media (min-width: 600px) {
  .menu {
    flex-direction: row;
  }
  .cta {
    margin-left: auto;
  }
}
`,
        },
        wrong: [
            {
                css: `${RESET}.menu {
  display: flex;
  flex-direction: row;
  gap: 8px;
  padding: 12px 16px;
  background: #1f2937;
}
.menu a {
  display: block;
  width: 100px;
  height: 40px;
  border-radius: 6px;
  background: #374151;
  color: #fff;
  line-height: 40px;
  text-align: center;
  text-decoration: none;
}
.cta {
  background: #d6246e;
}
@media (min-width: 600px) {
  .menu {
    flex-direction: row;
  }
  .cta {
    margin-left: auto;
  }
}
`,
                why: "the default is still a row, so the phone layout is not stacked",
            },
            {
                css: `${RESET}.menu {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px 16px;
  background: #1f2937;
}
.menu a {
  display: block;
  width: 100px;
  height: 40px;
  border-radius: 6px;
  background: #374151;
  color: #fff;
  line-height: 40px;
  text-align: center;
  text-decoration: none;
}
.cta {
  background: #d6246e;
}
@media (max-width: 600px) {
  .menu {
    flex-direction: row;
  }
  .cta {
    margin-left: auto;
  }
}
`,
                why: "max-width turns the row on for phones instead of for wide screens",
            },
            {
                css: `${RESET}.menu {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px 16px;
  background: #1f2937;
}
.menu a {
  display: block;
  width: 100px;
  height: 40px;
  border-radius: 6px;
  background: #374151;
  color: #fff;
  line-height: 40px;
  text-align: center;
  text-decoration: none;
}
.cta {
  background: #d6246e;
}
@media (min-width: 900px) {
  .menu {
    flex-direction: row;
  }
  .cta {
    margin-left: auto;
  }
}
`,
                why: "the breakpoint is 900px, so at 600px the menu is still stacked",
            },
        ],
    },
    {
        id: "responsive-fluid",
        title: { en: "Fluid layouts", de: "Fluide Layouts" },
        goal: {
            en: "Keep a page from scrolling sideways with width: 100% and max-width.",
            de: "Eine Seite mit width: 100% und max-width am seitlichen Scrollen hindern.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "A fixed `width: 720px` breaks on a 375px phone and forces sideways scrolling. The fluid pattern is `width: 100%` plus `max-width: 720px`: fill the screen, but never grow past 720px. Add `margin: 0 auto` to centre it when there is room left over.",
                    de: "Eine feste `width: 720px` bricht auf einem 375px-Handy und erzwingt seitliches Scrollen. Das fluide Muster heißt `width: 100%` plus `max-width: 720px`: den Bildschirm füllen, aber nie über 720px wachsen. Mit `margin: 0 auto` wird zentriert, wenn Platz übrig bleibt.",
                },
            },
            {
                kind: "code",
                lang: "css",
                code: ".page {\n  width: 100%;\n  max-width: 720px;\n  margin: 0 auto;\n}\n.photo {\n  max-width: 100%;\n}",
            },
            {
                kind: "tip",
                text: {
                    en: "`max-width: 100%` on a media element or box means: keep your own size, but never be wider than the parent. Use it on every image and video.",
                    de: "`max-width: 100%` an einem Medien-Element oder einer Box heißt: Behalte deine eigene Größe, aber sei nie breiter als das Elternelement. Setz es bei jedem Bild und Video.",
                },
            },
        ],
        responsive: true,
        starter: {
            html: `<div class="page">
  <h1>Trail guide</h1>
  <div class="photo"></div>
  <p>Wide boxes and fixed widths are the number one reason a page scrolls sideways on a phone.</p>
</div>`,
            css: `${RESET}body {
  background: #f3f0ff;
}
.page {
  width: 720px;
  padding: 16px;
  background: #fff;
}
.photo {
  width: 640px;
  height: 160px;
  border-radius: 8px;
  background: linear-gradient(135deg, #d6246e, #6b46c1);
}
`,
        },
        tasks: [
            {
                id: "page",
                prompt: {
                    en: "`.page` fills the screen on small screens, never grows past `720px`, and is centred when the screen is wider.",
                    de: "`.page` füllt auf kleinen Bildschirmen die Breite, wächst nie über `720px` und ist zentriert, wenn der Bildschirm breiter ist.",
                },
                checks: [
                    { kind: "box", sel: ".page", w: 375, at: { width: 375 } },
                    { kind: "box", sel: ".page", w: 720, at: { width: 900 } },
                    { kind: "rel", a: ".page", b: "body", rel: "centered-x", at: { width: 900 } },
                ],
            },
            {
                id: "photo",
                prompt: {
                    en: "`.photo` keeps `640px` when there is room but shrinks to fit its parent on a phone. At the end nothing scrolls sideways at 375px or 320px.",
                    de: "`.photo` behält `640px`, wenn Platz ist, schrumpft aber auf dem Handy auf die Breite des Elternelements. Am Ende scrollt bei 375px und 320px nichts seitwärts.",
                },
                checks: [
                    { kind: "box", sel: ".photo", w: 343, at: { width: 375 } },
                    { kind: "box", sel: ".photo", w: 640, at: { width: 900 } },
                    { kind: "no-overflow-x", at: { width: 375 } },
                    { kind: "no-overflow-x", at: { width: 320 } },
                ],
            },
        ],
        hints: [
            {
                en: "Two rules to change: `.page` (width, a maximum, centring) and `.photo` (its own width stays, but a cap relative to the parent is added).",
                de: "Zwei Regeln sind zu ändern: `.page` (Breite, ein Maximum, Zentrierung) und `.photo` (die eigene Breite bleibt, aber ein Limit relativ zum Elternelement kommt dazu).",
            },
            {
                en: "`.page { width: 100%; max-width: 720px; margin: 0 auto; }` and `.photo { max-width: 100%; }`",
                de: "`.page { width: 100%; max-width: 720px; margin: 0 auto; }` und `.photo { max-width: 100%; }`",
            },
        ],
        solution: {
            css: `${RESET}body {
  background: #f3f0ff;
}
.page {
  width: 100%;
  max-width: 720px;
  margin: 0 auto;
  padding: 16px;
  background: #fff;
}
.photo {
  width: 640px;
  max-width: 100%;
  height: 160px;
  border-radius: 8px;
  background: linear-gradient(135deg, #d6246e, #6b46c1);
}
`,
        },
        wrong: [
            {
                css: `${RESET}body {
  background: #f3f0ff;
}
.page {
  width: 100%;
  min-width: 720px;
  margin: 0 auto;
  padding: 16px;
  background: #fff;
}
.photo {
  width: 640px;
  max-width: 100%;
  height: 160px;
  border-radius: 8px;
  background: linear-gradient(135deg, #d6246e, #6b46c1);
}
`,
                why: "min-width instead of max-width: the page can never be narrower than 720px",
            },
            {
                css: `${RESET}body {
  background: #f3f0ff;
}
.page {
  width: 100%;
  max-width: 720px;
  margin: 0 auto;
  padding: 16px;
  background: #fff;
}
.photo {
  width: 100%;
  height: 160px;
  border-radius: 8px;
  background: linear-gradient(135deg, #d6246e, #6b46c1);
}
`,
                why: "width: 100% stretches the photo on wide screens too; max-width keeps its own 640px",
            },
        ],
    },
];

/** Bigger builds for the final exam only (ids start with `exam-`; nothing is saved for them). */
// ── Capstones ──────────────────────────────────────────────────────────────────────────────────

const TRIP_CARDS = [1, 2, 3, 4, 5, 6].map(n => `  <article class="card c${n}">Trip ${n}</article>`).join("\n");

const TRIPS_HTML = `<header class="top">
  <div class="brand">Wanderly</div>
  <nav class="links">
    <a href="#">Trips</a>
    <a href="#">Stories</a>
    <a href="#">Help</a>
  </nav>
</header>
<main class="grid">
${TRIP_CARDS}
</main>
<footer class="foot"><span class="note">Made for explorers</span></footer>`;

/** The page of the first capstone, without any layout: header, cards and footer all stack. */
const TRIPS_STYLE = `.brand {
  width: 100px;
  height: 32px;
  font-weight: 700;
  line-height: 32px;
}
.links a {
  display: block;
  width: 64px;
  height: 32px;
  border-radius: 6px;
  background: #374151;
  color: #fff;
  font-size: 14px;
  line-height: 32px;
  text-align: center;
  text-decoration: none;
}
.card {
  height: 100px;
  padding: 12px;
  border-radius: 8px;
  color: #fff;
  font-weight: 600;
}
.card:nth-child(3n + 1) {
  background: #d6246e;
}
.card:nth-child(3n + 2) {
  background: #1f6fb8;
}
.card:nth-child(3n) {
  background: #2e8b3d;
}
`;

const TRIPS_STARTER = `${RESET}.top {
  min-height: 64px;
  padding: 0 16px;
  background: #1f2937;
  color: #fff;
}
.grid {
  padding: 16px;
}
.foot {
  height: 60px;
  background: #f3f0ff;
}
${TRIPS_STYLE}`;

const TRIPS_SOLUTION = `${RESET}.top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  min-height: 64px;
  padding: 0 16px;
  background: #1f2937;
  color: #fff;
}
.links {
  display: flex;
  gap: 12px;
}
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
  gap: 16px;
  padding: 16px;
}
.foot {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 60px;
  background: #f3f0ff;
}
${TRIPS_STYLE}@media (max-width: 480px) {
  .top {
    flex-direction: column;
  }
}
`;

const GRAIL_HTML = `<div class="page">
  <header class="hd">Header</header>
  <nav class="nv">Nav</nav>
  <main class="mn">Main</main>
  <aside class="sd">Aside</aside>
  <footer class="ft">Footer</footer>
</div>`;

const GRAIL_STYLE = `.page > * {
  padding: 8px;
  border-radius: 6px;
  color: #fff;
  font-weight: 600;
}
.hd {
  background: #d6246e;
}
.nv {
  background: #6b46c1;
}
.mn {
  min-height: 120px;
  background: #1f6fb8;
}
.sd {
  background: #b8860b;
}
.ft {
  background: #2e8b3d;
}
`;

const GRAIL_BASE = `${RESET}.page {
  display: grid;
  grid-template-columns: 140px 1fr 160px;
  grid-template-rows: 60px 1fr 50px;
  gap: 8px;
  min-height: 400px;
}
`;

const GRAIL_AREAS = `  grid-template-areas:
    "header header header"
    "nav main aside"
    "footer footer footer";
`;

const GRAIL_NAMES = `.hd {
  grid-area: header;
}
.nv {
  grid-area: nav;
}
.mn {
  grid-area: main;
}
.sd {
  grid-area: aside;
}
.ft {
  grid-area: footer;
}
`;

const GRAIL_PHONE = `@media (max-width: 600px) {
  .page {
    grid-template-columns: 1fr;
    grid-template-rows: auto;
    grid-template-areas:
      "header"
      "nav"
      "main"
      "aside"
      "footer";
  }
}
`;

const PLANS = [
    ["basic", "Basic", "$9", ["1 project", "Email support", "Community"]],
    ["pro", "Pro", "$29", ["10 projects", "Priority support", "Analytics"]],
    ["team", "Team", "$79", ["Unlimited", "Phone support", "Roles"]],
] as const;

const PRICING_HTML = `<section class="pricing">
  <h2 class="head">Pick a plan</h2>
  <div class="plans">
${PLANS.map(
    ([cls, name, price, items]) => `    <article class="plan ${cls}">
      <h3>${name}</h3>
      <p class="price">${price}</p>
      <ul>${items.map(item => `<li>${item}</li>`).join("")}</ul>
      <a href="#" class="btn">Choose</a>
    </article>`,
).join("\n")}
  </div>
</section>`;

const PRICING_STYLE = `.plan {
  padding: 16px;
  border-radius: 12px;
  background: #fff;
  box-shadow: 0 0 0 2px #e5e0ff;
}
.pro {
  box-shadow: 0 0 0 2px #d6246e;
}
.plan h3 {
  margin: 0;
  font-size: 20px;
}
.price {
  margin: 8px 0;
  font-size: 32px;
  font-weight: 700;
}
.plan ul {
  margin: 0 0 16px;
  padding-left: 20px;
}
.btn {
  display: block;
  height: 40px;
  border-radius: 8px;
  background: #d6246e;
  color: #fff;
  font-weight: 600;
  line-height: 40px;
  text-align: center;
  text-decoration: none;
}
`;

const PRICING_BASE = `${RESET}.pricing {
  padding: 24px;
  background: #f8f7ff;
}
.head {
  height: 60px;
  margin: 0;
  font-size: 28px;
}
.plans {
  min-height: 320px;
}
${PRICING_STYLE}`;

const PRICING_ROW = `${RESET}.pricing {
  padding: 24px;
  background: #f8f7ff;
}
.head {
  height: 60px;
  margin: 0;
  font-size: 28px;
}
.plans {
  display: flex;
  gap: 16px;
  min-height: 320px;
}
.plan {
  flex: 1;
}
${PRICING_STYLE}`;

const PRICING_PINNED = `.plan {
  display: flex;
  flex-direction: column;
}
.btn {
  margin-top: auto;
}
`;

const PRICING_PHONE = `@media (max-width: 640px) {
  .plans {
    flex-direction: column;
  }
}
`;

export const CSS_LAYOUT_CAPSTONES: readonly LevelContent[] = [
    {
        id: "exam-css-layout-1",
        title: { en: "Trip cards page", de: "Reiseseite mit Karten" },
        goal: {
            en: "Build a responsive page: flex header, auto-fit card grid, centred footer.",
            de: "Eine responsive Seite bauen: Flex-Header, auto-fit-Kartenraster, zentrierter Footer.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "A small travel page: a header with brand and links, six trip cards and a footer. Right now everything is stacked. Bring in flexbox for the header and footer, a grid for the cards, and one media query for phones.",
                    de: "Eine kleine Reiseseite: Header mit Marke und Links, sechs Reisekarten und ein Footer. Im Moment ist alles gestapelt. Hol Flexbox für Header und Footer, ein Grid für die Karten und eine Media Query für Handys.",
                },
            },
            {
                kind: "tip",
                text: {
                    en: "Use the phone/tablet/desktop switch to see all three states. The checks run at 600px, 481px, 480px and 360px.",
                    de: "Nutze den Handy/Tablet/Desktop-Schalter, um alle drei Zustände zu sehen. Die Checks laufen bei 600px, 481px, 480px und 360px.",
                },
            },
        ],
        responsive: true,
        starter: { html: TRIPS_HTML, css: TRIPS_STARTER },
        tasks: [
            {
                id: "header",
                prompt: {
                    en: "Header: brand on the left, the three links on the right, all vertically centred in `.top`. The links sit in a row with `12px` gap.",
                    de: "Header: Marke links, die drei Links rechts, alles vertikal in `.top` zentriert. Die Links stehen in einer Reihe mit `12px` gap.",
                },
                checks: [
                    { kind: "style", sel: ".top", prop: "display", is: "flex" },
                    { kind: "box", sel: ".brand", x: 16 },
                    { kind: "box", sel: ".links", x: 368, w: 216 },
                    { kind: "rel", a: ".links", b: ".top", rel: "centered-y" },
                    { kind: "rel", a: ".links a", nth: 1, b: ".links a", rel: "gap-x", value: 12 },
                ],
            },
            {
                id: "grid",
                prompt: {
                    en: "Cards: `.grid` fits as many columns of at least `160px` as possible, `16px` gap between all cards. Three columns at 600px, one at 360px, nothing scrolls sideways.",
                    de: "Karten: `.grid` setzt so viele Spalten von mindestens `160px` wie möglich, `16px` gap zwischen allen Karten. Drei Spalten bei 600px, eine bei 360px, nichts scrollt seitwärts.",
                },
                checks: [
                    { kind: "rel", a: ".c3", b: ".c1", rel: "same-row" },
                    { kind: "rel", a: ".c2", b: ".c1", rel: "gap-x", value: 16 },
                    { kind: "rel", a: ".c4", b: ".c1", rel: "gap-y", value: 16 },
                    { kind: "rel", a: ".c2", b: ".c1", rel: "below", at: { width: 360 } },
                    { kind: "no-overflow-x", at: { width: 360 } },
                ],
            },
            {
                id: "footer-phone",
                prompt: {
                    en: "The note is centred in `.foot`. On screens up to `480px` the header stacks: links below the brand, both centred horizontally. At `481px` it is still a row.",
                    de: "Der Hinweis steht zentriert in `.foot`. Auf Bildschirmen bis `480px` stapelt sich der Header: Links unter der Marke, beides horizontal zentriert. Bei `481px` ist es noch eine Reihe.",
                },
                checks: [
                    { kind: "rel", a: ".note", b: ".foot", rel: "centered" },
                    { kind: "rel", a: ".links", b: ".brand", rel: "below", at: { width: 480 } },
                    { kind: "rel", a: ".brand", b: ".top", rel: "centered-x", at: { width: 480 } },
                    { kind: "rel", a: ".links", b: ".top", rel: "centered-x", at: { width: 480 } },
                    { kind: "rel", a: ".links", b: ".brand", rel: "same-row", at: { width: 481 } },
                ],
            },
        ],
        hints: [
            {
                en: "Three separate containers: `.top` (flex, space-between, align-items), `.grid` (grid with auto-fit and minmax) and `.foot` (flex, centre both ways). `.links` needs `display: flex` and a gap too.",
                de: "Drei getrennte Container: `.top` (Flex, space-between, align-items), `.grid` (Grid mit auto-fit und minmax) und `.foot` (Flex, beidseitig zentriert). Auch `.links` braucht `display: flex` und einen gap.",
            },
            {
                en: "For phones: `@media (max-width: 480px) { .top { flex-direction: column; } }`. The `align-items: center` you already have centres in the other direction.",
                de: "Für Handys: `@media (max-width: 480px) { .top { flex-direction: column; } }`. Das vorhandene `align-items: center` zentriert dann in die andere Richtung.",
            },
        ],
        solution: { css: TRIPS_SOLUTION },
        wrong: [
            {
                css: TRIPS_SOLUTION.replace("repeat(auto-fit, minmax(160px, 1fr))", "repeat(3, 1fr)"),
                why: "a fixed three columns breaks on the phone",
            },
            {
                css: TRIPS_SOLUTION.replace(
                    "  justify-content: space-between;\n  align-items: center;\n  min-height",
                    "  align-items: center;\n  min-height",
                ),
                why: "without space-between the links stay next to the brand",
            },
            {
                css: TRIPS_SOLUTION.replace("(max-width: 480px)", "(min-width: 480px)"),
                why: "min-width stacks the header on wide screens",
            },
        ],
    },
    {
        id: "exam-css-layout-2",
        title: { en: "Holy grail layout", de: "Holy-Grail-Layout" },
        goal: {
            en: "Lay out header, nav, main, aside and footer with grid areas, and collapse to one column on phones.",
            de: "Header, Nav, Main, Aside und Footer mit Grid-Areas anordnen und auf dem Handy auf eine Spalte reduzieren.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "The classic page: header on top, then nav, main and aside side by side, then a footer. The sizes of the tracks are already set. Your job is to describe where each part goes, and to collapse the page to one column on small screens.",
                    de: "Die klassische Seite: Header oben, dann Nav, Main und Aside nebeneinander, dann ein Footer. Die Größen der Spuren sind schon gesetzt. Deine Aufgabe ist zu beschreiben, wohin jeder Teil kommt, und die Seite auf kleinen Bildschirmen auf eine Spalte zu reduzieren.",
                },
            },
            {
                kind: "tip",
                text: {
                    en: "Names for the areas: `header`, `nav`, `main`, `aside`, `footer`. The page is laid out at 800px; the checks run at 800px, 601px, 600px and 480px.",
                    de: "Namen für die Bereiche: `header`, `nav`, `main`, `aside`, `footer`. Die Seite wird bei 800px angelegt; die Checks laufen bei 800px, 601px, 600px und 480px.",
                },
            },
        ],
        previewWidth: 800,
        responsive: true,
        starter: { html: GRAIL_HTML, css: `${GRAIL_BASE}${GRAIL_STYLE}` },
        tasks: [
            {
                id: "desktop",
                prompt: {
                    en: "Desktop: `.hd` and `.ft` span all three columns; `.nv`, `.mn` and `.sd` fill the middle row, in that order. Give each part its `grid-area`.",
                    de: "Desktop: `.hd` und `.ft` gehen über alle drei Spalten; `.nv`, `.mn` und `.sd` füllen die mittlere Zeile, in dieser Reihenfolge. Gib jedem Teil seine `grid-area`.",
                },
                checks: [
                    { kind: "box", sel: ".hd", x: 0, y: 0, w: 800, h: 60 },
                    { kind: "box", sel: ".nv", x: 0, y: 68, w: 140, h: 274 },
                    { kind: "box", sel: ".mn", x: 148, y: 68, w: 484 },
                    { kind: "box", sel: ".sd", x: 640, y: 68, w: 160 },
                    { kind: "box", sel: ".ft", x: 0, y: 350, w: 800, h: 50 },
                ],
            },
            {
                id: "phone",
                prompt: {
                    en: "On screens up to `600px` everything stacks in one full-width column: header, nav, main, aside, footer, in that order.",
                    de: "Auf Bildschirmen bis `600px` stapelt sich alles in einer Spalte über die volle Breite: Header, Nav, Main, Aside, Footer, in dieser Reihenfolge.",
                },
                checks: [
                    { kind: "rel", a: ".nv", b: ".hd", rel: "below", at: { width: 480 } },
                    { kind: "rel", a: ".mn", b: ".nv", rel: "below", at: { width: 480 } },
                    { kind: "rel", a: ".sd", b: ".mn", rel: "below", at: { width: 480 } },
                    { kind: "rel", a: ".ft", b: ".sd", rel: "below", at: { width: 480 } },
                    { kind: "box", sel: ".mn", w: 480, at: { width: 480 } },
                    { kind: "rel", a: ".mn", b: ".nv", rel: "below", at: { width: 600 } },
                    { kind: "rel", a: ".mn", b: ".nv", rel: "right-of", at: { width: 601 } },
                ],
            },
        ],
        hints: [
            {
                en: "The map has three rows of three words: header three times, then nav main aside, then footer three times. In the media query you need a new map, one column and fresh row sizes.",
                de: "Die Karte hat drei Zeilen mit je drei Wörtern: dreimal header, dann nav main aside, dann dreimal footer. In der Media Query brauchst du eine neue Karte, eine Spalte und frische Zeilenhöhen.",
            },
            {
                en: "Inside `@media (max-width: 600px)`: `grid-template-columns: 1fr; grid-template-rows: auto;` and `grid-template-areas` with five single-word rows.",
                de: "In `@media (max-width: 600px)`: `grid-template-columns: 1fr; grid-template-rows: auto;` und `grid-template-areas` mit fünf Zeilen aus je einem Wort.",
            },
        ],
        solution: {
            css: `${GRAIL_BASE.replace("  gap: 8px;\n", `${GRAIL_AREAS}  gap: 8px;\n`)}${GRAIL_STYLE}${GRAIL_NAMES}${GRAIL_PHONE}`,
        },
        wrong: [
            {
                css: `${GRAIL_BASE.replace("  gap: 8px;\n", `${GRAIL_AREAS}  gap: 8px;\n`)}${GRAIL_STYLE}${GRAIL_NAMES}@media (max-width: 600px) {
  .page {
    grid-template-columns: 1fr;
    grid-template-areas:
      "header"
      "nav"
      "main"
      "aside"
      "footer";
  }
}
`,
                why: "the old row sizes (60px 1fr 50px) are still in force, so main spills over aside",
            },
            {
                css: `${GRAIL_BASE.replace("  gap: 8px;\n", `${GRAIL_AREAS}  gap: 8px;\n`)}${GRAIL_STYLE}${GRAIL_NAMES}${GRAIL_PHONE.replace("max-width", "min-width")}`,
                why: "min-width collapses the page on wide screens instead of narrow ones",
            },
            {
                css: `${GRAIL_BASE.replace("  gap: 8px;\n", `${GRAIL_AREAS}  gap: 8px;\n`)}${GRAIL_STYLE}${GRAIL_NAMES}${GRAIL_PHONE.replace("600px", "480px")}`,
                why: "the page only stacks up to 480px, the task says up to 600px",
            },
        ],
    },
    {
        id: "exam-css-layout-3",
        title: { en: "Pricing section", de: "Preisbereich" },
        goal: {
            en: "Build three equal plan cards with pinned buttons that stack on phones.",
            de: "Drei gleich große Tarifkarten mit unten verankerten Buttons bauen, die sich auf dem Handy stapeln.",
        },
        lesson: [
            {
                kind: "p",
                text: {
                    en: "A pricing section with three plans. The cards should sit in a row and be equally tall, with every Choose button at the very bottom no matter how long the list above it is. On phones the plans stack.",
                    de: "Ein Preisbereich mit drei Tarifen. Die Karten sollen in einer Reihe stehen und gleich hoch sein, und jeder Choose-Button soll ganz unten sitzen, egal wie lang die Liste darüber ist. Auf dem Handy stapeln sich die Tarife.",
                },
            },
            {
                kind: "tip",
                text: {
                    en: "A flex item can itself be a flex container. `margin-top: auto` on the last item of a column pushes it to the bottom. The page is laid out at 800px.",
                    de: "Ein Flex-Item kann selbst ein Flex-Container sein. `margin-top: auto` am letzten Item einer Spalte schiebt es nach unten. Die Seite wird bei 800px angelegt.",
                },
            },
        ],
        previewWidth: 800,
        responsive: true,
        starter: { html: PRICING_HTML, css: PRICING_BASE },
        tasks: [
            {
                id: "row",
                prompt: {
                    en: "Put the three `.plan` cards in a row inside `.plans` with `16px` gap and equal widths (`flex: 1`). They stretch to the full `320px` height of `.plans`.",
                    de: "Setze die drei `.plan`-Karten in `.plans` in eine Reihe mit `16px` gap und gleichen Breiten (`flex: 1`). Sie strecken sich auf die volle Höhe von `320px` der `.plans`.",
                },
                checks: [
                    { kind: "style", sel: ".plans", prop: "display", is: "flex" },
                    { kind: "box", sel: ".basic", x: 24, y: 84, w: 240, h: 320 },
                    { kind: "box", sel: ".team", w: 240, h: 320 },
                    { kind: "rel", a: ".pro", b: ".basic", rel: "gap-x", value: 16 },
                    { kind: "rel", a: ".team", b: ".pro", rel: "gap-x", value: 16 },
                ],
            },
            {
                id: "pinned",
                prompt: {
                    en: "Inside each card the content stacks from the top and the `.btn` sits at the bottom, `16px` above the card's bottom edge.",
                    de: "In jeder Karte stapelt sich der Inhalt von oben, und der `.btn` sitzt unten, `16px` über dem unteren Rand der Karte.",
                },
                checks: [
                    { kind: "box", sel: ".basic .btn", y: 348, h: 40 },
                    { kind: "box", sel: ".pro .btn", y: 348 },
                    { kind: "box", sel: ".team .btn", y: 348, w: 208 },
                    { kind: "box", sel: ".basic h3", y: 100 },
                ],
            },
            {
                id: "phone",
                prompt: {
                    en: "On screens up to `640px` the plans stack: Pro below Basic, Team below Pro, each as wide as the section allows. At `641px` they are still in a row.",
                    de: "Auf Bildschirmen bis `640px` stapeln sich die Tarife: Pro unter Basic, Team unter Pro, jeder so breit, wie der Bereich erlaubt. Bei `641px` stehen sie noch in einer Reihe.",
                },
                checks: [
                    { kind: "rel", a: ".pro", b: ".basic", rel: "below", at: { width: 480 } },
                    { kind: "rel", a: ".team", b: ".pro", rel: "below", at: { width: 480 } },
                    { kind: "rel", a: ".pro", b: ".basic", rel: "below", at: { width: 640 } },
                    { kind: "box", sel: ".basic", w: 432, at: { width: 480 } },
                    { kind: "rel", a: ".pro", b: ".basic", rel: "same-row", at: { width: 641 } },
                ],
            },
        ],
        hints: [
            {
                en: "Three levels of flex: `.plans` (row, gap), each `.plan` (itself a column) and the media query that turns `.plans` into a column.",
                de: "Drei Ebenen Flex: `.plans` (Reihe, gap), jede `.plan` (selbst eine Spalte) und die Media Query, die `.plans` zur Spalte macht.",
            },
            {
                en: "`.plans { display: flex; gap: 16px; }` `.plan { flex: 1; display: flex; flex-direction: column; }` `.btn { margin-top: auto; }` `@media (max-width: 640px) { .plans { flex-direction: column; } }`",
                de: "`.plans { display: flex; gap: 16px; }` `.plan { flex: 1; display: flex; flex-direction: column; }` `.btn { margin-top: auto; }` `@media (max-width: 640px) { .plans { flex-direction: column; } }`",
            },
        ],
        solution: { css: `${PRICING_ROW}${PRICING_PINNED}${PRICING_PHONE}` },
        wrong: [
            {
                css: `${PRICING_ROW}${PRICING_PINNED.replace("  margin-top: auto;\n", "")}.plan {
  justify-content: flex-end;
}
${PRICING_PHONE}`,
                why: "justify-content: flex-end pushes the whole content to the bottom, not just the button",
            },
            {
                css: `${PRICING_ROW}${PRICING_PINNED}${PRICING_PHONE.replace("max-width", "min-width")}`,
                why: "min-width stacks the plans on wide screens",
            },
            {
                css: `${PRICING_ROW}${PRICING_PINNED}${PRICING_PHONE.replace("640px", "600px")}`,
                why: "the plans only stack up to 600px, the task says up to 640px",
            },
            {
                css: `${PRICING_ROW.replace("  gap: 16px;\n", "")}${PRICING_PINNED}${PRICING_PHONE}`,
                why: "no gap between the cards",
            },
        ],
    },
];
