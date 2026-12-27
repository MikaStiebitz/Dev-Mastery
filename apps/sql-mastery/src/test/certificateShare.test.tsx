import "@testing-library/jest-dom/vitest";
import { withoutMarks } from "@mastery/i18n/bidi";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { existsSync } from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { CertificatePanel } from "~/components/exam/CertificatePanel";
import { courseLevels, findCourse } from "~/content";
import { LanguageProvider } from "~/contexts/LanguageContext";
import { certificateFacts, certificateText, getCertificate, getIssued, renderCertificate } from "~/lib/certificate";
import { sqlShareAdapter } from "~/lib/share/adapter";
import { kindOf, type CertificateShareCard } from "~/lib/share/kinds";
import { de } from "~/translations/de";
import { en } from "~/translations/en";

vi.mock("next/navigation", () => ({ usePathname: () => "/", useSearchParams: () => new URLSearchParams() }));

const beginner = findCourse("beginner")!;
const progress = {
    version: 1 as const,
    levels: Object.fromEntries(
        courseLevels(beginner).map(entry => [entry.level.id, { stars: 3 as const, at: "2026-01-01T00:00:00Z" }]),
    ),
};
const exams = { beginner: { passed: true, bestSolved: 4, total: 4, attempts: 1, lastTaskIds: [] } };
const certificate = () => getCertificate(beginner, progress, exams)!;
const card = (): CertificateShareCard => ({
    ...certificateFacts(certificate(), "Ada Lovelace", "2026-12-07"),
    kind: "certificate",
    courseName: "SQL Fundamentals",
});
const t = (key: string) => (en as Record<string, string>)[key] ?? key;

/** jsdom has no canvas: a context that records the text drawn is enough to catch unfilled placeholders. */
function recordingContext(texts: string[]) {
    const state: Record<string, unknown> = { font: "10px sans-serif" };
    return new Proxy(state, {
        get(target, prop: string) {
            if (prop in target) return target[prop];
            if (prop === "measureText") return (text: string) => ({ width: text.length * 6 });
            if (prop === "createLinearGradient" || prop === "createRadialGradient")
                return () => ({ addColorStop() {} });
            return (...args: unknown[]) => {
                if (prop === "fillText") texts.push(String(args[0]));
            };
        },
        set(target, prop: string, value) {
            target[prop] = value;
            return true;
        },
    });
}

let texts: string[] = [];
beforeEach(() => {
    texts = [];
    localStorage.clear();
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
        () => recordingContext(texts) as unknown as CanvasRenderingContext2D,
    );
    vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation(callback =>
        callback(new Blob(["png"], { type: "image/png" })),
    );
    vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockReturnValue("data:image/png;base64,");
    URL.createObjectURL ??= () => "blob:test";
    URL.revokeObjectURL ??= () => {};
});
afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
});

describe("the certificate share card", () => {
    it("offers the certificate first, then the social formats", () => {
        expect(kindOf(card()).formats?.(card())).toEqual(["certificate", "landscape", "square", "story"]);
    });

    it("names the file after the course and links to the site", () => {
        expect(sqlShareAdapter.filename(card(), "certificate")).toBe("sqlmastery-certificate-beginner.png");
        expect(kindOf(card()).url(card())).toBe("https://sqlmastery.app/");
        const caption = sqlShareAdapter.text(card(), t, "en");
        expect(caption).toContain("SQL Fundamentals");
        expect(caption).toContain("4 of 4");
        expect(caption).not.toMatch(/\{\w+\}/);
        expect(withoutMarks(sqlShareAdapter.text(card(), t, "fa"))).toContain("۴ of ۴");
    });

    it("has every string in both languages", () => {
        for (const format of ["certificate"]) {
            for (const dictionary of [en, de] as Record<string, string>[]) {
                expect(dictionary[`share.format.${format}`]).toBeTruthy();
                expect(dictionary[`share.format.hint.${format}`]).toBeTruthy();
            }
        }
    });

    for (const format of ["certificate", "landscape", "square", "story"]) {
        for (const [language, dictionary] of [
            ["en", en],
            ["de", de],
        ] as const) {
            it(`draws ${format} in ${language} with every placeholder filled`, async () => {
                const translate = (key: string) => (dictionary as Record<string, string>)[key] ?? key;
                const blob = await sqlShareAdapter.render(card(), format, { t: translate, language });
                expect(blob.size).toBeGreaterThan(0);
                expect(texts).toContain("Ada Lovelace");
                for (const drawn of texts) expect(drawn).not.toMatch(/\{\w+\}|^(share|cert)\./);
            });
        }
    }

    it("mirrors the certificate for Persian, and never sets Persian or Hindi words letter by letter", async () => {
        const placed: { text: string; x: number; direction: unknown }[] = [];
        vi.mocked(HTMLCanvasElement.prototype.getContext).mockImplementation(() => {
            const context = recordingContext(texts) as unknown as CanvasRenderingContext2D;
            const fillText = (text: string, x: number) => placed.push({ text, x, direction: context.direction });
            return Object.assign(context, { fillText });
        });
        const words = (language: string, seal: string, badge: string) =>
            certificateText(card(), key => ({ "cert.img.seal": seal, "cert.img.badge1": badge })[key] ?? key, language);
        const nameAt = () => placed.find(({ text }) => text === "Ada Lovelace")!;

        await renderCertificate(words("en", "SEAL", "BADGE"));
        expect(nameAt()).toMatchObject({ x: 150, direction: "ltr" });
        expect(placed.map(({ text }) => text)).not.toContain("BADGE");

        placed.length = 0;
        await renderCertificate(words("fa", "گواهی پایان دوره", "گواهی"));
        expect(nameAt()).toMatchObject({ x: 2000 - 150, direction: "rtl" });
        expect(placed.map(({ text }) => text)).toEqual(expect.arrayContaining(["گواهی", "پایان", "دوره"]));

        placed.length = 0;
        await renderCertificate(words("hi", "पाठ्यक्रम पूरा", "प्रमाणपत्र"));
        expect(nameAt()).toMatchObject({ x: 150, direction: "ltr" });
        expect(placed.map(({ text }) => text)).toEqual(expect.arrayContaining(["प्रमाणपत्र", "पाठ्यक्रम", "पूरा"]));
    });

    it("has the letters of Turkish names in the font of the name", async () => {
        const faces: { family: string; source: string; unicodeRange?: string }[] = [];
        vi.stubGlobal(
            "FontFace",
            class {
                constructor(family: string, source: string, descriptors: FontFaceDescriptors) {
                    faces.push({ family, source, unicodeRange: descriptors.unicodeRange });
                }
                load = async () => this;
            },
        );
        Object.defineProperty(document, "fonts", { configurable: true, value: { add() {} } });
        try {
            // The fonts load once per page, so this test takes a fresh copy of the module.
            vi.resetModules();
            const fresh = await import("~/lib/certificate");
            await fresh.renderCertificate(certificateText(card(), key => key, "tr"));
        } finally {
            vi.unstubAllGlobals();
            Reflect.deleteProperty(document, "fonts");
        }
        for (const { source } of faces) {
            expect(existsSync(path.join("public", /url\((.+)\)/.exec(source)![1]!)), source).toBe(true);
        }
        const covers = (range: string, letter: string) =>
            range.split(", ").some(part => {
                const [from, to] = part.slice(2).split("-");
                return letter.codePointAt(0)! >= parseInt(from!, 16) && letter.codePointAt(0)! <= parseInt(to!, 16);
            });
        const serif = faces.filter(({ family }) => family === "SM Certificate Serif");
        // The basic letters stay with the file they always came from
        expect(serif.filter(face => face.unicodeRange === undefined)).toHaveLength(1);
        for (const letter of "ğşİı") {
            expect(
                serif.some(({ unicodeRange }) => unicodeRange && covers(unicodeRange, letter)),
                letter,
            ).toBe(true);
        }
        for (const letter of "Aäöüé") {
            expect(
                serif.some(({ unicodeRange }) => unicodeRange && covers(unicodeRange, letter)),
                letter,
            ).toBe(false);
        }
    });

    it("dates the certificate in the calendar of the language", () => {
        const dated = (language: string) => certificateText(card(), key => key, language).date;
        expect(dated("en")).toBe("December 7, 2026");
        expect(dated("fa")).toBe("۱۶ آذر ۱۴۰۵");
    });

    it("puts the certificate's ID on the certificate image", async () => {
        await sqlShareAdapter.render(card(), "certificate", { t, language: "en" });
        expect(texts.some(text => /SM-BEG-[0-9A-Z]+/.test(text))).toBe(true);
    });
});

describe("the share button on the certificate", () => {
    it("appears once there is a name and opens the certificate dialog without issuing it", async () => {
        render(
            <LanguageProvider>
                <CertificatePanel certificate={certificate()} />
            </LanguageProvider>,
        );
        expect(screen.queryByRole("button", { name: en["share.button.certificate"] })).toBeNull();
        await act(async () => {
            fireEvent.change(screen.getByLabelText(en["cert.name"]), { target: { value: "Ada" } });
        });
        fireEvent.click(screen.getByRole("button", { name: en["share.button.certificate"] }));
        expect(await screen.findByText(en["share.dialog.title.certificate"])).toBeInTheDocument();
        expect((screen.getByLabelText("Caption") as HTMLTextAreaElement).value).toContain("SQL Fundamentals");
        // Only exporting the image issues the certificate, so opening the dialog leaves the name open.
        expect(getIssued("beginner")).toBeUndefined();
    });
});
