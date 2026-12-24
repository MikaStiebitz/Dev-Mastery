import { latinDigits, localDecimal, usesDecimalComma } from "@mastery/i18n/numbers";
import { localize } from "@mastery/i18n/text";

import { percentage } from "~/content/l";

/**
 * The calculator's engine: a small, safe expression parser (never `eval`). Used by the calculator
 * panel and by every number field that allows a calculation ("5 / 0.02", "atan2(3; 4)").
 *
 * Grammar (lowest to highest precedence):
 *   sum     = product (("+" | "-") product)*
 *   product = unary (("*" | "/" | implicit) unary)*        "2pi", "3(4+1)" multiply implicitly;
 *                                                            two numbers side by side ("1 000") do not
 *   unary   = ("-" | "+") unary | power
 *   power   = atom ("^" unary)?                              right associative, -2^2 = -4
 *   atom    = number | constant | name "(" args ")" | "(" sum ")" | "√" atom
 *
 * Numbers take a dot or a comma as the decimal mark ("3,3" = 3.3). Arguments are separated by ";"
 * or by ", " (a comma followed by a space), so a German decimal comma never splits a call. Persian
 * and Hindi digits, "٫", "،" and "؛" work too.
 */

export type AngleMode = "deg" | "rad";

export type CalcError = "empty" | "syntax" | "unknown" | "domain" | "args" | "paren";

export type CalcResult = { ok: true; value: number } | { ok: false; error: CalcError; detail?: string };

interface Token {
    kind: "num" | "name" | "op" | "lp" | "rp" | "sep";
    text: string;
    value?: number;
}

/** How Spanish and Portuguese schools write sine and tangent. */
const SCHOOL_NAMES: Record<string, string> = { sen: "sin", tg: "tan" };

const OPS = new Set(["+", "-", "*", "/", "^", "√"]);

/**
 * Typed text in the characters the parser knows: 0-9 for the digits of every keyboard, "؛" and "،"
 * as ";" (they separate, the Persian decimal sign is "٫"), and none of the invisible marks that come
 * along with text copied from a page that runs right to left.
 */
export function plainInput(input: string): string {
    return latinDigits(input)
        .replace(/[\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, "")
        .replace(/[\u061b\u060c]/g, ";");
}

function normalize(input: string, mode: AngleMode): string {
    return (
        input
            .replace(/[×·]/g, "*")
            .replace(/÷/g, "/")
            .replace(/[−–]/g, "-")
            .replace(/²/g, "^2")
            .replace(/³/g, "^3")
            .replace(/π/g, "pi")
            // "SİN" and "sın" from a Turkish keyboard.
            .replace(/[İı]/g, "i")
            // "30°" is 30 degrees in either mode.
            .replace(/°/g, mode === "deg" ? "" : "*(pi/180)")
    );
}

function tokenize(source: string, mode: AngleMode): Token[] | null {
    const text = normalize(source, mode);
    const tokens: Token[] = [];
    let i = 0;
    while (i < text.length) {
        const ch = text[i]!;
        if (ch === " " || ch === "\t") {
            i += 1;
            continue;
        }
        if (/[0-9.]/.test(ch)) {
            let j = i;
            let seenMark = false;
            let seenExp = false;
            while (j < text.length) {
                const c = text[j]!;
                if (/[0-9]/.test(c)) {
                    j += 1;
                } else if ((c === "." || c === ",") && !seenMark && !seenExp && /[0-9]/.test(text[j + 1] ?? "")) {
                    seenMark = true;
                    j += 1;
                } else if (c === "." && !seenMark && !seenExp) {
                    seenMark = true;
                    j += 1;
                } else if ((c === "e" || c === "E") && !seenExp && /[0-9+-]/.test(text[j + 1] ?? "")) {
                    // 1e-3, but not "e" the constant after a number ("2e" stays 2·e).
                    const after = text.slice(j + 1).match(/^[+-]?[0-9]+/);
                    if (!after) break;
                    seenExp = true;
                    j += 1 + after[0].length;
                } else {
                    break;
                }
            }
            const raw = text.slice(i, j).replace(",", ".");
            const value = Number(raw);
            if (!Number.isFinite(value) || raw === ".") return null;
            tokens.push({ kind: "num", text: raw, value });
            i = j;
            continue;
        }
        if (/[a-zA-Z_]/.test(ch)) {
            let j = i;
            while (j < text.length && /[a-zA-Z_0-9]/.test(text[j]!)) j += 1;
            const name = text.slice(i, j).toLowerCase();
            tokens.push({ kind: "name", text: SCHOOL_NAMES[name] ?? name });
            i = j;
            continue;
        }
        if (ch === "(") tokens.push({ kind: "lp", text: ch });
        else if (ch === ")") tokens.push({ kind: "rp", text: ch });
        else if (ch === ";" || ch === ",") tokens.push({ kind: "sep", text: ch });
        else if (OPS.has(ch)) tokens.push({ kind: "op", text: ch });
        else return null;
        i += 1;
    }
    return tokens;
}

class Failure extends Error {
    constructor(
        readonly code: CalcError,
        readonly detail?: string,
    ) {
        super(code);
    }
}

const CONSTANTS: Record<string, number> = { pi: Math.PI, e: Math.E, tau: Math.PI * 2 };

export const FUNCTIONS = [
    "sin",
    "cos",
    "tan",
    "asin",
    "acos",
    "atan",
    "atan2",
    "sqrt",
    "abs",
    "ln",
    "log",
    "exp",
    "round",
    "min",
    "max",
    "hypot",
    "deg",
    "rad",
] as const;

function callFunction(name: string, args: number[], mode: AngleMode): number {
    const toRad = (x: number) => (mode === "deg" ? (x * Math.PI) / 180 : x);
    const fromRad = (x: number) => (mode === "deg" ? (x * 180) / Math.PI : x);
    const one = () => {
        if (args.length !== 1) throw new Failure("args", name);
        return args[0]!;
    };
    switch (name) {
        case "sin":
            return Math.sin(toRad(one()));
        case "cos":
            return Math.cos(toRad(one()));
        case "tan":
            return Math.tan(toRad(one()));
        case "asin": {
            const x = one();
            if (x < -1 || x > 1) throw new Failure("domain", name);
            return fromRad(Math.asin(x));
        }
        case "acos": {
            const x = one();
            if (x < -1 || x > 1) throw new Failure("domain", name);
            return fromRad(Math.acos(x));
        }
        case "atan":
            return fromRad(Math.atan(one()));
        case "atan2":
            if (args.length !== 2) throw new Failure("args", name);
            return fromRad(Math.atan2(args[0]!, args[1]!));
        case "sqrt": {
            const x = one();
            if (x < 0) throw new Failure("domain", name);
            return Math.sqrt(x);
        }
        case "abs":
            return Math.abs(one());
        case "ln": {
            const x = one();
            if (x <= 0) throw new Failure("domain", name);
            return Math.log(x);
        }
        case "log": {
            const x = one();
            if (x <= 0) throw new Failure("domain", name);
            return Math.log10(x);
        }
        case "exp":
            return Math.exp(one());
        case "round":
            if (args.length === 1) return Math.round(args[0]!);
            if (args.length === 2) {
                const f = 10 ** Math.round(args[1]!);
                return Math.round(args[0]! * f) / f;
            }
            throw new Failure("args", name);
        // At least two arguments: "hypot(3,4)" is hypot of the one number 3.4, which is never what was meant.
        case "min":
        case "max":
            if (args.length < 2) throw new Failure("args", name);
            return name === "min" ? Math.min(...args) : Math.max(...args);
        case "hypot":
            if (args.length < 2) throw new Failure("args", name);
            return Math.hypot(...args);
        // Unit helpers, independent of the mode: deg(x) turns radians into degrees, rad(x) the other way.
        case "deg":
            return (one() * 180) / Math.PI;
        case "rad":
            return (one() * Math.PI) / 180;
        default:
            throw new Failure("unknown", name);
    }
}

class Parser {
    private index = 0;
    constructor(
        private readonly tokens: Token[],
        private readonly mode: AngleMode,
        private readonly vars: Record<string, number>,
    ) {}

    private peek(): Token | undefined {
        return this.tokens[this.index];
    }

    private next(): Token | undefined {
        const token = this.tokens[this.index];
        this.index += 1;
        return token;
    }

    parse(): number {
        const value = this.sum();
        if (this.index < this.tokens.length) throw new Failure("syntax");
        return value;
    }

    private sum(): number {
        let value = this.product();
        for (;;) {
            const token = this.peek();
            if (token?.kind === "op" && (token.text === "+" || token.text === "-")) {
                this.next();
                const right = this.product();
                value = token.text === "+" ? value + right : value - right;
            } else return value;
        }
    }

    private startsAtom(token: Token | undefined): boolean {
        return (
            token !== undefined &&
            (token.kind === "num" ||
                token.kind === "name" ||
                token.kind === "lp" ||
                (token.kind === "op" && token.text === "√"))
        );
    }

    private product(): number {
        let value = this.unary();
        for (;;) {
            const token = this.peek();
            if (token?.kind === "op" && (token.text === "*" || token.text === "/")) {
                this.next();
                const right = this.unary();
                if (token.text === "/" && right === 0) throw new Failure("domain", "/");
                value = token.text === "*" ? value * right : value / right;
            } else if (this.startsAtom(token)) {
                // Implicit multiplication: 2pi, 3(1+2), 2sqrt(2). A bare number on the right is a
                // typo or a thousands gap ("1 000", "3 4"), and guessing a product would grade it wrong.
                if (token?.kind === "num") throw new Failure("syntax");
                value *= this.unary();
            } else return value;
        }
    }

    private unary(): number {
        const token = this.peek();
        if (token?.kind === "op" && (token.text === "-" || token.text === "+")) {
            this.next();
            const value = this.unary();
            return token.text === "-" ? -value : value;
        }
        return this.power();
    }

    private power(): number {
        const base = this.atom();
        const token = this.peek();
        if (token?.kind === "op" && token.text === "^") {
            this.next();
            const exponent = this.unary();
            const value = base ** exponent;
            if (!Number.isFinite(value)) throw new Failure("domain", "^");
            return value;
        }
        return base;
    }

    private atom(): number {
        const token = this.next();
        if (!token) throw new Failure("syntax");
        if (token.kind === "num") return token.value!;
        if (token.kind === "op" && token.text === "√") {
            const value = this.power();
            if (value < 0) throw new Failure("domain", "sqrt");
            return Math.sqrt(value);
        }
        if (token.kind === "lp") {
            const value = this.sum();
            if (this.next()?.kind !== "rp") throw new Failure("syntax");
            return value;
        }
        if (token.kind === "name") {
            if (this.peek()?.kind === "lp") {
                this.next();
                const args: number[] = [];
                if (this.peek()?.kind !== "rp") {
                    args.push(this.sum());
                    while (this.peek()?.kind === "sep") {
                        this.next();
                        args.push(this.sum());
                    }
                }
                if (this.next()?.kind !== "rp") throw new Failure("syntax");
                return callFunction(token.text, args, this.mode);
            }
            if (token.text in this.vars) return this.vars[token.text]!;
            if (token.text in CONSTANTS) return CONSTANTS[token.text]!;
            // "sin 30" as on paper: the name is known, only the brackets are missing.
            if ((FUNCTIONS as readonly string[]).includes(token.text)) throw new Failure("paren", token.text);
            throw new Failure("unknown", token.text);
        }
        throw new Failure("syntax");
    }
}

/**
 * Evaluates `input`. `mode` decides whether sin/cos/tan take degrees and the inverse functions
 * return degrees. `vars` adds names such as `ans`.
 */
export function evaluate(input: string, mode: AngleMode = "deg", vars: Record<string, number> = {}): CalcResult {
    const source = plainInput(input);
    if (!source.trim()) return { ok: false, error: "empty" };
    // A comma right after a digit and followed by a space separates arguments: "atan2(3, 4)".
    const tokens = tokenize(source.replace(/(\d),\s+/g, "$1; "), mode);
    if (!tokens) return { ok: false, error: "syntax" };
    try {
        const value = new Parser(tokens, mode, vars).parse();
        if (!Number.isFinite(value)) return { ok: false, error: "domain" };
        return { ok: true, value };
    } catch (error) {
        if (error instanceof Failure) return { ok: false, error: error.code, detail: error.detail };
        return { ok: false, error: "syntax" };
    }
}

/** A number for display: up to `digits` significant digits, no trailing zeros, the decimal sign of the language. */
export function formatNumber(value: number, language: string, digits = 6): string {
    if (!Number.isFinite(value)) return "–";
    if (Object.is(value, -0) || Math.abs(value) < 1e-12) value = 0;
    const abs = Math.abs(value);
    let text: string;
    if (abs !== 0 && (abs >= 1e9 || abs < 1e-4)) {
        text = value.toExponential(Math.max(0, digits - 1)).replace(/\.?0+e/, "e");
    } else {
        text = String(Number(value.toPrecision(digits)));
    }
    return localDecimal(text, language);
}

/** A percentage for display, with the sign where the language puts it: "40 %", "40%", "%40". */
export function formatPercent(value: number, language: string, digits = 6): string {
    return localize(percentage(`${formatNumber(value, language, digits)} %`), language);
}

/** Two numbers side by side, a point or two angles: "2.75, 1.88", and "2,75; 1,88" where the comma is the decimal sign. */
export function formatPair(a: number, b: number, language: string, digits = 6, unit = ""): string {
    const between = usesDecimalComma(language) ? "; " : ", ";
    return [a, b].map(value => formatNumber(value, language, digits) + unit).join(between);
}
