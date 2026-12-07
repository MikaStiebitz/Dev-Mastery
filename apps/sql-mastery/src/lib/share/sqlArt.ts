import { measurer, type Box, type Frame } from "@mastery/ui/share/poster";
import { truncateToWidth } from "@mastery/ui/share/textLayout";

import { isSqlKeyword, looksNumeric } from "~/lib/sqlText";

/**
 * The panel body of a level card: the learner's query as it stands in the console (keywords in
 * amber, text in mint, numbers in gold) and, under it, the result as a small sheet. Drawn on the
 * shared poster's terminal panel with its primitives, so SQL Mastery only owns what is SQL here.
 */

export interface SqlResultSnapshot {
    columns: string[];
    /** SQLite's own rendering of each cell, so `3.0` stays `3.0` and NULL reads NULL. */
    rows: string[][];
    /** How many rows the statement returned (the engine keeps a bounded number). */
    total: number;
    /** The statement returned more rows than were kept. */
    truncated: boolean;
}

export type TokenKind = "keyword" | "string" | "number" | "comment" | "text" | "space";

export interface Token {
    text: string;
    kind: TokenKind;
}

const TOKEN =
    /\s+|--[^\n]*|\/\*[\s\S]*?\*\/|'(?:[^']|'')*'?|"(?:[^"]|"")*"?|\d+(?:\.\d+)?|[A-Za-z_][A-Za-z0-9_]*|[\s\S]/g;

export function tokenize(sql: string): Token[] {
    return Array.from(sql.matchAll(TOKEN), ([text]) => {
        const kind: TokenKind = /^\s/.test(text)
            ? "space"
            : text.startsWith("--") || text.startsWith("/*")
              ? "comment"
              : text.startsWith("'")
                ? "string"
                : /^\d/.test(text)
                  ? "number"
                  : /^[A-Za-z_]/.test(text) && isSqlKeyword(text)
                    ? "keyword"
                    : "text";
        return { text, kind };
    });
}

/** Words that start a new clause, and so a new line when a query was typed on one line. */
const CLAUSE = new Set([
    "FROM",
    "WHERE",
    "GROUP",
    "ORDER",
    "HAVING",
    "LIMIT",
    "UNION",
    "SET",
    "VALUES",
    "LEFT",
    "RIGHT",
    "FULL",
    "INNER",
    "CROSS",
    "NATURAL",
    "JOIN",
]);
const JOIN_MODIFIER = new Set(["LEFT", "INNER", "CROSS", "OUTER", "NATURAL", "RIGHT", "FULL"]);

/**
 * The query as lines of tokens, ready to draw. A query typed over several lines keeps its lines
 * (blank ones dropped, indentation capped); one typed on a single line is broken before its
 * clauses, outside brackets and string literals, so a long query reads like one written by hand.
 */
export function layoutQuery(sql: string): Token[][] {
    const text = sql.trim();
    if (!text) return [];
    const lines: Token[][] = [];

    if (text.includes("\n")) {
        for (const raw of text.split("\n")) {
            if (!raw.trim()) continue;
            const indent = Math.min(4, raw.length - raw.trimStart().length);
            const tokens = tokenize(raw.trim());
            lines.push(indent > 0 ? [{ text: " ".repeat(indent), kind: "space" }, ...tokens] : tokens);
        }
        return lines;
    }

    let line: Token[] = [];
    let depth = 0;
    let previous: Token | undefined;
    const tokens = tokenize(text);
    tokens.forEach((token, index) => {
        if (token.text === "(") depth++;
        if (token.text === ")") depth = Math.max(0, depth - 1);
        const word = token.text.toUpperCase();
        // `left(name, 3)` is a function, not a join.
        const callsFunction = tokens.slice(index + 1).find(item => item.kind !== "space")?.text === "(";
        const startsClause =
            depth === 0 &&
            token.kind === "keyword" &&
            CLAUSE.has(word) &&
            !callsFunction &&
            !(word === "JOIN" && previous && JOIN_MODIFIER.has(previous.text.toUpperCase()));
        if (startsClause && line.some(item => item.kind !== "space")) {
            lines.push(trimLine(line));
            line = [];
        }
        line.push(token);
        if (token.kind !== "space") previous = token;
    });
    if (line.length > 0) lines.push(trimLine(line));
    return lines.filter(item => item.length > 0);
}

function trimLine(line: Token[]): Token[] {
    const out = [...line];
    while (out[0]?.kind === "space") out.shift();
    while (out[out.length - 1]?.kind === "space") out.pop();
    return out;
}

/**
 * How many lines of query fit above the result: whatever the table does not need. The table keeps
 * room for its header, up to three rows and the row count, the query keeps at least two lines.
 */
export function queryLineBudget(bodyHeight: number, lineHeight: number, tableMinimum: number): number {
    return Math.max(2, Math.min(8, Math.floor((bodyHeight - tableMinimum) / lineHeight)));
}

export interface SqlArt {
    query: string;
    result: SqlResultSnapshot | null;
    /** "3 rows" and the like, already translated. */
    rowsLabel: (shown: number, total: number, truncated: boolean) => string;
}

export function drawSqlArt(frame: Frame, body: Box, art: SqlArt) {
    const { ctx, spec, fonts, colors: C } = frame;
    const scale = spec.term.path / 17;
    const mono = (size: number, weight = 400) => `${weight} ${Math.round(size * scale)}px ${fonts.mono}`;
    const lineHeight = 27 * scale;
    const hasResult = art.result !== null && art.result.columns.length > 0;
    const queryFont = mono(17);
    const measure = measurer(ctx, queryFont);

    ctx.textBaseline = "alphabetic";
    ctx.textAlign = "left";
    ctx.direction = "ltr";

    // The query, under the console's own prompt.
    const promptWidth = 54 * scale;
    const left = body.x + promptWidth;
    const room = body.width - promptWidth;
    const all = layoutQuery(art.query);
    const footer = 24 * scale;
    const headerH = 30 * scale;
    const rowH = 27 * scale;
    const tableMinimum = hasResult
        ? headerH + Math.min(3, art.result?.rows.length ?? 0) * rowH + footer * 1.3 + lineHeight * 0.4
        : 0;
    const budget = hasResult
        ? queryLineBudget(body.height, lineHeight, tableMinimum)
        : Math.min(12, Math.floor(body.height / lineHeight) - 1);
    const lines = all.slice(0, budget);
    const cut = all.length > lines.length;
    let y = body.y + lineHeight * 0.8;

    lines.forEach((tokens, index) => {
        ctx.font = mono(17, 600);
        ctx.fillStyle = index === 0 ? C.lime : C.inkDim;
        ctx.fillText(index === 0 ? "sql>" : "  >", body.x, y);

        let x = left;
        const last = cut && index === lines.length - 1;
        for (const token of tokens) {
            ctx.font = queryFont;
            const width = measure(token.text);
            if (x + width > left + room) {
                // Whatever is left of a long line is cut off with an ellipsis, never drawn past the panel.
                const fit = truncateToWidth(token.text, Math.max(0, left + room - x), measure);
                ctx.fillStyle = TOKEN_COLOR(C)[token.kind];
                ctx.fillText(fit.endsWith("…") ? fit : `${fit}…`, x, y);
                x = left + room;
                break;
            }
            ctx.fillStyle = TOKEN_COLOR(C)[token.kind];
            ctx.fillText(token.text, x, y);
            x += width;
        }
        if (last) {
            ctx.fillStyle = C.inkDim;
            ctx.fillText(" …", Math.min(x, left + room - measure(" …")), y);
        }
        y += lineHeight;
    });

    if (!hasResult || !art.result) return;

    // The result as a small sheet: amber column names on the deep header row.
    const tableTop = y + lineHeight * 0.1;
    const available = body.y + body.height - tableTop - footer;
    const rowsFit = Math.max(1, Math.min(8, Math.floor((available - headerH) / rowH)));
    const shown = art.result.rows.slice(0, rowsFit);
    const columns = art.result.columns.slice(0, 4);
    const colWidth = body.width / columns.length;
    const pad = 12 * scale;
    const tableHeight = headerH + shown.length * rowH;

    ctx.fillStyle = C.deep;
    ctx.fillRect(body.x, tableTop, body.width, headerH);
    ctx.fillStyle = C.void;
    ctx.fillRect(body.x, tableTop + headerH, body.width, shown.length * rowH);
    ctx.strokeStyle = C.line;
    ctx.lineWidth = Math.max(2, 2.4 * scale);
    ctx.strokeRect(body.x, tableTop, body.width, tableHeight);

    const headFont = mono(15, 600);
    const cellFont = mono(15);
    columns.forEach((name, column) => {
        ctx.font = headFont;
        ctx.fillStyle = C.cyan;
        ctx.fillText(
            truncateToWidth(name, colWidth - pad * 2, measurer(ctx, headFont)),
            body.x + column * colWidth + pad,
            tableTop + headerH * 0.66,
        );
    });
    shown.forEach((row, index) => {
        const rowTop = tableTop + headerH + index * rowH;
        if (index > 0) {
            ctx.fillStyle = C.line;
            ctx.fillRect(body.x, rowTop, body.width, Math.max(1, scale));
        }
        columns.forEach((_, column) => {
            const cell = row[column] ?? "";
            ctx.font = cellFont;
            ctx.fillStyle = cell === "NULL" ? C.inkDim : looksNumeric(cell) ? C.gold : C.ink;
            ctx.fillText(
                truncateToWidth(cell, colWidth - pad * 2, measurer(ctx, cellFont)),
                body.x + column * colWidth + pad,
                rowTop + rowH * 0.66,
            );
        });
    });

    ctx.font = mono(14, 600);
    ctx.fillStyle = C.lime;
    ctx.fillText(
        art.rowsLabel(shown.length, art.result.total, art.result.truncated),
        body.x,
        tableTop + tableHeight + footer * 0.8,
    );
}

const TOKEN_COLOR = (C: Frame["colors"]): Record<TokenKind, string> => ({
    keyword: C.cyan,
    string: C.lime,
    number: C.gold,
    comment: C.inkDim,
    text: C.ink,
    space: C.ink,
});
