/**
 * A small Rust highlighter for the code panels: enough to make keywords, types, macros, strings,
 * numbers, lifetimes and comments readable, with no dependency. It never has to be perfect (a panel
 * is read, not parsed), but it must never lose or reorder text: joining the tokens gives the input.
 */

export type TokenKind = "keyword" | "type" | "macro" | "string" | "number" | "lifetime" | "comment" | "attr" | "plain";

export interface Token {
    text: string;
    kind: TokenKind;
}

const KEYWORDS = new Set([
    "as",
    "async",
    "await",
    "break",
    "const",
    "continue",
    "crate",
    "dyn",
    "else",
    "enum",
    "extern",
    "false",
    "fn",
    "for",
    "if",
    "impl",
    "in",
    "let",
    "loop",
    "match",
    "mod",
    "move",
    "mut",
    "pub",
    "ref",
    "return",
    "self",
    "Self",
    "static",
    "struct",
    "super",
    "trait",
    "true",
    "type",
    "unsafe",
    "use",
    "where",
    "while",
]);

const PRIMITIVES = new Set([
    "i8",
    "i16",
    "i32",
    "i64",
    "i128",
    "isize",
    "u8",
    "u16",
    "u32",
    "u64",
    "u128",
    "usize",
    "f32",
    "f64",
    "bool",
    "char",
    "str",
]);

const TOKEN =
    /\/\/[^\n]*|"(?:[^"\\\n]|\\.)*"?|'(?:\\.|[^'\\\n])'|'[A-Za-z_][A-Za-z0-9_]*|#!?\[[^\]\n]*\]?|\b\d[\d_]*(?:\.\d[\d_]*)?(?:[iuf](?:8|16|32|64|128|size))?\b|[A-Za-z_][A-Za-z0-9_]*!?|\s+|[^\sA-Za-z0-9_]/g;

export function tokenize(line: string): Token[] {
    const tokens: Token[] = [];
    for (const match of line.matchAll(TOKEN)) {
        const text = match[0];
        tokens.push({ text, kind: kindOf(text) });
    }
    return tokens;
}

function kindOf(text: string): TokenKind {
    if (text.startsWith("//")) return "comment";
    if (text.startsWith('"')) return "string";
    if (text.startsWith("#")) return "attr";
    if (text.startsWith("'")) return text.length > 2 && !text.endsWith("'") ? "lifetime" : "string";
    if (/^\d/.test(text)) return "number";
    if (/^[A-Za-z_]/.test(text)) {
        if (text.endsWith("!")) return "macro";
        if (KEYWORDS.has(text)) return "keyword";
        if (PRIMITIVES.has(text) || /^[A-Z]/.test(text)) return "type";
    }
    return "plain";
}

/** Lines of tokens for a program, one array per source line. */
export function highlight(code: string): Token[][] {
    return code.split("\n").map(tokenize);
}

export const TOKEN_CLASS: Record<TokenKind, string> = {
    keyword: "text-gm-cyan",
    type: "text-gm-grape-hi",
    macro: "text-gm-gold",
    string: "text-gm-lime",
    number: "text-gm-gold",
    lifetime: "text-gm-coral",
    comment: "text-gm-ink-dim italic",
    attr: "text-gm-ink-dim",
    plain: "",
};
