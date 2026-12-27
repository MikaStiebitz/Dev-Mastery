/**
 * The shell language: a tokenizer and a recursive-descent parser for the part of bash a learner meets.
 * Pipes, lists (`;` `&&` `||` `&`), redirections, quoting, variables and substitutions, `if`, `for`,
 * `while`, `until`, `case`, functions, groups, `[[ ]]` / `(( ))`, here-strings and (in scripts, where
 * there are lines to read) here-documents. Arrays are left out.
 */

import { L, textIn, type Localized } from "@mastery/i18n/text";

import { unescapeEcho } from "./format";

// ── Syntax tree ─────────────────────────────────────────────────────────────

export type WordPart =
    | { t: "lit"; s: string; q: boolean }
    | { t: "tilde"; user: string }
    | { t: "var"; name: string; q: boolean; op?: ParamOp }
    | { t: "cmd"; src: string; q: boolean }
    | { t: "arith"; src: string; q: boolean };

/** `${NAME op arg}`: the operator and its raw argument (expanded when used). */
export interface ParamOp {
    kind: ":-" | ":=" | ":+" | ":?" | "#" | "##" | "%" | "%%" | "/" | "//" | "^^" | "^" | ",," | "," | "len" | "slice";
    arg: string;
    arg2?: string;
}

export type Word = WordPart[];

export interface Redir {
    fd: number;
    op: ">" | ">>" | "<" | ">&" | "<<<" | "<<";
    /** For `&>` the second redirection is added separately, so a Redir is always one. */
    target: Word;
}

export interface Assign {
    name: string;
    value: Word;
    append: boolean;
}

export type Cmd = (
    | { k: "simple"; assigns: Assign[]; words: Word[] }
    | { k: "if"; branches: { cond: List; body: List }[]; otherwise?: List }
    | { k: "for"; name: string; items: Word[] | null; body: List }
    /** `for (( init; cond; step ))`: three arithmetic expressions, any of which may be empty. */
    | { k: "cfor"; init: string; cond: string; step: string; body: List }
    | { k: "while"; until: boolean; cond: List; body: List }
    | { k: "case"; word: Word; clauses: { patterns: Word[]; body: List }[] }
    | { k: "func"; name: string; body: Cmd }
    | { k: "group"; body: List }
    | { k: "subshell"; body: List }
    | { k: "arith"; expr: string }
    | { k: "dtest"; words: Word[] }
) & { redirs: Redir[]; src?: string };

export interface Pipeline {
    cmds: Cmd[];
    negate: boolean;
}
export interface AndOr {
    first: Pipeline;
    rest: { op: "&&" | "||"; pipeline: Pipeline }[];
    background: boolean;
}
export type List = AndOr[];

/** A line the shell cannot read: bash's own message, or a text where the simulator explains itself. */
export class ParseError extends Error {
    constructor(
        readonly text: string | Localized,
        /** The code the text is about, shown in front of it. */
        readonly at = "",
    ) {
        super(at + textIn(text, "en"));
    }
}

// ── Tokenizer ───────────────────────────────────────────────────────────────

type Token =
    | { type: "word"; raw: string }
    | { type: "op"; op: string; fd?: number }
    | { type: "nl" }
    | { type: "arith"; expr: string }
    /** The text of a here-document; `expand` is false when its delimiter was quoted. */
    | { type: "heredoc"; body: string; expand: boolean };

const OPERATORS = ["&>>", "<<<", "<<-", "&&", "||", ";;", ">>", ">&", "&>", "<<", "|", "&", ";", "(", ")", "<", ">"];

/** Words after which a new command starts, so `if (( n > 5 ))` and `while [[ $a < $b ]]` are read as tests. */
const COMMAND_STARTERS = new Set(["if", "then", "elif", "else", "while", "until", "do", "!", "{", "time"]);

/** Index just after the construct that starts at `start` (a `$(`, `${`, quote or backtick). */
function skipConstruct(input: string, start: number): number {
    const c = input[start]!;
    if (c === "'") {
        const end = input.indexOf("'", start + 1);
        if (end < 0) throw new ParseError("unexpected EOF while looking for matching `''");
        return end + 1;
    }
    if (c === "`") {
        let i = start + 1;
        while (i < input.length && input[i] !== "`") i += input[i] === "\\" ? 2 : 1;
        if (i >= input.length) throw new ParseError("unexpected EOF while looking for matching ``'");
        return i + 1;
    }
    if (c === '"') {
        let i = start + 1;
        while (i < input.length && input[i] !== '"') {
            if (input[i] === "\\") i += 2;
            else if (input[i] === "$" && (input[i + 1] === "(" || input[i + 1] === "{")) i = skipConstruct(input, i);
            else if (input[i] === "`") i = skipConstruct(input, i);
            else i += 1;
        }
        if (i >= input.length) throw new ParseError("unexpected EOF while looking for matching `\"'");
        return i + 1;
    }
    // "$(" or "${" or "$((": count the matching close.
    const open = input[start + 1]!;
    const close = open === "(" ? ")" : "}";
    let depth = 0;
    let i = start + 1;
    while (i < input.length) {
        const ch = input[i]!;
        if (ch === "\\") {
            i += 2;
            continue;
        }
        if (ch === "'" || ch === '"' || ch === "`") {
            i = skipConstruct(input, i);
            continue;
        }
        if (ch === "$" && (input[i + 1] === "(" || input[i + 1] === "{") && i !== start) {
            i = skipConstruct(input, i);
            continue;
        }
        if (ch === open) depth += 1;
        if (ch === close) {
            depth -= 1;
            if (depth === 0) return i + 1;
        }
        i += 1;
    }
    throw new ParseError(`unexpected EOF while looking for matching \`${close}'`);
}

export function tokenize(input: string): Token[] {
    const tokens: Token[] = [];
    let i = 0;
    let inDtest = false;
    const n = input.length;
    /** Here-documents announced on the current line; their text starts after the next newline. */
    const pending: { token: Extract<Token, { type: "heredoc" }>; delimiter: string; stripTabs: boolean }[] = [];
    const atCommandStart = () => {
        const last = tokens[tokens.length - 1];
        if (!last || last.type === "nl") return true;
        if (last.type === "op") return [";", "&&", "||", "|", "&", "(", ")", ";;"].includes(last.op);
        return last.type === "word" && COMMAND_STARTERS.has(last.raw);
    };
    const lastWord = () => {
        const last = tokens[tokens.length - 1];
        return last?.type === "word" ? last.raw : null;
    };
    const readHereDocs = () => {
        // `i` is just after a newline: the lines up to each delimiter belong to its here-document.
        for (const entry of pending) {
            const rows: string[] = [];
            while (i < n) {
                let end = input.indexOf("\n", i);
                if (end < 0) end = n;
                let row = input.slice(i, end);
                i = Math.min(n, end + 1);
                if (entry.stripTabs) row = row.replace(/^\t+/, "");
                if (row === entry.delimiter) break;
                rows.push(row);
            }
            entry.token.body = rows.length === 0 ? "" : `${rows.join("\n")}\n`;
        }
        pending.length = 0;
    };

    while (i < n) {
        const c = input[i]!;
        if (c === " " || c === "\t") {
            i += 1;
            continue;
        }
        if (c === "\n") {
            tokens.push({ type: "nl" });
            i += 1;
            if (pending.length > 0) readHereDocs();
            continue;
        }
        if (c === "#") {
            while (i < n && input[i] !== "\n") i += 1;
            continue;
        }
        // An operator, unless it starts a word.
        if (c === "|" || c === "&" || c === ";" || c === "(" || c === ")" || c === "<" || c === ">") {
            if (!inDtest && c === "(" && input[i + 1] === "(" && (atCommandStart() || lastWord() === "for")) {
                // (( expr ))
                let depth = 0;
                let j = i;
                for (; j < n; j += 1) {
                    if (input[j] === "(") depth += 1;
                    if (input[j] === ")") {
                        depth -= 1;
                        if (depth === 0) break;
                    }
                }
                if (input[j] !== ")" || input[j - 1] !== ")") throw new ParseError("syntax error: unterminated ((");
                tokens.push({ type: "arith", expr: input.slice(i + 2, j - 1) });
                i = j + 1;
                continue;
            }
            const op = OPERATORS.find(candidate => input.startsWith(candidate, i))!;
            i += op.length;
            if (!inDtest && (op === "<<" || op === "<<-")) {
                i = hereDocStart(op === "<<-");
                continue;
            }
            tokens.push({ type: "op", op });
            continue;
        }
        // The right-hand side of `[[ x =~ regex ]]` is one word up to the next blank, parentheses and all.
        if (inDtest && lastWord() === "=~") {
            let j = i;
            while (j < n && !/\s/.test(input[j]!)) j += input[j] === "\\" ? 2 : 1;
            tokens.push({ type: "word", raw: input.slice(i, j) });
            i = j;
            continue;
        }
        let raw = "";
        while (i < n) {
            const ch = input[i]!;
            if (ch === " " || ch === "\t" || ch === "\n") break;
            if ("|&;()<>".includes(ch)) {
                // `2>file`: the digit belongs to the redirection.
                if (!inDtest && (ch === ">" || ch === "<") && /^[0-9]$/.test(raw)) {
                    const fd = Number(raw);
                    raw = "";
                    const op = OPERATORS.find(candidate => input.startsWith(candidate, i))!;
                    i += op.length;
                    if (op === "<<" || op === "<<-") i = hereDocStart(op === "<<-", fd);
                    else tokens.push({ type: "op", op, fd });
                    break;
                }
                break;
            }
            if (ch === "\\") {
                raw += input.slice(i, i + 2);
                i += 2;
            } else if (ch === "'" || ch === '"' || ch === "`") {
                const end = skipConstruct(input, i);
                raw += input.slice(i, end);
                i = end;
            } else if (ch === "$" && (input[i + 1] === "(" || input[i + 1] === "{")) {
                const end = skipConstruct(input, i);
                raw += input.slice(i, end);
                i = end;
            } else {
                raw += ch;
                i += 1;
            }
        }
        if (raw === "") continue;
        if (raw === "[[" && atCommandStart()) inDtest = true;
        else if (raw === "]]") inDtest = false;
        tokens.push({ type: "word", raw });
    }
    if (pending.length > 0) {
        throw new ParseError(
            L(
                "a here-document (<<) needs its lines below the command, so it only works inside a script. Here, use <<< 'text' or echo",
                "ein Here-Dokument (<<) braucht seine Zeilen unter dem Befehl und geht deshalb nur in einem Skript. Nimm hier <<< 'text' oder echo",
            ),
        );
    }
    return tokens;

    /** After `<<` or `<<-`: reads the delimiter word and queues the document. Returns the new position. */
    function hereDocStart(stripTabs: boolean, fd?: number): number {
        let j = i;
        while (input[j] === " " || input[j] === "\t") j += 1;
        let word = "";
        while (j < n && !/[\s|&;()<>]/.test(input[j]!)) word += input[j++];
        if (word === "") throw new ParseError("syntax error near unexpected token `newline'");
        const quoted = /['"\\]/.test(word);
        const token: Extract<Token, { type: "heredoc" }> = { type: "heredoc", body: "", expand: !quoted };
        tokens.push({ type: "op", op: "<<", fd });
        tokens.push(token);
        pending.push({ token, delimiter: word.replace(/['"\\]/g, ""), stripTabs });
        return j;
    }
}

// ── Words ───────────────────────────────────────────────────────────────────

/** `{a,b}` and `{1..5}` on the raw source of a word, outside quotes and `${}`. */
export function braceExpand(raw: string): string[] {
    for (let i = 0; i < raw.length; i += 1) {
        const c = raw[i]!;
        if (c === "\\") {
            i += 1;
            continue;
        }
        if (c === "'" || c === '"' || c === "`") {
            i = skipConstruct(raw, i) - 1;
            continue;
        }
        if (c === "$" && (raw[i + 1] === "(" || raw[i + 1] === "{")) {
            i = skipConstruct(raw, i) - 1;
            continue;
        }
        if (c !== "{") continue;
        // Find the matching close and the top-level commas.
        let depth = 0;
        const commas: number[] = [];
        let close = -1;
        for (let j = i; j < raw.length; j += 1) {
            const ch = raw[j]!;
            if (ch === "\\") {
                j += 1;
                continue;
            }
            if (ch === "'" || ch === '"') {
                j = skipConstruct(raw, j) - 1;
                continue;
            }
            if (ch === "{") depth += 1;
            else if (ch === "}") {
                depth -= 1;
                if (depth === 0) {
                    close = j;
                    break;
                }
            } else if (ch === "," && depth === 1) commas.push(j);
        }
        if (close < 0) continue;
        const prefix = raw.slice(0, i);
        const suffix = raw.slice(close + 1);
        const body = raw.slice(i + 1, close);
        const range = /^(-?\d+|[a-zA-Z])\.\.(-?\d+|[a-zA-Z])$/.exec(body);
        if (commas.length === 0 && !range) continue;
        let alternatives: string[];
        if (commas.length > 0) {
            alternatives = [];
            let from = i + 1;
            for (const comma of [...commas, close]) {
                alternatives.push(raw.slice(from, comma));
                from = comma + 1;
            }
        } else {
            alternatives = expandRange(range![1]!, range![2]!);
        }
        return alternatives.flatMap(alternative => braceExpand(prefix + alternative + suffix));
    }
    return [raw];
}

function expandRange(a: string, b: string): string[] {
    if (/^-?\d+$/.test(a) && /^-?\d+$/.test(b)) {
        const from = Number(a);
        const to = Number(b);
        const width = /^-?0\d/.test(a) || /^-?0\d/.test(b) ? Math.max(a.length, b.length) : 0;
        const step = from <= to ? 1 : -1;
        const out: string[] = [];
        for (let value = from; step > 0 ? value <= to : value >= to; value += step) {
            out.push(String(value).padStart(width, "0"));
        }
        return out;
    }
    const from = a.charCodeAt(0);
    const to = b.charCodeAt(0);
    const step = from <= to ? 1 : -1;
    const out: string[] = [];
    for (let code = from; step > 0 ? code <= to : code >= to; code += step) out.push(String.fromCharCode(code));
    return out;
}

const NAME_START = /[A-Za-z_]/;
const NAME_CHAR = /[A-Za-z0-9_]/;

function parseParam(inner: string, q: boolean): WordPart {
    if (inner.startsWith("#") && inner.length > 1 && /^[A-Za-z_][A-Za-z0-9_]*$/.test(inner.slice(1))) {
        return { t: "var", name: inner.slice(1), q, op: { kind: "len", arg: "" } };
    }
    const match = /^([A-Za-z_][A-Za-z0-9_]*|[0-9]+|[@*#?$!])(.*)$/s.exec(inner);
    if (!match) throw new ParseError(`\${${inner}}: bad substitution`);
    const name = match[1]!;
    const rest = match[2]!;
    if (rest === "") return { t: "var", name, q };
    const kinds: ParamOp["kind"][] = [":-", ":=", ":+", ":?", "##", "%%", "//", "^^", ",,", "#", "%", "/", "^", ","];
    for (const kind of kinds) {
        if (rest.startsWith(kind)) {
            const arg = rest.slice(kind.length);
            if (kind === "/" || kind === "//") {
                const slash = arg.indexOf("/");
                return {
                    t: "var",
                    name,
                    q,
                    op: { kind, arg: slash < 0 ? arg : arg.slice(0, slash), arg2: slash < 0 ? "" : arg.slice(slash + 1) },
                };
            }
            return { t: "var", name, q, op: { kind, arg } };
        }
    }
    const slice = /^:(-?\d+)(?::(-?\d+))?$/.exec(rest);
    if (slice) return { t: "var", name, q, op: { kind: "slice", arg: slice[1]!, arg2: slice[2] } };
    throw new ParseError(`\${${inner}}: bad substitution`);
}

/** Splits the raw source of one word into literals, variables and substitutions. */
export function parseWord(raw: string): Word {
    return parseParts(raw, false);
}

/** The text of a here-document: variables and substitutions expand as inside double quotes, `"` is plain. */
export function parseHereDoc(body: string): Word {
    return parseParts(body, true);
}

function parseParts(raw: string, hereDoc: boolean): Word {
    const parts: Word = [];
    const lit = (s: string, q: boolean) => {
        if (s === "") return;
        const last = parts[parts.length - 1];
        if (last?.t === "lit" && last.q === q) last.s += s;
        else parts.push({ t: "lit", s, q });
    };
    const dollar = (i: number, q: boolean): number => {
        const next = raw[i + 1];
        if (next === "(" && raw[i + 2] === "(") {
            const end = skipConstruct(raw, i);
            parts.push({ t: "arith", src: raw.slice(i + 3, end - 2), q });
            return end;
        }
        if (next === "(") {
            const end = skipConstruct(raw, i);
            parts.push({ t: "cmd", src: raw.slice(i + 2, end - 1), q });
            return end;
        }
        if (next === "{") {
            const end = skipConstruct(raw, i);
            parts.push(parseParam(raw.slice(i + 2, end - 1), q));
            return end;
        }
        if (next !== undefined && NAME_START.test(next)) {
            let j = i + 1;
            while (j < raw.length && NAME_CHAR.test(raw[j]!)) j += 1;
            parts.push({ t: "var", name: raw.slice(i + 1, j), q });
            return j;
        }
        if (next !== undefined && /[0-9@*#?$!]/.test(next)) {
            parts.push({ t: "var", name: next, q });
            return i + 2;
        }
        lit("$", q);
        return i + 1;
    };
    /** The inside of double quotes (or a whole here-document), from `j` up to `end`. */
    const quoted = (start: number, end: number, escapable: string) => {
        let j = start;
        while (j < end) {
            const ch = raw[j]!;
            if (ch === "\\" && raw[j + 1] === "\n") {
                j += 2;
            } else if (ch === "\\" && escapable.includes(raw[j + 1] ?? "")) {
                lit(raw[j + 1]!, true);
                j += 2;
            } else if (ch === "$") {
                const stop = dollar(j, true);
                j = Math.min(stop, end);
            } else if (ch === "`") {
                const close = skipConstruct(raw, j);
                parts.push({ t: "cmd", src: raw.slice(j + 1, close - 1), q: true });
                j = close;
            } else {
                lit(ch, true);
                j += 1;
            }
        }
    };

    if (hereDoc) {
        quoted(0, raw.length, "$\\`");
        if (parts.length === 0) parts.push({ t: "lit", s: "", q: true });
        return parts;
    }

    let i = 0;
    if (raw[0] === "~" && (raw.length === 1 || raw[1] === "/" || /^[A-Za-z]/.test(raw[1]!))) {
        let j = 1;
        while (j < raw.length && raw[j] !== "/") j += 1;
        parts.push({ t: "tilde", user: raw.slice(1, j) });
        i = j;
    }
    while (i < raw.length) {
        const c = raw[i]!;
        if (c === "\\") {
            lit(raw[i + 1] ?? "\\", true);
            i += 2;
        } else if (c === "'") {
            const end = raw.indexOf("'", i + 1);
            if (end === i + 1) parts.push({ t: "lit", s: "", q: true });
            else lit(raw.slice(i + 1, end), true);
            i = end + 1;
        } else if (c === "$" && raw[i + 1] === "'" && raw.indexOf("'", i + 2) >= 0) {
            // $'...': backslash escapes such as \n and \t are decoded.
            const end = raw.indexOf("'", i + 2);
            const text = unescapeEcho(raw.slice(i + 2, end)).text;
            if (text === "") parts.push({ t: "lit", s: "", q: true });
            else lit(text, true);
            i = end + 1;
        } else if (c === '"') {
            const end = skipConstruct(raw, i);
            quoted(i + 1, end - 1, '$"\\`');
            // An empty "" still makes a word.
            if (end - i === 2) parts.push({ t: "lit", s: "", q: true });
            i = end;
        } else if (c === "`") {
            const end = skipConstruct(raw, i);
            parts.push({ t: "cmd", src: raw.slice(i + 1, end - 1), q: false });
            i = end;
        } else if (c === "$") {
            i = dollar(i, false);
        } else {
            lit(c, false);
            i += 1;
        }
    }
    return parts;
}

// ── Parser ──────────────────────────────────────────────────────────────────

const KEYWORDS = new Set(["if", "then", "elif", "else", "fi", "for", "while", "until", "do", "done", "case", "esac", "in", "function", "{", "}", "!"]);

class Parser {
    private pos = 0;
    constructor(private readonly tokens: Token[]) {}

    private peek(): Token | undefined {
        return this.tokens[this.pos];
    }

    private isWord(value: string): boolean {
        const token = this.peek();
        return token?.type === "word" && token.raw === value;
    }

    private isOp(op: string): boolean {
        const token = this.peek();
        return token?.type === "op" && token.op === op && token.fd === undefined;
    }

    private skipNewlines() {
        while (this.peek()?.type === "nl") this.pos += 1;
    }

    private skipSeparators() {
        while (this.peek()?.type === "nl" || this.isOp(";")) this.pos += 1;
    }

    private expectWord(value: string) {
        if (!this.isWord(value)) throw new ParseError(`syntax error: expected \`${value}'`);
        this.pos += 1;
    }

    atEnd(): boolean {
        return this.pos >= this.tokens.length;
    }

    /** The token the parser stopped at, the way bash names it in a syntax error. */
    describeNext(): string {
        const token = this.peek();
        if (!token || token.type === "nl") return "newline";
        if (token.type === "op") return token.op;
        if (token.type === "word") return token.raw;
        return token.type === "arith" ? "((" : "<<";
    }

    /** A list up to (not including) one of the stop words or `)`. */
    parseList(stops: readonly string[] = []): List {
        const list: List = [];
        this.skipNewlines();
        while (!this.atEnd()) {
            const token = this.peek()!;
            if (token.type === "word" && stops.includes(token.raw)) break;
            if (token.type === "op" && (token.op === ")" || token.op === ";;")) break;
            // `; ;` and a line that starts with `;` are errors in bash too.
            if (token.type === "op" && token.op === ";" && token.fd === undefined) throw new ParseError("syntax error near unexpected token `;'");
            const entry = this.parseAndOr();
            list.push(entry);
            if (!entry.background && this.isOp(";")) this.pos += 1;
            this.skipNewlines();
        }
        return list;
    }

    private parseAndOr(): AndOr {
        const first = this.parsePipeline();
        const rest: AndOr["rest"] = [];
        let background = false;
        for (;;) {
            if (this.isOp("&&") || this.isOp("||")) {
                const op = (this.peek() as { op: "&&" | "||" }).op;
                this.pos += 1;
                this.skipNewlines();
                rest.push({ op, pipeline: this.parsePipeline() });
            } else if (this.isOp("&")) {
                this.pos += 1;
                background = true;
                break;
            } else break;
        }
        return { first, rest, background };
    }

    private parsePipeline(): Pipeline {
        let negate = false;
        if (this.isWord("!")) {
            negate = true;
            this.pos += 1;
        }
        const cmds = [this.parseCommand()];
        while (this.isOp("|")) {
            this.pos += 1;
            this.skipNewlines();
            cmds.push(this.parseCommand());
        }
        return { cmds, negate };
    }

    private parseRedirs(into: Redir[]): boolean {
        const token = this.peek();
        if (token?.type !== "op") return false;
        const defaults: Record<string, [number, Redir["op"]]> = {
            ">": [1, ">"],
            ">>": [1, ">>"],
            "<": [0, "<"],
            ">&": [1, ">&"],
            "&>": [1, ">"],
            "&>>": [1, ">>"],
            "<<<": [0, "<<<"],
        };
        if (token.op === "<<") {
            const doc = this.tokens[this.pos + 1];
            if (doc?.type !== "heredoc") return false;
            this.pos += 2;
            into.push({ fd: token.fd ?? 0, op: "<<", target: doc.expand ? parseHereDoc(doc.body) : [{ t: "lit", s: doc.body, q: true }] });
            return true;
        }
        const entry = defaults[token.op];
        if (!entry) return false;
        this.pos += 1;
        const target = this.peek();
        if (target?.type !== "word") throw new ParseError(`syntax error near unexpected token \`${target?.type === "op" ? target.op : "newline"}'`);
        this.pos += 1;
        const fd = token.fd ?? entry[0];
        into.push({ fd, op: entry[1], target: parseWord(target.raw) });
        if (token.op === "&>" || token.op === "&>>") into.push({ fd: 2, op: ">&", target: parseWord("1") });
        return true;
    }

    private trailingRedirs(cmd: Cmd): Cmd {
        while (this.parseRedirs(cmd.redirs)) {
            /* more */
        }
        return cmd;
    }

    private parseCommand(): Cmd {
        const token = this.peek();
        if (!token) throw new ParseError("syntax error: unexpected end of file");
        if (token.type === "arith") {
            this.pos += 1;
            return this.trailingRedirs({ k: "arith", expr: token.expr, redirs: [] });
        }
        if (token.type === "op") {
            if (token.op === "(") {
                this.pos += 1;
                const body = this.parseList();
                if (!this.isOp(")")) throw new ParseError("syntax error: expected `)'");
                this.pos += 1;
                return this.trailingRedirs({ k: "subshell", body, redirs: [] });
            }
            // `> file` on its own is a command: it creates or empties the file.
            if ([">", ">>", "<", "&>", "&>>", ">&", "<<<", "<<"].includes(token.op)) return this.parseSimple();
            throw new ParseError(`syntax error near unexpected token \`${token.op}'`);
        }
        if (token.type === "nl") throw new ParseError("syntax error near unexpected token `newline'");
        if (token.type === "heredoc") throw new ParseError("syntax error near unexpected token `<<'");

        switch (token.raw) {
            case "if": {
                this.pos += 1;
                const branches: { cond: List; body: List }[] = [];
                let otherwise: List | undefined;
                const cond = this.parseList(["then"]);
                this.expectWord("then");
                branches.push({ cond, body: this.parseList(["elif", "else", "fi"]) });
                for (;;) {
                    if (this.isWord("elif")) {
                        this.pos += 1;
                        const elifCond = this.parseList(["then"]);
                        this.expectWord("then");
                        branches.push({ cond: elifCond, body: this.parseList(["elif", "else", "fi"]) });
                    } else if (this.isWord("else")) {
                        this.pos += 1;
                        otherwise = this.parseList(["fi"]);
                    } else break;
                }
                this.expectWord("fi");
                return this.trailingRedirs({ k: "if", branches, otherwise, redirs: [] });
            }
            case "for": {
                this.pos += 1;
                const header = this.peek();
                if (header?.type === "arith") {
                    // for (( init; cond; step ))
                    this.pos += 1;
                    const pieces = header.expr.split(";");
                    if (pieces.length !== 3) throw new ParseError("syntax error: `for ((' needs three parts: (( start; condition; step ))");
                    this.skipSeparators();
                    this.expectWord("do");
                    const loopBody = this.parseList(["done"]);
                    this.expectWord("done");
                    return this.trailingRedirs({ k: "cfor", init: pieces[0]!, cond: pieces[1]!, step: pieces[2]!, body: loopBody, redirs: [] });
                }
                const nameToken = this.peek();
                if (nameToken?.type !== "word" || !/^[A-Za-z_][A-Za-z0-9_]*$/.test(nameToken.raw)) {
                    throw new ParseError("syntax error: `for' needs a variable name");
                }
                this.pos += 1;
                let items: Word[] | null = null;
                if (this.isWord("in")) {
                    this.pos += 1;
                    items = [];
                    while (this.peek()?.type === "word" && !this.isWord("do")) {
                        for (const alternative of braceExpand((this.peek() as { raw: string }).raw)) {
                            items.push(parseWord(alternative));
                        }
                        this.pos += 1;
                    }
                }
                this.skipSeparators();
                this.expectWord("do");
                const body = this.parseList(["done"]);
                this.expectWord("done");
                return this.trailingRedirs({ k: "for", name: nameToken.raw, items, body, redirs: [] });
            }
            case "while":
            case "until": {
                this.pos += 1;
                const cond = this.parseList(["do"]);
                this.expectWord("do");
                const body = this.parseList(["done"]);
                this.expectWord("done");
                return this.trailingRedirs({ k: "while", until: token.raw === "until", cond, body, redirs: [] });
            }
            case "case": {
                this.pos += 1;
                const wordToken = this.peek();
                if (wordToken?.type !== "word") throw new ParseError("syntax error: `case' needs a word");
                this.pos += 1;
                this.skipNewlines();
                this.expectWord("in");
                const clauses: { patterns: Word[]; body: List }[] = [];
                this.skipSeparators();
                while (!this.isWord("esac")) {
                    if (this.isOp("(")) this.pos += 1;
                    const patterns: Word[] = [];
                    for (;;) {
                        const pattern = this.peek();
                        if (pattern?.type !== "word") throw new ParseError("syntax error in `case' pattern");
                        patterns.push(parseWord(pattern.raw));
                        this.pos += 1;
                        if (this.isOp("|")) this.pos += 1;
                        else break;
                    }
                    if (!this.isOp(")")) throw new ParseError("syntax error: expected `)' in `case'");
                    this.pos += 1;
                    const body = this.parseList(["esac"]);
                    clauses.push({ patterns, body });
                    if (this.isOp(";;")) this.pos += 1;
                    this.skipSeparators();
                    if (this.atEnd()) throw new ParseError("syntax error: expected `esac'");
                }
                this.expectWord("esac");
                return this.trailingRedirs({ k: "case", word: parseWord(wordToken.raw), clauses, redirs: [] });
            }
            case "{": {
                this.pos += 1;
                const body = this.parseList(["}"]);
                this.expectWord("}");
                return this.trailingRedirs({ k: "group", body, redirs: [] });
            }
            case "function": {
                this.pos += 1;
                const nameToken = this.peek();
                if (nameToken?.type !== "word") throw new ParseError("syntax error: `function' needs a name");
                this.pos += 1;
                if (this.isOp("(")) {
                    this.pos += 1;
                    if (!this.isOp(")")) throw new ParseError("syntax error: expected `)'");
                    this.pos += 1;
                }
                this.skipNewlines();
                return { k: "func", name: nameToken.raw, body: this.parseCommand(), redirs: [] };
            }
            case "[[": {
                this.pos += 1;
                const words: Word[] = [];
                while (!this.isWord("]]")) {
                    const part = this.peek();
                    if (part?.type === "word") words.push(parseWord(part.raw));
                    else if (part?.type === "op") words.push([{ t: "lit", s: part.op, q: false }]);
                    else throw new ParseError("syntax error: expected `]]'");
                    this.pos += 1;
                }
                this.pos += 1;
                return this.trailingRedirs({ k: "dtest", words, redirs: [] });
            }
            default:
        }

        // name() { ... }
        const after = this.tokens[this.pos + 1];
        if (/^[A-Za-z_][A-Za-z0-9_-]*$/.test(token.raw) && !KEYWORDS.has(token.raw) && after?.type === "op" && after.op === "(") {
            this.pos += 2;
            if (!this.isOp(")")) throw new ParseError("syntax error: expected `)'");
            this.pos += 1;
            this.skipNewlines();
            return { k: "func", name: token.raw, body: this.parseCommand(), redirs: [] };
        }

        return this.parseSimple();
    }

    private parseSimple(): Cmd {
        const assigns: Assign[] = [];
        const words: Word[] = [];
        const redirs: Redir[] = [];
        const start = this.pos;
        for (;;) {
            const token = this.peek();
            if (!token) break;
            if (token.type === "op") {
                if (this.parseRedirs(redirs)) continue;
                break;
            }
            if (token.type !== "word") break;
            if (words.length === 0) {
                const assign = /^([A-Za-z_][A-Za-z0-9_]*)(\+?=)(.*)$/s.exec(token.raw);
                if (assign && assign[3] === "" && this.tokens[this.pos + 1]?.type === "op" && (this.tokens[this.pos + 1] as { op: string }).op === "(") {
                    throw new ParseError(
                        L(
                            "arrays are not part of this practice shell. Use separate variables, or loop over a list: for x in a b c",
                            "Arrays kennt diese Übungs-Shell nicht. Nimm einzelne Variablen oder lauf über eine Liste: for x in a b c",
                        ),
                        `${assign[1]}=(...): `,
                    );
                }
                if (assign) {
                    assigns.push({ name: assign[1]!, value: parseWord(assign[3]!), append: assign[2] === "+=" });
                    this.pos += 1;
                    continue;
                }
            }
            if (words.length === 0 && KEYWORDS.has(token.raw) && assigns.length === 0) {
                throw new ParseError(`syntax error near unexpected token \`${token.raw}'`);
            }
            for (const alternative of braceExpand(token.raw)) words.push(parseWord(alternative));
            this.pos += 1;
        }
        if (this.pos === start) {
            const token = this.peek();
            throw new ParseError(
                `syntax error near unexpected token \`${token && token.type === "op" ? token.op : "newline"}'`,
            );
        }
        return { k: "simple", assigns, words, redirs };
    }
}

/** Parses a whole line or script. Throws `ParseError` with a bash-like message. */
export function parseScript(source: string): List {
    const parser = new Parser(tokenize(source));
    const list = parser.parseList();
    if (!parser.atEnd()) throw new ParseError(`syntax error near unexpected token \`${parser.describeNext()}'`);
    return list;
}
