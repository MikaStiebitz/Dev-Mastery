import { SHARED_LANGUAGE_EXPLICIT_KEY, SHARED_LANGUAGE_KEY } from "@mastery/i18n/createI18n";
import { loadCatalogs } from "@mastery/i18n/testing";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { CertificatePage } from "~/components/certificate/CertificatePage";
import { QuizView } from "~/components/level/QuizView";
import { RichText } from "~/components/RichText";
import { ALL_LEVELS } from "~/content";
import { LanguageProvider } from "~/contexts/LanguageContext";
import { catalogs } from "~/locales";

vi.mock("next/navigation", () => ({ usePathname: () => "/", useRouter: () => ({ push: () => {} }) }));
vi.mock("@mastery/app/certificate", async original => ({
    ...(await original<object>()),
    courseCertificate: () => ({ earnedAt: "2026-12-07T10:00:00Z", stars: 3, maxStars: 3, examPercent: 100 }),
}));

/** A text that begins with a Latin word is still Persian: only the page knows which way it runs. */

const show = (node: ReactNode) => render(<LanguageProvider>{node}</LanguageProvider>);

beforeAll(() => {
    window.matchMedia ??= () => ({ matches: false, addEventListener() {}, removeEventListener() {} }) as never;
    return loadCatalogs(catalogs);
});
beforeEach(() => {
    localStorage.clear();
    localStorage.setItem(SHARED_LANGUAGE_KEY, "fa");
    localStorage.setItem(SHARED_LANGUAGE_EXPLICIT_KEY, "1");
});
afterEach(cleanup);

describe("the direction of a text", () => {
    it("is the page's for the answers of a quiz and for bold words", () => {
        const level = ALL_LEVELS.flatMap(entry => (entry.level.kind === "quiz" ? [entry.level] : []))[0]!;
        show(<QuizView level={level} onSolved={vi.fn()} />);
        const answers = screen.getAllByRole("radio");
        expect(answers.length).toBeGreaterThan(1);
        for (const answer of answers) expect(answer.querySelector("[dir='auto']")).toBeNull();
        cleanup();
        show(<RichText text="**POST /books یک کتاب می‌سازد.**" />);
        expect(document.querySelector("strong")).not.toHaveAttribute("dir");
    });

    it("is the page's for the example in the name field, and the name's own once there is one", () => {
        show(<CertificatePage courseId={ALL_LEVELS[0]!.course.id} />);
        const field = screen.getByRole("textbox");
        expect(field).not.toHaveAttribute("dir");
        fireEvent.change(field, { target: { value: "Ada" } });
        expect(field).toHaveAttribute("dir", "auto");
    });
});
