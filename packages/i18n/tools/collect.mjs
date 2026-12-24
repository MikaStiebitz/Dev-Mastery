// @ts-check
import { build } from "esbuild";
import fs from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

/**
 * Finds every text of an app that has to be translated.
 *
 * Two ways, because each misses something the other sees:
 * - reading the source: every `L("…", "…")`, `L(m`…`, m`…`)` and `{ en: "…", de: "…" }`, also inside
 *   components and functions that only run when a learner does something;
 * - running the content: the app's modules (without the components) are bundled and loaded, and every
 *   `{ en, de }` object reachable from an export is taken. That covers texts built by helpers.
 *
 * What neither can resolve (a template literal without the `m` tag inside a function) is reported in
 * `unresolved`, and the app's translation test fails on it.
 *
 * @typedef {{ id: string, en: string, de: string, context?: string, file: string, line: number, role: string, values?: string[] }} TextEntry
 * @typedef {{ key: string, en: string, de: string }} UiEntry
 * @typedef {{ file: string, line: number, why: string, code: string }} Unresolved
 * @typedef {{ ui: UiEntry[], text: TextEntry[], unresolved: Unresolved[] }} Collected
 */

const SKIP_DIRS = new Set(["node_modules", "test", "locales"]);
const HELPERS = new Set(["L", "l", "loc"]);

/** @param {string} dir @param {RegExp} pattern @returns {string[]} */
function filesIn(dir, pattern) {
    if (!fs.existsSync(dir)) return [];
    return fs
        .readdirSync(dir, { withFileTypes: true })
        .sort((a, b) => a.name.localeCompare(b.name))
        .flatMap(entry => {
            const full = path.join(dir, entry.name);
            if (entry.isDirectory()) return SKIP_DIRS.has(entry.name) ? [] : filesIn(full, pattern);
            return pattern.test(entry.name) && !/\.test\.|\.d\.ts$/.test(entry.name) ? [full] : [];
        });
}

/**
 * The words of a string-like expression, or null when they are only known at run time.
 * @param {ts.Expression} node
 * @returns {{ text: string, values?: string[] } | null}
 */
function readString(node) {
    if (ts.isParenthesizedExpression(node) || ts.isAsExpression(node)) return readString(node.expression);
    if (ts.isStringLiteralLike(node)) return { text: node.text };
    if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.PlusToken) {
        const left = readString(node.left);
        const right = readString(node.right);
        return left && right && !left.values && !right.values ? { text: left.text + right.text } : null;
    }
    if (ts.isTaggedTemplateExpression(node) && ts.isIdentifier(node.tag) && node.tag.text === "m") {
        const { template } = node;
        if (ts.isNoSubstitutionTemplateLiteral(template)) return { text: template.text };
        const spans = template.templateSpans;
        return {
            text: template.head.text + spans.map((span, index) => `⟦${index}⟧${span.literal.text}`).join(""),
            values: spans.map(span => span.expression.getText()),
        };
    }
    return null;
}

/**
 * The pairs an `(en, de)` expression stands for: one, or two for `cond ? L-text : L-text` written inside.
 * @param {ts.Expression} en @param {ts.Expression} de
 * @returns {{ en: { text: string, values?: string[] }, de: { text: string, values?: string[] } }[] | null}
 */
function readPair(en, de) {
    const strip = (/** @type {ts.Expression} */ node) => {
        let inner = node;
        while (ts.isParenthesizedExpression(inner)) inner = inner.expression;
        return inner;
    };
    const a = strip(en);
    const b = strip(de);
    if (
        ts.isConditionalExpression(a) &&
        ts.isConditionalExpression(b) &&
        a.condition.getText() === b.condition.getText()
    ) {
        const yes = readPair(a.whenTrue, b.whenTrue);
        const no = readPair(a.whenFalse, b.whenFalse);
        return yes && no ? [...yes, ...no] : null;
    }
    const left = readString(a);
    const right = readString(b);
    return left && right ? [{ en: left, de: right }] : null;
}

/** @param {ts.PropertyName | undefined} name */
const propertyName = name => (name && (ts.isIdentifier(name) || ts.isStringLiteralLike(name)) ? name.text : "");

/**
 * Where a text sits, for the translator: the ids and property names around it ("round > explain").
 * @param {ts.Node} node
 */
function roleOf(node) {
    /** @type {string[]} */
    const parts = [];
    for (let at = node.parent; at && parts.length < 7; at = at.parent) {
        if (ts.isPropertyAssignment(at)) parts.unshift(propertyName(at.name));
        else if (ts.isObjectLiteralExpression(at)) {
            const id = at.properties.find(entry => ts.isPropertyAssignment(entry) && propertyName(entry.name) === "id");
            if (id && ts.isPropertyAssignment(id) && ts.isStringLiteralLike(id.initializer))
                parts.unshift(`#${id.initializer.text}`);
        } else if (ts.isCallExpression(at)) {
            const callee = at.expression.getText();
            const first = at.arguments[0];
            if (first && ts.isStringLiteralLike(first) && first !== node && /^[a-z0-9-]{1,48}$/.test(first.text))
                parts.unshift(`${callee}(${first.text})`);
            else if (/^[a-z]\w{0,14}$/i.test(callee) && !HELPERS.has(callee)) parts.unshift(callee);
        } else if (ts.isVariableDeclaration(at) && ts.isIdentifier(at.name)) parts.unshift(at.name.text);
    }
    return parts.filter(Boolean).join(" > ");
}

/** @param {ts.Node} node */
const insideFunction = node => {
    for (let at = node.parent; at; at = at.parent) if (ts.isFunctionLike(at)) return true;
    return false;
};

/**
 * @param {string} appRoot what file names are relative to
 * @param {string[]} files
 * @returns {{ pairs: (Omit<TextEntry, "id">)[], positions: Map<string, { file: string, line: number, role: string }>, unresolved: Unresolved[] }}
 */
function readSource(appRoot, files) {
    /** @type {(Omit<TextEntry, "id">)[]} */
    const pairs = [];
    /** @type {Map<string, { file: string, line: number, role: string }>} */
    const positions = new Map();
    /** @type {Unresolved[]} */
    const unresolved = [];
    for (const full of files) {
        const file = path.relative(appRoot, full);
        const kind = full.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
        const source = ts.createSourceFile(full, fs.readFileSync(full, "utf8"), ts.ScriptTarget.Latest, true, kind);
        const lineOf = (/** @type {ts.Node} */ node) => source.getLineAndCharacterOfPosition(node.getStart()).line + 1;

        /** @param {ts.Expression} en @param {ts.Expression} de @param {ts.Node} node @param {string | undefined} context */
        const take = (en, de, node, context) => {
            const read = readPair(en, de);
            if (read) {
                for (const pair of read) {
                    pairs.push({
                        en: pair.en.text,
                        de: pair.de.text,
                        ...(context === undefined ? {} : { context }),
                        ...(pair.en.values ? { values: pair.en.values } : {}),
                        file,
                        line: lineOf(node),
                        role: roleOf(node),
                    });
                }
                return;
            }
            // Parameters passed on by a helper: the words are in its calls, which running the content finds
            if (ts.isIdentifier(en) || ts.isElementAccessExpression(en) || ts.isPropertyAccessExpression(en)) return;
            // Built once when the module loads: running the content finds the finished words
            if (!insideFunction(node)) return;
            unresolved.push({
                file,
                line: lineOf(node),
                why: "words and values are mixed: write m`…` or split the sentence",
                code: node.getText().slice(0, 160),
            });
        };

        /** @param {ts.Node} node */
        const visit = node => {
            if (ts.isStringLiteralLike(node) && !positions.has(node.text))
                positions.set(node.text, { file, line: lineOf(node), role: roleOf(node) });
            if (
                ts.isCallExpression(node) &&
                ts.isIdentifier(node.expression) &&
                HELPERS.has(node.expression.text) &&
                node.arguments.length >= 2
            ) {
                const [en, de, context] = node.arguments;
                if (en && de) take(en, de, node, context && ts.isStringLiteralLike(context) ? context.text : undefined);
            }
            if (ts.isObjectLiteralExpression(node)) {
                /** @param {string} name */
                const value = name => {
                    const found = node.properties.find(
                        entry => ts.isPropertyAssignment(entry) && propertyName(entry.name) === name,
                    );
                    return found && ts.isPropertyAssignment(found) ? found.initializer : undefined;
                };
                const en = value("en");
                const de = value("de");
                const context = value("context");
                const textual = (/** @type {ts.Expression} */ entry) =>
                    ts.isStringLiteralLike(entry) ||
                    ts.isTemplateExpression(entry) ||
                    ts.isTaggedTemplateExpression(entry) ||
                    ts.isBinaryExpression(entry) ||
                    ts.isConditionalExpression(entry);
                // With another language beside them its author keeps every language there, or it is no text at all.
                const more = ["es", "fr", "tr"].some(name => value(name));
                if (en && de && textual(en) && textual(de) && !value("same") && !more) {
                    take(en, de, node, context && ts.isStringLiteralLike(context) ? context.text : undefined);
                }
            }
            ts.forEachChild(node, visit);
        };
        visit(source);
    }
    return { pairs, positions, unresolved };
}

/** The catalogs are what this tool writes; the content must load before they exist. @type {import("esbuild").Plugin} */
const withoutCatalogs = {
    name: "without-catalogs",
    setup(bundle) {
        bundle.onResolve({ filter: /\.json$/ }, args =>
            /[\\/]locales$/.test(args.resolveDir) ? { path: args.path, namespace: "no-catalog" } : undefined,
        );
        bundle.onLoad({ filter: /.*/, namespace: "no-catalog" }, () => ({ contents: "{}", loader: "json" }));
    },
};

/** The app's modules that hold no components. @param {string} src */
const contentFiles = src =>
    filesIn(src, /\.ts$/).filter(file => {
        const name = path.relative(src, file).split(path.sep).join("/");
        return !/^(?:app|components|contexts|hooks)\//.test(name) && !/(?:^|\/)env\.|worker/i.test(name);
    });

/**
 * Bundles modules and loads them.
 * @param {string} src what the modules are named relative to
 * @param {string[]} files
 */
async function runContent(src, files) {
    const names = files.map(file => path.relative(src, file).split(path.sep).join("/"));
    const contents = [
        ...files.map((file, index) => `import * as m${index} from ${JSON.stringify(file)};`),
        `export { textId, messagePattern } from "@mastery/i18n/text";`,
        `export const modules = { ${names.map((name, index) => `${JSON.stringify(name)}: m${index}`).join(", ")} };`,
    ].join("\n");
    const out = fs.mkdtempSync(path.join(os.tmpdir(), "mastery-i18n-"));
    const outfile = path.join(out, "content.cjs");
    try {
        await build({
            stdin: { contents, resolveDir: src, loader: "ts" },
            bundle: true,
            platform: "node",
            format: "cjs",
            outfile,
            tsconfig: path.join(src, "..", "tsconfig.json"),
            jsx: "automatic",
            loader: { ".wasm": "empty", ".css": "empty" },
            plugins: [withoutCatalogs],
            logLevel: "error",
            // The bundle lives outside the repository: what stays external is resolved from here
            packages: "bundle",
            define: { "process.env.NODE_ENV": '"production"' },
        });
        return createRequire(import.meta.url)(outfile);
    } finally {
        fs.rmSync(out, { recursive: true, force: true });
    }
}

/**
 * @param {Record<string, Record<string, unknown>>} modules
 * @returns {{ en: string, de: string, context?: string, module: string, trail: string }[]}
 */
function walkContent(modules) {
    /** @type {{ en: string, de: string, context?: string, module: string, trail: string }[]} */
    const found = [];
    const seen = new Set();
    /** @param {unknown} value @param {string} module @param {string} trail */
    const go = (value, module, trail) => {
        if (!value || typeof value !== "object" || seen.has(value)) return;
        seen.add(value);
        const text = /** @type {Record<string, unknown>} */ (value);
        if (typeof text.en === "string" && typeof text.de === "string") {
            // A text built from a message is translated by its pattern, which the source shows
            if (!text.same && !text.message) {
                found.push({
                    en: text.en,
                    de: text.de,
                    ...(typeof text.context === "string" ? { context: text.context } : {}),
                    module,
                    trail,
                });
            }
            return;
        }
        if (value instanceof Map || value instanceof Set) {
            for (const entry of value) go(entry, module, trail);
            return;
        }
        const id = typeof text.id === "string" ? `#${text.id}` : "";
        for (const [key, inner] of Object.entries(text)) {
            const step = /^\d+$/.test(key) ? "" : key;
            go(inner, module, [trail, id, step].filter(Boolean).join(" > "));
        }
    };
    for (const [name, exports] of Object.entries(modules)) {
        if (/^translations\/(?:en|de)\.ts$/.test(name)) continue;
        for (const [key, value] of Object.entries(exports)) go(value, name, key);
    }
    return found;
}

/**
 * Only code, numbers or symbols: nothing a translator could change. Words inside code are a text where
 * the author translated them ("`grep WORD FILE`", "`description: Helps with PDFs.`").
 *
 * @param {string} text @param {string} [de] the German version
 */
export function isUntranslatable(text, de = text) {
    if (text !== de && /`[^`]*\p{L}{2,}/u.test(text)) return false;
    const words = text
        .replace(/`[^`]*`/g, " ")
        .replace(/(?<!\\)\$[^$]+(?<!\\)\$/g, " ")
        .replace(/⟦\d+⟧/g, " ")
        .replace(/\{\w+\}/g, " ");
    return !/\p{L}{2,}/u.test(words) && !/\\text\{[^}]*\p{L}{2,}/u.test(text);
}

/** The folder whose catalogs hold the strings of the shared packages. */
export const SHARED_ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");

/** The shared packages' own string tables: the prefix of their keys, the module, its English and German export. */
const SHARED_TABLES = /** @type {const} */ ([
    ["app", "app/src/strings.ts", "appStringsEn", "appStringsDe"],
    ["account", "account/src/strings.ts", "accountStringsEn", "accountStringsDe"],
    ["pwa", "pwa/src/client/strings.ts", "pwaStringsEn", "pwaStringsDe"],
]);

/** Files of the shared packages without texts for the catalogs: the AI tutor keeps its own (aiStrings.ts). */
const SHARED_SKIP = /[\\/](?:[aA]i[A-Z]\w*|speech)\.tsx?$/;

/**
 * The same for the packages every app shares.
 * @returns {Promise<Collected>}
 */
async function collectSharedTexts() {
    const packages = path.join(SHARED_ROOT, "..");
    const files = ["app", "account", "pwa", "ui"]
        .flatMap(name => filesIn(path.join(packages, name, "src"), /\.tsx?$/))
        .filter(file => !SHARED_SKIP.test(file));
    const { pairs, unresolved } = readSource(packages, files);
    const { modules, textId } = await runContent(
        path.join(SHARED_ROOT, "src"),
        SHARED_TABLES.map(([, file]) => path.join(packages, file)),
    );
    const ui = SHARED_TABLES.flatMap(([prefix, file, enName, deName]) => {
        const module =
            modules[path.relative(path.join(SHARED_ROOT, "src"), path.join(packages, file)).split(path.sep).join("/")];
        return Object.entries(module[enName]).map(([key, en]) => ({
            key: `${prefix}:${key}`,
            en: String(en),
            de: String(module[deName][key] ?? ""),
        }));
    });
    /** @type {Map<string, TextEntry>} */
    const entries = new Map();
    for (const entry of pairs) {
        if (isUntranslatable(entry.en, entry.de)) continue;
        const id = textId(entry.en, entry.context);
        if (!entries.has(id)) entries.set(id, { id, ...entry });
    }
    return { ui, text: [...entries.values()], unresolved };
}

/**
 * Every string of the app that needs a translation, in the order of the source files.
 * @param {string} appRoot absolute path of the app's folder, or `SHARED_ROOT`
 * @returns {Promise<Collected>}
 */
export async function collectTexts(appRoot) {
    if (path.resolve(appRoot) === path.resolve(SHARED_ROOT)) return collectSharedTexts();
    const src = path.join(appRoot, "src");
    const { pairs, positions, unresolved } = readSource(appRoot, filesIn(src, /\.tsx?$/));
    const { modules, textId } = await runContent(src, contentFiles(src));

    /** @type {Map<string, TextEntry>} */
    const entries = new Map();
    /** @param {Omit<TextEntry, "id">} entry */
    const add = entry => {
        if (isUntranslatable(entry.en, entry.de)) return;
        const id = textId(entry.en, entry.context);
        const known = entries.get(id);
        if (known) {
            if (known.en !== entry.en)
                throw new Error(
                    `Two texts share the id ${id}: ${JSON.stringify(known.en)} and ${JSON.stringify(entry.en)}`,
                );
            return;
        }
        entries.set(id, { id, ...entry });
    };
    pairs.forEach(add);
    // What the content takes over from a shared package (the hub lists every app) comes with the shared catalogs
    const shared = JSON.parse(fs.readFileSync(path.join(SHARED_ROOT, "src", "locales", "source.json"), "utf8")).text;
    for (const { module, trail, ...text } of walkContent(modules)) {
        const at = positions.get(text.en);
        if (!at && textId(text.en, text.context) in shared) continue;
        add({ ...text, file: at?.file ?? `src/${module}`, line: at?.line ?? 0, role: at?.role || trail });
    }

    const en = modules["translations/en.ts"]?.en ?? {};
    const de = modules["translations/de.ts"]?.de ?? {};
    const ui = Object.entries(en)
        .filter(([, text]) => typeof text === "string")
        .map(([key, text]) => ({ key, en: String(text), de: String(de[key] ?? "") }));

    const text = [...entries.values()].sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line);
    return { ui, text, unresolved };
}
