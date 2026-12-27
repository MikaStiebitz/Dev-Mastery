"use client";

import { lex } from "@mastery/sql-engine";
import { Fragment, useMemo, type ReactNode } from "react";

import { useCheatText } from "./useCheatText";

/**
 * SQL shown as text, coloured like the editor (components/console/codemirror.ts): keywords amber,
 * functions cobalt, strings and numbers gold, NULL coral, comments dim. `{hole}` marks a part to
 * fill in; it shows as a dashed chip with a localized word ("‹column›"), also inside quotes.
 */

const KEYWORDS = new Set(
    `ABORT ACTION ADD ALL ALTER ALWAYS AND AS ASC BEGIN BETWEEN BY CASCADE CASE CAST CHECK COLLATE COLUMN COMMIT
    CONFLICT CONSTRAINT CREATE CROSS CURRENT CURRENT_DATE CURRENT_TIME CURRENT_TIMESTAMP DEFAULT DELETE DESC DISTINCT
    DO DROP ELSE END ESCAPE EXCEPT EXCLUDED EXISTS EXPLAIN FILTER FIRST FOLLOWING FOR FOREIGN FROM FULL GLOB GROUP
    HAVING IF IGNORE IN INDEX INNER INSERT INTERSECT INTO IS JOIN KEY LAST LEFT LIKE LIMIT MATERIALIZED NATURAL NO
    NOCASE NOT NOTHING NULLS OF OFFSET ON OR ORDER OUTER OVER PARTITION PLAN PRAGMA PRECEDING PRIMARY QUERY RANGE
    RECURSIVE REFERENCES RELEASE RENAME REPLACE RETURNING RIGHT ROLLBACK ROW ROWS SAVEPOINT SELECT SET STRICT TABLE
    TEMP THEN TO TRANSACTION UNBOUNDED UNION UNIQUE UPDATE USING VALUES VIEW WHEN WHERE WINDOW WITH WITHOUT
    INTEGER REAL TEXT BLOB NUMERIC TRUE FALSE DISTINCT`.split(/\s+/),
);

/** Characters no SQL here uses, wrapped around a hole's number so the lexer keeps it inside its token. */
const OPEN = "";
const CLOSE = "";
const HOLE = /\{([a-z0-9.]+)\}/g;
const MARK = new RegExp(`${OPEN}(\\d+)${CLOSE}`, "g");

function Hole({ name }: { name: string }) {
    const { hole } = useCheatText();
    // A word of a comment, nothing to fill in
    if (name.startsWith("note.")) return hole(name);
    // <bdi>: two Persian words with only "=" between them would swap places
    return (
        <bdi className="border-gm-ink-dim/70 text-gm-ink-soft rounded-[4px] border border-dashed px-1 font-sans text-[0.92em] italic">
            {hole(name)}
        </bdi>
    );
}

/** A token's text with the hole marks inside it turned into chips. */
function withHoles(text: string, holes: string[]): ReactNode {
    if (!text.includes(OPEN)) return text;
    const parts: ReactNode[] = [];
    let last = 0;
    for (const match of text.matchAll(MARK)) {
        if (match.index > last) parts.push(text.slice(last, match.index));
        parts.push(<Hole key={match.index} name={holes[Number(match[1])]!} />);
        last = match.index + match[0].length;
    }
    if (last < text.length) parts.push(text.slice(last));
    return parts;
}

export function highlight(sql: string): ReactNode[] {
    const holes: string[] = [];
    const marked = sql.replace(HOLE, (_, name: string) => `${OPEN}${holes.push(name) - 1}${CLOSE}`);
    const { tokens } = lex(marked);
    return tokens.map((token, index) => {
        const content = withHoles(token.text, holes);
        let className = "";
        if (token.kind === "comment") className = "text-gm-ink-dim italic";
        else if (token.kind === "string" || token.kind === "number" || token.kind === "blob")
            className = "text-gm-gold";
        else if (token.kind === "punct") className = "text-gm-ink-soft";
        else if (token.kind === "word") {
            const next = tokens.slice(index + 1).find(t => t.kind !== "space");
            if (token.upper === "NULL") className = "text-gm-coral italic";
            else if (next?.text === "(" && !KEYWORDS.has(token.upper)) className = "text-gm-grape-hi";
            else if (KEYWORDS.has(token.upper)) className = "text-gm-cyan font-semibold";
        }
        return className ? (
            <span key={index} className={className}>
                {content}
            </span>
        ) : (
            <Fragment key={index}>{content}</Fragment>
        );
    });
}

interface SqlCodeProps {
    sql: string;
    className?: string;
}

export function SqlCode({ sql, className = "" }: SqlCodeProps) {
    const content = useMemo(() => highlight(sql), [sql]);
    return (
        <pre
            dir="ltr"
            className={`text-gm-ink gm-scroll overflow-x-auto [font-family:var(--font-code)] text-[0.8125rem] leading-relaxed whitespace-pre ${className}`}>
            <code>{content}</code>
        </pre>
    );
}
