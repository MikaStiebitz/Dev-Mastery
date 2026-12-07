// @vitest-environment jsdom
import { mergeExtras, sanitizeExtras } from "@mastery/account/extras";
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ExtrasSyncRoot } from "~/components/account/ExtrasSyncRoot";
import { AuthProvider } from "~/contexts/AuthContext";
import type * as AccountApi from "~/lib/accountApi";
import { CERTIFICATE_ISSUED_STORAGE_KEY } from "~/lib/certificate";
import { KEPT_CERTIFICATES_STORAGE_KEY } from "~/lib/exam/status";
import { createGitExtrasSource, GIT_EXTRAS_APP } from "~/lib/extrasSync";
import { ProgressManager } from "~/models/ProgressManager";

import { findExtrasApp } from "../../../../../worker/src/extras";

/** The account's /v1/extras/git, merging like the Worker. */
const server = vi.hoisted(() => ({ stored: {} as unknown, posts: [] as unknown[] }));
const mocks = vi.hoisted(() => ({ call: vi.fn(), sync: vi.fn() }));

vi.mock("~/lib/accountApi", async importOriginal => ({
    ...(await importOriginal<typeof AccountApi>()),
    accountsEnabled: () => true,
    sync: mocks.sync,
    call: mocks.call,
}));

let progressManager: ProgressManager;
vi.mock("~/contexts/GameContext", () => ({
    useGameContext: () => ({ currentStage: "Intro", currentLevel: 1, progressManager }),
}));

const PASS = {
    passed: true,
    passedAt: "2026-12-01T10:00:00.000Z",
    bestSolved: 4,
    total: 4,
    bestPassDurationMs: 300_000,
    attempts: 2,
    lastTaskIds: ["a", "b"],
    lastSolved: 4,
    lastPassed: true,
};

beforeEach(() => {
    localStorage.clear();
    server.stored = {};
    server.posts = [];
    progressManager = new ProgressManager();
    mocks.sync.mockReset().mockResolvedValue({ ok: false, code: "network_error", status: 0, retryable: true });
    mocks.call.mockReset().mockImplementation(async (path: string, options: { body?: unknown }) => {
        if (path !== "/v1/extras/git") return { ok: false, code: "not_found", status: 404, retryable: false };
        server.posts.push(options.body);
        server.stored = mergeExtras(
            sanitizeExtras(server.stored, GIT_EXTRAS_APP),
            sanitizeExtras(options.body, GIT_EXTRAS_APP),
            GIT_EXTRAS_APP,
        );
        return { ok: true, ...(server.stored as object) };
    });
});

afterEach(() => {
    cleanup();
    localStorage.clear();
});

async function openSignedIn() {
    localStorage.setItem("git-game-token", "tok");
    localStorage.setItem("git-game-username", "ada");
    localStorage.setItem("git-game-role", "student");
    render(
        <AuthProvider>
            <ExtrasSyncRoot />
        </AuthProvider>,
    );
    await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 50));
    });
}

describe("Git Mastery's extras", () => {
    it("names the same courses as the Worker", () => {
        const worker = findExtrasApp("git")!;
        expect([...worker.courses].sort()).toEqual([...GIT_EXTRAS_APP.courses].sort());
        expect(worker.shopItems.size).toBe(0);
        expect(worker.arcadeGames.size).toBe(0);
    });

    it("reads exam results and certificates from the stores, and only the issue date, never a name", () => {
        progressManager.recordExamResult({
            course: "beginner",
            solved: 4,
            total: 4,
            passed: true,
            durationMs: 300_000,
            finishedAt: Date.parse("2026-12-01T10:00:00.000Z"),
            taskIds: ["a", "b"],
        });
        localStorage.setItem(CERTIFICATE_ISSUED_STORAGE_KEY, JSON.stringify({ beginner: "2026-12-02T09:00:00.000Z" }));
        localStorage.setItem("gitmastery-certificate-name", "Ada Lovelace");

        const extras = createGitExtrasSource(progressManager).read();
        expect(extras.exams.beginner).toMatchObject({
            passed: true,
            bestSolved: 4,
            attempts: 1,
            bestPassDurationMs: 300_000,
        });
        expect(extras.certificates.issued).toEqual({ beginner: "2026-12-02T09:00:00.000Z" });
        expect(extras.certificates.kept).toContain("beginner");
        expect(JSON.stringify(extras)).not.toContain("Lovelace");
    });

    it("takes in an exam pass and a certificate from the account, keeping what this device has", () => {
        progressManager.recordExamResult({
            course: "advanced",
            solved: 3,
            total: 4,
            passed: true,
            durationMs: 500_000,
            finishedAt: Date.parse("2026-12-03T10:00:00.000Z"),
            taskIds: ["x"],
        });
        const source = createGitExtrasSource(progressManager);
        const account = sanitizeExtras(
            {
                exams: { beginner: PASS, advanced: { ...PASS, bestSolved: 2, attempts: 1 } },
                certificates: { kept: ["beginner"], issued: { beginner: "2026-12-02T09:00:00.000Z" } },
            },
            GIT_EXTRAS_APP,
        );
        source.write(mergeExtras(source.read(), account, GIT_EXTRAS_APP));

        expect(progressManager.getExamRecord("beginner")).toMatchObject({
            passed: true,
            attempts: 2,
            bestPassDurationMs: 300_000,
        });
        expect(progressManager.getExamRecord("advanced")).toMatchObject({ passed: true, bestSolved: 3 });
        expect(JSON.parse(localStorage.getItem(KEPT_CERTIFICATES_STORAGE_KEY)!)).toContain("beginner");
        expect(JSON.parse(localStorage.getItem(CERTIFICATE_ISSUED_STORAGE_KEY)!)).toEqual({
            beginner: "2026-12-02T09:00:00.000Z",
        });
    });

    it("signing in on a second browser brings the exam passes and certificates of the first", async () => {
        // Browser one: an exam passed, a certificate issued.
        progressManager.recordExamResult({
            course: "beginner",
            solved: 4,
            total: 4,
            passed: true,
            durationMs: 300_000,
            finishedAt: Date.parse("2026-12-01T10:00:00.000Z"),
            taskIds: ["a"],
        });
        localStorage.setItem(CERTIFICATE_ISSUED_STORAGE_KEY, JSON.stringify({ beginner: "2026-12-02T09:00:00.000Z" }));
        await openSignedIn();
        cleanup();
        expect(sanitizeExtras(server.stored, GIT_EXTRAS_APP).exams.beginner?.passed).toBe(true);
        expect(sanitizeExtras(server.stored, GIT_EXTRAS_APP).certificates.kept).toEqual(["beginner"]);

        // Browser two: empty, signs in.
        localStorage.clear();
        progressManager = new ProgressManager();
        expect(progressManager.getExamRecord("beginner")).toBeNull();
        await openSignedIn();
        expect(progressManager.getExamRecord("beginner")).toMatchObject({ passed: true, attempts: 1 });
        expect(JSON.parse(localStorage.getItem(CERTIFICATE_ISSUED_STORAGE_KEY)!)).toEqual({
            beginner: "2026-12-02T09:00:00.000Z",
        });
        expect(JSON.parse(localStorage.getItem(KEPT_CERTIFICATES_STORAGE_KEY)!)).toEqual(["beginner"]);
    });

    it("sends nothing while signed out", async () => {
        render(
            <AuthProvider>
                <ExtrasSyncRoot />
            </AuthProvider>,
        );
        await act(async () => {
            await new Promise(resolve => setTimeout(resolve, 50));
        });
        expect(mocks.call).not.toHaveBeenCalled();
    });
});
