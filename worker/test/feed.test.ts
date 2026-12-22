import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { parseReleases, parseRss } from "../src/feed/parse";
import { resetFeedCache } from "../src/feed/routes";
import { runFeed } from "../src/feed/run";
import { FEED_SOURCES, type FeedSource } from "../src/feed/sources";
import { parseSummary } from "../src/feed/summary";
import type { Env } from "../src/types";
import { baseEnv, call, count, openDatabase, type SqliteDb } from "./harness";

const NOW = Date.parse("2026-12-22T12:00:00Z");

const RSS = `<?xml version="1.0"?><rss version="2.0"><channel><title>Blog</title>
<item><title><![CDATA[MCP 2.0 & friends]]></title><link>https://blog.example/mcp-2</link>
<pubDate>Mon, 21 Dec 2026 10:00:00 GMT</pubDate>
<description>&lt;p&gt;Tools can now &lt;b&gt;stream&lt;/b&gt; results &amp;amp; more.&lt;/p&gt;</description></item>
<item><title>Old news</title><link>https://blog.example/old</link>
<pubDate>Mon, 02 Nov 2026 10:00:00 GMT</pubDate><description>old</description></item>
<item><title>Not https</title><link>javascript:alert(1)</link>
<pubDate>Mon, 21 Dec 2026 10:00:00 GMT</pubDate><description>x</description></item>
<item><title>Second</title><link>https://blog.example/second</link>
<pubDate>Sun, 20 Dec 2026 10:00:00 GMT</pubDate><description>second post</description></item>
</channel></rss>`;

const RELEASES = JSON.stringify([
    {
        html_url: "https://github.com/openai/codex/releases/tag/v2",
        tag_name: "v2",
        name: "2.0.0",
        body: "## New\n- `plan` mode",
        published_at: "2026-12-21T08:00:00Z",
        draft: false,
        prerelease: false,
    },
    {
        html_url: "https://github.com/openai/codex/releases/tag/v3-alpha",
        tag_name: "v3-alpha",
        body: "alpha",
        published_at: "2026-12-21T09:00:00Z",
        prerelease: true,
    },
    { html_url: "https://evil.example/x", tag_name: "x", published_at: "2026-12-21T09:00:00Z" },
]);

const BLOG: FeedSource = { id: "blog", name: "Example Blog", kind: "rss", url: "https://blog.example/feed" };
const CODEX: FeedSource = { id: "codex", name: "Codex", kind: "github", repo: "openai/codex" };

const answer = (relevance: number) =>
    JSON.stringify({
        en: "A short summary.",
        de: "Eine kurze Fassung.",
        category: "release",
        relevance,
        course: "toolbox",
    });

interface Fake {
    ai: Ai;
    calls: unknown[];
    replies: (string | Error)[];
}
function fakeAi(): Fake {
    const fake: Fake = {
        calls: [],
        replies: [],
        ai: {
            run: async (_model: string, input: unknown) => {
                fake.calls.push(input);
                const next = fake.replies.shift() ?? answer(5);
                if (next instanceof Error) throw next;
                return { choices: [{ message: { content: next } }] };
            },
        } as unknown as Ai,
    };
    return fake;
}

const fetcher = (body: string, init: ResponseInit = {}) =>
    vi.fn(async (_url: string, _init?: RequestInit) => new Response(body, init));

describe("reading sources", () => {
    it("reads RSS items as plain text and drops links that are not https", () => {
        const items = parseRss(RSS);
        expect(items.map(item => item.url)).toEqual([
            "https://blog.example/mcp-2",
            "https://blog.example/old",
            "https://blog.example/second",
        ]);
        expect(items[0]).toEqual({
            url: "https://blog.example/mcp-2",
            title: "MCP 2.0 & friends",
            excerpt: "Tools can now stream results & more.",
            publishedAt: Date.parse("2026-12-21T10:00:00Z"),
        });
    });

    it("reads releases of the asked repository, without drafts and prereleases", () => {
        expect(parseReleases(RELEASES, CODEX)).toEqual([
            {
                url: "https://github.com/openai/codex/releases/tag/v2",
                title: "Codex v2",
                excerpt: "## New - `plan` mode",
                publishedAt: Date.parse("2026-12-21T08:00:00Z"),
            },
        ]);
        expect(parseReleases("not json", CODEX)).toEqual([]);
    });

    it("lists only https sources with unique ids", () => {
        expect(new Set(FEED_SOURCES.map(source => source.id)).size).toBe(FEED_SOURCES.length);
        for (const source of FEED_SOURCES) {
            if (source.kind === "rss") expect(source.url).toMatch(/^https:\/\//);
            else expect(source.repo).toMatch(/^[\w.-]+\/[\w.-]+$/);
        }
    });
});

describe("the model's answer", () => {
    it("accepts JSON, also inside a code fence", () => {
        expect(parseSummary("```json\n" + answer(4) + "\n```")).toEqual({
            en: "A short summary.",
            de: "Eine kurze Fassung.",
            category: "release",
            relevance: 4,
            course: "toolbox",
        });
    });

    it("rejects what is not a usable summary", () => {
        const bad = [
            "no json here",
            answer(9),
            JSON.stringify({ en: "", de: "x", relevance: 3 }),
            JSON.stringify({ en: "See https://spam.example", de: "x", relevance: 5 }),
            JSON.stringify({ en: "x".repeat(600), de: "x", relevance: 5 }),
        ];
        for (const text of bad) expect(parseSummary(text), text.slice(0, 40)).toBeNull();
    });

    it("drops a category or course it does not know", () => {
        const parsed = parseSummary(JSON.stringify({ en: "a", de: "b", relevance: 2, category: "zzz", course: "x" }));
        expect(parsed).toMatchObject({ category: "other", course: "" });
    });
});

describe("the daily run", async () => {
    const probe = await openDatabase();
    let sqlite: SqliteDb;
    let env: Env;
    let ai: Fake;

    beforeEach(async () => {
        if (!probe) return;
        sqlite = (await openDatabase())!;
        ai = fakeAi();
        env = baseEnv(sqlite, { AI: ai.ai, FEED_ENABLED: "true" });
        resetFeedCache();
    });
    afterEach(() => vi.restoreAllMocks());

    const run = (get: ReturnType<typeof fetcher>, sources: FeedSource[] = [BLOG], now = NOW) =>
        runFeed(env, { now, fetcher: get as unknown as typeof fetch, sources });
    const rows = (sql: string) => sqlite.prepare(sql).all();

    it.skipIf(!probe)("publishes relevant items and holds back the rest", async () => {
        ai.replies = [answer(5), answer(2)];
        await run(fetcher(RSS));
        expect(rows("SELECT url, status, summary_de FROM feed_items ORDER BY published_at DESC")).toEqual([
            { url: "https://blog.example/mcp-2", status: "live", summary_de: "Eine kurze Fassung." },
            { url: "https://blog.example/second", status: "review", summary_de: "Eine kurze Fassung." },
        ]);
    });

    it.skipIf(!probe)("gives the model only the title and excerpt, with thinking off", async () => {
        await run(fetcher(RSS));
        const input = ai.calls[0] as { messages: { content: string }[]; chat_template_kwargs: unknown };
        expect(input.messages[1]!.content).toContain("MCP 2.0 & friends");
        expect(input.messages[1]!.content).not.toContain("https://blog.example");
        expect(input.chat_template_kwargs).toEqual({ enable_thinking: false });
    });

    it.skipIf(!probe)("does not summarise a known item again and sends the stored ETag", async () => {
        await run(fetcher(RSS, { headers: { ETag: '"v1"' } }));
        const again = fetcher("", { status: 304 });
        // A 304 has no body; the Response constructor refuses one.
        again.mockResolvedValueOnce(new Response(null, { status: 304 }));
        await run(again);
        expect(new Headers(again.mock.calls[0]![1]!.headers).get("If-None-Match")).toBe('"v1"');
        expect(ai.calls).toHaveLength(2);
        await run(fetcher(RSS));
        expect(ai.calls).toHaveLength(2);
    });

    it.skipIf(!probe)("retries an item the model could not be asked about", async () => {
        ai.replies = [answer(5), new Error("out of neurons")];
        await run(fetcher(RSS, { headers: { ETag: '"v1"' } }));
        expect(count(sqlite, "SELECT COUNT(*) FROM feed_items")).toBe(1);
        const next = fetcher(RSS);
        await run(next);
        expect(new Headers(next.mock.calls[0]![1]!.headers).get("If-None-Match")).toBeNull();
        expect(count(sqlite, "SELECT COUNT(*) FROM feed_items")).toBe(2);
    });

    it.skipIf(!probe)("keeps an unreadable answer for review instead of asking forever", async () => {
        ai.replies = ["sorry", "sorry"];
        await run(fetcher(RSS));
        expect(rows("SELECT DISTINCT status, summary_en FROM feed_items")).toEqual([
            { status: "review", summary_en: "" },
        ]);
    });

    it.skipIf(!probe)("takes the source that waited longest", async () => {
        expect((await run(fetcher(RSS), [BLOG, CODEX], NOW))?.source).toBe("blog");
        expect((await run(fetcher(RELEASES), [BLOG, CODEX], NOW + 3_600_000))?.source).toBe("codex");
        expect((await run(fetcher(RSS), [BLOG, CODEX], NOW + 7_200_000))?.source).toBe("blog");
    });

    it.skipIf(!probe)("moves on from a source that fails", async () => {
        vi.spyOn(console, "warn").mockImplementation(() => undefined);
        await run(fetcher("nope", { status: 500 }), [BLOG, CODEX]);
        expect((await run(fetcher(RELEASES), [BLOG, CODEX], NOW + 1))?.source).toBe("codex");
    });

    it.skipIf(!probe)("stops at the daily cap and when switched off", async () => {
        env = { ...env, FEED_DAILY_ITEMS: "1" };
        await run(fetcher(RSS));
        await run(fetcher(RSS));
        expect(count(sqlite, "SELECT COUNT(*) FROM feed_items")).toBe(1);
        env = { ...env, FEED_ENABLED: "", FEED_DAILY_ITEMS: "40" };
        const get = fetcher(RSS);
        expect(await run(get)).toBeNull();
        expect(get).not.toHaveBeenCalled();
    });

    it.skipIf(!probe)("does nothing before the migration is applied", async () => {
        sqlite.exec("DROP TABLE feed_items; DROP TABLE feed_sources;");
        vi.spyOn(console, "warn").mockImplementation(() => undefined);
        await expect(run(fetcher(RSS))).resolves.toBeNull();
        const reply = await call("GET", "/v1/feed", { env });
        expect(reply.status).toBe(200);
        expect(reply.body.items).toEqual([]);
    });

    it.skipIf(!probe)("serves live items only, to the site and to feed readers", async () => {
        ai.replies = [answer(5), answer(1)];
        await run(fetcher(RSS));
        vi.spyOn(Date, "now").mockReturnValue(NOW);

        const reply = await call("GET", "/v1/feed", { env });
        expect(reply.headers.get("Access-Control-Allow-Origin")).toBe("https://devmastery.org");
        expect(reply.headers.get("Cache-Control")).toContain("max-age=");
        expect(reply.body.items).toEqual([
            {
                url: "https://blog.example/mcp-2",
                title: "MCP 2.0 & friends",
                source: "Example Blog",
                publishedAt: "2026-12-21T10:00:00.000Z",
                summary: { en: "A short summary.", de: "Eine kurze Fassung." },
                category: "release",
                course: "toolbox",
                relevance: 5,
            },
        ]);

        const rss = await call("GET", "/v1/feed.xml?lang=de", { env });
        expect(rss.headers.get("Content-Type")).toContain("application/rss+xml");
        expect(rss.text).toContain("<title>MCP 2.0 &amp; friends</title>");
        expect(rss.text).toContain("Eine kurze Fassung.");
        expect(rss.text).not.toContain("blog.example/second");
    });
});
