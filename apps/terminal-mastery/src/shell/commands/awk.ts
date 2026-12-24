/**
 * A small awk: patterns (`BEGIN`, `END`, `/re/`, expressions), `print`, `printf`, fields, variables,
 * arrays with `for (k in a)`, `if`/`while`/`for`, range patterns, `print > "file"` and the usual
 * string functions. No `getline`, no user functions, no pipes inside the program: the part of awk
 * that one-liners use.
 */

import { L, textIn, type Localized } from "@mastery/i18n/text";

import { formatPrintf } from "../format";
import type { NativeCommand } from "../types";
import { FsError } from "../vfs";
import { say } from "../words";
import { lines, optionError, parseOpts, toRegExp } from "./util";

type Expr =
    | { t: "num"; v: number }
    | { t: "str"; v: string }
    | { t: "re"; v: RegExp }
    | { t: "var"; name: string }
    | { t: "idx"; name: string; sub: Expr }
    | { t: "field"; e: Expr }
    | { t: "assign"; op: string; target: Expr; value: Expr }
    | { t: "bin"; op: string; l: Expr; r: Expr }
    | { t: "un"; op: string; e: Expr }
    | { t: "incr"; op: "++" | "--"; prefix: boolean; target: Expr }
    | { t: "cond"; c: Expr; a: Expr; b: Expr }
    | { t: "call"; name: string; args: Expr[] }
    | { t: "in"; key: Expr; arr: string }
    | { t: "match"; neg: boolean; l: Expr; r: Expr }
    | { t: "concat"; l: Expr; r: Expr };

type Stmt =
    | { t: "print"; args: Expr[]; dest?: Dest }
    | { t: "printf"; args: Expr[]; dest?: Dest }
    | { t: "if"; c: Expr; a: Stmt; b?: Stmt }
    | { t: "while"; c: Expr; body: Stmt }
    | { t: "for"; init?: Stmt; c?: Expr; step?: Stmt; body: Stmt }
    | { t: "forin"; name: string; arr: string; body: Stmt }
    | { t: "block"; body: Stmt[] }
    | { t: "expr"; e: Expr }
    | { t: "next" }
    | { t: "exit"; code?: Expr }
    | { t: "delete"; arr: string; sub?: Expr }
    | { t: "break" }
    | { t: "continue" };

/** `print ... > "file"` or `>> "file"`. */
interface Dest {
    append: boolean;
    target: Expr;
}

interface Rule {
    kind: "begin" | "end" | "main";
    pattern?: Expr;
    /** The end of a range pattern: `NR==2,NR==4` or `/start/,/stop/`. */
    until?: Expr;
    body?: Stmt;
}

class AwkError extends Error {
    constructor(readonly text: string | Localized) {
        super(textIn(text, "en"));
    }
}

const KEYWORDS = new Set(["print", "printf", "if", "while", "for", "else", "do", "in", "return", "exit", "delete", "getline"]);

type Tok = { k: "num" | "str" | "re" | "id" | "fn" | "op" | "nl" | "eof"; v: string };

function tokenize(src: string): Tok[] {
    const out: Tok[] = [];
    let i = 0;
    const operandEnd = () => {
        const last = out[out.length - 1];
        return !!last && (["num", "str", "id", "re"].includes(last.k) || (last.k === "op" && [")", "]", "$"].includes(last.v)));
    };
    while (i < src.length) {
        const c = src[i]!;
        if (c === " " || c === "\t" || c === "\r") i += 1;
        else if (c === "\n") {
            out.push({ k: "nl", v: "\n" });
            i += 1;
        } else if (c === "#") {
            while (i < src.length && src[i] !== "\n") i += 1;
        } else if (c === "\\" && src[i + 1] === "\n") i += 2;
        else if (/[0-9.]/.test(c) && !(c === "." && !/[0-9]/.test(src[i + 1] ?? ""))) {
            const match = /^(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?/.exec(src.slice(i))!;
            out.push({ k: "num", v: match[0] });
            i += match[0].length;
        } else if (c === '"') {
            let text = "";
            i += 1;
            while (i < src.length && src[i] !== '"') {
                if (src[i] === "\\") {
                    const next = src[i + 1];
                    i += 2;
                    text += next === "n" ? "\n" : next === "t" ? "\t" : next === "\\" ? "\\" : next === '"' ? '"' : next === "/" ? "/" : `\\${next}`;
                } else text += src[i++];
            }
            if (src[i] !== '"') throw new AwkError("non-terminated string");
            i += 1;
            out.push({ k: "str", v: text });
        } else if (c === "/" && !operandEnd()) {
            let pattern = "";
            i += 1;
            while (i < src.length && src[i] !== "/") {
                if (src[i] === "\\" && src[i + 1] === "/") {
                    pattern += "/";
                    i += 2;
                } else if (src[i] === "\\") {
                    pattern += src.slice(i, i + 2);
                    i += 2;
                } else pattern += src[i++];
            }
            i += 1;
            out.push({ k: "re", v: pattern });
        } else if (/[A-Za-z_]/.test(c)) {
            const match = /^[A-Za-z_][A-Za-z0-9_]*/.exec(src.slice(i))![0];
            i += match.length;
            // `if(`, `while(` and friends are keywords even without a space before the bracket.
            out.push({ k: src[i] === "(" && !KEYWORDS.has(match) ? "fn" : "id", v: match });
        } else {
            const ops = ["&&", "||", "==", "!=", "<=", ">=", "++", "--", "+=", "-=", "*=", "/=", "%=", "^=", "!~", "**", ">>"];
            const op = ops.find(candidate => src.startsWith(candidate, i)) ?? c;
            out.push({ k: "op", v: op });
            i += op.length;
        }
    }
    out.push({ k: "eof", v: "" });
    return out;
}

function parseProgram(src: string): Rule[] {
    const tokens = tokenize(src);
    let pos = 0;
    /** Inside a `print` list a bare `>` starts a redirection, it is not a comparison. */
    let noGt = false;
    const peek = () => tokens[pos]!;
    const isOp = (v: string) => peek().k === "op" && peek().v === v;
    const eat = (v: string) => {
        if (!isOp(v)) throw new AwkError(`syntax error at source line 1: expected ${v}`);
        pos += 1;
    };
    const skipNl = () => {
        while (peek().k === "nl" || isOp(";")) pos += 1;
    };
    const skipOnlyNl = () => {
        while (peek().k === "nl") pos += 1;
    };

    // Expressions, lowest precedence first.
    const expr = (noIn = false): Expr => ternary(noIn);
    function ternary(noIn: boolean): Expr {
        const c = orExpr(noIn);
        if (isOp("?")) {
            pos += 1;
            const a = ternary(noIn);
            eat(":");
            const b = ternary(noIn);
            return { t: "cond", c, a, b };
        }
        if (peek().k === "op" && ["=", "+=", "-=", "*=", "/=", "%=", "^="].includes(peek().v) && ["var", "idx", "field"].includes(c.t)) {
            const op = peek().v;
            pos += 1;
            return { t: "assign", op, target: c, value: ternary(noIn) };
        }
        return c;
    }
    function orExpr(noIn: boolean): Expr {
        let left = andExpr(noIn);
        while (isOp("||")) {
            pos += 1;
            left = { t: "bin", op: "||", l: left, r: andExpr(noIn) };
        }
        return left;
    }
    function andExpr(noIn: boolean): Expr {
        let left = inExpr(noIn);
        while (isOp("&&")) {
            pos += 1;
            left = { t: "bin", op: "&&", l: left, r: inExpr(noIn) };
        }
        return left;
    }
    function inExpr(noIn: boolean): Expr {
        let left = matchExpr(noIn);
        while (!noIn && peek().k === "id" && peek().v === "in") {
            pos += 1;
            const arr = tokens[pos++]!;
            left = { t: "in", key: left, arr: arr.v };
        }
        return left;
    }
    function matchExpr(noIn: boolean): Expr {
        let left = comparison();
        while (isOp("~") || isOp("!~")) {
            const neg = peek().v === "!~";
            pos += 1;
            left = { t: "match", neg, l: left, r: comparison() };
        }
        return left;
    }
    function comparison(): Expr {
        const left = concat();
        if (peek().k === "op" && ["<", "<=", "==", "!=", ">", ">="].includes(peek().v) && !(noGt && peek().v === ">")) {
            const op = peek().v;
            pos += 1;
            return { t: "bin", op, l: left, r: concat() };
        }
        return left;
    }
    function concat(): Expr {
        let left = additive();
        // Adjacent operands concatenate.
        while (startsOperand()) left = { t: "concat", l: left, r: additive() };
        return left;
    }
    function startsOperand(): boolean {
        const token = peek();
        if (token.k === "num" || token.k === "str" || token.k === "re" || token.k === "fn") return true;
        if (token.k === "id") return token.v !== "in";
        return token.k === "op" && (token.v === "$" || token.v === "(");
    }
    function additive(): Expr {
        let left = multiplicative();
        while (isOp("+") || isOp("-")) {
            const op = peek().v;
            pos += 1;
            left = { t: "bin", op, l: left, r: multiplicative() };
        }
        return left;
    }
    function multiplicative(): Expr {
        let left = unary();
        while (isOp("*") || isOp("/") || isOp("%")) {
            const op = peek().v;
            pos += 1;
            left = { t: "bin", op, l: left, r: unary() };
        }
        return left;
    }
    function unary(): Expr {
        if (isOp("!") || isOp("-") || isOp("+")) {
            const op = peek().v;
            pos += 1;
            return { t: "un", op, e: unary() };
        }
        return power();
    }
    function power(): Expr {
        const base = postfix();
        if (isOp("^") || isOp("**")) {
            pos += 1;
            return { t: "bin", op: "^", l: base, r: unary() };
        }
        return base;
    }
    function postfix(): Expr {
        const e = primary();
        if ((isOp("++") || isOp("--")) && ["var", "idx", "field"].includes(e.t)) {
            const op = peek().v as "++" | "--";
            pos += 1;
            return { t: "incr", op, prefix: false, target: e };
        }
        return e;
    }
    function primary(): Expr {
        const token = tokens[pos++]!;
        switch (token.k) {
            case "num":
                return { t: "num", v: Number(token.v) };
            case "str":
                return { t: "str", v: token.v };
            case "re":
                return { t: "re", v: toRegExp(token.v, { extended: true }) };
            case "fn": {
                eat("(");
                const args: Expr[] = [];
                const outer = noGt;
                noGt = false;
                skipOnlyNl();
                while (!isOp(")")) {
                    if (peek().k === "eof") throw new AwkError("syntax error at source line 1: missing )");
                    args.push(expr());
                    skipOnlyNl();
                    if (isOp(",")) pos += 1;
                    skipOnlyNl();
                }
                eat(")");
                noGt = outer;
                return { t: "call", name: token.v, args };
            }
            case "id":
                if (token.v === "getline") throw new AwkError(L("getline is not part of this practice awk", "getline kennt dieses Übungs-awk nicht"));
                // A bare `length` is the length of the whole line.
                if (token.v === "length" && !isOp("[")) return { t: "call", name: "length", args: [] };
                if (isOp("[")) {
                    pos += 1;
                    const sub = expr();
                    eat("]");
                    return { t: "idx", name: token.v, sub };
                }
                return { t: "var", name: token.v };
            case "op":
                if (token.v === "(") {
                    const outer = noGt;
                    noGt = false;
                    const inner = expr();
                    eat(")");
                    noGt = outer;
                    return inner;
                }
                if (token.v === "$") return { t: "field", e: primaryForField() };
                if (token.v === "++" || token.v === "--") return { t: "incr", op: token.v, prefix: true, target: primary() };
                throw new AwkError(`syntax error at source line 1: unexpected ${token.v}`);
            default:
                throw new AwkError("syntax error at source line 1");
        }
    }
    function primaryForField(): Expr {
        if (isOp("$")) {
            pos += 1;
            return { t: "field", e: primaryForField() };
        }
        if (isOp("++") || isOp("--")) return primary();
        return primary();
    }

    // Statements.
    const simpleStatement = (): Stmt => {
        const token = peek();
        if (token.k === "id") {
            switch (token.v) {
                case "print":
                case "printf": {
                    pos += 1;
                    const args: Expr[] = [];
                    const kind = token.v as "print" | "printf";
                    const atEnd = () => peek().k === "nl" || isOp(";") || isOp("}") || peek().k === "eof";
                    const destination = (): Dest | undefined => {
                        if (isOp("|")) throw new AwkError(
                            L(
                                "pipes inside the program are not part of this practice awk. Pipe the whole output instead: awk '...' | sort",
                                "Pipes im Programm kennt dieses Übungs-awk nicht. Leite stattdessen die ganze Ausgabe weiter: awk '...' | sort",
                            ),
                        );
                        if (!isOp(">") && !isOp(">>")) return undefined;
                        const append = peek().v === ">>";
                        pos += 1;
                        return { append, target: concat() };
                    };
                    if (isOp("(")) {
                        // `print(a, b)` and `printf("%s\n", x)`: a parenthesised list that ends the statement.
                        const save = pos;
                        pos += 1;
                        const grouped: Expr[] = [];
                        skipOnlyNl();
                        while (!isOp(")") && peek().k !== "eof") {
                            grouped.push(expr());
                            skipOnlyNl();
                            if (isOp(",")) pos += 1;
                            skipOnlyNl();
                        }
                        if (isOp(")")) {
                            pos += 1;
                            if (atEnd() || isOp(">") || isOp(">>") || isOp("|")) return { t: kind, args: grouped, dest: destination() };
                        }
                        pos = save;
                    }
                    noGt = true;
                    try {
                        while (!atEnd() && !isOp(">") && !isOp(">>") && !isOp("|")) {
                            args.push(expr());
                            if (!isOp(",")) break;
                            pos += 1;
                            skipOnlyNl();
                            if (atEnd()) throw new AwkError(`syntax error at source line 1: something is missing after the last comma`);
                        }
                    } finally {
                        noGt = false;
                    }
                    return { t: kind, args, dest: destination() };
                }
                case "next":
                    pos += 1;
                    return { t: "next" };
                case "break":
                    pos += 1;
                    return { t: "break" };
                case "continue":
                    pos += 1;
                    return { t: "continue" };
                case "exit": {
                    pos += 1;
                    const code = peek().k === "nl" || isOp(";") || isOp("}") ? undefined : expr();
                    return { t: "exit", code };
                }
                case "delete": {
                    pos += 1;
                    const arr = tokens[pos++]!.v;
                    if (isOp("[")) {
                        pos += 1;
                        const sub = expr();
                        eat("]");
                        return { t: "delete", arr, sub };
                    }
                    return { t: "delete", arr };
                }
                default:
            }
        }
        return { t: "expr", e: expr() };
    };
    function statement(): Stmt {
        skipOnlyNl();
        const token = peek();
        if (isOp("{")) {
            pos += 1;
            const body: Stmt[] = [];
            skipNl();
            while (!isOp("}")) {
                body.push(statement());
                skipNl();
            }
            pos += 1;
            return { t: "block", body };
        }
        if (token.k === "id" && token.v === "if") {
            pos += 1;
            eat("(");
            const c = expr();
            eat(")");
            const a = statement();
            const save = pos;
            skipNl();
            if (peek().k === "id" && peek().v === "else") {
                pos += 1;
                return { t: "if", c, a, b: statement() };
            }
            pos = save;
            return { t: "if", c, a };
        }
        if (token.k === "id" && token.v === "while") {
            pos += 1;
            eat("(");
            const c = expr();
            eat(")");
            return { t: "while", c, body: statement() };
        }
        if (token.k === "id" && token.v === "for") {
            pos += 1;
            eat("(");
            if (peek().k === "id" && tokens[pos + 1]?.k === "id" && tokens[pos + 1]!.v === "in") {
                const name = tokens[pos]!.v;
                const arr = tokens[pos + 2]!.v;
                pos += 3;
                eat(")");
                return { t: "forin", name, arr, body: statement() };
            }
            const init = isOp(";") ? undefined : simpleStatement();
            eat(";");
            const c = isOp(";") ? undefined : expr();
            eat(";");
            const step = isOp(")") ? undefined : simpleStatement();
            eat(")");
            return { t: "for", init, c, step, body: statement() };
        }
        return simpleStatement();
    }

    const rules: Rule[] = [];
    skipNl();
    while (peek().k !== "eof") {
        const token = peek();
        let rule: Rule;
        if (token.k === "id" && (token.v === "BEGIN" || token.v === "END")) {
            pos += 1;
            skipOnlyNl();
            rule = { kind: token.v === "BEGIN" ? "begin" : "end", body: statement() };
        } else {
            if (token.k !== "str" && (token.v === "function" || token.v === "func")) throw new AwkError(L("your own functions are not part of this practice awk", "eigene Funktionen kennt dieses Übungs-awk nicht"));
            const pattern = isOp("{") ? undefined : expr();
            let until: Expr | undefined;
            if (pattern && isOp(",")) {
                pos += 1;
                skipOnlyNl();
                until = expr();
            }
            const body = isOp("{") ? statement() : undefined;
            rule = { kind: "main", pattern, until, body };
        }
        rules.push(rule);
        skipNl();
    }
    return rules;
}

class NextSignal {}
class ExitSignal {
    constructor(readonly code: number) {}
}
class BreakSignal {}
class ContinueSignal {}

type Value = string | number;

function toNumber(value: Value | undefined): number {
    if (typeof value === "number") return value;
    if (value === undefined) return 0;
    const match = /^\s*[-+]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?/.exec(value);
    return match ? Number(match[0]) : 0;
}
function toText(value: Value | undefined): string {
    if (value === undefined) return "";
    if (typeof value === "string") return value;
    if (Number.isInteger(value)) return String(value);
    return String(Number(value.toPrecision(6)));
}
function looksNumeric(value: Value | undefined): boolean {
    if (typeof value === "number") return true;
    return value !== undefined && value.trim() !== "" && !Number.isNaN(Number(value));
}

const awk: NativeCommand = ctx => {
    const parsed = parseOpts("awk", ctx.args, { values: "Fvf", flags: "", stopAtOperand: true });
    if (parsed.error) return optionError(ctx, parsed);
    const operands = [...parsed.operands];
    let source: string | undefined;
    if (parsed.values.f !== undefined) {
        try {
            source = ctx.shell.vfs.readFile(ctx.shell.resolve(parsed.values.f));
        } catch (error) {
            if (!(error instanceof FsError)) throw error;
            ctx.io.err(`awk: cannot open "${parsed.values.f}" (${error.message})\n`);
            return 2;
        }
    } else source = operands.shift();
    if (source === undefined) {
        ctx.io.err("usage: awk [-F fs][-v var=value][prog | -f progfile][file ...]\n");
        return 2;
    }
    let rules: Rule[];
    try {
        rules = parseProgram(source);
    } catch (error) {
        const text = error instanceof AwkError ? say(ctx.shell.world, error.text) : error instanceof Error ? error.message : "syntax error";
        ctx.io.err(`awk: ${text}\n`);
        return 2;
    }

    const vars = new Map<string, Value>();
    const arrays = new Map<string, Map<string, Value>>();
    vars.set("FS", parsed.values.F !== undefined ? parsed.values.F.replace(/\\t/g, "\t") : " ");
    vars.set("OFS", " ");
    vars.set("ORS", "\n");
    vars.set("NR", 0);
    vars.set("FNR", 0);
    vars.set("NF", 0);
    const unescape = (text: string) => text.replace(/\\([nt\\])/g, (_, letter: string) => (letter === "n" ? "\n" : letter === "t" ? "\t" : "\\"));
    const assign = (assignment: string) => {
        const eq = assignment.indexOf("=");
        if (eq > 0) vars.set(assignment.slice(0, eq), unescape(assignment.slice(eq + 1)));
    };
    for (const assignment of parsed.all.v ?? []) assign(assignment);
    /** Files written with `print > "name"`: the first write empties the file, later ones add to it. */
    const written = new Map<string, string>();
    const emit = (text: string, dest: Dest | undefined) => {
        if (!dest) {
            ctx.io.out(text);
            return;
        }
        const name = toText(getValue(dest.target));
        const path = ctx.shell.resolve(name);
        let content = written.get(path);
        if (content === undefined) content = dest.append && ctx.shell.vfs.exists(path) ? ctx.shell.vfs.readFile(path) : "";
        content += text;
        written.set(path, content);
        try {
            ctx.shell.vfs.writeFile(path, content);
        } catch (error) {
            if (error instanceof FsError) throw new AwkError(`cannot open "${name}" for output (${error.message})`);
            throw error;
        }
    };
    let record = "";
    let fields: string[] = [];

    const splitRecord = (text: string): string[] => {
        const fs = toText(vars.get("FS"));
        if (fs === " ") return text.split(/\s+/).filter(field => field !== "");
        if (text === "") return [];
        if (fs.length === 1 && fs !== "\\") return text.split(fs);
        try {
            return text.split(toRegExp(fs, { extended: true }));
        } catch {
            return text.split(fs);
        }
    };
    const setRecord = (text: string) => {
        record = text;
        fields = splitRecord(text);
        vars.set("NF", fields.length);
    };
    const rebuild = () => {
        record = fields.join(toText(vars.get("OFS")));
        vars.set("NF", fields.length);
    };
    const array = (name: string) => {
        let table = arrays.get(name);
        if (!table) {
            table = new Map();
            arrays.set(name, table);
        }
        return table;
    };

    const getValue = (e: Expr): Value => {
        switch (e.t) {
            case "num":
                return e.v;
            case "str":
                return e.v;
            case "re":
                return e.v.test(record) ? 1 : 0;
            case "var":
                return vars.get(e.name) ?? "";
            case "idx":
                return array(e.name).get(toText(getValue(e.sub))) ?? "";
            case "field": {
                const index = Math.trunc(toNumber(getValue(e.e)));
                if (index === 0) return record;
                return fields[index - 1] ?? "";
            }
            case "assign": {
                const right = getValue(e.value);
                let value: Value = right;
                if (e.op !== "=") {
                    const left = toNumber(getValue(e.target));
                    const r = toNumber(right);
                    value = e.op === "+=" ? left + r : e.op === "-=" ? left - r : e.op === "*=" ? left * r : e.op === "/=" ? left / r : e.op === "%=" ? left % r : left ** r;
                }
                store(e.target, value);
                return value;
            }
            case "incr": {
                const before = toNumber(getValue(e.target));
                const after = e.op === "++" ? before + 1 : before - 1;
                store(e.target, after);
                return e.prefix ? after : before;
            }
            case "un": {
                const value = getValue(e.e);
                return e.op === "!" ? (truthy(value) ? 0 : 1) : e.op === "-" ? -toNumber(value) : toNumber(value);
            }
            case "bin": {
                if (e.op === "&&") return truthy(getValue(e.l)) && truthy(getValue(e.r)) ? 1 : 0;
                if (e.op === "||") return truthy(getValue(e.l)) || truthy(getValue(e.r)) ? 1 : 0;
                const left = getValue(e.l);
                const right = getValue(e.r);
                if (["<", "<=", "==", "!=", ">", ">="].includes(e.op)) {
                    const numeric = looksNumeric(left) && looksNumeric(right);
                    const a: Value = numeric ? toNumber(left) : toText(left);
                    const b: Value = numeric ? toNumber(right) : toText(right);
                    const result = e.op === "<" ? a < b : e.op === "<=" ? a <= b : e.op === "==" ? a === b : e.op === "!=" ? a !== b : e.op === ">" ? a > b : a >= b;
                    return result ? 1 : 0;
                }
                const a = toNumber(left);
                const b = toNumber(right);
                switch (e.op) {
                    case "+": return a + b;
                    case "-": return a - b;
                    case "*": return a * b;
                    case "/":
                        if (b === 0) throw new AwkError("division by zero");
                        return a / b;
                    case "%": return a % b;
                    default: return a ** b;
                }
            }
            case "cond":
                return truthy(getValue(e.c)) ? getValue(e.a) : getValue(e.b);
            case "concat":
                return toText(getValue(e.l)) + toText(getValue(e.r));
            case "in":
                return array(e.arr).has(toText(getValue(e.key))) ? 1 : 0;
            case "match": {
                const pattern = e.r.t === "re" ? e.r.v : toRegExp(toText(getValue(e.r)), { extended: true });
                const hit = pattern.test(toText(getValue(e.l)));
                return hit !== e.neg ? 1 : 0;
            }
            case "call":
                return callFunction(e.name, e.args);
        }
    };
    const truthy = (value: Value): boolean => (typeof value === "number" ? value !== 0 : value !== "" && !(looksNumeric(value) && Number(value) === 0 && false));
    const store = (target: Expr, value: Value) => {
        if (target.t === "var") {
            vars.set(target.name, value);
            if (target.name === "NF") {
                fields = fields.slice(0, toNumber(value));
                while (fields.length < toNumber(value)) fields.push("");
                rebuild();
            }
        } else if (target.t === "idx") array(target.name).set(toText(getValue(target.sub)), value);
        else if (target.t === "field") {
            const index = Math.trunc(toNumber(getValue(target.e)));
            if (index === 0) setRecord(toText(value));
            else {
                while (fields.length < index) fields.push("");
                fields[index - 1] = toText(value);
                rebuild();
            }
        }
    };
    const callFunction = (name: string, args: Expr[]): Value => {
        const values = () => args.map(arg => getValue(arg));
        switch (name) {
            case "close":
                written.delete(ctx.shell.resolve(toText(getValue(args[0]!))));
                return 0;
            case "length": {
                if (args.length === 0) return [...record].length;
                const first = args[0]!;
                if (first.t === "var" && arrays.has(first.name)) return arrays.get(first.name)!.size;
                return [...toText(getValue(first))].length;
            }
            case "substr": {
                const [text, start, count] = values();
                const s = toText(text);
                const from = Math.max(1, Math.round(toNumber(start)));
                return count === undefined ? s.slice(from - 1) : s.slice(from - 1, from - 1 + Math.round(toNumber(count)));
            }
            case "index":
                return toText(getValue(args[0]!)).indexOf(toText(getValue(args[1]!))) + 1;
            case "split": {
                const text = toText(getValue(args[0]!));
                const target = args[1] as { t: "var"; name: string };
                const separator = args[2] ? toText(getValue(args[2])) : toText(vars.get("FS"));
                const table = array(target.name);
                table.clear();
                const parts = separator === " " ? text.split(/\s+/).filter(part => part !== "") : text === "" ? [] : text.split(separator.length === 1 ? separator : toRegExp(separator, { extended: true }));
                parts.forEach((part, index) => table.set(String(index + 1), part));
                return parts.length;
            }
            case "sub":
            case "gsub": {
                const pattern = args[0]!.t === "re" ? (args[0] as { v: RegExp }).v : toRegExp(toText(getValue(args[0]!)), { extended: true });
                const replacement = toText(getValue(args[1]!));
                const target: Expr = args[2] ?? { t: "field", e: { t: "num", v: 0 } };
                const text = toText(getValue(target));
                const regex = new RegExp(pattern.source, name === "gsub" ? "gs" : "s");
                let count = 0;
                const result = text.replace(regex, (...parts) => {
                    count += 1;
                    const match = parts[0] as string;
                    return replacement.replace(/\\&/g, "\u0000").replace(/&/g, match).replace(/\u0000/g, "&");
                });
                if (count > 0) store(target, result);
                return count;
            }
            case "match": {
                const pattern = args[1]!.t === "re" ? (args[1] as { v: RegExp }).v : toRegExp(toText(getValue(args[1]!)), { extended: true });
                const match = pattern.exec(toText(getValue(args[0]!)));
                vars.set("RSTART", match ? match.index + 1 : 0);
                vars.set("RLENGTH", match ? match[0].length : -1);
                return match ? match.index + 1 : 0;
            }
            case "toupper":
                return toText(getValue(args[0]!)).toUpperCase();
            case "tolower":
                return toText(getValue(args[0]!)).toLowerCase();
            case "sprintf": {
                const [format, ...rest] = values();
                return formatPrintf(toText(format), rest.map(toText), true);
            }
            case "int":
                return Math.trunc(toNumber(getValue(args[0]!)));
            case "sqrt":
                return Math.sqrt(toNumber(getValue(args[0]!)));
            case "sin":
                return Math.sin(toNumber(getValue(args[0]!)));
            case "cos":
                return Math.cos(toNumber(getValue(args[0]!)));
            case "exp":
                return Math.exp(toNumber(getValue(args[0]!)));
            case "log":
                return Math.log(toNumber(getValue(args[0]!)));
            default:
                throw new AwkError(`calling undefined function ${name}`);
        }
    };

    const exec = (stmt: Stmt) => {
        switch (stmt.t) {
            case "print": {
                const text = stmt.args.length === 0 ? record : stmt.args.map(arg => toText(getValue(arg))).join(toText(vars.get("OFS")));
                emit(text + toText(vars.get("ORS")), stmt.dest);
                break;
            }
            case "printf": {
                const [format, ...rest] = stmt.args.map(arg => getValue(arg));
                emit(formatPrintf(toText(format), rest.map(toText), true), stmt.dest);
                break;
            }
            case "if":
                if (truthy(getValue(stmt.c))) exec(stmt.a);
                else if (stmt.b) exec(stmt.b);
                break;
            case "while": {
                let guard = 0;
                while (truthy(getValue(stmt.c))) {
                    if (++guard > 100_000) throw new AwkError("loop limit reached");
                    try {
                        exec(stmt.body);
                    } catch (signal) {
                        if (signal instanceof BreakSignal) break;
                        if (!(signal instanceof ContinueSignal)) throw signal;
                    }
                }
                break;
            }
            case "for": {
                if (stmt.init) exec(stmt.init);
                let guard = 0;
                while (!stmt.c || truthy(getValue(stmt.c))) {
                    if (++guard > 100_000) throw new AwkError("loop limit reached");
                    try {
                        exec(stmt.body);
                    } catch (signal) {
                        if (signal instanceof BreakSignal) break;
                        if (!(signal instanceof ContinueSignal)) throw signal;
                    }
                    if (stmt.step) exec(stmt.step);
                }
                break;
            }
            case "forin":
                for (const key of [...array(stmt.arr).keys()]) {
                    vars.set(stmt.name, key);
                    try {
                        exec(stmt.body);
                    } catch (signal) {
                        if (signal instanceof BreakSignal) break;
                        if (!(signal instanceof ContinueSignal)) throw signal;
                    }
                }
                break;
            case "block":
                for (const inner of stmt.body) exec(inner);
                break;
            case "expr":
                getValue(stmt.e);
                break;
            case "next":
                throw new NextSignal();
            case "break":
                throw new BreakSignal();
            case "continue":
                throw new ContinueSignal();
            case "exit":
                throw new ExitSignal(stmt.code ? toNumber(getValue(stmt.code)) : 0);
            case "delete":
                if (stmt.sub) array(stmt.arr).delete(toText(getValue(stmt.sub)));
                else array(stmt.arr).clear();
                break;
        }
    };

    let exitCode = 0;
    try {
        try {
            for (const rule of rules) if (rule.kind === "begin" && rule.body) exec(rule.body);
            const mains = rules.filter(rule => rule.kind === "main");
            const hasEnd = rules.some(rule => rule.kind === "end");
            if (mains.length > 0 || hasEnd) {
                // An operand like `OFS=-` or `n=3` sets a variable at that point, it is not a file.
                const isAssignment = (operand: string) => /^[A-Za-z_][A-Za-z0-9_]*=/.test(operand);
                const sequence = operands.every(isAssignment) ? [...operands, "-"] : operands;
                const inRange = new Set<Rule>();
                outer: for (const operand of sequence) {
                    if (isAssignment(operand)) {
                        assign(operand);
                        continue;
                    }
                    let text: string;
                    if (operand === "-") text = ctx.io.stdin;
                    else {
                        try {
                            text = ctx.shell.vfs.readFile(ctx.shell.resolve(operand));
                        } catch (error) {
                            if (!(error instanceof FsError)) throw error;
                            ctx.io.err(`awk: cannot open "${operand}" (${error.message})\n`);
                            exitCode = 2;
                            continue;
                        }
                    }
                    vars.set("FILENAME", operand === "-" ? "" : operand);
                    vars.set("FNR", 0);
                    for (const row of lines(text)) {
                        vars.set("NR", toNumber(vars.get("NR")) + 1);
                        vars.set("FNR", toNumber(vars.get("FNR")) + 1);
                        setRecord(row);
                        try {
                            for (const rule of mains) {
                                if (rule.until) {
                                    if (inRange.has(rule)) {
                                        if (truthy(getValue(rule.until))) inRange.delete(rule);
                                    } else {
                                        if (!truthy(getValue(rule.pattern!))) continue;
                                        if (!truthy(getValue(rule.until))) inRange.add(rule);
                                    }
                                } else if (rule.pattern && !truthy(getValue(rule.pattern))) continue;
                                if (rule.body) exec(rule.body);
                                else ctx.io.out(record + toText(vars.get("ORS")));
                            }
                        } catch (signal) {
                            if (signal instanceof NextSignal) continue;
                            if (signal instanceof ExitSignal) {
                                exitCode = signal.code;
                                break outer;
                            }
                            throw signal;
                        }
                    }
                }
            }
        } catch (signal) {
            if (!(signal instanceof ExitSignal)) throw signal;
            exitCode = signal.code;
        }
        try {
            for (const rule of rules) if (rule.kind === "end" && rule.body) exec(rule.body);
        } catch (signal) {
            if (!(signal instanceof ExitSignal)) throw signal;
            exitCode = signal.code;
        }
    } catch (error) {
        if (error instanceof AwkError) {
            ctx.io.err(`awk: ${say(ctx.shell.world, error.text)}\n`);
            return 2;
        }
        if (error instanceof FsError) {
            ctx.io.err(`awk: ${error.message}\n`);
            return 2;
        }
        throw error;
    }
    return exitCode;
};

export const AWK_COMMANDS: Record<string, NativeCommand> = { awk, gawk: awk, mawk: awk };
