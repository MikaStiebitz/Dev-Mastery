/**
 * The accessibility side of the grader: what a screen reader and a keyboard would get from the
 * learner's page, read from the preview's DOM.
 *
 * Browsers do not hand their accessibility tree to a page, so this is a compact version of the rules
 * (accname, HTML-AAM, WCAG's contrast formula) for the elements the lessons use. The content tests
 * compare its names with Chrome's own. Nothing here runs or changes the learner's page.
 */

type Rgba = [number, number, number, number];

const styleOf = (el: Element) => el.ownerDocument.defaultView!.getComputedStyle(el);

const squash = (text: string) => text.replace(/\s+/g, " ").trim();

/** Not rendered at all, or taken away from assistive technology. */
function isHidden(el: Element): boolean {
    if (styleOf(el).visibility !== "visible") return true;
    for (let node: Element | null = el; node; node = node.parentElement) {
        if (node.getAttribute("aria-hidden") === "true" || node.hasAttribute("inert")) return true;
        if (styleOf(node).display === "none") return true;
    }
    return false;
}

// ── Names ──────────────────────────────────────────────────────────────────────────────────────────

/** The elements whose name is the text inside them. */
const NAMED_BY_CONTENT = /^(A|BUTTON|SUMMARY|H[1-6]|TD|TH|OPTION)$/;

const attribute = (el: Element, name: string) => squash(el.getAttribute(name) ?? "");

function referenced(el: Element, name: string): Element[] {
    return attribute(el, name)
        .split(" ")
        .flatMap(id => el.ownerDocument.getElementById(id) ?? []);
}

/** What an element contributes to the name around it: its own name, else its text and children. */
function textOf(el: Element, seeHidden: boolean, skip: Element | null): string {
    if (el === skip) return "";
    if (/^(SCRIPT|STYLE|TEMPLATE)$/.test(el.tagName)) return "";
    if (!seeHidden && isHidden(el)) return "";
    const label = attribute(el, "aria-label");
    if (label) return label;
    if (el.tagName === "IMG") return attribute(el, "alt");
    if (el.tagName === "svg") return squash(el.querySelector(":scope > title")?.textContent ?? "");
    if (el.tagName === "INPUT" || el.tagName === "SELECT" || el.tagName === "TEXTAREA") return "";
    if (el.tagName === "BR") return " ";
    let text = "";
    for (const node of el.childNodes) {
        if (node.nodeType === 3) text += node.textContent ?? "";
        else if (node.nodeType === 1) {
            const child = node as Element;
            const part = textOf(child, seeHidden, skip);
            // Boxes of their own are separate words; an inline <b> inside a word is not.
            text += styleOf(child).display.startsWith("inline") && child.tagName !== "IMG" ? part : ` ${part} `;
        }
    }
    return squash(text);
}

/** The text of the `<label>` elements of a form control. */
function labelText(el: Element): string {
    const labels = (el as Element & { labels?: NodeListOf<Element> | null }).labels;
    return squash([...(labels ?? [])].map(label => textOf(label, false, el)).join(" "));
}

/** The name the element's own HTML gives it, without ARIA. */
function nativeName(el: Element): string {
    const tag = el.tagName;
    if (tag === "IMG" || tag === "AREA") return attribute(el, "alt");
    if (tag === "INPUT") {
        const type = (el.getAttribute("type") ?? "text").toLowerCase();
        if (type === "button" || type === "submit" || type === "reset") {
            return (
                labelText(el) ||
                attribute(el, "value") ||
                (type === "submit" ? "Submit" : type === "reset" ? "Reset" : "")
            );
        }
        if (type === "image") return attribute(el, "alt");
        return labelText(el);
    }
    if (tag === "SELECT" || tag === "TEXTAREA") return labelText(el);
    // A figure gets no name from its caption: Chrome gives it none either.
    const own = tag === "FIELDSET" ? "legend" : tag === "TABLE" ? "caption" : null;
    if (own) {
        const child = el.querySelector(`:scope > ${own}`);
        return child ? textOf(child, false, null) : "";
    }
    if (tag === "svg") return squash(el.querySelector(":scope > title")?.textContent ?? "");
    return "";
}

/** The accessible name: empty when a screen reader would have nothing to say. */
export function accessibleName(el: Element): string {
    if (isHidden(el)) return "";
    // A label that is referenced counts even when it is hidden itself.
    const byIds = squash(
        referenced(el, "aria-labelledby")
            .map(ref => textOf(ref, isHidden(ref), null))
            .join(" "),
    );
    if (byIds) return byIds;
    const label = attribute(el, "aria-label");
    if (label) return label;
    const native = nativeName(el);
    if (native) return native;
    const role = attribute(el, "role");
    if (NAMED_BY_CONTENT.test(el.tagName) || /^(button|link|heading|tab|menuitem)$/.test(role)) {
        return textOf(el, false, null);
    }
    return "";
}

export function accessibleDescription(el: Element): string {
    if (isHidden(el)) return "";
    return squash(
        referenced(el, "aria-describedby")
            .map(ref => textOf(ref, isHidden(ref), null))
            .join(" "),
    );
}

export function hasVisibleLabel(el: Element): boolean {
    return !isHidden(el) && labelText(el) !== "";
}

// ── Headings ───────────────────────────────────────────────────────────────────────────────────────

export interface HeadingProblem {
    problem: "none" | "several" | "first" | "skip" | "empty";
    /** The heading level at fault, and the one before it. */
    level: number;
    after: number;
}

export function headingProblem(doc: Document): HeadingProblem | null {
    const headings = [...doc.body.querySelectorAll("h1, h2, h3, h4, h5, h6")].filter(el => !isHidden(el));
    const levels = headings.map(el => Number(el.tagName[1]));
    const ones = levels.filter(level => level === 1).length;
    if (ones === 0) return { problem: "none", level: 1, after: 0 };
    if (ones > 1) return { problem: "several", level: 1, after: 0 };
    if (levels[0] !== 1) return { problem: "first", level: levels[0]!, after: 0 };
    for (const [index, level] of levels.entries()) {
        if (!textOf(headings[index]!, false, null)) return { problem: "empty", level, after: 0 };
        const before = levels[index - 1] ?? 0;
        if (level > before + 1) return { problem: "skip", level, after: before };
    }
    return null;
}

// ── Keyboard ───────────────────────────────────────────────────────────────────────────────────────

/** The elements the Tab key can stop at without any `tabindex`. */
const NATIVE_STOPS =
    "a[href], area[href], button, input:not([type=hidden]), select, textarea, details > summary:first-of-type";

export function isTabbable(el: Element): boolean {
    const index = el.getAttribute("tabindex");
    const number = index === null || index.trim() === "" ? null : Number.parseInt(index, 10);
    if (number !== null && number < 0) return false;
    if (!(number !== null && !Number.isNaN(number)) && !el.matches(NATIVE_STOPS)) return false;
    if (el.matches(":disabled") || el.closest("[inert]")) return false;
    // Unlike a screen reader, the keyboard also reaches what `aria-hidden` covers.
    if (styleOf(el).visibility !== "visible") return false;
    for (let node: Element | null = el; node; node = node.parentElement) {
        if (styleOf(node).display === "none") return false;
    }
    return true;
}

/** Where the first press of Tab lands: positive `tabindex` first, then page order. */
export function firstTabbable(doc: Document): Element | null {
    const stops = [...doc.body.querySelectorAll("*")].filter(isTabbable);
    const ranked = stops
        .map(el => [el, Number(el.getAttribute("tabindex") ?? 0)] as const)
        .filter(([, index]) => index > 0)
        .sort((a, b) => a[1] - b[1]);
    return ranked[0]?.[0] ?? stops[0] ?? null;
}

// ── Contrast ───────────────────────────────────────────────────────────────────────────────────────

/** `top` painted over an opaque `below`. */
function over(top: Rgba, below: Rgba): Rgba {
    const alpha = top[3];
    const mix = (i: 0 | 1 | 2) => top[i] * alpha + below[i] * (1 - alpha);
    return [mix(0), mix(1), mix(2), 1];
}

function luminance([r, g, b]: Rgba): number {
    const linear = (channel: number) => {
        const c = channel / 255;
        return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
}

export function ratio(a: Rgba, b: Rgba): number {
    const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
    return (light + 0.05) / (dark + 0.05);
}

/**
 * The contrast of an element's text against the colours behind it (its own background and those of
 * its ancestors, on the white page), or why it has no number.
 */
export function contrastOf(
    el: Element,
    toRgba: (value: string) => Rgba | null,
): { ratio: number; large: boolean } | "hidden" | "image" {
    const style = styleOf(el);
    const size = Number.parseFloat(style.fontSize);
    if (isHidden(el) || size < 1 || !squash(el.textContent ?? "")) return "hidden";
    const layers: Rgba[] = [];
    let opacity = 1;
    for (let node: Element | null = el; node; node = node.parentElement) {
        const own = styleOf(node);
        opacity *= Number(own.opacity);
        if (layers.some(layer => layer[3] === 1)) continue;
        if (own.backgroundImage !== "none") return "image";
        const colour = toRgba(own.backgroundColor);
        if (colour && colour[3] > 0) layers.push(colour);
    }
    const background = layers.reduceRight<Rgba>((below, layer) => over(layer, below), [255, 255, 255, 1]);
    const text = toRgba(style.color);
    if (!text || opacity === 0) return "hidden";
    const large = size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700);
    return { ratio: ratio(over([text[0], text[1], text[2], text[3] * opacity], background), background), large };
}
