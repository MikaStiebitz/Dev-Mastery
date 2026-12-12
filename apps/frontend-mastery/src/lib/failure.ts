import type { Relation } from "~/content/types";
import { unitOf, type Failure } from "~/lib/grade";
import { TAILWIND_INDEX_CSS } from "~/lib/tailwind/source.generated";

/**
 * A failed check in the learner's words: what the preview shows against what the task wants. A check
 * made at another width than the preview's says so first, or a responsive task could not be debugged.
 */
export function describeFailure(failure: Failure, language: string): string {
    const text = describe(failure, language);
    if (failure.at === undefined) return text;
    return language === "de" ? `Bei ${failure.at}px Breite: ${text}` : `At ${failure.at}px wide: ${text}`;
}

function describe(failure: Failure, language: string): string {
    const de = language === "de";
    /** A selector, with "(no. 2)" when the check looked at a later one of several matches. */
    const name = (sel: string) => (failure.nth ? `\`${sel}\` (${de ? "Nr." : "no."} ${failure.nth})` : `\`${sel}\``);
    switch (failure.code) {
        case "missing":
            return de
                ? `Das Element ${name(failure.sel)} gibt es in der Vorschau nicht.`
                : `The preview has no element ${name(failure.sel)}.`;
        case "selector":
            return de
                ? `Der Selektor \`${failure.sel}\` ist ungültig.`
                : `The selector \`${failure.sel}\` is not valid.`;
        case "count":
            return de
                ? `\`${failure.sel}\` kommt ${failure.got}-mal vor, erwartet ${failure.max === null ? `mindestens ${failure.min}` : `${failure.min}–${failure.max}`}.`
                : `\`${failure.sel}\` appears ${failure.got} time(s), expected ${failure.max === null ? `at least ${failure.min}` : `${failure.min}–${failure.max}`}.`;
        case "style": {
            const got = paletteName(visibleShadows(failure.prop, failure.got));
            const want = failure.want.split(" | ").map(paletteName).join(" | ");
            return de
                ? `${name(failure.sel)}: \`${failure.prop}\` ist \`${got || "leer"}\`, gewünscht ist \`${want}\`.`
                : `${name(failure.sel)}: \`${failure.prop}\` is \`${got || "empty"}\`, wanted \`${want}\`.`;
        }
        case "unwanted": {
            const got = paletteName(visibleShadows(failure.prop, failure.got));
            return de
                ? `${name(failure.sel)}: \`${failure.prop}\` ist noch \`${got || "leer"}\`.`
                : `${name(failure.sel)}: \`${failure.prop}\` is still \`${got || "empty"}\`.`;
        }
        case "num": {
            const unit = unitOf(failure.prop);
            return de
                ? `${name(failure.sel)}: \`${failure.prop}\` ist ${round(failure.got)}${unit}, gewünscht ${failure.want}${unit}.`
                : `${name(failure.sel)}: \`${failure.prop}\` is ${round(failure.got)}${unit}, wanted ${failure.want}${unit}.`;
        }
        case "box": {
            const part =
                {
                    x: de ? "Abstand von links" : "left offset",
                    y: de ? "Abstand von oben" : "top offset",
                    w: de ? "Breite" : "width",
                    h: de ? "Höhe" : "height",
                }[failure.part] ?? failure.part;
            return de
                ? `${name(failure.sel)}: ${part} ist ${failure.got}px, gewünscht ${failure.want}px.`
                : `${name(failure.sel)}: ${part} is ${failure.got}px, wanted ${failure.want}px.`;
        }
        case "rel": {
            // `nth` belongs to the first element; the second is always the first match of its selector.
            const a = name(failure.a);
            const b = `\`${failure.b}\``;
            if (failure.want !== undefined) {
                const gapX = failure.rel === "gap-x";
                return de
                    ? `${a} und ${b}: Der ${gapX ? "waagerechte" : "senkrechte"} Abstand ist ${failure.got}px, gewünscht ${failure.want}px.`
                    : `${a} and ${b}: the ${gapX ? "horizontal" : "vertical"} gap is ${failure.got}px, wanted ${failure.want}px.`;
            }
            return (de ? RELATION_DE : RELATION_EN)[failure.rel](a, b);
        }
        case "class":
            return failure.has
                ? de
                    ? `${name(failure.sel)} darf die Klasse \`${failure.class}\` nicht haben.`
                    : `${name(failure.sel)} must not have the class \`${failure.class}\`.`
                : de
                  ? `${name(failure.sel)} braucht die Klasse \`${failure.class}\`.`
                  : `${name(failure.sel)} needs the class \`${failure.class}\`.`;
        case "attr":
            return de
                ? `${name(failure.sel)}: Das Attribut \`${failure.attr}\` ist ${failure.got === null ? "nicht gesetzt" : `\`${failure.got}\``}, gewünscht ${failure.want === "*" ? "ein Wert" : `\`${failure.want}\``}.`
                : `${name(failure.sel)}: the attribute \`${failure.attr}\` is ${failure.got === null ? "not set" : `\`${failure.got}\``}, wanted ${failure.want === "*" ? "a value" : `\`${failure.want}\``}.`;
        case "text":
            return de
                ? `${name(failure.sel)} soll den Text „${failure.contains}“ enthalten.`
                : `${name(failure.sel)} should contain the text “${failure.contains}”.`;
        case "overflow":
            return de
                ? `Die Seite scrollt seitwärts: ${failure.got}px Inhalt in ${failure.max}px Breite.`
                : `The page scrolls sideways: ${failure.got}px of content in ${failure.max}px.`;
    }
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

type Sentence = (a: string, b: string) => string;

/** One sentence per relation: where the first element should be, seen from the second. */
const RELATION_EN: Record<Relation, Sentence> = {
    "right-of": (a, b) => `${a} should sit to the right of ${b}, in the same row.`,
    below: (a, b) => `${a} should sit below ${b}.`,
    "same-row": (a, b) => `${a} and ${b} should sit in one row, their top edges level.`,
    "same-column": (a, b) => `${a} and ${b} should sit in one column, their left edges level.`,
    "same-width": (a, b) => `${a} and ${b} should be equally wide.`,
    "same-height": (a, b) => `${a} and ${b} should be equally tall.`,
    inside: (a, b) => `${a} should be completely inside ${b}.`,
    centered: (a, b) => `${a} should be centred in ${b}, both ways.`,
    "centered-x": (a, b) => `${a} should be centred horizontally in ${b}.`,
    "centered-y": (a, b) => `${a} should be centred vertically in ${b}.`,
    "gap-x": (a, b) => `The horizontal gap between ${a} and ${b} is not right yet.`,
    "gap-y": (a, b) => `The vertical gap between ${a} and ${b} is not right yet.`,
    apart: (a, b) => `${a} and ${b} should not overlap.`,
    overlap: (a, b) => `${a} should overlap ${b}.`,
};
const RELATION_DE: Record<Relation, Sentence> = {
    "right-of": (a, b) => `${a} soll rechts neben ${b} stehen, in derselben Reihe.`,
    below: (a, b) => `${a} soll unter ${b} stehen.`,
    "same-row": (a, b) => `${a} und ${b} sollen in einer Reihe stehen, die Oberkanten auf gleicher Höhe.`,
    "same-column": (a, b) => `${a} und ${b} sollen in einer Spalte stehen, die linken Kanten bündig.`,
    "same-width": (a, b) => `${a} und ${b} sollen gleich breit sein.`,
    "same-height": (a, b) => `${a} und ${b} sollen gleich hoch sein.`,
    inside: (a, b) => `${a} soll ganz innerhalb von ${b} liegen.`,
    centered: (a, b) => `${a} soll in ${b} zentriert sein, waagerecht und senkrecht.`,
    "centered-x": (a, b) => `${a} soll in ${b} waagerecht zentriert sein.`,
    "centered-y": (a, b) => `${a} soll in ${b} senkrecht zentriert sein.`,
    "gap-x": (a, b) => `Der waagerechte Abstand zwischen ${a} und ${b} stimmt noch nicht.`,
    "gap-y": (a, b) => `Der senkrechte Abstand zwischen ${a} und ${b} stimmt noch nicht.`,
    apart: (a, b) => `${a} und ${b} sollen sich nicht überlappen.`,
    overlap: (a, b) => `${a} soll ${b} überlappen.`,
};
