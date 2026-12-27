import { codeLanguage } from "./snippet";

/**
 * Colours for short pieces of code in many languages, without a dependency: comments, strings, numbers,
 * keywords, names of functions and tags. It may be wrong about a detail (code is read here, not parsed), but
 * joining the tokens always gives the code back, also for a piece that is still being written.
 */

export type TokenKind = "comment" | "string" | "number" | "keyword" | "name" | "plain";

export interface Token {
    text: string;
    kind: TokenKind;
}

const words = (text: string) => new Set(text.split(/\s+/));

const JS = `abstract as async await break case catch class const continue debugger default delete do else enum export
    extends false finally for from function get if implements import in instanceof interface keyof let new null of
    private protected public readonly return set static super switch this throw true try type typeof undefined var
    void while with yield`;
const C_LIKE = `abstract auto bool boolean break byte case catch char class const constexpr continue default delete do
    double else enum extends extern false final finally float for foreach friend function if implements import
    include inline instanceof int interface internal long namespace new null nullptr operator override package
    private protected public readonly return sealed short signed sizeof static string struct super switch template
    this throw throws true try typedef typename union unsigned using var virtual void volatile while echo fn use`;

const KEYWORDS: Readonly<Record<string, ReadonlySet<string>>> = {
    javascript: words(JS),
    typescript: words(`${JS} string number boolean any unknown never declare namespace satisfies`),
    python: words(`False None True and as assert async await break class continue def del elif else except finally for
        from global if import in is lambda match case nonlocal not or pass raise return self try while with yield`),
    rust: words(`as async await break const continue crate dyn else enum extern false fn for if impl in let loop match
        mod move mut pub ref return self Self static struct super trait true type unsafe use where while`),
    go: words(`break case chan const continue default defer else fallthrough false for func go goto if import interface
        map nil package range return select struct switch true type var`),
    java: words(C_LIKE),
    cpp: words(C_LIKE),
    csharp: words(`${C_LIKE} async await get set in is out ref where`),
    php: words(C_LIKE),
    // Written in capitals or not.
    sql: words(`add all alter and as asc between by case check column constraint create cross default delete desc
        distinct drop else end except exists foreign from full group having if in index inner insert intersect into is
        join key left like limit not null offset on or order outer over partition primary recursive references right
        select set table then union unique update using values view when where window with`),
    bash: words(`case do done elif else esac exit export fi for function if in local return set sudo then until while`),
    json: words("true false null"),
    yaml: words("true false null yes no"),
    css: words("important and not only from to"),
};

const BLOCK_COMMENT = String.raw`\/\*[\s\S]*?(?:\*\/|$)`;
const LINE_COMMENT = String.raw`\/\/[^\n]*`;
/** At the start of a line or behind a space: `$#` and `a#b` are none. */
const HASH_COMMENT = String.raw`(?<![^\s;])#[^\n]*`;
const QUOTED = String.raw`"(?:[^"\\\n]|\\[\s\S])*"?|'(?:[^'\\\n]|\\[\s\S])*'?`;
const REST = String.raw`(?<number>(?<![\w$])(?:0x[\da-fA-F_]+|\d[\d_]*(?:\.\d+)?(?:e[+-]?\d+)?)[a-z%]*)|(?<word>[\p{L}_$][\p{L}\p{N}_$]*)|\s+|[\s\S]`;

const lexer = (comment: string, string: string) =>
    new RegExp(`(?<comment>${comment})|(?<string>${string})|${REST}`, "gu");

const SLASHES = lexer(`${BLOCK_COMMENT}|${LINE_COMMENT}`, `${QUOTED}|\`(?:[^\`\\\\]|\\\\[\\s\\S])*\`?`);
const HASHES = lexer(HASH_COMMENT, QUOTED);
const LEXERS: Readonly<Record<string, RegExp>> = {
    javascript: SLASHES,
    typescript: SLASHES,
    go: SLASHES,
    java: SLASHES,
    cpp: SLASHES,
    csharp: SLASHES,
    php: lexer(`${BLOCK_COMMENT}|${LINE_COMMENT}|${HASH_COMMENT}`, QUOTED),
    // 'a is a lifetime, not a string that never ends.
    rust: lexer(`${BLOCK_COMMENT}|${LINE_COMMENT}`, String.raw`"(?:[^"\\]|\\[\s\S])*"?|'(?:\\[^\n']+|[^'\\\n])'`),
    python: lexer(HASH_COMMENT, String.raw`"""[\s\S]*?(?:"""|$)|'''[\s\S]*?(?:'''|$)|${QUOTED}`),
    bash: HASHES,
    yaml: HASHES,
    json: SLASHES,
    sql: lexer(String.raw`--[^\n]*|${BLOCK_COMMENT}`, QUOTED),
    css: lexer(BLOCK_COMMENT, String.raw`${QUOTED}|(?<![\w&])#[\da-fA-F]{3,8}\b`),
};
const HTML =
    /(?<comment><!--[\s\S]*?(?:-->|$))|(?<tag><\/?[a-zA-Z!][\w:-]*|\/?>)|(?<string>(?<==\s*)(?:"[^"]*"?|'[^']*'?))|\s+|[^\s<>"'=]+|[\s\S]/gu;

function add(tokens: Token[], text: string, kind: TokenKind): void {
    const last = tokens.at(-1);
    if (last?.kind === kind) last.text += text;
    else tokens.push({ text, kind });
}

export function highlight(code: string, language: string): Token[] {
    const known = codeLanguage(language);
    const tokens: Token[] = [];
    if (known === "html") {
        for (const { 0: text, groups } of code.matchAll(HTML))
            add(
                tokens,
                text,
                groups?.comment ? "comment" : groups?.tag ? "keyword" : groups?.string ? "string" : "plain",
            );
        return tokens;
    }
    const lex = LEXERS[known];
    if (!lex) return code ? [{ text: code, kind: "plain" }] : [];
    const keywords = KEYWORDS[known];
    for (const match of code.matchAll(lex)) {
        const { 0: text, groups, index } = match;
        let kind: TokenKind = "plain";
        if (groups?.comment) kind = "comment";
        else if (groups?.string) {
            // The name of a JSON field is not a value.
            kind = known === "json" && /^\s*:/.test(code.slice(index + text.length)) ? "name" : "string";
        } else if (groups?.number) kind = "number";
        else if (groups?.word) {
            const after = code[index + text.length];
            if (keywords?.has(known === "sql" ? text.toLowerCase() : text)) kind = "keyword";
            else if (after === "(" || (after === "!" && known === "rust")) kind = "name";
            else if (after === ":" && (known === "yaml" || known === "css")) kind = "name";
        }
        add(tokens, text, kind);
    }
    return tokens;
}
