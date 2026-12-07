/**
 * Shell patterns (`*`, `?`, `[a-z]`) for filename expansion, `case`, `[[ == ]]` and `${x#pat}`.
 *
 * Text that was quoted in the command carries a `\u0001` before each special character, so `"*"`
 * stays a star while `*` is a wildcard; `unescape` takes the markers out again.
 */

export const ESC = "\u0001";

/** Marks every pattern character in `text` as plain text. */
export function protect(text: string): string {
    return text.replace(/[*?[\]\\]/g, match => ESC + match);
}

export function unescape(text: string): string {
    return text.replace(/\u0001([\s\S])/g, "$1");
}

/** Whether the text has a wildcard that is not protected. */
export function hasGlob(text: string): boolean {
    for (let i = 0; i < text.length; i += 1) {
        const c = text[i]!;
        if (c === ESC) i += 1;
        else if (c === "*" || c === "?" || c === "[") return true;
    }
    return false;
}

const CLASSES: Record<string, string> = {
    alpha: "A-Za-z",
    digit: "0-9",
    alnum: "A-Za-z0-9",
    upper: "A-Z",
    lower: "a-z",
    space: " \\t\\n\\r\\f\\v",
    punct: "!-\\/:-@\\[-`{-~",
    xdigit: "0-9A-Fa-f",
};

function escapeRegex(c: string): string {
    return /[.*+?^${}()|[\]\\\/]/.test(c) ? `\\${c}` : c;
}

/** A regular expression for the pattern. `pathMode` keeps `*` and `?` from matching a slash. */
export function globToRegExp(pattern: string, pathMode = false): RegExp {
    let source = "";
    for (let i = 0; i < pattern.length; i += 1) {
        const c = pattern[i]!;
        if (c === ESC) {
            i += 1;
            source += escapeRegex(pattern[i] ?? "");
        } else if (c === "*") {
            source += pathMode ? "[^/]*" : "[\\s\\S]*";
        } else if (c === "?") {
            source += pathMode ? "[^/]" : "[\\s\\S]";
        } else if (c === "[") {
            let j = i + 1;
            let body = "";
            let negate = false;
            if (pattern[j] === "!" || pattern[j] === "^") {
                negate = true;
                j += 1;
            }
            let first = true;
            while (j < pattern.length && (pattern[j] !== "]" || first)) {
                first = false;
                if (pattern[j] === "[" && pattern[j + 1] === ":") {
                    const end = pattern.indexOf(":]", j + 2);
                    const name = end < 0 ? "" : pattern.slice(j + 2, end);
                    if (CLASSES[name]) {
                        body += CLASSES[name];
                        j = end + 2;
                        continue;
                    }
                }
                const ch = pattern[j] === ESC ? pattern[++j]! : pattern[j]!;
                body += ch === "\\" || ch === "]" || ch === "^" ? `\\${ch}` : ch;
                j += 1;
            }
            if (pattern[j] !== "]") {
                source += "\\[";
            } else {
                source += `[${negate ? "^" : ""}${body}]`;
                i = j;
            }
        } else {
            source += escapeRegex(c);
        }
    }
    return new RegExp(`^${source}$`, "s");
}

export function matchPattern(pattern: string, text: string): boolean {
    return globToRegExp(pattern).test(text);
}
