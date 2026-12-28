import { L, localize, m, type Localized } from "@mastery/i18n/text";

import type { Relation } from "~/content/types";
import { unitOf, type Failure } from "~/lib/grade";
import { TAILWIND_INDEX_CSS } from "~/lib/tailwind/source.generated";

/**
 * A failed check in the learner's words: what the preview shows against what the task wants. A check
 * made at another width than the preview's says so first, or a responsive task could not be debugged.
 */
export function describeFailure(failure: Failure, language: string): string {
    if (failure.say) return localize(failure.say, language);
    const text = describe(failure);
    const { at } = failure;
    return localize(at === undefined ? text : L(m`At ${at}px wide: ${text}`, m`Bei ${at}px Breite: ${text}`), language);
}

/** One whole sentence per case: no language has to fit its words around a piece of another one. */
function describe(failure: Failure): Localized {
    /** A selector, with "(no. 2)" when the check looked at a later one of several matches. */
    const name = (sel: string): string | Localized =>
        failure.nth ? L(m`\`${sel}\` (no. ${failure.nth})`, m`\`${sel}\` (Nr. ${failure.nth})`) : `\`${sel}\``;
    switch (failure.code) {
        case "missing": {
            const el = name(failure.sel);
            return L(m`The preview has no element ${el}.`, m`Das Element ${el} gibt es in der Vorschau nicht.`);
        }
        case "selector":
            return L(
                m`The selector \`${failure.sel}\` is not valid.`,
                m`Der Selektor \`${failure.sel}\` ist ungültig.`,
            );
        case "count":
            return describeCount(failure.sel, failure.got, failure.min, failure.max);
        case "style": {
            const el = name(failure.sel);
            const got = paletteName(visibleShadows(failure.prop, failure.got));
            const want = failure.want.split(" | ").map(paletteName).join(" | ");
            return got
                ? L(
                      m`${el}: \`${failure.prop}\` is \`${got}\`, wanted \`${want}\`.`,
                      m`${el}: \`${failure.prop}\` ist \`${got}\`, gewünscht ist \`${want}\`.`,
                  )
                : L(
                      m`${el}: \`${failure.prop}\` is empty, wanted \`${want}\`.`,
                      m`${el}: \`${failure.prop}\` ist leer, gewünscht ist \`${want}\`.`,
                  );
        }
        case "unwanted": {
            const el = name(failure.sel);
            const got = paletteName(visibleShadows(failure.prop, failure.got));
            return got
                ? L(
                      m`${el}: \`${failure.prop}\` is still \`${got}\`.`,
                      m`${el}: \`${failure.prop}\` ist noch \`${got}\`.`,
                  )
                : L(m`${el}: \`${failure.prop}\` is still empty.`, m`${el}: \`${failure.prop}\` ist noch leer.`);
        }
        case "num": {
            const el = name(failure.sel);
            const unit = unitOf(failure.prop);
            const got = `${round(failure.got)}${unit}`;
            const want = `${failure.want}${unit}`;
            return L(
                m`${el}: \`${failure.prop}\` is \`${got}\`, wanted \`${want}\`.`,
                m`${el}: \`${failure.prop}\` ist \`${got}\`, gewünscht \`${want}\`.`,
            );
        }
        case "box":
            return describeBox(name(failure.sel), failure.part, `${failure.got}px`, `${failure.want}px`);
        case "rel": {
            // `nth` belongs to the first element; the second is always the first match of its selector.
            const a = name(failure.a);
            const b = `\`${failure.b}\``;
            if (failure.want === undefined) return RELATION[failure.rel](a, b);
            const got = `${failure.got}px`;
            const want = `${failure.want}px`;
            return failure.rel === "gap-x"
                ? L(
                      m`${a} and ${b}: the horizontal gap is \`${got}\`, wanted \`${want}\`.`,
                      m`${a} und ${b}: Der waagerechte Abstand ist \`${got}\`, gewünscht \`${want}\`.`,
                  )
                : L(
                      m`${a} and ${b}: the vertical gap is \`${got}\`, wanted \`${want}\`.`,
                      m`${a} und ${b}: Der senkrechte Abstand ist \`${got}\`, gewünscht \`${want}\`.`,
                  );
        }
        case "class": {
            const el = name(failure.sel);
            return failure.has
                ? L(
                      m`${el} must not have the class \`${failure.class}\`.`,
                      m`${el} darf die Klasse \`${failure.class}\` nicht haben.`,
                  )
                : L(m`${el} needs the class \`${failure.class}\`.`, m`${el} braucht die Klasse \`${failure.class}\`.`);
        }
        case "attr":
            return describeAttribute(name(failure.sel), failure.attr, failure.got, failure.want);
        case "text": {
            const el = name(failure.sel);
            return L(
                m`${el} should contain the text “${failure.contains}”.`,
                m`${el} soll den Text „${failure.contains}“ enthalten.`,
            );
        }
        case "overflow":
            return L(
                m`The page scrolls sideways: ${failure.got}px of content in ${failure.max}px.`,
                m`Die Seite scrollt seitwärts: ${failure.got}px Inhalt in ${failure.max}px Breite.`,
            );
        case "still": {
            const el = name(failure.sel);
            return L(
                m`${el} does not move. It needs an \`animation\` and a \`@keyframes\` rule with the same name.`,
                m`${el} bewegt sich nicht. Es braucht eine \`animation\` und eine \`@keyframes\`-Regel mit demselben Namen.`,
            );
        }
        case "frame": {
            const el = name(failure.sel);
            const percent = Math.round(failure.progress * 100);
            return L(
                m`${el}: at ${percent}% of the animation \`${failure.prop}\` is \`${failure.got}\`, wanted \`${failure.want}\`.`,
                m`${el}: Bei ${percent}% der Animation ist \`${failure.prop}\` \`${failure.got}\`, gewünscht ist \`${failure.want}\`.`,
            );
        }
        case "name": {
            const el = name(failure.sel);
            if (!failure.got)
                return L(
                    m`${el} has no accessible name: a screen reader has nothing to read out for it.`,
                    m`${el} hat keinen zugänglichen Namen: Ein Screenreader hat dafür nichts vorzulesen.`,
                );
            return L(
                m`A screen reader calls ${el} “${failure.got}”. It should say ${failure.want ?? "…"}.`,
                m`Ein Screenreader nennt ${el} „${failure.got}“. Er soll ${failure.want ?? "…"} sagen.`,
            );
        }
        case "description": {
            const el = name(failure.sel);
            return failure.got
                ? L(
                      m`${el} is described as “${failure.got}”, wanted ${failure.want}.`,
                      m`${el} wird als „${failure.got}“ beschrieben, gewünscht ist ${failure.want}.`,
                  )
                : L(
                      m`${el} has no description: point \`aria-describedby\` at the \`id\` of the hint.`,
                      m`${el} hat keine Beschreibung: Lass \`aria-describedby\` auf die \`id\` des Hinweises zeigen.`,
                  );
        }
        case "label": {
            const el = name(failure.sel);
            return L(
                m`${el} needs a visible \`<label>\` of its own, with text in it.`,
                m`${el} braucht ein eigenes sichtbares \`<label>\` mit Text darin.`,
            );
        }
        case "headings":
            return describeHeadings(failure.problem, failure.level, failure.after);
        case "contrast": {
            const el = name(failure.sel);
            return L(
                m`${el}: the contrast is ${failure.got}:1, it needs at least ${failure.min}:1.`,
                m`${el}: Der Kontrast ist ${failure.got}:1, nötig sind mindestens ${failure.min}:1.`,
            );
        }
        case "unreadable": {
            const el = name(failure.sel);
            return failure.why === "image"
                ? L(
                      m`${el} sits on a picture or a gradient: give it a plain \`background-color\`.`,
                      m`${el} steht auf einem Bild oder Verlauf: Gib ihm eine einfarbige \`background-color\`.`,
                  )
                : L(m`The text of ${el} has to stay visible.`, m`Der Text von ${el} muss sichtbar bleiben.`);
        }
        case "focusable": {
            const el = name(failure.sel);
            return L(
                m`The Tab key can not reach ${el}. Use an element that takes focus by itself.`,
                m`Die Tab-Taste erreicht ${el} nicht. Nimm ein Element, das von selbst den Fokus bekommt.`,
            );
        }
        case "skip-link":
            return L(
                m`The first stop of the Tab key should be a link that jumps to the \`main\` element.`,
                m`Der erste Halt der Tab-Taste soll ein Link sein, der zum \`main\`-Element springt.`,
            );
    }
}

function describeHeadings(problem: string, level: number, after: number): Localized {
    switch (problem) {
        case "none":
            return L(m`The page needs an \`h1\`.`, m`Die Seite braucht eine \`h1\`.`);
        case "several":
            return L(m`The page has more than one \`h1\`.`, m`Die Seite hat mehr als eine \`h1\`.`);
        case "first":
            return L(
                m`The first heading is an \`h${level}\`, it should be the \`h1\`.`,
                m`Die erste Überschrift ist eine \`h${level}\`, es sollte die \`h1\` sein.`,
            );
        case "empty":
            return L(m`An \`h${level}\` has no text.`, m`Eine \`h${level}\` hat keinen Text.`);
        default:
            return L(
                m`An \`h${level}\` follows an \`h${after}\`: a heading level is skipped.`,
                m`Auf eine \`h${after}\` folgt eine \`h${level}\`: Eine Überschriftenebene fehlt.`,
            );
    }
}

function describeCount(sel: string, got: number, min: number, max: number | null): Localized {
    if (max === 0)
        return L(
            m`\`${sel}\`: found ${got}, there should be none.`,
            m`\`${sel}\` kommt ${got}-mal vor, es soll keines geben.`,
        );
    if (max === null)
        return L(
            m`\`${sel}\`: found ${got}, expected at least ${min}.`,
            m`\`${sel}\` kommt ${got}-mal vor, erwartet mindestens ${min}.`,
        );
    if (max === min)
        return L(
            m`\`${sel}\`: found ${got}, expected exactly ${min}.`,
            m`\`${sel}\` kommt ${got}-mal vor, erwartet genau ${min}.`,
        );
    return L(
        m`\`${sel}\`: found ${got}, expected ${min} to ${max}.`,
        m`\`${sel}\` kommt ${got}-mal vor, erwartet ${min} bis ${max}.`,
    );
}

function describeBox(el: string | Localized, part: string, got: string, want: string): Localized {
    switch (part) {
        case "x":
            return L(
                m`${el}: left offset is \`${got}\`, wanted \`${want}\`.`,
                m`${el}: Abstand von links ist \`${got}\`, gewünscht \`${want}\`.`,
            );
        case "y":
            return L(
                m`${el}: top offset is \`${got}\`, wanted \`${want}\`.`,
                m`${el}: Abstand von oben ist \`${got}\`, gewünscht \`${want}\`.`,
            );
        case "w":
            return L(
                m`${el}: width is \`${got}\`, wanted \`${want}\`.`,
                m`${el}: Breite ist \`${got}\`, gewünscht \`${want}\`.`,
            );
        default:
            return L(
                m`${el}: height is \`${got}\`, wanted \`${want}\`.`,
                m`${el}: Höhe ist \`${got}\`, gewünscht \`${want}\`.`,
            );
    }
}

/** `want` is "*" when any value will do. */
function describeAttribute(el: string | Localized, attr: string, got: string | null, want: string): Localized {
    if (want === "*")
        return L(
            m`${el}: the attribute \`${attr}\` is not set, it needs a value.`,
            m`${el}: Das Attribut \`${attr}\` ist nicht gesetzt, es braucht einen Wert.`,
        );
    if (got === null)
        return L(
            m`${el}: the attribute \`${attr}\` is not set, wanted \`${want}\`.`,
            m`${el}: Das Attribut \`${attr}\` ist nicht gesetzt, gewünscht \`${want}\`.`,
        );
    return L(
        m`${el}: the attribute \`${attr}\` is \`${got}\`, wanted \`${want}\`.`,
        m`${el}: Das Attribut \`${attr}\` ist \`${got}\`, gewünscht \`${want}\`.`,
    );
}

/**
 * A shadow list without its invisible layers. Tailwind stacks five shadows and leaves the unused ones as
 * `rgba(0, 0, 0, 0) 0px 0px 0px 0px`; the learner needs to see the one that shows.
 */
export function visibleShadows(prop: string, value: string): string {
    if (!/shadow$/.test(prop)) return value;
    const layers = value.split(/,\s*(?![^()]*\))/);
    const visible = layers.filter(layer => !/^rgba\(0, 0, 0, 0\) 0px 0px 0px 0px$/.test(layer.trim()));
    return visible.length === layers.length ? value : visible.join(", ") || "none";
}

/** An oklch colour as numbers: lightness 0 to 1, chroma, hue. Null for anything else or a see-through one. */
function oklch(value: string): [number, number, number] | null {
    const parts = /^oklch\(([\d.]+)(%?) ([\d.]+) ([\d.]+)\)$/.exec(value.trim());
    if (!parts) return null;
    const lightness = Number(parts[1]) / (parts[2] ? 100 : 1);
    return [lightness, Number(parts[3]), Number(parts[4])];
}

let palette: readonly (readonly [string, [number, number, number]])[] | null = null;

/**
 * A Tailwind palette colour by its name: `oklch(0.443 0.11 240.79)` reads as `sky-800`. Tailwind tasks
 * ask for `bg-sky-100`, so "is `sky-800`, wanted `sky-100`" says what to change; the oklch numbers do not.
 * Any other value is returned as it is.
 */
export function paletteName(value: string): string {
    const wanted = oklch(value);
    if (!wanted) return value;
    palette ??= [...TAILWIND_INDEX_CSS.matchAll(/--color-([a-z]+-\d+):\s*(oklch\([^)]*\))/g)].flatMap(
        ([, name, colour]) => {
            const parsed = oklch(colour ?? "");
            return parsed && name ? [[name, parsed] as const] : [];
        },
    );
    const found = palette.find(
        ([, [l, c, h]]) =>
            Math.abs(l - wanted[0]) < 0.002 && Math.abs(c - wanted[1]) < 0.002 && Math.abs(h - wanted[2]) < 0.05,
    );
    return found ? found[0] : value;
}

function round(value: number): number {
    return Math.round(value * 100) / 100;
}

type Sentence = (a: string | Localized, b: string) => Localized;

/** One sentence per relation: where the first element should be, seen from the second. */
const RELATION: Record<Relation, Sentence> = {
    "right-of": (a, b) =>
        L(
            m`${a} should sit to the right of ${b}, in the same row.`,
            m`${a} soll rechts neben ${b} stehen, in derselben Reihe.`,
        ),
    below: (a, b) => L(m`${a} should sit below ${b}.`, m`${a} soll unter ${b} stehen.`),
    "same-row": (a, b) =>
        L(
            m`${a} and ${b} should sit in one row, their top edges level.`,
            m`${a} und ${b} sollen in einer Reihe stehen, die Oberkanten auf gleicher Höhe.`,
        ),
    "same-column": (a, b) =>
        L(
            m`${a} and ${b} should sit in one column, their left edges level.`,
            m`${a} und ${b} sollen in einer Spalte stehen, die linken Kanten bündig.`,
        ),
    "same-width": (a, b) => L(m`${a} and ${b} should be equally wide.`, m`${a} und ${b} sollen gleich breit sein.`),
    "same-height": (a, b) => L(m`${a} and ${b} should be equally tall.`, m`${a} und ${b} sollen gleich hoch sein.`),
    inside: (a, b) => L(m`${a} should be completely inside ${b}.`, m`${a} soll ganz innerhalb von ${b} liegen.`),
    centered: (a, b) =>
        L(
            m`${a} should be centred in ${b}, both ways.`,
            m`${a} soll in ${b} zentriert sein, waagerecht und senkrecht.`,
        ),
    "centered-x": (a, b) =>
        L(m`${a} should be centred horizontally in ${b}.`, m`${a} soll in ${b} waagerecht zentriert sein.`),
    "centered-y": (a, b) =>
        L(m`${a} should be centred vertically in ${b}.`, m`${a} soll in ${b} senkrecht zentriert sein.`),
    "gap-x": (a, b) =>
        L(
            m`The horizontal gap between ${a} and ${b} is not right yet.`,
            m`Der waagerechte Abstand zwischen ${a} und ${b} stimmt noch nicht.`,
        ),
    "gap-y": (a, b) =>
        L(
            m`The vertical gap between ${a} and ${b} is not right yet.`,
            m`Der senkrechte Abstand zwischen ${a} und ${b} stimmt noch nicht.`,
        ),
    apart: (a, b) => L(m`${a} and ${b} should not overlap.`, m`${a} und ${b} sollen sich nicht überlappen.`),
    overlap: (a, b) => L(m`${a} should overlap ${b}.`, m`${a} soll ${b} überlappen.`),
    "on-top": (a, b) =>
        L(m`${a} should be painted on top of ${b}.`, m`${a} soll über ${b} liegen, also davor gezeichnet werden.`),
};
