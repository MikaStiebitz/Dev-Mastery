import { latinDigits, usesDecimalComma } from "@mastery/i18n/numbers";

/**
 * The expression engine behind every answer field, the calculator and the plotter: a small parser
 * for what people type ("2x^2 - 3x + 1", "√2/2", "sin(30)", "3,5"), an evaluator and a LaTeX printer
 * for the live preview. No `eval`, no dependencies: the grammar is written out below, so every rule
 * (implicit multiplication, -x^2 = -(x^2), the decimal comma) is visible and unit-tested.
 *
 *   sum     := term (("+" | "-") term)*
 *   term    := unary (("*" | "/") unary | <implicit> power)*
 *   unary   := ("-" | "+") unary | power
 *   power   := postfix ("^" unary)?            right-associative: 2^3^2 = 2^9
 *   postfix := primary "!"*
 *   primary := number | name | function | "(" sum ")" | "|" sum "|"
 *
 * Function arguments are separated by ";" (a comma is the decimal separator, as in German),
 * e.g. log(2;8) or nCr(5;2). A comma between arguments is accepted too when it is followed by a
 * space ("nCr(5, 2)").
 */

export type BinaryOp = "+" | "-" | "*" | "/" | "^";

export type Node =
    | { t: "num"; v: number; raw: string }
    | { t: "var"; name: string }
    | { t: "const"; name: "pi" | "e" }
    | { t: "neg"; a: Node }
    | { t: "bin"; op: BinaryOp; a: Node; b: Node; implicit?: boolean }
    | { t: "call"; fn: string; args: Node[] }
    | { t: "fact"; a: Node };

export class ParseError extends Error {
    constructor(
        message: string,
        /** A machine key for the translated message. */
        public readonly code: "empty" | "unexpected" | "unclosed" | "unknown-name" | "arity",
        public readonly detail = "",
    ) {
        super(message);
    }
}

/**
 * Functions by name, with how many arguments they take. Aliases map to one canonical name: "wurzel" as
 * a German class says it, "sen" and "tg" as Spanish, Brazilian and Turkish schoolbooks print sin and tan.
 */
const FUNCTIONS: Record<string, { name: string; arity: number }> = {
    sin: { name: "sin", arity: 1 },
    cos: { name: "cos", arity: 1 },
    tan: { name: "tan", arity: 1 },
    cot: { name: "cot", arity: 1 },
    sen: { name: "sin", arity: 1 },
    tg: { name: "tan", arity: 1 },
    ctg: { name: "cot", arity: 1 },
    cotg: { name: "cot", arity: 1 },
    arcsen: { name: "asin", arity: 1 },
    arctg: { name: "atan", arity: 1 },
    asin: { name: "asin", arity: 1 },
    acos: { name: "acos", arity: 1 },
    atan: { name: "atan", arity: 1 },
    arcsin: { name: "asin", arity: 1 },
    arccos: { name: "acos", arity: 1 },
    arctan: { name: "atan", arity: 1 },
    sinh: { name: "sinh", arity: 1 },
    cosh: { name: "cosh", arity: 1 },
    tanh: { name: "tanh", arity: 1 },
    sqrt: { name: "sqrt", arity: 1 },
    wurzel: { name: "sqrt", arity: 1 },
    raiz: { name: "sqrt", arity: 1 },
    karekok: { name: "sqrt", arity: 1 },
    cbrt: { name: "cbrt", arity: 1 },
    root: { name: "root", arity: 2 },
    ln: { name: "ln", arity: 1 },
    lg: { name: "lg", arity: 1 },
    ld: { name: "log2", arity: 1 },
    log2: { name: "log2", arity: 1 },
    log10: { name: "lg", arity: 1 },
    log: { name: "log", arity: -1 },
    exp: { name: "exp", arity: 1 },
    abs: { name: "abs", arity: 1 },
    betrag: { name: "abs", arity: 1 },
    floor: { name: "floor", arity: 1 },
    ceil: { name: "ceil", arity: 1 },
    round: { name: "round", arity: 1 },
    sign: { name: "sign", arity: 1 },
    sgn: { name: "sign", arity: 1 },
    ncr: { name: "nCr", arity: 2 },
    binom: { name: "nCr", arity: 2 },
    npr: { name: "nPr", arity: 2 },
    min: { name: "min", arity: 2 },
    max: { name: "max", arity: 2 },
};

const CONSTANTS: Record<string, "pi" | "e"> = { pi: "pi", e: "e" };

/** sin^-1 means arcsin. */
const INVERSES: Record<string, string> = { sin: "asin", cos: "acos", tan: "atan" };

const ROOTS = new Set(["sqrt", "cbrt"]);

/** Every name the tokenizer can split a word into, longest first so "sinh" wins over "sin". */
const NAMES = [...Object.keys(FUNCTIONS), ...Object.keys(CONSTANTS)].sort((a, b) => b.length - a.length);

type Token =
    | { k: "num"; v: number; raw: string }
    | { k: "name"; v: string }
    | { k: "fn"; v: string }
    | { k: "op"; v: "+" | "-" | "*" | "/" | "^" | "!" }
    | { k: "("; v: "(" }
    | { k: ")"; v: ")" }
    | { k: "|"; v: "|" }
    | { k: ";"; v: ";" };

const SUPERSCRIPTS: Record<string, string> = {
    "⁺": "+",
    "⁻": "-",
    "⁰": "0",
    "¹": "1",
    "²": "2",
    "³": "3",
    "⁴": "4",
    "⁵": "5",
    "⁶": "6",
    "⁷": "7",
    "⁸": "8",
    "⁹": "9",
};

/** "½", "¾": fractions as one character, as some keyboards offer them. */
export const VULGAR_FRACTIONS: Readonly<Record<string, string>> = {
    "½": "1/2",
    "⅓": "1/3",
    "⅔": "2/3",
    "¼": "1/4",
    "¾": "3/4",
    "⅕": "1/5",
    "⅖": "2/5",
    "⅗": "3/5",
    "⅘": "4/5",
    "⅙": "1/6",
    "⅚": "5/6",
    "⅛": "1/8",
    "⅜": "3/8",
    "⅝": "5/8",
    "⅞": "7/8",
};

const VULGAR = new RegExp(`(\\d*)([${Object.keys(VULGAR_FRACTIONS).join("")}])`, "g");

/**
 * What a Persian, Arabic or Hindi keyboard types, in the signs the rules below know: digits, the decimal
 * sign, comma, semicolon and percent sign, the two letters Arabic keyboards write differently, and no
 * invisible direction marks. Everything a learner types passes through here before it is read.
 */
export function latinInput(input: string): string {
    return latinDigits(input)
        .replace(/[\u061c\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, "")
        .replace(/؛/g, ";")
        .replace(/،/g, ",")
        .replace(/٪/g, "%")
        .replace(/ي/g, "ی")
        .replace(/ك/g, "ک");
}

/** What a learner may type that the parser does not read directly. */
export function normalizeInput(input: string): string {
    return (
        latinInput(input)
            // The two root words with a letter the tokenizer does not take: "raíz(2)", "karekök(2)".
            .replace(/raíz/gi, "raiz")
            .replace(/karekök/gi, "karekok")
            .replace(VULGAR, (_, whole: string, char: string) =>
                whole ? `(${whole}+${VULGAR_FRACTIONS[char]})` : `(${VULGAR_FRACTIONS[char]})`,
            )
            // "log_2(8)" and "log_{10}(x)", written as in the lesson, are log(2; 8) and log(10; x).
            .replace(/\blog_\{?(\d+(?:[.,]\d+)?)\}?\s*\(/gi, "log($1;")
            .replace(/[−–—]/g, "-")
            .replace(/[·×⋅∙]/g, "*")
            .replace(/[÷:]/g, "/")
            .replace(/[⁺⁻⁰¹²³⁴-⁹]+/g, superscript => `^(${[...superscript].map(char => SUPERSCRIPTS[char]).join("")})`)
            .replace(/π/g, "pi")
            .replace(/√/g, "sqrt")
            .replace(/∛/g, "cbrt")
            .replace(/\*\*/g, "^")
            .replace(/[[{]/g, "(")
            .replace(/[\]}]/g, ")")
    );
}

function tokenize(source: string): Token[] {
    const text = normalizeInput(source);
    const tokens: Token[] = [];
    let index = 0;
    while (index < text.length) {
        const char = text[index]!;
        if (/\s/.test(char)) {
            index += 1;
            continue;
        }
        if (/[0-9.,]/.test(char)) {
            // Digits with one decimal separator: "3.5" or "3,5". A comma not followed by a digit
            // separates arguments ("nCr(5, 2)").
            let raw = "";
            let separator = false;
            while (index < text.length) {
                const c = text[index]!;
                if (/[0-9]/.test(c)) {
                    raw += c;
                    index += 1;
                } else if ((c === "." || c === ",") && !separator && /[0-9]/.test(text[index + 1] ?? "")) {
                    if (c === "," && raw === "") break;
                    raw += ".";
                    separator = true;
                    index += 1;
                } else break;
            }
            if (raw === "") {
                if (char === ",") {
                    tokens.push({ k: ";", v: ";" });
                    index += 1;
                    continue;
                }
                throw new ParseError(`Unexpected "${char}"`, "unexpected", char);
            }
            // Scientific notation from the calculator's own output: 1.5e-7.
            const sci = /^[eE]([+-]?\d+)/.exec(text.slice(index));
            if (sci && !/[a-zA-Z]/.test(text[index + sci[0].length] ?? "")) {
                raw += `e${sci[1]}`;
                index += sci[0].length;
            }
            tokens.push({ k: "num", v: Number(raw), raw });
            continue;
        }
        if (/[a-zA-Z]/.test(char)) {
            let word = "";
            while (index < text.length && /[a-zA-Z]/.test(text[index]!)) {
                word += text[index]!;
                index += 1;
            }
            // "x2" is x·2; only the bases of log2 and log10 belong to the name ("log100" is lg(100)).
            if (/log$/i.test(word)) {
                const base = /^(10|2)(?![0-9.,])/.exec(text.slice(index));
                if (base) {
                    word += base[1]!;
                    index += base[1]!.length;
                }
            }
            splitWord(word, tokens);
            continue;
        }
        if ("+-*/^!".includes(char)) {
            tokens.push({ k: "op", v: char as "+" });
            index += 1;
            continue;
        }
        if (char === "(" || char === ")" || char === "|") {
            tokens.push({ k: char, v: char } as Token);
            index += 1;
            continue;
        }
        if (char === ";") {
            tokens.push({ k: ";", v: ";" });
            index += 1;
            continue;
        }
        throw new ParseError(`Unexpected "${char}"`, "unexpected", char);
    }
    return tokens;
}

/** "xsin" → x, sin; "pix" → pi, x; "ab" → a, b. Function and constant names win, longest first. */
function splitWord(word: string, tokens: Token[]) {
    let rest = word;
    while (rest.length > 0) {
        const lower = rest.toLowerCase();
        const name = NAMES.find(candidate => lower.startsWith(candidate));
        if (name) {
            if (FUNCTIONS[name]) tokens.push({ k: "fn", v: name });
            else tokens.push({ k: "name", v: name });
            rest = rest.slice(name.length);
            continue;
        }
        tokens.push({ k: "name", v: rest[0]! });
        rest = rest.slice(1);
    }
}

class Parser {
    private position = 0;
    constructor(private readonly tokens: Token[]) {}

    private peek(): Token | undefined {
        return this.tokens[this.position];
    }

    private take(): Token | undefined {
        return this.tokens[this.position++];
    }

    parse(): Node {
        if (this.tokens.length === 0) throw new ParseError("Nothing to read", "empty");
        const node = this.sum();
        const extra = this.peek();
        if (extra) {
            if (extra.k === ")") throw new ParseError('Unexpected ")"', "unexpected", ")");
            throw new ParseError(`Unexpected "${extra.v}"`, "unexpected", String(extra.v));
        }
        return node;
    }

    private sum(): Node {
        let node = this.term();
        for (;;) {
            const token = this.peek();
            if (token?.k === "op" && (token.v === "+" || token.v === "-")) {
                this.take();
                node = { t: "bin", op: token.v, a: node, b: this.term() };
            } else return node;
        }
    }

    private startsPrimary(token: Token | undefined, inAbs: boolean): boolean {
        if (!token) return false;
        if (token.k === "|") return !inAbs;
        return token.k === "num" || token.k === "name" || token.k === "fn" || token.k === "(";
    }

    private absDepth = 0;

    private term(): Node {
        let node = this.unary();
        for (;;) {
            const token = this.peek();
            if (token?.k === "op" && (token.v === "*" || token.v === "/")) {
                this.take();
                node = { t: "bin", op: token.v, a: node, b: this.unary() };
            } else if (this.startsPrimary(token, this.absDepth > 0)) {
                // "2 3" or "1.5.2" is a slip, not a product: two numbers never multiply silently.
                if (token?.k === "num" && this.tokens[this.position - 1]?.k === "num") {
                    throw new ParseError(`Unexpected "${token.raw}"`, "unexpected", token.raw);
                }
                node = { t: "bin", op: "*", a: node, b: this.power(), implicit: true };
            } else return node;
        }
    }

    private unary(): Node {
        const token = this.peek();
        if (token?.k === "op" && token.v === "-") {
            this.take();
            return { t: "neg", a: this.unary() };
        }
        if (token?.k === "op" && token.v === "+") {
            this.take();
            return this.unary();
        }
        return this.power();
    }

    private power(): Node {
        const base = this.postfix();
        const token = this.peek();
        if (token?.k === "op" && token.v === "^") {
            this.take();
            return { t: "bin", op: "^", a: base, b: this.unary() };
        }
        return base;
    }

    private postfix(): Node {
        let node = this.primary();
        while (this.peek()?.k === "op" && this.peek()?.v === "!") {
            this.take();
            node = { t: "fact", a: node };
        }
        return node;
    }

    private primary(): Node {
        const token = this.take();
        if (!token) throw new ParseError("The input ends too early", "unclosed");
        switch (token.k) {
            case "num":
                return { t: "num", v: token.v, raw: token.raw };
            case "name":
                if (CONSTANTS[token.v]) return { t: "const", name: CONSTANTS[token.v]! };
                return { t: "var", name: token.v };
            case "(": {
                const inner = this.sum();
                if (this.take()?.k !== ")") throw new ParseError('Missing ")"', "unclosed");
                return inner;
            }
            case "|": {
                this.absDepth += 1;
                const inner = this.sum();
                this.absDepth -= 1;
                if (this.take()?.k !== "|") throw new ParseError('Missing "|"', "unclosed");
                return { t: "call", fn: "abs", args: [inner] };
            }
            case "fn":
                return this.call(token.v);
            default:
                throw new ParseError(`Unexpected "${token.v}"`, "unexpected", String(token.v));
        }
    }

    private call(word: string): Node {
        const spec = FUNCTIONS[word]!;
        // "sin^2(x)" is (sin x)^2, and "sin^-1(x)" the inverse function, as in print.
        const caret = this.peek();
        if (caret?.k === "op" && caret.v === "^" && spec.arity === 1) {
            this.take();
            const negative = this.peek()?.k === "op" && this.peek()?.v === "-";
            if (negative) this.take();
            const exponent = this.postfix();
            const inverse = INVERSES[spec.name];
            if (negative && inverse && exponent.t === "num" && exponent.v === 1) return this.call(inverse);
            const inner = this.call(word);
            return { t: "bin", op: "^", a: inner, b: negative ? { t: "neg", a: exponent } : exponent };
        }
        // "sin x", "√2": a function without brackets takes the next factor (with its power).
        if (this.peek()?.k !== "(") {
            let arg = this.power();
            // "sin 2x" is sin(2x), as on paper; a root only takes what stands right behind it (√2 x).
            if (arg.t === "num" && !ROOTS.has(spec.name)) {
                while (this.peek()?.k === "name") arg = { t: "bin", op: "*", a: arg, b: this.power(), implicit: true };
            }
            return this.checkArity(spec, [arg], word);
        }
        this.take();
        const args: Node[] = [this.sum()];
        while (this.peek()?.k === ";") {
            this.take();
            args.push(this.sum());
        }
        if (this.take()?.k !== ")") throw new ParseError('Missing ")"', "unclosed");
        return this.checkArity(spec, args, word);
    }

    private checkArity(spec: { name: string; arity: number }, args: Node[], word: string): Node {
        if (spec.name === "log") {
            if (args.length === 1) return { t: "call", fn: "lg", args };
            if (args.length === 2) return { t: "call", fn: "logb", args };
            throw new ParseError(`log takes one or two arguments`, "arity", word);
        }
        if (args.length !== spec.arity) throw new ParseError(`${word} takes ${spec.arity} argument(s)`, "arity", word);
        return { t: "call", fn: spec.name, args };
    }
}

/** Parses an expression or throws a ParseError. */
export function parse(input: string): Node {
    return new Parser(tokenize(input)).parse();
}

/** Parses, or returns null for anything unreadable. */
export function tryParse(input: string): Node | null {
    try {
        return parse(input);
    } catch {
        return null;
    }
}

export type AngleMode = "rad" | "deg";

export interface EvalOptions {
    angle?: AngleMode;
}

function factorial(n: number): number {
    if (!Number.isInteger(n) || n < 0) return Number.NaN;
    if (n > 170) return Number.POSITIVE_INFINITY;
    let result = 1;
    for (let k = 2; k <= n; k += 1) result *= k;
    return result;
}

export function choose(n: number, k: number): number {
    if (!Number.isInteger(n) || !Number.isInteger(k) || k < 0 || n < 0) return Number.NaN;
    if (k > n) return 0;
    let result = 1;
    for (let i = 1; i <= Math.min(k, n - k); i += 1) result = (result * (n - i + 1)) / i;
    return Math.round(result);
}

/** sin(180°) is 0, not 1.2e-16: values this close to a whole number or a simple fraction are that. */
function clean(value: number): number {
    const rounded = Math.round(value * 1e12) / 1e12;
    return Math.abs(rounded - value) < 1e-13 ? rounded : value;
}

/**
 * The value of an expression, with `vars` for its variables. An unknown variable is NaN, not an
 * error, so a sample point can simply fail.
 */
export function evaluate(node: Node, vars: Readonly<Record<string, number>> = {}, options: EvalOptions = {}): number {
    const toRad = options.angle === "deg" ? Math.PI / 180 : 1;
    const fromRad = options.angle === "deg" ? 180 / Math.PI : 1;
    const run = (n: Node): number => {
        switch (n.t) {
            case "num":
                return n.v;
            case "const":
                // A slider named like a constant ("e" in a(x - d)^2 + e) means the slider, not Euler's number.
                if (n.name in vars) return vars[n.name]!;
                return n.name === "pi" ? Math.PI : Math.E;
            case "var":
                return n.name in vars ? vars[n.name]! : Number.NaN;
            case "neg":
                return -run(n.a);
            case "fact":
                return factorial(run(n.a));
            case "bin": {
                const a = run(n.a);
                const b = run(n.b);
                switch (n.op) {
                    case "+":
                        return a + b;
                    case "-":
                        return a - b;
                    case "*":
                        return a * b;
                    case "/":
                        return b === 0 ? Number.NaN : a / b;
                    case "^":
                        // A negative base with an odd root as exponent: (-8)^(1/3) = -2, as on paper.
                        if (a < 0 && !Number.isInteger(b)) {
                            for (const q of [3, 5, 7]) {
                                const p = Math.round(b * q);
                                if (Math.abs(p / q - b) < 1e-12 && p % 2 !== 0) return -Math.pow(-a, b);
                                if (Math.abs(p / q - b) < 1e-12) return Math.pow(-a, b);
                            }
                        }
                        return Math.pow(a, b);
                }
                return Number.NaN;
            }
            case "call": {
                const args = n.args.map(run);
                const x = args[0]!;
                switch (n.fn) {
                    case "sin":
                        return clean(Math.sin(x * toRad));
                    case "cos":
                        return clean(Math.cos(x * toRad));
                    case "tan": {
                        const c = clean(Math.cos(x * toRad));
                        return c === 0 ? Number.NaN : clean(Math.sin(x * toRad) / c);
                    }
                    case "cot": {
                        const s = clean(Math.sin(x * toRad));
                        return s === 0 ? Number.NaN : clean(Math.cos(x * toRad) / s);
                    }
                    case "asin":
                        return clean(Math.asin(x) * fromRad);
                    case "acos":
                        return clean(Math.acos(x) * fromRad);
                    case "atan":
                        return clean(Math.atan(x) * fromRad);
                    case "sinh":
                        return Math.sinh(x);
                    case "cosh":
                        return Math.cosh(x);
                    case "tanh":
                        return Math.tanh(x);
                    case "sqrt":
                        return x < 0 ? Number.NaN : Math.sqrt(x);
                    case "cbrt":
                        return Math.cbrt(x);
                    case "root": {
                        const [k, y] = args as [number, number];
                        if (k === 0) return Number.NaN;
                        if (y < 0) return Number.isInteger(k) && k % 2 === 1 ? -Math.pow(-y, 1 / k) : Number.NaN;
                        return clean(Math.pow(y, 1 / k));
                    }
                    case "ln":
                        return x <= 0 ? Number.NaN : Math.log(x);
                    case "lg":
                        return x <= 0 ? Number.NaN : clean(Math.log10(x));
                    case "log2":
                        return x <= 0 ? Number.NaN : clean(Math.log2(x));
                    case "logb": {
                        const [base, y] = args as [number, number];
                        if (base <= 0 || base === 1 || y <= 0) return Number.NaN;
                        return clean(Math.log(y) / Math.log(base));
                    }
                    case "exp":
                        return Math.exp(x);
                    case "abs":
                        return Math.abs(x);
                    case "floor":
                        return Math.floor(x);
                    case "ceil":
                        return Math.ceil(x);
                    case "round":
                        return Math.round(x);
                    case "sign":
                        return Math.sign(x);
                    case "nCr":
                        return choose(args[0]!, args[1]!);
                    case "nPr": {
                        const [m, k] = args as [number, number];
                        return factorial(m) / factorial(m - k);
                    }
                    case "min":
                        return Math.min(args[0]!, args[1]!);
                    case "max":
                        return Math.max(args[0]!, args[1]!);
                }
                return Number.NaN;
            }
        }
    };
    return run(node);
}

/** Evaluates a string; NaN when it cannot be read. */
export function evaluateString(
    input: string,
    vars: Readonly<Record<string, number>> = {},
    options: EvalOptions = {},
): number {
    const node = tryParse(input);
    return node ? evaluate(node, vars, options) : Number.NaN;
}

/** The variable names an expression uses. */
export function variablesOf(node: Node): Set<string> {
    const names = new Set<string>();
    const walk = (n: Node) => {
        if (n.t === "var") names.add(n.name);
        else if (n.t === "neg" || n.t === "fact") walk(n.a);
        else if (n.t === "bin") {
            walk(n.a);
            walk(n.b);
        } else if (n.t === "call") n.args.forEach(walk);
    };
    walk(node);
    return names;
}

/** The function names an expression calls. */
export function functionsOf(node: Node): Set<string> {
    const names = new Set<string>();
    const walk = (n: Node) => {
        if (n.t === "call") {
            names.add(n.fn);
            n.args.forEach(walk);
        } else if (n.t === "neg" || n.t === "fact") walk(n.a);
        else if (n.t === "bin") {
            walk(n.a);
            walk(n.b);
        }
    };
    walk(node);
    return names;
}

// ── LaTeX ────────────────────────────────────────────────────────────────────

const PRECEDENCE = { sum: 1, product: 2, unary: 3, power: 4, postfix: 5, atom: 6 } as const;

function precedenceOf(node: Node): number {
    switch (node.t) {
        case "bin":
            return node.op === "+" || node.op === "-"
                ? PRECEDENCE.sum
                : node.op === "^"
                  ? PRECEDENCE.power
                  : PRECEDENCE.product;
        case "neg":
            return PRECEDENCE.unary;
        case "fact":
            return PRECEDENCE.postfix;
        case "num":
            return node.v < 0 ? PRECEDENCE.unary : PRECEDENCE.atom;
        default:
            return PRECEDENCE.atom;
    }
}

const FN_LATEX: Record<string, string> = {
    sin: "\\sin",
    cos: "\\cos",
    tan: "\\tan",
    cot: "\\cot",
    asin: "\\arcsin",
    acos: "\\arccos",
    atan: "\\arctan",
    sinh: "\\sinh",
    cosh: "\\cosh",
    tanh: "\\tanh",
    ln: "\\ln",
    lg: "\\lg",
    log2: "\\log_2",
    exp: "\\exp",
    sign: "\\operatorname{sgn}",
    floor: "\\operatorname{floor}",
    ceil: "\\operatorname{ceil}",
    round: "\\operatorname{round}",
    min: "\\min",
    max: "\\max",
};

/** A number as typed, with a decimal comma for the languages that write one. */
export function numberLatex(raw: string, language = "en"): string {
    const text = raw.includes("e") ? sciLatex(raw) : raw;
    return usesDecimalComma(language) ? text.replace(".", "{,}") : text;
}

/** Every number in a plain text, with a decimal comma for the languages that write one: "0,5x + 1,25". */
export function localNumbers(text: string, language: string): string {
    return usesDecimalComma(language) ? text.replace(/(\d)\.(\d)/g, "$1,$2") : text;
}

function sciLatex(raw: string): string {
    const [mantissa, exponent] = raw.split("e");
    return `${mantissa}\\cdot 10^{${Number(exponent)}}`;
}

/** LaTeX for the live preview of what was typed. */
export function toLatex(node: Node, language = "en"): string {
    const wrap = (child: Node, min: number) => {
        const inner = toLatex(child, language);
        return precedenceOf(child) < min ? `\\left(${inner}\\right)` : inner;
    };
    switch (node.t) {
        case "num":
            return numberLatex(node.raw, language);
        case "const":
            return node.name === "pi" ? "\\pi" : "e";
        case "var":
            return node.name;
        case "neg":
            return `-${wrap(node.a, PRECEDENCE.power)}`;
        case "fact":
            return `${wrap(node.a, PRECEDENCE.atom)}!`;
        case "bin": {
            switch (node.op) {
                case "+":
                    return `${toLatex(node.a, language)} + ${wrap(node.b, PRECEDENCE.sum)}`;
                case "-":
                    return `${toLatex(node.a, language)} - ${wrap(node.b, PRECEDENCE.product)}`;
                case "/":
                    return `\\frac{${toLatex(node.a, language)}}{${toLatex(node.b, language)}}`;
                case "^": {
                    // A function call as base reads as sin^2? Keep it explicit: (sin x)^2.
                    const base =
                        node.a.t === "call" && node.a.fn !== "sqrt" && node.a.fn !== "abs" && node.a.fn !== "root"
                            ? `\\left(${toLatex(node.a, language)}\\right)`
                            : wrap(node.a, PRECEDENCE.postfix);
                    return `${base}^{${toLatex(node.b, language)}}`;
                }
                case "*": {
                    const left = wrap(node.a, PRECEDENCE.product);
                    const right = wrap(node.b, PRECEDENCE.unary + 1);
                    const rightStartsWithDigit = /^[\d-]/.test(right);
                    if (node.implicit && !rightStartsWithDigit)
                        return `${left}${/[a-zA-Z]$/.test(left) && /^[a-zA-Z]/.test(right) ? " " : ""}${right}`;
                    return `${left} \\cdot ${right}`;
                }
            }
            return "";
        }
        case "call": {
            const args = node.args.map(arg => toLatex(arg, language));
            switch (node.fn) {
                case "sqrt":
                    return `\\sqrt{${args[0]}}`;
                case "cbrt":
                    return `\\sqrt[3]{${args[0]}}`;
                case "root":
                    return `\\sqrt[${args[0]}]{${args[1]}}`;
                case "abs":
                    return `\\left|${args[0]}\\right|`;
                case "logb":
                    return `\\log_{${args[0]}}\\left(${args[1]}\\right)`;
                case "nCr":
                    return `\\binom{${args[0]}}{${args[1]}}`;
                case "nPr":
                    return `P\\left(${args[0]};${args[1]}\\right)`;
                default:
                    return `${FN_LATEX[node.fn] ?? `\\operatorname{${node.fn}}`}\\left(${args.join("; ")}\\right)`;
            }
        }
    }
}

/** LaTeX for a string, or null when it cannot be read. */
export function latexOf(input: string, language = "en"): string | null {
    const node = tryParse(input);
    return node ? toLatex(node, language) : null;
}
