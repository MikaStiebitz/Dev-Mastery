import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, expect, it, vi } from "vitest";

import { CertificatePage } from "~/components/certificate/CertificatePage";
import { ALL_LEVELS } from "~/content";
import { LanguageProvider } from "~/contexts/LanguageContext";

vi.mock("next/navigation", () => ({ usePathname: () => "/", useRouter: () => ({ push: () => {} }) }));
vi.mock("@mastery/app/certificate", async original => ({
    ...(await original<object>()),
    courseCertificate: () => ({ earnedAt: "2026-12-07T10:00:00Z", stars: 3, maxStars: 3, examPercent: 100 }),
}));

beforeAll(() => {
    window.matchMedia ??= () => ({ matches: false, addEventListener() {}, removeEventListener() {} }) as never;
});
afterEach(cleanup);

it("the example in the name field runs with the page, and a name with its own letters", () => {
    render(
        <LanguageProvider>
            <CertificatePage courseId={ALL_LEVELS[0]!.course.id} />
        </LanguageProvider>,
    );
    const field = screen.getByRole("textbox");
    expect(field).not.toHaveAttribute("dir");
    fireEvent.change(field, { target: { value: "مریم" } });
    expect(field).toHaveAttribute("dir", "auto");
});
