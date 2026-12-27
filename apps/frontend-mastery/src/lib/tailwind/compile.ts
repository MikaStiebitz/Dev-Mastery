import { L, same, type Localized } from "@mastery/i18n/text";

import { TAILWIND_INDEX_CSS } from "./source.generated";

/**
 * Tailwind v4 in the browser, offline: `compile()` from the `tailwindcss` package turns the learner's
 * class names into CSS, the way the CLI would. The theme, preflight and utilities come from the
 * stylesheet vendored by `scripts/vendor-tailwind.mjs`, so nothing is fetched. The engine is loaded
 * when the first Tailwind level opens, so the CSS levels never pay for it.
 */

type Compiler = { build(candidates: string[]): string };
type CompileFn = (css: string, options?: Record<string, unknown>) => Promise<Compiler>;

let compileFn: Promise<CompileFn> | null = null;

function loadCompile(): Promise<CompileFn> {
    compileFn ??= import("tailwindcss").then(module => module.compile as unknown as CompileFn);
    return compileFn;
}

/** Every class name in the page's `class` attributes: the candidates Tailwind is asked to build. */
export function extractCandidates(html: string): string[] {
    const found = new Set<string>();
    const attribute = /\bclass(?:Name)?\s*=\s*(?:"([^"]*)"|'([^']*)')/gi;
    for (let match = attribute.exec(html); match; match = attribute.exec(html)) {
        for (const name of (match[1] ?? match[2] ?? "").split(/\s+/)) if (name) found.add(name);
    }
    return [...found];
}

/** The imports Tailwind could make from a file system or the network. None are available here. */
const FORBIDDEN = /@(import|plugin|config|source)\b/;

/** `text` is for the learner; what Tailwind's own compiler reports exists only in its English. */
export class TailwindError extends Error {
    constructor(readonly text: Localized) {
        super(text.en);
    }
}

const NO_FILES = L(
    "`@import`, `@plugin`, `@config` and `@source` are not available in the sandbox.",
    "`@import`, `@plugin`, `@config` und `@source` gibt es in der Sandbox nicht.",
);
const NO_IMPORTS = L("Imports are not available in the sandbox.", "Importe gibt es in der Sandbox nicht.");
const NO_PLUGINS = L("Plugins are not available in the sandbox.", "Plugins gibt es in der Sandbox nicht.");

/**
 * The CSS for a page: Tailwind's theme and preflight, the learner's own stylesheet (`@theme`,
 * `@apply`, `@utility`, ...) and the utilities the markup uses.
 */
export async function compileTailwind(html: string, userCss: string): Promise<string> {
    if (FORBIDDEN.test(userCss)) throw new TailwindError(NO_FILES);
    const compile = await loadCompile();
    try {
        const compiler = await compile(`${TAILWIND_INDEX_CSS}\n${userCss}`, {
            loadStylesheet: () => Promise.reject(new TailwindError(NO_IMPORTS)),
            loadModule: () => Promise.reject(new TailwindError(NO_PLUGINS)),
        });
        return compiler.build(extractCandidates(html));
    } catch (error) {
        throw error instanceof TailwindError
            ? error
            : new TailwindError(same(error instanceof Error ? error.message : String(error)));
    }
}
