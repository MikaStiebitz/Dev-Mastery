import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AchievementsPage } from "~/components/achievements/AchievementsPage";
import { courseLevels, findCourse } from "~/content";
import { levelsBefore } from "~/content/legacy";
import { LanguageProvider } from "~/contexts/LanguageContext";
import {
    CERTIFICATE_ISSUED_KEY,
    CERTIFICATE_KEPT_KEY,
    getCertificate,
    isCertificateKept,
    rememberCertificate,
} from "~/lib/certificate";
import { EXAM_RESULTS_KEY } from "~/lib/exam/results";
import { EMPTY_PROGRESS, PROGRESS_KEY, type Progress } from "~/lib/progress";
import { de } from "~/translations/de";

vi.mock("next/navigation", () => ({
    usePathname: () => "/achievements/",
    useSearchParams: () => new URLSearchParams(),
}));

const beginner = findCourse("beginner")!;
const levelIds = courseLevels(beginner).map(entry => entry.level.id);

const progressWith = (ids: readonly string[]): Progress => ({
    version: 1,
    levels: Object.fromEntries(ids.map(id => [id, { stars: 3, at: "2026-12-07T00:00:00.000Z" }])),
});

const passedBeginner = {
    beginner: {
        passed: true,
        passedAt: "2026-12-07T10:00:00.000Z",
        bestSolved: 4,
        total: 4,
        bestPassDurationMs: 60_000,
        attempts: 1,
        lastTaskIds: [],
        lastSolved: 4,
        lastPassed: true,
    },
};

beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe("kept certificates", () => {
    it("stay earned when the course grows after they were earned", () => {
        // A level added after the certificate is one not done yet. Not one of content/legacy.ts: those
        // count as done for a course finished before, so they would not show the growth.
        const grown = progressWith(levelIds.filter(id => id !== "delete"));
        expect(getCertificate(beginner, grown, {}, false).earned).toBe(false);
        const kept = getCertificate(beginner, grown, {}, true);
        expect(kept).toMatchObject({ earned: true, levelsComplete: false, examPending: false });
        expect(kept.levelsCertified).toBe(levelIds.length - 1);
    });

    it("count a course finished before the three-course release as done, exam and all", () => {
        const before = progressWith(levelsBefore(levelIds));
        // The exam opens without the new levels, and a passed exam earns the certificate.
        expect(getCertificate(beginner, before, {}, false)).toMatchObject({ levelsComplete: true, examPending: true });
        const earned = getCertificate(beginner, before, passedBeginner, false);
        expect(earned).toMatchObject({ earned: true, levelsCertified: levelsBefore(levelIds).length });
    });

    it("are remembered once, and an issued certificate counts as kept", () => {
        expect(isCertificateKept("beginner")).toBe(false);
        rememberCertificate("beginner");
        rememberCertificate("beginner");
        expect(JSON.parse(localStorage.getItem(CERTIFICATE_KEPT_KEY)!)).toEqual(["beginner"]);
        expect(isCertificateKept("beginner")).toBe(true);

        localStorage.setItem(
            CERTIFICATE_ISSUED_KEY,
            JSON.stringify({ "sql-advanced": { date: "2026-12-07", name: "Ada" } }),
        );
        expect(isCertificateKept("sql-advanced")).toBe(true);
        localStorage.setItem(CERTIFICATE_KEPT_KEY, "{broken");
        expect(isCertificateKept("beginner")).toBe(false);
    });

    it("never come from nothing", () => {
        expect(getCertificate(beginner, EMPTY_PROGRESS, passedBeginner).earned).toBe(false);
    });
});

function renderPage() {
    localStorage.setItem("sql-mastery-language", "de");
    localStorage.setItem("sql-mastery-language-explicit", "1");
    return render(
        <LanguageProvider>
            <AchievementsPage />
        </LanguageProvider>,
    );
}

describe("certificates on the achievements page", () => {
    it("shows every course with its progress and the way on", async () => {
        localStorage.setItem(PROGRESS_KEY, JSON.stringify(progressWith(levelIds.slice(0, 2))));
        renderPage();
        const row = await screen.findByTestId("certificate-beginner");
        expect(row).toHaveAttribute("data-earned", "false");
        expect(within(row).getByText(`2 von ${levelIds.length} Leveln`)).toBeInTheDocument();
        expect(within(row).getByRole("link", { name: de["achievements.certs.continue"] })).toHaveAttribute(
            "href",
            expect.stringMatching(new RegExp(`^/levels/${levelIds[2]}/?$`)),
        );
        const advanced = screen.getByTestId("certificate-sql-advanced");
        expect(advanced).toHaveAttribute("data-earned", "false");
        // Still locked: the way on is the course map, which says what opens it, not a locked level.
        expect(within(advanced).queryByRole("link", { name: de["achievements.certs.start"] })).toBeNull();
        expect(within(advanced).getByRole("link", { name: de["achievements.certs.locked"] })).toHaveAttribute(
            "href",
            "/?course=sql-advanced#course",
        );
    });

    it("points to the exam once every level is done", async () => {
        localStorage.setItem(PROGRESS_KEY, JSON.stringify(progressWith(levelIds)));
        renderPage();
        const row = await screen.findByTestId("certificate-beginner");
        expect(within(row).getByText(de["achievements.certs.pending"])).toBeInTheDocument();
        expect(within(row).getByRole("link", { name: de["achievements.certs.exam"] })).toHaveAttribute(
            "href",
            expect.stringMatching(/^\/exam\/beginner\/?$/),
        );
    });

    it("opens an earned certificate right here, and remembers it", async () => {
        localStorage.setItem(PROGRESS_KEY, JSON.stringify(progressWith(levelIds)));
        localStorage.setItem(EXAM_RESULTS_KEY, JSON.stringify(passedBeginner));
        renderPage();
        const row = await screen.findByTestId("certificate-beginner");
        expect(row).toHaveAttribute("data-earned", "true");
        fireEvent.click(within(row).getByRole("button", { name: de["achievements.certs.show"] }));
        expect(within(row).getByLabelText(de["cert.name"])).toBeInTheDocument();
        expect(within(row).getByRole("button", { name: de["cert.download"] })).toBeInTheDocument();
        expect(JSON.parse(localStorage.getItem(CERTIFICATE_KEPT_KEY)!)).toEqual(["beginner"]);
    });

    it("keeps a remembered certificate when new levels arrive", async () => {
        localStorage.setItem(PROGRESS_KEY, JSON.stringify(progressWith(levelIds.filter(id => id !== "delete"))));
        localStorage.setItem(CERTIFICATE_KEPT_KEY, JSON.stringify(["beginner"]));
        renderPage();
        const row = await screen.findByTestId("certificate-beginner");
        expect(row).toHaveAttribute("data-earned", "true");
        expect(within(row).getByText(/Neue Level seit deinem Zertifikat: 1\./)).toBeInTheDocument();
    });
});
