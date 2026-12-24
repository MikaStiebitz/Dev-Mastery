import { isRightToLeft } from "./languages";

/**
 * Formulas, values, code and addresses in sentences that run right to left.
 *
 * In a Persian line a browser draws "−3" as "3−", "5 V" as "V 5", "/26" as "26/" and "[0, 1)" with its
 * brackets swapped: signs, spaces and brackets take the direction of the line. Unicode has invisible
 * marks for this (LRI … PDI, "this part reads left to right"), which work in text, attributes, SVG and
 * canvas alike. `localize` and the interface's `t` set them on everything they show, so nobody types
 * them and the catalogs hold plain text. A text whose `{values}` are filled in later gets them then, as
 * the values decide what runs which way (`fillTemplate` with the language). What leaves the page
 * (clipboard, files, addresses, storage, requests) or is compared goes through `withoutMarks`.
 *
 * Counts belong to the sentence and are written with Persian digits: "۳ مرحله", "۱۰ از ۱۲", "۱–۵". They
 * keep its direction. A Persian number in a calculation, with a sign or with a unit does not.
 */

const LTR_ISOLATE = "\u2066";
const AUTO_ISOLATE = "\u2068";
const END_ISOLATE = "\u2069";

/** Letters and punctuation of right-to-left scripts, with the joiner inside words and the quotes «». */
const OWN = "\\u0590-\\u065f\\u066d-\\u06ef\\u06fa-\\u08ff\\ufb1d-\\ufdff\\ufe70-\\ufefc\\u200c«»";
const OWN_LETTER = new RegExp(`[${OWN}]`);
/** The digits of those scripts, their decimal and thousands signs, and a number written with them. */
const OWN_DIGITS = "\\u0660-\\u0669\\u06f0-\\u06f9";
const OWN_NUMBER = new RegExp(`[${OWN_DIGITS}](?:[${OWN_DIGITS}\\u066b\\u066c]*[${OWN_DIGITS}])?[%\\u066a]?`, "g");
/** A word or a number of the sentence itself: without one, the whole line reads from left to right. */
const OWN_TEXT = new RegExp(`[${OWN}${OWN_DIGITS}]`);

/** Code and formulas are drawn as elements of their own; `$HOME` and `$PATH` are not a formula. */
const ISLAND = /```[\s\S]*?```|`[^`]+`|(?<!\\)\$(?!\s)[^$]+(?<![\s\\])\$|\ue003[^\ue004]*\ue004/g;
const BOLD = /\*\*(?=[^\s*])([^*]+)\*\*/g;
const EMPHASIS = /(?<![\w*])\*(?=[^\s*])([^*\n]*[^\s*])\*(?![\w*])/g;
/** Stand-ins while a text is taken apart: an island, a bold mark, an emphasis mark, a times sign. */
const [HIDDEN, STRONG, EM, SIGN] = ["\ue000", "\ue001", "\ue002", "\ue005"] as const;
const MARKUP = /[\ue001\ue002]/g;

/** Between two words of the sentence. A point keeps together also with a Persian comma: "(2، 3)". */
const RUN = new RegExp(`(?:[(\\[][−+-]?\\d[\\d.]*(?:\\s*[،؛]\\s*[−+-]?\\d[\\d.]*)+\\s*[)\\]]|[^${OWN}])+`, "g");
/** The number of a list item stays in front of it. */
const LIST_MARK = /^\s*(?:(?:[-•]|\d+[.)])\s+)?/;

const OPERATOR = /[=<>≤≥≈≠→←↔+−±×÷·*^|]/;
const UNIT =
    /^\s?(?:[kMGTmµnp]?(?:m|s|g|V|A|W|F|Hz|Ω|N|J|B|b|bit|Pa)|KB|[cd]m|min|h|[kmcd]?m[²³]|°C?|K|px|r?em|fr|vw|vh|fps|rpm|rad|dB|×|€)(?![\p{L}\p{N}])/u;
/** A formula with its unit at the end of a piece: "$1$ m" goes on with "$= 100$ cm". */
const MEASURED = /\ue000\s(?:[kmcd]?m[²³]?|[kmµ]?g|m?s|min|h)$/;
/** An operator of a programming language that stands alone: "!=", "=>", "&&". */
const SIGN_WORD = /^[\s("'“]*(?=[^\s]*[<>=&|])([!<>=+\-*/&|:?%]{2,})[\s)"'”.,:;]*$/;

/** The text without the invisible marks: for everything that is copied, compared, stored or sent. */
export const withoutMarks = (text: string): string => text.replace(/[\u2066-\u2069]/g, "");

const upright = (text: string): string => `${LTR_ISOLATE}${text}${END_ISOLATE}`;

/** Holds a value that is code together until `isolateRuns` shows it: its own `;`, `?` or `…` are not the sentence's. */
export const hold = (code: string): string => `\ue003${code}\ue004`;

/** One piece of code, a date or an id that keeps its own order inside a sentence or on a canvas. */
export const isolate = (text: string, language: string): string =>
    text && isRightToLeft(language) ? upright(withoutMarks(text)) : text;

/** Whether a text has a letter of a right-to-left script in it. */
export const hasRightToLeft = (text: string): boolean =>
    /[\u0590-\u065f\u066e-\u06ef\u06fa-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/.test(text);

const OPENING = "([{“";
const CLOSING = ")]}”";

/** The brackets and double quotes of a run that have their partner in it, by position; "[0, 1)" is a pair as well. */
function pairsIn(run: string): Map<number, number> {
    const pairs = new Map<number, number>();
    const open: number[] = [];
    let quote = -1;
    for (let index = 0; index < run.length; index += 1) {
        const sign = run[index]!;
        if (sign === '"' && quote >= 0) {
            pairs.set(quote, index);
            quote = -1;
        } else if (sign === '"') {
            if (/\S/.test(run[index + 1] ?? "")) quote = index;
        } else if (OPENING.includes(sign)) open.push(index);
        else if (CLOSING.includes(sign)) {
            const from = open.at(-1);
            if (from === undefined) continue;
            const interval = /[([]/.test(run[from]!) && /[)\]]/.test(sign) && /[,;]/.test(run.slice(from, index));
            if (!interval && CLOSING.indexOf(sign) !== OPENING.indexOf(run[from]!)) continue;
            pairs.set(from, index);
            open.pop();
        }
    }
    return pairs;
}

const QUOTE = /["'“”‘’„]/;
const DOTS = "(?:…|\\.{3})";
/** Emoji and other pictures; "△ABC" is a name. */
const PICTURE = /[\ud800-\udfff\ufe0f\u20e3]/;

/** Whether the first sign of a piece belongs to the sentence in front of it. */
function opensOutside(piece: string, before: string): boolean {
    const first = piece[0]!;
    const next = piece[1] ?? "";
    if (/[\s,;≈≠·÷→←↔∥—\ue001\ue002]/.test(first) || PICTURE.test(first)) return true;
    if (/[\u25a0-\u27bf]/.test(first)) return !/[^\s\ufe0f]/.test(next);
    if (first === "=") return next !== ">";
    if (QUOTE.test(first)) return !QUOTE.test(piece.slice(1, -1));
    // "…, 5, 6" goes on, "… x = 5" does not
    if (new RegExp(`^${DOTS}`).test(piece)) return !new RegExp(`^${DOTS}\\s*[,+·]`).test(piece);
    // ".env", "../src", ":hover", "!important", "?page=2" begin with it; after a word it ends the sentence
    if (first === ".") return !/^\.(?:[\p{L}\p{N}_]|\.?\/)/u.test(piece) || OWN_LETTER.test(before) || before === ".";
    if (/[:!?]/.test(first)) return OWN_LETTER.test(before) || !/[\p{L}\p{N}:_=]/u.test(next);
    // "کلاینت/Client": it joins two words and is drawn between them
    if (/[/\-–]/.test(first) && OWN_LETTER.test(before)) return true;
    if (first === "|") return !/^\|[^|]+\|/.test(piece);
    // "− 3 V" goes on from a word, "−3" is a number, "/26" and "$HOME" are names
    return /[+\-−–±×*/&%#$~^_\\@]/.test(first) && !/\S/.test(next);
}

/** Whether the last sign of a piece belongs to the sentence behind it. */
function closesOutside(piece: string, after: string): boolean {
    const last = piece.at(-1)!;
    const previous = piece.at(-2) ?? "";
    // A sentence has "؛": ";" ends a statement
    if (last === ";") return !/[\p{L})"']/u.test(previous);
    if (/[\s,=≈≠≤≥<·÷→←↔∥—\ue001\ue002]/.test(last) || PICTURE.test(last)) return true;
    if (/[\u25a0-\u27bf]/.test(last)) return !/\S/.test(previous);
    if (QUOTE.test(last)) return !QUOTE.test(piece.slice(0, -1));
    // "1, 2, 3, …" is one row of numbers
    if (new RegExp(`${DOTS}$`).test(piece)) return !new RegExp(`[,+·×]\\s*${DOTS}$`).test(piece);
    // "git add .", "cd ..": a full stop never stands after a space
    if (last === ".") return !/[\s/]\.\.?$/.test(piece);
    if (last === ":") return !/[\p{L}\p{N}]::$/u.test(piece);
    if (last === "!" || last === "?") return true;
    if (last === ">") return !/<[^\s<>][^]*>$/.test(piece) || !/\S/.test(previous);
    if (last === "%" || last === "°") return false;
    // "CSS-محور", but "p-، m-"
    if (/[/\-–]/.test(last) && OWN_LETTER.test(after) && !/[،؛؟]/.test(after)) return true;
    if (/[-−–]/.test(last)) return !/[-\p{L}]/u.test(previous);
    return /[+×*/&#$~^_\\@|]/.test(last) && !/\S/.test(previous);
}

/**
 * Whether a piece comes out right without marks: a number, or words and names that begin and end with
 * a letter ("SQL Mastery", "GET /users", "HTTP 404"). `alone` says that no sentence surrounds it.
 */
function readsWell(piece: string, alone: boolean): boolean {
    const text = piece.replace(MARKUP, "");
    if (text === HIDDEN || /^(?:⟦\d+⟧|\{\w+\})[%\u066a]?$/.test(text)) return true;
    if (new RegExp(`^(?:\\d+(?:[.,:]\\d+)*|${OWN_NUMBER.source}(?:[.,:][${OWN_DIGITS}]+)*)$`).test(text)) return true;
    if (!alone && !/[\p{L}\p{N}]/u.test(text)) return !/[=<>≤≥≈≠→←↔+−×÷€%°]/.test(text);
    if (OPERATOR.test(text)) return false;
    return /^\p{L}/u.test(text) && /(?:[\p{L}\p{M}\p{N}]|[\p{L}\p{N}]\([^()]*[\p{L}\p{N}][^()]*\))$/u.test(text);
}

/**
 * A stretch without words of the sentence: the marks go around the formula, not around its full stop.
 * `apart` marks a plain word too, where the browser would draw it as part of the Latin words in front.
 */
function isolatePiece(piece: string, before: string, after: string, apart: boolean): string {
    if (SIGN_WORD.test(piece)) return piece.replace(/[!<>=+\-*/&|:?%]{2,}/, upright);
    if (!/[\p{L}\p{N}\ue000]/u.test(piece)) return piece;
    let start = 0;
    let end = piece.length;
    for (;;) {
        const inner = piece.slice(start, end);
        if (!inner) return piece;
        // Three dots are one sign and stay together
        if (opensOutside(inner, piece[start - 1] ?? before)) start += inner.startsWith("...") ? 3 : 1;
        else if (closesOutside(inner, piece[end] ?? after)) end -= inner.endsWith("...") ? 3 : 1;
        // "(5 V)" are the sentence's brackets, "(2, 3)" and "(2 | 3)" the point's
        else if (/[([]/.test(inner[0]!) && pairsIn(inner).get(0) === inner.length - 1 && !/[,;|،؛]/.test(inner)) {
            start += 1;
            end -= 1;
        } else if (readsWell(inner, false) && !(apart && /\p{L}/u.test(inner.replace(/\{\w+\}/g, "")))) return piece;
        else return piece.slice(0, start) + upright(inner) + piece.slice(end);
    }
}

/** Whether a Persian number is a count of the sentence, not part of a calculation or a value. */
function isCount(run: string, at: number, number: string, before: string): boolean {
    const left = run.slice(0, at);
    const right = run.slice(at + number.length);
    if (/[=<>≤≥≈≠+−×÷*^/]\s*$/.test(left) || /^\s*[=<>≤≥≈≠+−×÷*^/]/.test(right)) return false;
    if (/[\p{L}\d_@#$.:]$/u.test(left) || /^(?:[\p{L}\d_]|[.:][\p{L}\p{N}])/u.test(right)) return false;
    if (UNIT.test(right)) return false;
    // A sign, but not the dash of a word ("کووید-۱۹") or of a range ("۱-۵")
    if (/(?:^|[\s([])[-±]$/.test(left) && !(left.length === 1 && OWN_LETTER.test(before))) return false;
    // "(۲ | ۳)" is a point
    return !(/[([][^()[\]\p{L}]*$/u.test(left) && /^[^()[\]\p{L}]*[)\]]/u.test(right) && /[,;|]/.test(run));
}

/** An English message quoted in the sentence: its own sentences stay together. */
const QUOTED = /\b[a-z]+\b(?:[^.!?]*\b[a-z]+\b){2}/;

/** Whether a chip of code or a formula only stands beside its neighbour: "`main`: JSON", not "`x` = 5 V". */
const standsBeside = (left: string, right: string): boolean =>
    (/\ue000[)\].,:;]*$/.test(left) || /^\s+[([]?\ue000/.test(right)) &&
    !/[=<>≤≥≈≠+\-−±×÷·*/→←↔\ue005]$/.test(left) &&
    !(MEASURED.test(left) && /^\s+[\ue000\ue005]/.test(right)) &&
    !/^\s+[=<>≤≥≈≠+\-−±×÷·*/→←↔]/.test(right) &&
    !UNIT.test(right);

/**
 * A run cut where the sentence goes through it: at a bracket or quote whose partner stands behind other
 * words ("(برای x = 2)"), beside code, and where something new begins ("پورت 443. HTTP یعنی",
 * "= 3 V. 12 / 0.5 = 24 Ω", "مرحلهٔ 1: x = 2").
 */
function pieces(run: string): string[] {
    const pairs = pairsIn(run);
    const closing = new Set(pairs.values());
    const quoted = QUOTED.test(run);
    const found: string[] = [];
    let from = 0;
    let inside = -1;
    for (let index = 0; index < run.length; index += 1) {
        const sign = run[index]!;
        const left = run.slice(from, index);
        if (pairs.has(index)) inside = Math.max(inside, pairs.get(index)!);
        const lone = /[()[\]{}"“”]/.test(sign) && !pairs.has(index) && !closing.has(index);
        // Not the dot of "git add .", of "Edgar F. Codd" and not the last one of "..."
        const stop = /[.!?]/.test(sign)
            ? !quoted && /[^\s.]$/.test(left) && !/[\p{L}.]\s\p{Lu}$/u.test(left)
            : sign === ":" && /[\d)\]]$/.test(left);
        if (lone || (stop && index > inside && /\s/.test(run[index + 1] ?? ""))) {
            found.push(left, sign);
            from = index + 1;
        } else if (index > inside && /\s/.test(sign) && standsBeside(left, run.slice(index))) {
            found.push(left);
            from = index;
        }
    }
    return [...found, run.slice(from)].filter(Boolean);
}

function isolatePieces(run: string, before: string, after: string, joined = false): string {
    const all = pieces(run);
    return all
        .map((piece, index) => {
            const apart =
                (joined && index === 0) || (/[.!?]/.test(all[index - 1] ?? "") && /\p{L}/u.test(all[index - 2] ?? ""));
            return isolatePiece(piece, all[index - 1]?.at(-1) ?? before, all[index + 1]?.[0] ?? after, apart);
        })
        .join("");
}

/**
 * "POST، PUT، PATCH", "SQL Mastery، ۳ مرحله": without marks the comma of the sentence joins the Latin words
 * around it into one line from left to right, and the list is read from its end.
 */
const LATIN_LIST = new RegExp(`\\p{Script=Latin}[^${OWN}]*[،؛]$`, "u");

/** Everything between two words of the sentence; `joined` behind a Latin word and a comma. */
function isolateRun(run: string, before: string, after: string, joined: boolean): string {
    let shown = "";
    let from = 0;
    for (const { 0: number, index } of run.matchAll(OWN_NUMBER)) {
        if (!isCount(run, index, number, before)) continue;
        const left = run.slice(from, index);
        // Behind a Latin word it would be drawn as part of that word: "SQL ۳ مرحله"
        const first = joined && from === 0;
        const absorbed = /[\p{L}\d]/u.test(left) || first;
        shown += isolatePieces(left, from === 0 ? before : " ", " ", first) + (absorbed ? upright(number) : number);
        from = index + number.length;
    }
    return shown + isolatePieces(run.slice(from), from === 0 ? before : " ", after, joined && from === 0);
}

function isolateLine(line: string): string {
    const start = LIST_MARK.exec(line)![0];
    const words = line.slice(start.length).trimEnd();
    const rest = line.slice(start.length + words.length);
    // Nothing but a formula, a value or a sentence that is still English: one piece, full stop included
    if (!OWN_TEXT.test(words)) {
        const plain = readsWell(words, true) || !/[\p{L}\p{N}\ue000]/u.test(words);
        return SIGN_WORD.test(words) || !plain ? start + upright(words) + rest : line;
    }
    return (
        start +
        words.replace(RUN, (run, at: number) =>
            isolateRun(run, words[at - 1] ?? "", words[at + run.length] ?? "", LATIN_LIST.test(words.slice(0, at))),
        ) +
        rest
    );
}

/** An island as it was; a value held together gets its marks here. */
function release(island: string): string {
    const text = island.replace(/[\ue003\ue004]/g, "");
    return island[0] !== "\ue003" || readsWell(text, true) ? text : upright(text);
}

/**
 * A text as it is shown in the language: unchanged where the language runs left to right, else with
 * the marks around every piece that would be drawn wrongly. Marks that are there already are set anew,
 * because filled-in values change what belongs together.
 */
export function isolateRuns(text: string, language: string): string {
    if (!isRightToLeft(language)) return text;
    const islands: string[] = [];
    const taken = withoutMarks(text)
        .replace(ISLAND, island => {
            islands.push(island);
            return /^\$\\(?:times|cdot)\$$/.test(island) ? SIGN : HIDDEN;
        })
        .replace(BOLD, `${STRONG}$1${STRONG}`)
        .replace(EMPHASIS, `${EM}$1${EM}`);
    return taken
        .split("\n")
        .map(isolateLine)
        .join("\n")
        .replace(/[\ue000-\ue002\ue005]/g, mark =>
            mark === HIDDEN || mark === SIGN ? release(islands.shift()!) : mark === STRONG ? "**" : "*",
        );
}

const OWN_WORDS = new RegExp(`[${OWN}]+(?:[ _][${OWN}]+)*`, "g");

/**
 * The other way round, for a formula or a line of code with words in it ("runtime ≈ capacity /
 * current"), which is drawn left to right: every word of a right-to-left script stands for itself, so
 * two of them around a "/" keep their places.
 */
export const isolateWords = (formula: string): string =>
    withoutMarks(formula).replace(OWN_WORDS, words => `${AUTO_ISOLATE}${words}${END_ISOLATE}`);

/**
 * A text for a place that shows plain characters (a tooltip, a select option): without the backticks
 * around its code, which stays in one piece.
 */
export const plainCode = (text: string, language: string): string =>
    isolateRuns(
        text.replace(/`([^`]+)`/g, (_match, code: string) => (isRightToLeft(language) ? hold(code) : code)),
        language,
    );

/**
 * Where the words of a comment begin in a line of code, when they are written from right to left: they
 * run the other way than the code in front of them. `code` matches that code with the comment sign and
 * whatever the comment starts with. Null when there are no such words.
 */
export function commentWords(line: string, code: RegExp): number | null {
    const start = code.exec(line)?.[0].length;
    return start !== undefined && hasRightToLeft(line.slice(start)) ? start : null;
}

/**
 * The pieces `isolateRuns` would mark in the words of such a comment ("1..n", "f()"), by position: for
 * an editor, whose text must not change.
 */
export function uprightParts(words: string): { from: number; to: number }[] {
    const parts: { from: number; to: number }[] = [];
    const open: number[] = [];
    let at = 0;
    for (const sign of isolateRuns(words, "fa")) {
        if (sign === LTR_ISOLATE) open.push(at);
        else if (sign === END_ISOLATE) {
            const from = open.pop();
            if (from !== undefined && open.length === 0) parts.push({ from, to: at });
        } else at += sign.length;
    }
    return parts;
}
