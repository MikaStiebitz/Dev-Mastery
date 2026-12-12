import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { REPO_STARS_CACHE_KEY, REPO_STARS_FRESH_MS, REPO_STARS_RETRY_MS, useRepoStars } from "../src/repoStars";

function Stars() {
    const stars = useRepoStars();
    return <p>{stars === null ? "none" : `stars ${stars}`}</p>;
}

function cached(): { stars: number | null; next: number } {
    return JSON.parse(localStorage.getItem(REPO_STARS_CACHE_KEY) ?? "null");
}

describe("useRepoStars", () => {
    beforeEach(() => localStorage.clear());
    afterEach(() => {
        vi.unstubAllGlobals();
        localStorage.clear();
    });

    it("asks GitHub once and then shows the remembered count without asking", async () => {
        const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ stargazers_count: 321 }) });
        vi.stubGlobal("fetch", fetchMock);

        const first = render(<Stars />);
        expect(await screen.findByText("stars 321")).toBeInTheDocument();
        expect(cached().stars).toBe(321);
        expect(cached().next - Date.now()).toBeGreaterThan(REPO_STARS_FRESH_MS - 60_000);
        first.unmount();

        render(<Stars />);
        expect(await screen.findByText("stars 321")).toBeInTheDocument();
        expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it("backs off after a refusal and keeps the last count it knew", async () => {
        localStorage.setItem(REPO_STARS_CACHE_KEY, JSON.stringify({ stars: 40, next: Date.now() - 1000 }));
        const fetchMock = vi.fn().mockResolvedValue({ ok: false, status: 403, json: async () => ({}) });
        vi.stubGlobal("fetch", fetchMock);

        const first = render(<Stars />);
        expect(await screen.findByText("stars 40")).toBeInTheDocument();
        await waitFor(() => expect(cached().next).toBeGreaterThan(Date.now()));
        expect(cached().stars).toBe(40);
        expect(cached().next - Date.now()).toBeLessThanOrEqual(REPO_STARS_RETRY_MS);
        first.unmount();

        render(<Stars />);
        expect(await screen.findByText("stars 40")).toBeInTheDocument();
        expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it("asks again when the remembered count is old or the entry is broken", async () => {
        const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ stargazers_count: 7 }) });
        vi.stubGlobal("fetch", fetchMock);

        localStorage.setItem(REPO_STARS_CACHE_KEY, JSON.stringify({ stars: 5, next: Date.now() - 1 }));
        const first = render(<Stars />);
        expect(await screen.findByText("stars 7")).toBeInTheDocument();
        first.unmount();

        localStorage.setItem(REPO_STARS_CACHE_KEY, "{not json");
        render(<Stars />);
        expect(await screen.findByText("stars 7")).toBeInTheDocument();
        expect(fetchMock).toHaveBeenCalledTimes(2);
    });
});
