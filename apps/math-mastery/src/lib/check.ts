import { slashAsPoint } from "@mastery/i18n/numbers";
import { searchKey } from "@mastery/i18n/text";

import type {
    ExprShape,
    ExprTask,
    GraphTask,
    Localized,
    NumberField,
    NumberForm,
    PointsTask,
    Pt,
    SetTask,
    Task,
} from "~/content/types";

import {
    evaluate,
    functionsOf,
    latinInput,
    localNumbers,
    parse,
    ParseError,
    tryParse,
    VULGAR_FRACTIONS,
    variablesOf,
    type Node,
} from "./math/expr";
import { seededRandom } from "./math/random";

/**
 * Grading, without any React: what a learner typed or clicked, and whether it is right. Pure
 * functions over the task data, so every rule is unit-tested and the exam can grade a whole sheet at
 * the end. Every check is computed: numbers are compared by value, expressions at random points,
 * graphs along the x-axis.
 */

export type Answer =
    | { kind: "choice"; index: number }
    | { kind: "number"; values: readonly string[] }
    | { kind: "expr"; value: string }
    | { kind: "set"; value: string; none: boolean }
    | { kind: "points"; points: readonly Pt[] }
    | { kind: "graph"; values: Readonly<Record<string, number>> };

/** Why an answer was not accepted, beyond "wrong value": shown as a translated hint. */
export type Reason =
    | "parse"
    | "parse-at"
    | "not-literal"
    | "not-integer"
    | "not-fraction"
    | "not-reduced"
    | "not-decimal"
    | "not-simplified"
    | "not-exact"
    | "unit"
    | "unknown-var"
    | "forbidden"
    | "shape-expanded"
    | "shape-collected"
    | "shape-factored"
    | "count";

export interface Grade {
    correct: boolean;
    /** Prose on why this answer is not it (a choice option's `why`). */
    why?: Localized;
    reason?: Reason;
    /** Extra detail for the reason, e.g. the unknown variable. */
    detail?: string;
    /** For number tasks: the fields that are wrong. */
    wrongFields?: readonly number[];
}

// ── Numbers ──────────────────────────────────────────────────────────────────

const LITERAL = /^[+-]?(\d+([.,]\d+)?|[.,]\d+)$/;
const FRACTION = /^([+-]?)(\d+)\/(\d+)$/;
const INTEGER = /^[+-]?\d+$/;
/** "1 3/4": a whole number, a space, a fraction. */
const MIXED = /^([+-]?)\s*(\d+)\s+(\d+)\s*\/\s*(\d+)$/;
/** "12.500" or "1,250,000": groups of three behind one kind of separator. Or "12,50,000", as it is written in India. */
const GROUPED = /^[+-]?\d{1,3}(?:\.\d{3})+$|^[+-]?\d{1,3}(?:,\d{3})+$|^[+-]?\d{1,2}(?:,\d{2})+,\d{3}$/;
/** "1.234,57" or "1,234.57": a thousands separator and a decimal part, which can only be read one way. */
const GROUPED_DECIMAL =
    /^[+-]?\d{1,3}(?:\.\d{3})+,\d+$|^[+-]?\d{1,3}(?:,\d{3})+\.\d+$|^[+-]?\d{1,2}(?:,\d{2})+,\d{3}\.\d+$/;
/** "4.2e-4", "4,2*10^-4", "4.2·10⁻⁴": a number in scientific notation. */
const SCIENTIFIC = /^[+-]?(?:\d+(?:[.,]\d+)?|[.,]\d+)(?:[eE][+-]?\d+|[*·×⋅]10(?:\^\(?[+-]?\d+\)?|[⁻⁺]?[⁰¹²³⁴-⁹]+))$/;
/** A number with something that looks like a unit behind it: "12 m", "3,5kg", "12 متر". Not "6π", which is a value. */
const WITH_UNIT = /^[+-]?[\d.,/]+\s*(?:(?:(?!π)[\p{L}\p{M}°€$])+[²³23]?|%)$/u;

export function gcd(a: number, b: number): number {
    let x = Math.abs(a);
    let y = Math.abs(b);
    while (y) [x, y] = [y, x % y];
    return x;
}

/** How else a unit may be typed: cm² as cm^2 or cm2, ℓ as l, € as Euro, and the words of every language. */
const UNIT_SPELLINGS: Record<string, string> = {
    "²": "(?:²|\\^?2)",
    "³": "(?:³|\\^?3)",
    ℓ: "(?:ℓ|l|liter|litres?|liters?|litros?|litre|lt|لیتر|लीटर)",
    "€": "(?:€|euros?|eur|avro|یورو|यूरो)",
    "°": "(?:°|grad|deg|degrees?|grados?|graus?|derece|درجه|डिग्री|अंश)",
    "%": "(?:%|prozent|percent|por\\s*ciento|por\\s*cento|درصد|प्रतिशत)",
};

function unitPattern(unit: string): RegExp {
    const body = [...unit.trim()]
        .map(char => UNIT_SPELLINGS[char] ?? char.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
        .join("");
    return new RegExp(`\\s*${body}\\.?$`, "i");
}

/**
 * Removes what a learner may write around a number: "x =", the field's unit, brackets around a
 * negative number. Spaces inside stay, so "1 3/4" can still be told from "13/4".
 */
function trimNumberInput(input: string, unit?: string): string {
    let text = latinInput(input)
        .trim()
        .replace(/[−–—]/g, "-")
        .replace(/[₀-₉]/g, digit => String(digit.charCodeAt(0) - 0x2080))
        // "¾" is 3/4, and "2½" the mixed number 2 1/2.
        .replace(/(\d?)\s*([½⅓⅔¼¾⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞])/g, (_, digit: string, char: string) =>
            digit ? `${digit} ${VULGAR_FRACTIONS[char]}` : VULGAR_FRACTIONS[char]!,
        );
    // "x =", "x1 =", "f(2) =", "x_1 = x_2 =", a bare "=" or "≈" in front.
    text = text.replace(/^(?:(?:[a-zA-Z][a-zA-Z0-9_']*(?:\([a-z0-9]\))?)?\s*[=≈]\s*)+/, "");
    // "%25" and "yüzde 25": Turkish writes and says the percent sign first.
    text = text.replace(/^([+-]?)\s*(?:%|yüzde(?=\s))\s*(\d.*)$/i, "$1$2%");
    if (unit) text = text.replace(unitPattern(unit), "");
    // "€12.50": money is often written with the sign in front.
    if (unit === "€") text = text.replace(/^\s*€\s*/, "");
    text = text.trim();
    const bracketed = /^\(\s*([+-]?\s*[\d.,/\s]+)\)$/.exec(text);
    if (bracketed) text = bracketed[1]!.trim();
    return text;
}

/** Removes what a learner may write around a number: "x =", spaces, the field's unit. */
export function cleanNumberInput(input: string, unit?: string): string {
    return trimNumberInput(input, unit)
        .replace(/(?<=\d)['’](?=\d{3})/g, "")
        .replace(/\s+/g, "");
}

/** "-(3/4)", "(-3)/4" and "3/-4" are all the fraction -3/4. */
function fractionSign(text: string): string {
    const match = /^([+-]?)\(?([+-]?)(\d+)\)?\/\(?([+-]?)(\d+)\)?$|^([+-]?)\((\d+)\/(\d+)\)$/.exec(text);
    if (!match) return text;
    if (match[7] !== undefined) return `${match[6] === "-" ? "-" : ""}${match[7]}/${match[8]}`;
    const minus = [match[1], match[2], match[4]].filter(sign => sign === "-").length % 2 === 1;
    return `${minus ? "-" : ""}${match[3]}/${match[5]}`;
}

export interface ReadNumber {
    value: number;
    reason?: Reason;
    /** A second reading of the same input: "12.500" is 12.5, and 12 500 with a thousands point. */
    alt?: number;
    /** For "unknown-var": the letter that does not belong. */
    detail?: string;
}

/** The value of a typed number under a form's rules; NaN with a reason when it does not qualify. */
export function readNumber(input: string, form: NumberForm = "literal", unit?: string, noMixed = false): ReadNumber {
    const spaced = trimNumberInput(input, unit);
    const mixed = MIXED.exec(spaced);
    if (mixed) {
        const [, sign, whole, top, bottom] = mixed;
        const p = Number(top);
        const q = Number(bottom);
        if (q === 0) return { value: Number.NaN, reason: "parse" };
        const value = (sign === "-" ? -1 : 1) * (Number(whole) + p / q);
        if (form === "integer") return { value: Number.NaN, reason: "not-integer" };
        if (form === "fraction") {
            if (noMixed) return { value: Number.NaN, reason: "not-fraction" };
            if (p >= q || gcd(p, q) !== 1) return { value, reason: "not-reduced" };
        }
        return { value };
    }
    let text = cleanNumberInput(input, unit);
    if (text === "") return { value: Number.NaN, reason: "parse" };
    // "25 %" in a field that is not a percent field is the number 0.25.
    let scale = 1;
    if (text.endsWith("%") && form !== "integer" && form !== "fraction") {
        text = text.slice(0, -1);
        scale = 0.01;
        if (text === "") return { value: Number.NaN, reason: "parse" };
    }
    text = fractionSign(text);
    const fraction = FRACTION.exec(text);
    switch (form) {
        case "integer": {
            // "5.0" and "5,00" are whole numbers too ("12.000" may also be twelve thousand).
            const whole = /^([+-]?\d+)[.,]0+$/.exec(text);
            if (whole) {
                const value = Number(whole[1]);
                return GROUPED.test(text) ? { value, alt: Number(text.replace(/[.,]/g, "")) } : { value };
            }
            if (GROUPED.test(text)) {
                return { value: Number.NaN, reason: "not-integer", alt: Number(text.replace(/[.,]/g, "")) };
            }
            if (!INTEGER.test(text)) {
                return { value: Number.NaN, reason: WITH_UNIT.test(text) ? "unit" : "not-integer" };
            }
            return { value: Number(text) };
        }
        case "fraction": {
            if (INTEGER.test(text)) return { value: Number(text) };
            if (!fraction) {
                const unit = WITH_UNIT.test(text) && !text.endsWith("%");
                return { value: Number.NaN, reason: unit ? "unit" : "not-fraction" };
            }
            const [, sign, top, bottom] = fraction;
            const p = Number(top);
            const q = Number(bottom);
            if (q === 0) return { value: Number.NaN, reason: "parse" };
            // "۰/۷۵" is the decimal 0.75: nobody writes a fraction with 0 on top.
            if (p === 0 && slashAsPoint(input) !== input) return { value: Number.NaN, reason: "not-fraction" };
            if (q === 1 || gcd(p, q) !== 1) return { value: (sign === "-" ? -p : p) / q, reason: "not-reduced" };
            return { value: (sign === "-" ? -p : p) / q };
        }
        case "literal": {
            if (LITERAL.test(text)) {
                const value = Number(text.replace(",", ".")) * scale;
                if (GROUPED.test(text)) return { value, alt: Number(text.replace(/[.,]/g, "")) * scale };
                return { value };
            }
            if (GROUPED.test(text)) return { value: Number(text.replace(/[.,]/g, "")) * scale };
            if (GROUPED_DECIMAL.test(text)) {
                const decimal = Math.max(text.lastIndexOf("."), text.lastIndexOf(","));
                const whole = text.slice(0, decimal).replace(/[.,]/g, "");
                return { value: Number(`${whole}.${text.slice(decimal + 1)}`) * scale };
            }
            if (fraction) {
                const q = Number(fraction[3]);
                if (q === 0) return { value: Number.NaN, reason: "parse" };
                return { value: (((fraction[1] === "-" ? -1 : 1) * Number(fraction[2])) / q) * scale };
            }
            // Scientific notation is a way to write a number, not a calculation: "4.2e-4", "4,2*10^-4".
            if (SCIENTIFIC.test(text)) {
                const value = tryParse(text);
                if (value) return { value: evaluate(value) * scale };
            }
            if (WITH_UNIT.test(text)) return { value: Number.NaN, reason: "unit" };
            const node = tryParse(text);
            if (!node) return { value: Number.NaN, reason: "parse" };
            return { value: Number.NaN, reason: "not-literal" };
        }
        case "decimal": {
            // The question asks for the decimal: "3/4" or "75 %" would only repeat the value.
            if (LITERAL.test(text) && scale === 1) {
                const value = Number(text.replace(",", "."));
                return GROUPED.test(text) ? { value, alt: Number(text.replace(/[.,]/g, "")) } : { value };
            }
            if (tryParse(text)) return { value: Number.NaN, reason: "not-decimal" };
            return { value: Number.NaN, reason: WITH_UNIT.test(text) ? "unit" : "parse" };
        }
        case "exact":
        case "any": {
            const node = tryParse(text);
            if (!node) return { value: Number.NaN, reason: "parse" };
            const unknown = [...variablesOf(node)][0];
            if (unknown !== undefined) {
                if (WITH_UNIT.test(text)) return { value: Number.NaN, reason: "unit" };
                return { value: Number.NaN, reason: "unknown-var", detail: unknown };
            }
            return { value: evaluate(node) * scale };
        }
    }
}

/**
 * One coordinate of a typed point: a plain number, NaN for anything else. `snap` is the grid the points
 * lie on: "۱۱/۵" is 11.5 only where 11.5 is on it, because on a number line of fifths "۷/۵" is 7/5.
 */
export function readCoordinate(input: string, snap?: number): number {
    const pointed = slashAsPoint(input);
    const text = latinInput(pointed).trim().replace(/[−–—]/g, "-").replace(",", ".");
    const value = text === "" ? Number.NaN : Number(text);
    if (pointed === input) return value;
    return snap && Math.abs(value / snap - Math.round(value / snap)) < 1e-9 ? value : Number.NaN;
}

/** The exact value of a field's answer. */
export function fieldValue(field: Pick<NumberField, "answer">): number {
    return typeof field.answer === "number" ? field.answer : evaluate(parse(field.answer));
}

export function closeEnough(given: number, expected: number, tol?: number): boolean {
    if (!Number.isFinite(given) || !Number.isFinite(expected)) return false;
    const allowed = tol !== undefined ? tol + 1e-9 : 1e-9 * Math.max(1, Math.abs(expected));
    return Math.abs(given - expected) <= allowed;
}

/**
 * A decimal that is the exact value rounded ("1.41" for √2): right idea, but not what an exact
 * field asks for. Only plain decimals count, and only when rounding the exact value gives them.
 */
export function isRoundedForm(input: string, expected: number, unit?: string): boolean {
    const text = cleanNumberInput(slashAsPoint(input), unit);
    const match = /^[+-]?\d*[.,](\d+)$/.exec(text);
    if (!match) return false;
    const digits = match[1]!.length;
    const value = Number(text.replace(",", "."));
    return Number.isFinite(value) && Math.abs(value - expected) <= 0.5 * 10 ** -digits + 1e-12;
}

function gradeField(field: NumberField, input: string): Grade {
    const form = field.form ?? "literal";
    const read = readNumber(input, form, field.unit, field.noMixed);
    const expected = fieldValue(field);
    // "12.500" with a thousands point: right when that reading is the answer.
    if (read.alt !== undefined && closeEnough(read.alt, expected, field.tol)) return { correct: true };
    // "0.75" where 2/3 is asked, or "3+4" where 6 is: the form is off, but so is the value. That is
    // simply wrong; "write it differently" would suggest the value was right.
    if (["not-fraction", "not-integer", "not-literal", "not-decimal"].includes(read.reason ?? "")) {
        const value = readNumber(input, "any", field.unit).value;
        // A rounded decimal of the right value ("0.6667" for 2/3) still gets the hint on the form.
        const rounded = isRoundedForm(input, expected, field.unit);
        if (Number.isFinite(value) && !closeEnough(value, expected, field.tol) && !rounded) return { correct: false };
    }
    if (read.reason && read.reason !== "not-reduced")
        return { correct: false, reason: read.reason, detail: read.detail };
    if (!closeEnough(read.value, expected, field.tol)) {
        if (form === "exact" && isRoundedForm(input, expected, field.unit))
            return { correct: false, reason: "not-exact" };
        return { correct: false };
    }
    if (read.reason === "not-reduced") return { correct: false, reason: "not-reduced" };
    if (field.simplest) {
        const node = tryParse(cleanNumberInput(input, field.unit));
        if (!node || !isSimplestRoot(node)) return { correct: false, reason: "not-simplified" };
    }
    return { correct: true };
}

/**
 * "6√2" and "sqrt(2)·6", but not "√72" or "72^0.5": at most one root, above the fraction line, over
 * a whole number that no square divides.
 */
export function isSimplestRoot(node: Node): boolean {
    let roots = 0;
    const walk = (n: Node, below: boolean): boolean => {
        switch (n.t) {
            case "num":
            case "const":
            case "var":
                return true;
            case "neg":
            case "fact":
                return walk(n.a, below);
            case "bin":
                if (n.op === "^" && !Number.isInteger(evaluate(n.b))) return false;
                return walk(n.a, below) && walk(n.b, below || n.op === "/");
            case "call": {
                const radicand = n.args[0]!;
                roots += 1;
                if (n.fn !== "sqrt" || roots > 1 || below || radicand.t !== "num") return false;
                if (!Number.isInteger(radicand.v)) return false;
                for (let q = 2; q * q <= radicand.v; q += 1) if (radicand.v % (q * q) === 0) return false;
                return true;
            }
        }
    };
    return walk(node, false);
}

// ── Expressions ──────────────────────────────────────────────────────────────

/** "y = 2x+1", "f(x) = …", "f'(x) = …", "f_x = …", or just "= …": the part after the name. */
export function stripLeftSide(typed: string): string {
    const input = latinInput(typed);
    const match =
        /^\s*(?:[a-zA-Z]{1,2}(?:_\{?[a-zA-Z0-9]+\}?|[0-9₀-₉])?\s*['′´`’‘]*\s*(?:\(\s*[a-zA-Z]\s*(?:[;,]\s*[a-zA-Z]\s*)*\))?)?\s*=(.*)$/.exec(
            input,
        );
    return match ? match[1]! : input;
}

function stripNeg(node: Node): Node {
    return node.t === "neg" ? stripNeg(node.a) : node;
}

function isSum(node: Node): boolean {
    const inner = stripNeg(node);
    return inner.t === "bin" && (inner.op === "+" || inner.op === "-");
}

function hasVar(node: Node): boolean {
    return variablesOf(node).size > 0;
}

/** No product or whole power of a sum with variables is left to multiply out. */
export function isExpanded(node: Node): boolean {
    switch (node.t) {
        case "bin":
            if (node.op === "*" && hasVar(node) && (isSum(node.a) || isSum(node.b))) {
                // 3(x+1) is not expanded; (x+1)·2 neither.
                return false;
            }
            // (2x+8x)/2 has a bracket too.
            if (node.op === "/" && hasVar(node.a) && isSum(node.a)) return false;
            if (
                node.op === "^" &&
                isSum(node.a) &&
                hasVar(node.a) &&
                stripNeg(node.b).t === "num" &&
                Number.isInteger(evaluate(node.b)) &&
                evaluate(node.b) > 1
            ) {
                return false;
            }
            return isExpanded(node.a) && isExpanded(node.b);
        case "neg":
        case "fact":
            return isExpanded(node.a);
        case "call":
            return node.args.every(isExpanded);
        default:
            return true;
    }
}

function sumTerms(node: Node): Node[] {
    if (node.t === "bin" && (node.op === "+" || node.op === "-")) return [...sumTerms(node.a), ...sumTerms(node.b)];
    if (node.t === "neg") return sumTerms(node.a);
    return [node];
}

/** The powers of the variables in a monomial ({x: 2, y: 1} for 3x²y), or null when it is not one. */
function monomial(node: Node): Record<string, number> | null {
    switch (node.t) {
        case "num":
        case "const":
            return {};
        case "var":
            return { [node.name]: 1 };
        case "neg":
            return monomial(node.a);
        case "bin": {
            if (node.op === "*") {
                const a = monomial(node.a);
                const b = monomial(node.b);
                if (!a || !b) return null;
                const merged = { ...a };
                for (const [name, power] of Object.entries(b)) merged[name] = (merged[name] ?? 0) + power;
                return merged;
            }
            if (node.op === "/") return hasVar(node.b) ? null : monomial(node.a);
            if (node.op === "^") {
                if (!hasVar(node.a)) return hasVar(node.b) ? null : {};
                if (node.a.t !== "var" || hasVar(node.b)) return null;
                return { [node.a.name]: evaluate(node.b) };
            }
            return null;
        }
        default:
            return null;
    }
}

/** Expanded, and every power of the variables appears in one term only (3x + 2x is not collected). */
export function isCollected(node: Node): boolean {
    if (!isExpanded(node)) return false;
    const seen = new Set<string>();
    for (const term of sumTerms(node)) {
        const powers = monomial(term);
        if (!powers) continue;
        const key = Object.entries(powers)
            .filter(([, power]) => power !== 0)
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([name, power]) => `${name}^${power}`)
            .join("*");
        if (seen.has(key)) return false;
        seen.add(key);
    }
    return true;
}

/** The factors with a variable in them, each as often as it is taken. */
function variableFactors(node: Node): Node[] {
    if (node.t === "neg") return variableFactors(node.a);
    if (node.t === "bin") {
        if (node.op === "*") return [...variableFactors(node.a), ...variableFactors(node.b)];
        if (node.op === "/" && !hasVar(node.b)) return variableFactors(node.a);
        if (node.op === "^" && !hasVar(node.b)) {
            const exponent = evaluate(node.b);
            if (Number.isInteger(exponent) && exponent >= 1 && exponent <= 12) {
                const base = variableFactors(node.a);
                return Array.from({ length: exponent }, () => base).flat();
            }
        }
    }
    return hasVar(node) ? [node] : [];
}

/** The number that could still be taken out of a sum: 3 for 3x + 6, and 1 when nothing can. */
function commonNumber(node: Node): number {
    if (!isSum(node)) return 1;
    const totals = new Map<string, number>();
    const add = (term: Node, sign: number): boolean => {
        if (term.t === "neg") return add(term.a, -sign);
        if (term.t === "bin" && (term.op === "+" || term.op === "-")) {
            return add(term.a, sign) && add(term.b, term.op === "-" ? -sign : sign);
        }
        const powers = monomial(term);
        if (!powers) return false;
        const key = JSON.stringify(Object.entries(powers).sort(([a], [b]) => a.localeCompare(b)));
        const ones = Object.fromEntries([...variablesOf(term)].map(name => [name, 1]));
        totals.set(key, (totals.get(key) ?? 0) + sign * evaluate(term, ones));
        return true;
    };
    if (!add(node, 1)) return 1;
    const coefficients = [...totals.values()];
    return coefficients.every(Number.isInteger) ? coefficients.reduce(gcd, 0) || 1 : 1;
}

/**
 * Factored at least as far as the reference: as many factors with a variable, and no bracket with a
 * larger common number. 1·(x² + 6x + 9) and x(12x + 18) for 6x(2x + 3) are not.
 */
export function isFactoredLike(node: Node, reference: Node): boolean {
    const given = variableFactors(node);
    const wanted = variableFactors(reference);
    return (
        given.length >= wanted.length &&
        Math.max(1, ...given.map(commonNumber)) <= Math.max(1, ...wanted.map(commonNumber))
    );
}

/** A product, a power or a quotient at the top: something was factored out. */
export function isFactored(node: Node): boolean {
    const inner = stripNeg(node);
    return inner.t === "bin" && (inner.op === "*" || inner.op === "^" || inner.op === "/");
}

export function hasShape(node: Node, shape: ExprShape): boolean {
    switch (shape) {
        case "expanded":
            return isExpanded(node);
        case "collected":
            return isCollected(node);
        case "factored":
            return isFactored(node);
    }
}

/** Sample points for comparing expressions: fixed, so a grade never depends on luck. */
function samplePoints(vars: readonly string[], domain: ExprTask["domain"], count: number) {
    const random = seededRandom(20261210);
    return Array.from({ length: count }, () =>
        Object.fromEntries(
            vars.map(name => {
                const [low, high] = domain?.[name] ?? [-3, 3];
                return [name, low + (high - low) * random()];
            }),
        ),
    );
}

export interface ExprCompare {
    equal: boolean;
    /** How many sample points both sides were defined at. */
    compared: number;
}

/** Whether two expressions agree at sample points (or differ by one constant, for antiderivatives). */
export function sameFunction(
    given: Node,
    expected: Node,
    vars: readonly string[],
    domain?: ExprTask["domain"],
    upToConstant = false,
): ExprCompare {
    let compared = 0;
    let offset: number | null = null;
    for (const point of samplePoints(vars, domain, 16)) {
        const reference = evaluate(expected, point);
        if (!Number.isFinite(reference) || Math.abs(reference) > 1e9) continue;
        const value = evaluate(given, { ...point, C: 0 });
        if (!Number.isFinite(value)) return { equal: false, compared };
        compared += 1;
        const scale = 1e-6 * Math.max(1, Math.abs(reference), Math.abs(value));
        if (upToConstant) {
            const difference = value - reference;
            if (offset === null) offset = difference;
            else if (Math.abs(difference - offset) > scale) return { equal: false, compared };
        } else if (Math.abs(value - reference) > scale) return { equal: false, compared };
    }
    return { equal: compared >= 4, compared };
}

function renameVariables(node: Node, rename: (name: string) => string): Node {
    switch (node.t) {
        case "var":
            return { ...node, name: rename(node.name) };
        case "neg":
        case "fact":
            return { ...node, a: renameVariables(node.a, rename) };
        case "bin":
            return { ...node, a: renameVariables(node.a, rename), b: renameVariables(node.b, rename) };
        case "call":
            return { ...node, args: node.args.map(arg => renameVariables(arg, rename)) };
        default:
            return node;
    }
}

function gradeExpr(task: ExprTask, input: string): Grade {
    let node: Node;
    try {
        node = parse(stripLeftSide(input));
    } catch (error) {
        const detail = error instanceof ParseError ? error.detail : "";
        return { correct: false, reason: detail ? "parse-at" : "parse", detail };
    }
    const vars = task.vars ?? ["x"];
    const allowed = new Set([...vars, ...(task.upToConstant ? ["C"] : [])]);
    // "X^2" for x^2 or "+ c" for "+ C": the same letter in the other case is meant, when only one of them belongs here.
    node = renameVariables(node, name => {
        if (allowed.has(name)) return name;
        const other = name === name.toLowerCase() ? name.toUpperCase() : name.toLowerCase();
        return allowed.has(other) ? other : name;
    });
    const unknown = [...variablesOf(node)].find(name => !allowed.has(name));
    if (unknown) return { correct: false, reason: "unknown-var", detail: unknown };
    const forbidden = [...functionsOf(node)].find(name => task.forbid?.includes(name));
    if (forbidden) return { correct: false, reason: "forbidden", detail: forbidden };
    const reference = parse(task.answer);
    const { equal } = sameFunction(node, reference, vars, task.domain, task.upToConstant);
    if (!equal) return { correct: false };
    if (task.shape && !(hasShape(node, task.shape) && (task.shape !== "factored" || isFactoredLike(node, reference)))) {
        return { correct: false, reason: `shape-${task.shape}` };
    }
    return { correct: true };
}

// ── Solution sets ────────────────────────────────────────────────────────────

/**
 * "No solution" as a learner may type it instead of ticking the box, in every language of the app.
 * Compared the way `searchKey` writes it: small letters, no accents, no joints inside Persian words.
 */
const EMPTY_SET_WORDS = [
    String.raw`∅|\{\s*\}`,
    String.raw`none|no\s+solutions?|empty(?:\s+set)?`,
    String.raw`keine(?:\s+l(?:o|oe)sung(?:en)?)?|leer(?:e\s+menge)?`,
    String.raw`(?:sin|ninguna|no\s+(?:hay|tiene|existe))\s+solucion(?:es)?|ninguna|(?:conjunto\s+)?vacio`,
    String.raw`(?:sem|nenhuma|nao\s+(?:ha|tem|existe))\s+soluc(?:ao|oes)|nenhuma|(?:conjunto\s+)?vazio`,
    String.raw`cozumu?\s+yok(?:tur)?|cozumsuz|yok|bos(?:\s+kume)?`,
    String.raw`(?:هیچ\s*)?(?:جواب|پاسخ|راه\s*حل|ریشه)ی?\s+ندارد|(?:بدون|بی)\s*(?:جواب|پاسخ|راه\s*حل)|هیچ`,
    String.raw`(?:مجموع[هۀ][\u0654ی]?\s+)?تهی`,
    String.raw`(?:कोई\s+)?(?:हल|समाधान)\s+नहीं(?:\s+है)?|कोई\s+नहीं|रिक्त(?:\s+समुच्चय)?`,
];
const EMPTY_SET = new RegExp(`^(?:${EMPTY_SET_WORDS.join("|")})$`);

const isEmptySet = (input: string): boolean => EMPTY_SET.test(searchKey(stripSetFrame(input)));

/** What stands around a solution set: "L = {…}", "𝕃 = …", Turkish "Ç.K. = {…}", "x ∈ {…}". */
function stripSetFrame(input: string): string {
    // The Persian comma always separates here; between digits "," would be a decimal comma.
    return latinInput(input.replace(/،/g, ";"))
        .trim()
        .replace(/^(?:L|IL|𝕃|S|Ç\.?\s*K?\.?)\s*=\s*/i, "")
        .replace(/^[a-zA-Z]\s*(?:∈|\bin\b)\s*/, "")
        .trim();
}

/**
 * "and" and "or" as one letter: Spanish y, e, o, u and Portuguese e. They are variables and Euler's
 * number too, so they only join when they stand alone between two finished values: "2 y 3" and
 * "x = 2 e x = -3", but not "2e", "x = e" or "1 - e + 2".
 */
const JOINING_LETTER = /(?<=[^\s+\-−–—*·×/:^(=≈,;|{]\s+)[yeou](?=\s+(?:[^\s+\-−–—*·×/:^)=≈,;|}]|[-−–—]\S))/g;

/** What stands between two solutions: a sign, "and" or "or" in the other languages of the app, a new "x =". */
const SEPARATOR = new RegExp(
    [
        ";|∨",
        String.raw`\b(?:und|and|oder|or|ou|ve|veya|ya\s+da)\b`,
        String.raw`(?<![\p{L}\p{M}])(?:و|یا|और|या|अथवा|तथा|एवं)(?![\p{L}\p{M}])`,
        String.raw`,(?!\d)|(?<!\d),`,
        // A space before the next "x2 =" separates too: "x1 = 2 x2 = -3".
        String.raw`\s+(?=[a-zA-Z][a-zA-Z0-9_₀-₉]*\s*=)`,
    ].join("|"),
    "iu",
);

/** "x = 2; x = -3", "2 und -3", "2, -3", "L = {2; -3}" → ["2", "-3"]. A decimal comma ("2,5") stays inside its number. */
export function splitSet(input: string): string[] {
    return stripSetFrame(input)
        .replace(JOINING_LETTER, ";")
        .split(SEPARATOR)
        .map(part => part.trim())
        .filter(part => part !== "" && part !== "{" && part !== "}")
        .map(part => part.replace(/^\{|\}$/g, "").trim())
        .filter(Boolean);
}

/** "±3" and "+-3" are two solutions: 3 and -3. */
function plusMinus(part: string): string | null {
    const match = /^((?:[a-zA-Z][a-zA-Z0-9_',₀-₉]*\s*=\s*)*)(?:±|\+\s*-|\+\s*\/\s*-)\s*(.+)$/.exec(part);
    return match ? match[2]! : null;
}

function gradeSet(task: SetTask, answer: Extract<Answer, { kind: "set" }>): Grade {
    const expected = task.answer.map(value => (typeof value === "number" ? value : evaluate(parse(value))));
    const form = task.form ?? "exact";
    if (answer.none || isEmptySet(answer.value)) return { correct: expected.length === 0 };
    const values: number[] = [];
    const typed: string[] = [];
    const add = (value: number, text: string) => {
        if (values.some(other => closeEnough(other, value, task.tol))) return;
        values.push(value);
        typed.push(text);
    };
    const parts = splitSet(answer.value);
    // Only separators and brackets: nothing to read.
    if (parts.length === 0) return { correct: false, reason: "parse" };
    for (const part of parts) {
        const both = plusMinus(part);
        const read = readNumber(both ?? part, form);
        if (read.reason === "not-fraction" || read.reason === "not-reduced") {
            // The hint on the form only for a value that is a solution, as in number fields.
            const value = read.reason === "not-reduced" ? read.value : readNumber(both ?? part, "any").value;
            const close = expected.some(
                solution => closeEnough(value, solution, task.tol) || isRoundedForm(both ?? part, solution),
            );
            if (Number.isFinite(value) && !close) return { correct: false };
        }
        if (read.reason) return { correct: false, reason: read.reason, detail: read.detail };
        add(read.value, both ?? part);
        if (both !== null) add(-read.value, `-(${both})`);
    }
    if (values.length !== expected.length) {
        return { correct: false, reason: values.length > 0 && expected.length > values.length ? "count" : undefined };
    }
    if (expected.every(value => values.some(given => closeEnough(given, value, task.tol)))) return { correct: true };
    // Every solution was given, but rounded where the exact value is asked.
    if (
        form === "exact" &&
        expected.every(value => values.some((given, index) => given === value || isRoundedForm(typed[index]!, value)))
    ) {
        return { correct: false, reason: "not-exact" };
    }
    return { correct: false };
}

// ── Points and graphs ────────────────────────────────────────────────────────

function samePoint(a: Pt, b: Pt): boolean {
    return Math.abs(a[0] - b[0]) < 1e-9 && Math.abs(a[1] - b[1]) < 1e-9;
}

function gradePoints(task: PointsTask, points: readonly Pt[]): Grade {
    if (task.answer) {
        const expected = task.answer;
        if (points.length !== expected.length) return { correct: false, reason: "count" };
        return { correct: expected.every(point => points.some(given => samePoint(given, point))) };
    }
    if (task.onGraph) {
        const f = parse(task.onGraph);
        const count = task.count ?? 2;
        const distinct = points.filter(
            (point, index) => points.findIndex(other => Math.abs(other[0] - point[0]) < 1e-9) === index,
        );
        if (distinct.length < count || points.length !== count) return { correct: false, reason: "count" };
        return { correct: points.every(([x, y]) => closeEnough(y, evaluate(f, { x }), 1e-6)) };
    }
    return { correct: false };
}

/** The graph of the family with these slider values, sampled across the view. */
function graphSamples(task: GraphTask, values: Readonly<Record<string, number>>): number[] {
    const f = parse(task.expr);
    const [xmin, xmax] = task.view;
    return Array.from({ length: 41 }, (_, index) => evaluate(f, { ...values, x: xmin + ((xmax - xmin) * index) / 40 }));
}

function gradeGraph(task: GraphTask, values: Readonly<Record<string, number>>): Grade {
    const target = graphSamples(task, task.target);
    const given = graphSamples(task, values);
    const correct = target.every((y, index) => {
        const other = given[index]!;
        if (!Number.isFinite(y)) return !Number.isFinite(other);
        return Number.isFinite(other) && Math.abs(other - y) <= 1e-6 * Math.max(1, Math.abs(y));
    });
    return { correct };
}

// ── Everything ───────────────────────────────────────────────────────────────

/** The answer an untouched widget starts with. */
export function emptyAnswer(task: Task): Answer {
    switch (task.kind) {
        case "choice":
            return { kind: "choice", index: -1 };
        case "number":
            return { kind: "number", values: task.fields.map(() => "") };
        case "expr":
            return { kind: "expr", value: "" };
        case "set":
            return { kind: "set", value: "", none: false };
        case "points":
            return { kind: "points", points: [] };
        case "graph":
            return {
                kind: "graph",
                values: Object.fromEntries(task.sliders.map(slider => [slider.name, slider.value])),
            };
    }
}

/** Whether there is something to check yet. */
export function isAnswered(task: Task, answer: Answer): boolean {
    switch (answer.kind) {
        case "choice":
            return answer.index >= 0;
        case "number":
            return answer.values.every(value => value.trim() !== "");
        case "expr":
            return answer.value.trim() !== "";
        case "set":
            return answer.none || answer.value.trim() !== "";
        case "points":
            return answer.points.length > 0;
        case "graph":
            // Where the sliders stand at the start is never the answer (a test checks it)
            return task.kind === "graph" && task.sliders.some(({ name, value }) => answer.values[name] !== value);
    }
}

/** Graded as written; a Persian slash ("۲/۵") that is wrong as a fraction is tried as the decimal point it often is. */
function withSlashAsPoint(input: string, grade: (input: string) => Grade): Grade {
    const written = grade(input);
    const pointed = slashAsPoint(input);
    if (written.correct || pointed === input) return written;
    const decimal = grade(pointed);
    return decimal.correct ? decimal : written;
}

export function gradeTask(task: Task, answer: Answer): Grade {
    if (answer.kind !== task.kind) return { correct: false };
    switch (task.kind) {
        case "choice": {
            const option = task.options[(answer as Extract<Answer, { kind: "choice" }>).index];
            if (!option) return { correct: false };
            return option.correct ? { correct: true } : { correct: false, why: option.why };
        }
        case "number": {
            const { values } = answer as Extract<Answer, { kind: "number" }>;
            const results = task.fields.map((field, index) =>
                withSlashAsPoint(values[index] ?? "", value => gradeField(field, value)),
            );
            const wrongFields = results.flatMap((result, index) => (result.correct ? [] : [index]));
            if (wrongFields.length === 0) return { correct: true };
            const first = results.find(result => result.reason);
            return { correct: false, wrongFields, reason: first?.reason, detail: first?.detail };
        }
        case "expr":
            return withSlashAsPoint((answer as Extract<Answer, { kind: "expr" }>).value, value =>
                gradeExpr(task, value),
            );
        case "set": {
            const set = answer as Extract<Answer, { kind: "set" }>;
            return withSlashAsPoint(set.value, value => gradeSet(task, { ...set, value }));
        }
        case "points":
            return gradePoints(task, (answer as Extract<Answer, { kind: "points" }>).points);
        case "graph":
            return gradeGraph(task, (answer as Extract<Answer, { kind: "graph" }>).values);
    }
}

/** A number written the way a learner would type it: no float noise (0.30000000000000004 → 0.3). */
export function formatNumber(value: number): string {
    if (Number.isInteger(value)) return String(value);
    return String(Number(value.toFixed(10)));
}

/** p/q for a value that is a simple fraction (q up to 1000), else null. */
function asFraction(value: number): string | null {
    for (let q = 2; q <= 1000; q += 1) {
        const p = Math.round(value * q);
        if (Math.abs(p / q - value) < 1e-12) return `${p}/${q}`;
    }
    return null;
}

function fieldSolution(field: NumberField): string {
    if (typeof field.answer === "string") return prettyInput(field.answer);
    const value = field.answer;
    // "Round to two decimals": the solution is the rounded number, not ten digits of it.
    if (field.tol !== undefined && field.tol > 0) {
        const digits = Math.max(0, Math.floor(-Math.log10(field.tol) + 1e-9));
        const rounded = Number(value.toFixed(digits));
        if (Math.abs(rounded - value) <= field.tol) return formatNumber(rounded);
    }
    const plain = formatNumber(value);
    // 1/3 is 1/3, not 0.3333333333.
    if ((plain.split(".")[1] ?? "").length > 6) return asFraction(value) ?? plain;
    return plain;
}

/**
 * A reference answer the way a person would type it: "6*a + -1*b" becomes "6a - b". Every rewrite
 * is checked against the original at sample points, so a slip here can only cost beauty.
 */
export function prettyInput(answer: string, vars: readonly string[] = []): string {
    const original = tryParse(answer);
    if (!original) return answer;
    let text = answer.replace(/\s+/g, " ").trim();
    const rules: [RegExp, string][] = [
        [/\+ ?-/g, "- "],
        [/- ?-/g, "+ "],
        [/(^|[\s(+\-*/])1\*(?=[a-zA-Z(])/g, "$1"],
        [/\*([a-zA-Z(])\^0(?![\d.])/g, ""],
        [/\^1(?![\d.])/g, ""],
        [/(\d)\*(?=[a-zA-Z(])/g, "$1"],
        [/\)\*\(/g, ")("],
        [/([a-z])\*(?=\()/g, "$1"],
        [/\/\((\d+)\)/g, "/$1"],
        [/ ?([+-]) ?/g, " $1 "],
        [/^- /, "-"],
        [/\( - /g, "(-"],
        [/([*/^(]) - /g, "$1-"],
        [/ +/g, " "],
        [/\*/g, "·"],
    ];
    for (const [pattern, replacement] of rules) {
        const next = text.replace(pattern, replacement).trim();
        if (next === text) continue;
        const node = tryParse(next);
        if (!node) continue;
        const names = [...new Set([...vars, ...variablesOf(original)])];
        if (names.length === 0) {
            const a = evaluate(node);
            const b = evaluate(original);
            if (a === b || Math.abs(a - b) <= 1e-12 * Math.max(1, Math.abs(b))) text = next;
        } else if (sameFunction(node, original, names).equal && sameFunction(original, node, names).equal) {
            text = next;
        }
    }
    return text;
}

/** The model answer of a task, as the widgets would hold it: "show solution", and the content tests. */
export function solutionOf(task: Task): Answer {
    switch (task.kind) {
        case "choice":
            return { kind: "choice", index: task.options.findIndex(option => option.correct) };
        case "number":
            return { kind: "number", values: task.fields.map(fieldSolution) };
        case "expr": {
            const pretty = prettyInput(task.answer, task.vars ?? ["x"]);
            // The shape rules look at how a term is written, so the tidied term must still keep them.
            const node = tryParse(pretty);
            const keeps = !task.shape || (node !== null && hasShape(node, task.shape));
            return { kind: "expr", value: keeps ? pretty : task.answer };
        }
        case "set":
            return {
                kind: "set",
                value: task.answer
                    .map(value => (typeof value === "number" ? formatNumber(value) : prettyInput(value)))
                    .join("; "),
                none: task.answer.length === 0,
            };
        case "points": {
            if (task.answer) return { kind: "points", points: task.answer };
            const f = parse(task.onGraph!);
            const [xmin, xmax] = task.view;
            const snap = task.snap ?? 1;
            const points: Pt[] = [];
            for (let x = Math.ceil(xmin / snap) * snap; x <= xmax && points.length < (task.count ?? 2); x += snap) {
                const y = evaluate(f, { x });
                const [, , ymin, ymax] = task.view;
                if (Number.isFinite(y) && y >= ymin && y <= ymax && Math.abs(y / snap - Math.round(y / snap)) < 1e-9) {
                    points.push([x, y]);
                }
            }
            return { kind: "points", points };
        }
        case "graph":
            return { kind: "graph", values: task.target };
    }
}

/** An answer the way the language writes its numbers, for showing it in the fields: 2,5 in German. */
export function localAnswer(answer: Answer, language: string): Answer {
    switch (answer.kind) {
        case "number":
            return { ...answer, values: answer.values.map(value => localNumbers(value, language)) };
        case "expr":
        case "set":
            return { ...answer, value: localNumbers(answer.value, language) };
        default:
            return answer;
    }
}
