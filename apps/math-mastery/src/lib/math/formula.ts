import { withoutMarks } from "@mastery/i18n/bidi";
import { usesDecimalComma } from "@mastery/i18n/numbers";
import { L, localize, type Localized } from "@mastery/i18n/text";

/**
 * A formula that every language shares (`tex: "…"` in a lesson, a readout, the formula collection) is
 * written once, in English. What a language writes differently is changed here, on the way to KaTeX: the
 * decimal comma, the names of gcd and lcm, and the words below. sin, cos, tan, log, ln and lim keep
 * their names everywhere.
 */

interface FormulaWord {
    /** The place in a shared formula, as it is written there. */
    find: string;
    /** What stands there instead; % is the word. */
    put: string;
    word: Localized;
    /** Languages that keep what the formula says. */
    keep?: readonly string[];
}

export const FORMULA_WORDS: readonly FormulaWord[] = [
    {
        find: "\\operatorname{gcd}",
        put: "\\operatorname{%}",
        word: L("gcd", "ggT", "name of the greatest common divisor in formulas, as in gcd(12, 18) = 6"),
    },
    {
        find: "\\operatorname{lcm}",
        put: "\\operatorname{%}",
        word: L("lcm", "kgV", "name of the least common multiple in formulas, as in lcm(4, 6) = 12"),
    },
    {
        find: "\\text{opposite}",
        put: "\\text{%}",
        word: L(
            "opposite",
            "Gegenkathete",
            "the side opposite the angle in a right triangle, in tan α = opposite / adjacent",
        ),
    },
    {
        find: "\\text{adjacent}",
        put: "\\text{%}",
        word: L(
            "adjacent",
            "Ankathete",
            "the side next to the angle in a right triangle, in tan α = opposite / adjacent",
        ),
    },
    {
        find: "\\text{hypotenuse}",
        put: "\\text{%}",
        word: L("hypotenuse", "Hypotenuse", "in the formula sin α = opposite / hypotenuse"),
    },
    {
        find: "\\text{distance}",
        put: "\\text{%}",
        word: L("distance", "Abstand", "in the formula distance(Q, E) = …, from a point to a plane"),
    },
    {
        find: "\\text{favourable outcomes}",
        put: "\\text{%}",
        word: L(
            "favourable outcomes",
            "günstige Ergebnisse",
            "above the line in P(E) = favourable / possible outcomes",
        ),
    },
    {
        find: "\\text{possible outcomes}",
        put: "\\text{%}",
        word: L("possible outcomes", "mögliche Ergebnisse", "below the line in P(E) = favourable / possible outcomes"),
    },
    {
        find: "\\text{ of }",
        put: "\\text{ % }",
        word: L(
            "of",
            "von",
            "in the formula 25 % of 80 = 20; write · if your language puts the numbers the other way round",
        ),
    },
    {
        find: "\\text{ R }",
        put: "\\text{ % }",
        word: L("remainder", "Rest", "in the formula 17 : 5 = 3 remainder 2; short if there is a usual short form"),
        keep: ["en", "de"],
    },
    {
        find: "\\text{Square: }",
        put: "\\text{% }",
        word: L("Square:", "Quadrat:", "the shape, in front of its area formula A = a²"),
    },
    {
        find: "\\text{Exponential: }",
        put: "\\text{% }",
        word: L("Exponential:", "Exponentialverteilung:", "the exponential distribution, in front of its formulas"),
    },
    {
        find: "\\text{Periode }",
        put: "\\text{% }",
        word: L("period", "Periode", "of a sine wave, in the formula period p = 2π / b"),
    },
    {
        find: "A_{\\text{par}}",
        put: "A_{\\text{%}}",
        word: L("par", "Par", "short for parallelogram, the subscript of its area A"),
    },
    {
        find: "A_{\\text{trap}}",
        put: "A_{\\text{%}}",
        word: L("trap", "Trap", "short for trapezium, the subscript of its area A"),
    },
    {
        find: "V_{\\text{prism}}",
        put: "V_{\\text{%}}",
        word: L("prism", "Prisma", "the solid, the subscript of its volume V"),
    },
    {
        find: "V_{\\text{cyl}}",
        put: "V_{\\text{%}}",
        word: L("cyl", "Zyl", "short for cylinder, the subscript of its volume V"),
    },
    {
        find: "V_{\\text{cone}}",
        put: "V_{\\text{%}}",
        word: L("cone", "Kegel", "the solid, the subscript of its volume V"),
    },
    {
        find: "V_{\\text{sphere}}",
        put: "V_{\\text{%}}",
        word: L("sphere", "Kugel", "the solid, the subscript of its volume V or surface O"),
    },
    {
        find: "O_{\\text{sphere}}",
        put: "O_{\\text{%}}",
        word: L("sphere", "Kugel", "the solid, the subscript of its volume V or surface O"),
    },
];

/** Words with letters an operator name cannot hold (ب.م.م): set as text inside it, so they stay one word. */
const asOperator = (word: string): string => (/^[A-Za-z]+$/.test(word) ? word : `\\text{${word}}`);

/** The point of a decimal number, also before a repeating digit: 2.5 and 0.\overline{3}. */
const DECIMAL_POINT = /(\d)\.(?=\d|\\overline\{\d)/g;

/** A percentage in a formula: 20\,\%, 7{,}5\,\% or p\,\%. */
const PERCENTAGE = /(\d+(?:\{,\}\d+)?|\bp)(?:\\,)?\\%/g;

/** A formula as a language writes it: 2{,}5 for 2.5, %20 for 20 %, ggT for gcd, and the words of shared formulas. */
export function localizeTex(tex: string, language: string): string {
    let out = usesDecimalComma(language) ? tex.replace(DECIMAL_POINT, "$1{,}") : tex;
    if (language === "tr") out = out.replace(PERCENTAGE, "\\%$1");
    if (!out.includes("\\text{") && !out.includes("\\gcd") && !out.includes("\\operatorname{")) return out;
    if (language !== "en") out = out.replace(/\\gcd(?![a-zA-Z])/g, "\\operatorname{gcd}");
    for (const { find, put, word, keep } of FORMULA_WORDS) {
        if (keep?.includes(language) || !out.includes(find)) continue;
        const shown = withoutMarks(localize(word, language));
        out = out
            .split(find)
            .join(put.replace("%", () => (put.startsWith("\\operatorname") ? asOperator(shown) : shown)));
    }
    return out;
}
