import type { Failure } from "~/lib/grade";

/** A failed check in the learner's words: what the preview shows against what the task wants. */
export function describeFailure(failure: Failure, language: string): string {
    const de = language === "de";
    switch (failure.code) {
        case "missing":
            return de
                ? `Das Element \`${failure.sel}\` gibt es in der Vorschau nicht.`
                : `The preview has no element \`${failure.sel}\`.`;
        case "selector":
            return de
                ? `Der Selektor \`${failure.sel}\` ist ungültig.`
                : `The selector \`${failure.sel}\` is not valid.`;
        case "count":
            return de
                ? `\`${failure.sel}\` kommt ${failure.got}-mal vor, erwartet ${failure.max === null ? `mindestens ${failure.min}` : `${failure.min}–${failure.max}`}.`
                : `\`${failure.sel}\` appears ${failure.got} time(s), expected ${failure.max === null ? `at least ${failure.min}` : `${failure.min}–${failure.max}`}.`;
        case "style":
            return de
                ? `\`${failure.sel}\`: \`${failure.prop}\` ist \`${failure.got || "leer"}\`, gewünscht ist \`${failure.want}\`.`
                : `\`${failure.sel}\`: \`${failure.prop}\` is \`${failure.got || "empty"}\`, wanted \`${failure.want}\`.`;
        case "num":
            return de
                ? `\`${failure.sel}\`: \`${failure.prop}\` ist ${round(failure.got)}px, gewünscht ${failure.want}px.`
                : `\`${failure.sel}\`: \`${failure.prop}\` is ${round(failure.got)}px, wanted ${failure.want}px.`;
        case "box": {
            const part =
                {
                    x: de ? "Abstand von links" : "left offset",
                    y: de ? "Abstand von oben" : "top offset",
                    w: de ? "Breite" : "width",
                    h: de ? "Höhe" : "height",
                }[failure.part] ?? failure.part;
            return de
                ? `\`${failure.sel}\`: ${part} ist ${failure.got}px, gewünscht ${failure.want}px.`
                : `\`${failure.sel}\`: ${part} is ${failure.got}px, wanted ${failure.want}px.`;
        }
        case "rel":
            return de
                ? `\`${failure.a}\` und \`${failure.b}\` liegen noch nicht richtig zueinander (${RELATION_DE[failure.rel]}).`
                : `\`${failure.a}\` and \`${failure.b}\` do not sit right to each other yet (${RELATION_EN[failure.rel]}).`;
        case "class":
            return failure.has
                ? de
                    ? `\`${failure.sel}\` darf die Klasse \`${failure.class}\` nicht haben.`
                    : `\`${failure.sel}\` must not have the class \`${failure.class}\`.`
                : de
                  ? `\`${failure.sel}\` braucht die Klasse \`${failure.class}\`.`
                  : `\`${failure.sel}\` needs the class \`${failure.class}\`.`;
        case "attr":
            return de
                ? `\`${failure.sel}\`: Das Attribut \`${failure.attr}\` ist ${failure.got === null ? "nicht gesetzt" : `\`${failure.got}\``}, gewünscht ${failure.want === "*" ? "ein Wert" : `\`${failure.want}\``}.`
                : `\`${failure.sel}\`: the attribute \`${failure.attr}\` is ${failure.got === null ? "not set" : `\`${failure.got}\``}, wanted ${failure.want === "*" ? "a value" : `\`${failure.want}\``}.`;
        case "text":
            return de
                ? `\`${failure.sel}\` soll den Text „${failure.contains}“ enthalten.`
                : `\`${failure.sel}\` should contain the text “${failure.contains}”.`;
        case "overflow":
            return de
                ? `Die Seite scrollt seitwärts: ${failure.got}px Inhalt in ${failure.max}px Breite.`
                : `The page scrolls sideways: ${failure.got}px of content in ${failure.max}px.`;
    }
}

function round(value: number): number {
    return Math.round(value * 10) / 10;
}

const RELATION_EN: Record<string, string> = {
    "right-of": "one right of the other",
    below: "one below the other",
    "same-row": "in the same row",
    "same-column": "in the same column",
    "same-width": "same width",
    "same-height": "same height",
    inside: "one inside the other",
    centered: "centred",
    "centered-x": "centred horizontally",
    "centered-y": "centred vertically",
    "gap-x": "the horizontal gap",
    "gap-y": "the vertical gap",
    apart: "not overlapping",
    overlap: "overlapping",
};
const RELATION_DE: Record<string, string> = {
    "right-of": "eins rechts vom anderen",
    below: "eins unter dem anderen",
    "same-row": "in derselben Reihe",
    "same-column": "in derselben Spalte",
    "same-width": "gleich breit",
    "same-height": "gleich hoch",
    inside: "eins im anderen",
    centered: "zentriert",
    "centered-x": "waagerecht zentriert",
    "centered-y": "senkrecht zentriert",
    "gap-x": "der waagerechte Abstand",
    "gap-y": "der senkrechte Abstand",
    apart: "ohne Überlappung",
    overlap: "überlappend",
};
