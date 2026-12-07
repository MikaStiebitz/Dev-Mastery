import "@testing-library/jest-dom/vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { CertificatePanel } from "~/components/exam/CertificatePanel";
import { courseLevels, findCourse } from "~/content";
import { LanguageProvider } from "~/contexts/LanguageContext";
import { certificateFacts, getCertificate, getIssued } from "~/lib/certificate";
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
        const caption = sqlShareAdapter.text(card(), t);
        expect(caption).toContain("SQL Fundamentals");
        expect(caption).toContain("4 of 4");
        expect(caption).not.toMatch(/\{\w+\}/);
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
