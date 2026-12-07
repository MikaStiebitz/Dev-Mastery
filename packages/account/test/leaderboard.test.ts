import { describe, expect, it, vi } from "vitest";

import { createAccountClient } from "../src/client";
import { createLeaderboardClient } from "../src/leaderboard";

function respond(status: number, body?: unknown) {
    return vi.fn(
        async (_url: RequestInfo | URL, _init?: RequestInit) => new Response(JSON.stringify(body ?? {}), { status }),
    );
}

function board(fetch: ReturnType<typeof respond>) {
    return createLeaderboardClient(createAccountClient({ baseUrl: "https://api.test/", app: "sql", fetch }));
}

const ANSWER = {
    app: "sql",
    top: [{ rank: 1, username: "ada", score: 25, levels: 2, achievements: ["first-query"] }],
    profiles: {},
    total: 1,
    generatedAt: "2026-12-07T00:00:00.000Z",
    nextRefreshInSeconds: 600,
    me: null,
};

describe("createLeaderboardClient", () => {
    it("reads this app's board, with a token only when there is one", async () => {
        const fetch = respond(200, ANSWER);
        const api = board(fetch);
        await api.fetch();
        await api.fetch("tok");

        const [first, second] = fetch.mock.calls;
        expect(String(first![0])).toBe("https://api.test/v1/apps/sql/leaderboard");
        expect((first![1]?.headers as Record<string, string>).Authorization).toBeUndefined();
        expect((second![1]?.headers as Record<string, string>).Authorization).toBe("Bearer tok");
    });

    it("returns the board as the Worker sent it", async () => {
        const result = await board(respond(200, ANSWER)).fetch();
        expect(result).toMatchObject({ ok: true, total: 1, top: [{ username: "ada", score: 25 }], me: null });
    });

    it("refuses an answer for another app, and one that is not a board", async () => {
        expect(await board(respond(200, { ...ANSWER, app: "git" })).fetch()).toMatchObject({
            ok: false,
            code: "bad_response",
        });
        expect(await board(respond(200, {})).fetch()).toMatchObject({ ok: false, code: "bad_response" });
    });

    it("passes a Worker without app boards on as a failure the page can name", async () => {
        const result = await board(respond(404, { error: "unknown_app" })).fetch();
        expect(result).toMatchObject({ ok: false, code: "unknown_app", status: 404, retryable: false });
    });

    it("hides and shows the account through the shared switch", async () => {
        const fetch = respond(200, { hidden: true });
        const result = await board(fetch).setHidden("tok", true);
        expect(result).toEqual({ ok: true, hidden: true });
        const [url, init] = fetch.mock.calls[0]!;
        expect(String(url)).toBe("https://api.test/v1/account/leaderboard");
        expect(init?.method).toBe("POST");
        expect(JSON.parse(String(init?.body))).toEqual({ hidden: true });
    });
});
