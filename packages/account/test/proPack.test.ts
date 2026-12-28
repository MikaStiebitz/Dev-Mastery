import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { L, localize, textId } from "@mastery/i18n/text";

import { installProPack, loadProPack, type ProPack, type ProPackSource } from "../src/proPack";

const URL_ = "https://api.example.org/v1/content/rust/pro";

const pack = (ids: string[], note = ""): ProPack => ({
    format: 1,
    app: "rust",
    course: "pro",
    levels: ids.map(id => ({ id, note })),
    texts: {},
});

/** The module text stands for itself: the fake `evaluate` reads it as JSON. */
const from: ProPackSource = {
    baseUrl: "https://api.example.org/",
    app: "rust",
    course: "pro",
    authed: call => call("token"),
    evaluate: async source => JSON.parse(source) as unknown,
};

const answer = (value: ProPack, version: string) =>
    new Response(JSON.stringify(value), { status: 200, headers: { ETag: version } });

describe("loadProPack", () => {
    let kept: Map<string, Response>;
    let server: ReturnType<typeof vi.fn<(url: string, init?: RequestInit) => Promise<Response>>>;

    beforeEach(() => {
        kept = new Map();
        server = vi.fn();
        vi.stubGlobal("fetch", server);
        vi.stubGlobal("caches", {
            open: async () => ({
                match: async (url: string) => kept.get(url)?.clone(),
                put: async (url: string, response: Response) => void kept.set(url, response),
                delete: async (url: string) => kept.delete(url),
            }),
        });
    });
    afterEach(() => vi.unstubAllGlobals());

    it("downloads once, with the session, and keeps the copy", async () => {
        server.mockResolvedValueOnce(answer(pack(["a"]), '"v1"'));
        const result = await loadProPack(from);
        expect(result).toEqual({ ok: true, pack: pack(["a"]) });
        expect(server.mock.calls[0]![0]).toBe(URL_);
        expect(server.mock.calls[0]![1]!.headers).toEqual({ Authorization: "Bearer token" });
        expect(kept.has(URL_)).toBe(true);
    });

    it("downloads once when two places ask at the same moment", async () => {
        server.mockResolvedValue(answer(pack(["a"]), '"v1"'));
        const [first, second] = await Promise.all([loadProPack(from), loadProPack(from)]);
        expect(first.ok && second.ok).toBe(true);
        expect(server).toHaveBeenCalledTimes(1);
    });

    it("opens the kept copy without a network and asks for a newer one behind it", async () => {
        server.mockResolvedValueOnce(answer(pack(["a"]), '"v1"'));
        await loadProPack(from);
        server.mockRejectedValueOnce(new TypeError("offline"));
        expect(await loadProPack(from)).toEqual({ ok: true, pack: pack(["a"]) });
        expect(server.mock.calls[1]![0]).toBe(`${URL_}?have=%22v1%22`);
    });

    it("takes the newer pack for the next visit", async () => {
        server.mockResolvedValueOnce(answer(pack(["a"], "old"), '"v1"'));
        await loadProPack(from);
        server.mockResolvedValueOnce(answer(pack(["a"], "new"), '"v2"'));
        await loadProPack(from);
        await vi.waitFor(() => expect(kept.get(URL_)!.headers.get("x-pack-version")).toBe('"v2"'));
    });

    it("downloads again when the kept copy lacks a level the app knows", async () => {
        server.mockResolvedValueOnce(answer(pack(["a"]), '"v1"'));
        await loadProPack(from);
        server.mockResolvedValueOnce(answer(pack(["a", "b"]), '"v2"'));
        const result = await loadProPack(from, value => value.levels.some(level => level.id === "b"));
        expect(result).toEqual({ ok: true, pack: pack(["a", "b"]) });
        expect(server.mock.calls[1]![0]).toBe(URL_);
    });

    it("drops the kept copy when the account no longer has Pro", async () => {
        server.mockResolvedValueOnce(answer(pack(["a"]), '"v1"'));
        await loadProPack(from);
        server.mockResolvedValueOnce(new Response('{"error":"pro_required"}', { status: 403 }));
        await loadProPack(from);
        await vi.waitFor(() => expect(kept.has(URL_)).toBe(false));
    });

    it("says why there is nothing to show", async () => {
        server.mockRejectedValueOnce(new TypeError("offline"));
        expect(await loadProPack(from)).toEqual({ ok: false, code: "network_error" });
        server.mockResolvedValueOnce(new Response('{"error":"pro_required"}', { status: 403 }));
        expect(await loadProPack(from)).toEqual({ ok: false, code: "pro_required" });
        server.mockResolvedValueOnce(answer({ ...pack(["a"]), course: "other" }, '"v1"'));
        expect(await loadProPack(from)).toEqual({ ok: false, code: "content_unavailable" });
        expect(kept.size).toBe(0);
    });

    it("works on a device that keeps nothing", async () => {
        vi.stubGlobal("caches", undefined);
        server.mockResolvedValueOnce(answer(pack(["a"]), '"v1"'));
        expect((await loadProPack(from)).ok).toBe(true);
    });
});

describe("installProPack", () => {
    it("fills the stubs in place and translates the new texts", () => {
        const stubs = [
            { id: "a", tasks: [] as string[] },
            { id: "other", tasks: [] as string[] },
        ];
        const first = stubs[0]!;
        const hello = L("Paid words", "Bezahlte Wörter");
        installProPack(stubs, {
            ...pack([]),
            levels: [{ id: "a", tasks: ["t1"] } as { id: string }],
            texts: { es: { [textId("Paid words")]: "Palabras pagadas" } },
        });
        expect(first.tasks).toEqual(["t1"]);
        expect(stubs[1]!.tasks).toEqual([]);
        expect(localize(hello, "es")).toBe("Palabras pagadas");
    });
});
