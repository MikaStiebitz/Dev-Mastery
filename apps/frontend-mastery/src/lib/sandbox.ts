import { same, type Localized } from "@mastery/i18n/text";

import type { Engine, Files } from "~/content/types";
import { SCENE } from "~/content/types";

import { withArt } from "./art";
import { compileTailwind, TailwindError } from "./tailwind/compile";

/**
 * The page the learner's code is rendered in: a sandboxed iframe's `srcdoc`.
 *
 * `sandbox="allow-same-origin"` without `allow-scripts` means the page can be styled and measured by
 * the app around it but cannot run code of its own, and the Content-Security-Policy keeps it from
 * loading anything: no network, no fonts, only inline styles and `data:` images.
 */

export const SANDBOX_ATTRIBUTE = "allow-same-origin";

const CSP = "default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:";

/**
 * A neutral start for the page, at zero specificity so any rule of the learner's beats it: a readable
 * font and a little room. Lessons about the default look of the browser reset it themselves.
 *
 * Two things keep the page the same on every device, because the checks compare against fixed numbers
 * and colours: the root font size is 16px whatever the browser's text size setting says (so `1rem` is
 * 16px for everyone), and a forced-colours mode (Windows contrast themes) does not repaint the page,
 * which is the learner's own work shown as a picture, not part of the app's interface.
 */
const BASE = `:where(html){font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;font-size:16px;line-height:1.45;color:#1b1b1f;forced-color-adjust:none}:where(body){background:#fff}`;

/**
 * `<base target="_blank">` keeps the preview on the learner's page: without it a click on a link in
 * the page (even `href="#main"`) would load the app itself into the frame, and the next check would
 * grade that. The sandbox allows no new windows, so the click does nothing.
 */
function documentWith(head: string, body: string): string {
    return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="${CSP}"><base target="_blank">${head}</head><body>${withArt(body)}</body></html>`;
}

/** The text of a `<style>` can not contain a closing tag; the learner's sheet never needs to. */
function safeCss(css: string): string {
    return css.replace(/<\/style/gi, "<\\/style");
}

export interface BuiltDocument {
    srcdoc: string;
    /** A Tailwind problem (a syntax error in the stylesheet), shown instead of the preview going blank. */
    error: Localized | null;
}

export async function buildDocument(engine: Engine, files: Files): Promise<BuiltDocument> {
    if (engine === "css") {
        return {
            // In a layer of its own, declared first: the learner's rules win even from inside their own
            // `@layer` (an unlayered rule beats every layered one, so `@layer base { html { color: red } }`
            // would otherwise lose to this neutral start).
            srcdoc: documentWith(
                `<style>@layer fm-base{${BASE}}</style><style>${safeCss(files.css)}</style>`,
                files.html,
            ),
            error: null,
        };
    }
    try {
        const css = await compileTailwind(files.html, files.css);
        return {
            // The same layer here: Tailwind's own base (line height 1.5) and `@layer base { body { … } }` win over it.
            srcdoc: documentWith(`<style>@layer fm-base{${BASE}}</style><style>${safeCss(css)}</style>`, files.html),
            error: null,
        };
    } catch (error) {
        const text =
            error instanceof TailwindError ? error.text : same(error instanceof Error ? error.message : String(error));
        return { srcdoc: documentWith(`<style>${BASE}</style>`, files.html), error: text };
    }
}

/**
 * A battle scene: exactly 400 × 300 px, the body is the canvas. The same markup is drawn into the
 * preview and (as a picture) into the score, so what you see is what is scored.
 */
export function sceneXhtml(files: Files): string {
    const base = `:where(html){display:block;width:${SCENE.width}px;height:${SCENE.height}px;overflow:hidden;background:#fff;font-size:16px;forced-color-adjust:none}:where(body){margin:0;width:${SCENE.width}px;height:${SCENE.height}px;overflow:hidden;position:relative}`;
    return `<html xmlns="http://www.w3.org/1999/xhtml"><head><style>${base}</style><style>${xmlText(files.css)}</style></head>${bodyXhtml(files.html)}</html>`;
}

/** Inside SVG the markup is parsed as XML, so `&` and `<` in the stylesheet are escaped. */
function xmlText(css: string): string {
    return css.replace(/&/g, "&amp;").replace(/</g, "&lt;");
}

/**
 * The learner's markup as well-formed XHTML. It is parsed the forgiving HTML way first (an unclosed
 * `<div>` or a bare `<br>` is fine) and written back out the strict XML way.
 */
export function bodyXhtml(html: string): string {
    const parsed = new DOMParser().parseFromString(`<!doctype html><body>${html}</body>`, "text/html");
    return new XMLSerializer().serializeToString(parsed.body).replace(/^<body\b[^>]*?(\/?)>/, "<body$1>");
}
