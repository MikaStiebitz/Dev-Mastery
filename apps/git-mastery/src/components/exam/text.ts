import { isolateRuns } from "@mastery/i18n/bidi";

/**
 * Writing direction for the exam's prose, by the rule the emergency finder follows: the app around
 * it does not switch to right-to-left yet, but briefs, rules and results are running text, so Persian
 * readers get them the right way round. The terminal stays left to right, as code does.
 */
export { textDirection } from "~/lib/rescue/links";

/**
 * Fill `{name}` placeholders, every occurrence of each (unlike a single `String.replace`). With the
 * language, a Persian text gets the marks that keep values such as "3/10" and "1: title" in order.
 */
export function fill(template: string, params: Record<string, string | number>, language?: string): string {
    const filled = template.replace(/\{(\w+)\}/g, (match, name: string) =>
        Object.prototype.hasOwnProperty.call(params, name) ? String(params[name]) : match,
    );
    return language ? isolateRuns(filled, language) : filled;
}

/** "3 December 2026" in the reader's language, falling back to English for an unknown locale. */
export function formatExamDate(iso: string, language: string): string {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return iso;
    try {
        return date.toLocaleDateString(language, { day: "numeric", month: "long", year: "numeric" });
    } catch {
        return date.toLocaleDateString("en", { day: "numeric", month: "long", year: "numeric" });
    }
}
