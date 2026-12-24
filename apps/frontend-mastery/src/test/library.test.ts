// @vitest-environment node
import { loadCatalogs } from "@mastery/i18n/testing";
import { localize } from "@mastery/i18n/text";
import type { Browser, Page } from "playwright-core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { COMPONENTS } from "~/content/components";
import { LINKS } from "~/content/inspiration";
import { RULE_SECTIONS } from "~/content/rules";
import type { Localized } from "~/content/types";
import { LANGUAGES } from "~/lib/languages";
import { catalogs } from "~/locales";

import { launchBrowser, openHarness, type Harness } from "./browser";

/** The gallery, the links and the rules: well formed, and every live demo really renders. */

let browser: Browser;
let page: Page;
let harness: Harness;
beforeAll(async () => {
    await loadCatalogs(catalogs);
    browser = await launchBrowser();
    ({ page, harness } = await openHarness(browser));
});
afterAll(async () => {
    await page?.close();
    await browser?.close();
});

const SLUG = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/;
function text(value: Localized, where: string) {
    for (const { code } of LANGUAGES)
        expect(localize(value, code).trim().length, `${where} ${code}`).toBeGreaterThan(0);
}

/** Something visible: the page has at least one element with a real box inside the body. */
const VISIBLE = [{ id: "visible", prompt: { en: "", de: "" }, checks: [{ kind: "exists", sel: "body *" }] }] as const;

describe("component gallery", () => {
    it("has components with unique slugs", () => {
        expect(COMPONENTS.length).toBeGreaterThanOrEqual(12);
        expect(new Set(COMPONENTS.map(c => c.id)).size).toBe(COMPONENTS.length);
    });
    for (const component of COMPONENTS) {
        it(`${component.id}: both variants render`, async () => {
            expect(component.id).toMatch(SLUG);
            text(component.title, `${component.id} title`);
            text(component.blurb, `${component.id} blurb`);
            for (const [engine, files] of [
                ["css", component.css],
                ["tailwind", component.tailwind],
            ] as const) {
                expect(files.html.trim().length, `${component.id} ${engine} html`).toBeGreaterThan(0);
                const out = await harness.gradeLevel(engine, files, VISIBLE as never, 480);
                expect(out.error, `${component.id} ${engine}`).toBeNull();
                expect(out.tasks[0]!.passed, `${component.id} ${engine} renders something`).toBe(true);
            }
            // The Tailwind variant must use utility classes, not hand-written CSS.
            expect(component.tailwind.html).toMatch(
                /class="[^"]*\b(p|px|py|flex|grid|rounded|text|bg|border|gap|w|h|inline-flex)-?/,
            );
        });
    }
});

describe("inspiration links", () => {
    it("has curated, unique https links", () => {
        expect(LINKS.length).toBeGreaterThanOrEqual(20);
        expect(new Set(LINKS.map(l => l.id)).size).toBe(LINKS.length);
        expect(new Set(LINKS.map(l => new URL(l.url).hostname)).size).toBe(LINKS.length);
        for (const link of LINKS) {
            expect(link.id).toMatch(SLUG);
            expect(link.url.startsWith("https://"), link.url).toBe(true);
            expect(() => new URL(link.url)).not.toThrow();
            expect(link.name.trim().length).toBeGreaterThan(0);
            text(link.blurb, `${link.id} blurb`);
        }
    });
});

describe("rules", () => {
    it("has sections covering the practice topics", () => {
        const topics = RULE_SECTIONS.map(section => section.id);
        for (const topic of ["accessibility", "contrast", "spacing", "typography", "motion", "performance"]) {
            expect(topics, topic).toContain(topic);
        }
        expect(new Set(RULE_SECTIONS.flatMap(s => s.rules.map(r => r.id))).size).toBe(
            RULE_SECTIONS.flatMap(s => s.rules).length,
        );
    });
    for (const section of RULE_SECTIONS) {
        it(`${section.id}: rules are well formed and demos render`, async () => {
            text(section.title, `${section.id} title`);
            text(section.intro, `${section.id} intro`);
            expect(section.rules.length).toBeGreaterThanOrEqual(3);
            for (const rule of section.rules) {
                text(rule.title, `${rule.id} title`);
                text(rule.body, `${rule.id} body`);
                if (rule.demo) {
                    for (const side of ["bad", "good"] as const) {
                        const out = await harness.gradeLevel("css", rule.demo[side], VISIBLE as never, 400);
                        expect(out.tasks[0]!.passed, `${rule.id} ${side} demo renders`).toBe(true);
                    }
                }
            }
        });
    }
});
