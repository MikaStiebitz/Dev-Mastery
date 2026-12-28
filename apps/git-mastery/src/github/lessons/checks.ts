import { hasConflictMarkers } from "~/models/git/conflicts";

/**
 * Reading what the player wrote. The course cannot run JavaScript, so these accept the ways a fix
 * is usually written, not one spelling of it.
 */

const withoutComments = (source: string) => source.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "");

/** Does `discount()` look the code up in upper case? */
export function comparesUpperCase(source: string): boolean {
    const code = withoutComments(source);
    const upper = String.raw`(?:\bcode|String\(\s*code\s*\))\s*(?:\?\.|\.)\s*to(?:Locale)?UpperCase\s*\(\s*\)`;
    if (new RegExp(String.raw`\[\s*${upper}\s*\]`).test(code)) return true;
    // Upper-cased first, then looked up: `code = code.toUpperCase()` or `const key = …`.
    const name = new RegExp(String.raw`(\w+)\s*=\s*${upper}`).exec(code)?.[1];
    return name !== undefined && new RegExp(String.raw`\[\s*${name}\s*\]`).test(code);
}

/** Does the cart total add up price times quantity? */
export function countsQuantity(source: string): boolean {
    const code = withoutComments(source);
    const field = (name: string) => String.raw`(?:\w+\??\.)?\b${name}\b`;
    const quantity = String.raw`(?:${field("quantity")}|\(\s*${field("quantity")}\s*(?:\?\?|\|\|)\s*\d+\s*\))`;
    const product = String.raw`(?:${field("price")}\s*\*\s*${quantity}|${quantity}\s*\*\s*${field("price")})`;
    if (!new RegExp(product).test(code)) return false;
    // The products have to be summed: `sum + …`, `total += …`, `… + sum`, or map then reduce.
    return (
        new RegExp(String.raw`\+=?\s*\(?\s*${product}|${product}\s*\)?\s*\+`).test(code) ||
        (/\.map\(/.test(code) && /\.reduce\(/.test(code))
    );
}

/** A resolved `shipping.js` with the new limit of one side and the new price of the other. */
export function keepsBothChanges(source: string): boolean {
    const code = withoutComments(source);
    const value = (name: string) => {
        const found = [...code.matchAll(new RegExp(String.raw`\b${name}\s*=\s*([\d.]+)`, "g"))];
        return found.length === 1 ? Number(found[0]![1]) : NaN;
    };
    return !hasConflictMarkers(source) && value("FREE_SHIPPING_FROM") === 30 && value("SHIPPING_COST") === 5.9;
}

/** Sums, products and brackets, with names looked up in `scope`. NaN for anything else. */
function calculate(expression: string, scope: Record<string, number>): number {
    const tokens = expression.match(/\d[\d_]*(?:\.\d+)?|\.\d+|[A-Za-z_$][\w$.]*|\S/g) ?? [];
    let at = 0;
    const take = (token: string) => tokens[at] === token && ++at > 0;
    const sum = (): number => {
        let value = term();
        for (;;) {
            if (take("+")) value += term();
            else if (take("-")) value -= term();
            else return value;
        }
    };
    const term = (): number => {
        let value = factor();
        for (;;) {
            if (take("*")) value *= factor();
            else if (take("/")) value /= factor();
            else return value;
        }
    };
    const factor = (): number => {
        if (take("-")) return -factor();
        if (take("(")) {
            const value = sum();
            return take(")") ? value : NaN;
        }
        const token = tokens[at++] ?? "";
        if (/^[\d.]/.test(token)) return Number(token.replace(/_/g, ""));
        const call = { "Math.round": Math.round, "Math.floor": Math.floor, "Math.ceil": Math.ceil, Number }[token];
        if (call) return take("(") ? call(closing()) : NaN;
        return scope[token] ?? NaN;
    };
    const closing = () => {
        const value = sum();
        return take(")") ? value : NaN;
    };
    const value = sum();
    return at === tokens.length ? value : NaN;
}

/** What `withTax(100)` returns, or NaN when the file is more than the arithmetic a fix needs. */
export function taxOn100(source: string): number {
    const code = withoutComments(source).replace(/\.toFixed\(\s*\d\s*\)/g, "");
    const fn =
        /function\s+withTax\s*\(\s*(\w+)[^)]*\)\s*\{([^}]*)\}/.exec(code) ??
        /\bwithTax\s*=\s*\(?\s*(\w+)\s*\)?\s*=>\s*(?:\{([^}]*)\}|([^;\n]+))/.exec(code);
    if (!fn) return NaN;
    const [, parameter, body, arrow] = fn;
    const scope: Record<string, number> = { [parameter!]: 100 };
    for (const [, name, value] of code.matchAll(/\b(?:const|let|var)\s+(\w+)\s*=\s*([^;\n]+)/g)) {
        const result = calculate(value!, scope);
        if (!Number.isNaN(result)) scope[name!] = result;
    }
    const returned = arrow ?? /\breturn\s+([^;\n}]+)/.exec(body ?? "")?.[1];
    return returned === undefined ? NaN : calculate(returned, scope);
}
