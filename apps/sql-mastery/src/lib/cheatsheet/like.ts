/**
 * SQLite's LIKE in JavaScript, for the pattern tester next to the LIKE entry: `%` is any run of
 * characters, `_` exactly one, and the letters A to Z match either case (SQLite's default; other
 * letters only match themselves). test/cheatsheet.test.ts checks it against real SQLite.
 */
export function likeToRegExp(pattern: string): RegExp {
    let source = "";
    for (const ch of pattern) {
        if (ch === "%") source += "[\\s\\S]*";
        else if (ch === "_") source += "[\\s\\S]";
        else if (/[a-z]/i.test(ch)) source += `[${ch.toLowerCase()}${ch.toUpperCase()}]`;
        else source += ch.replace(/[.*+?^${}()|[\]\\/-]/g, "\\$&");
    }
    return new RegExp(`^${source}$`, "u");
}

export function sqlLike(text: string, pattern: string): boolean {
    return likeToRegExp(pattern).test(text);
}
