import { createHash, createHmac } from "node:crypto";

import { describe, expect, it } from "vitest";

import { hmacSha256, sha256, sha256Base64Url } from "~/sim/hash";
import { parseRawRequest, parseUrl, request, toRawRequest } from "~/sim/http";
import { Session } from "~/sim/session";

const json = (body: unknown) => JSON.stringify(body);
const JSON_HEADERS = { "Content-Type": "application/json" };

function login(session: Session, email = "ada@example.com", password = "pages-1") {
    const exchange = session.send(request("POST", "/auth/login", JSON_HEADERS, json({ email, password })));
    return (exchange.json as { access_token: string }).access_token;
}

describe("hashing", () => {
    it("matches the SHA-256 test vectors", () => {
        expect(sha256("")).toBe("e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855");
        expect(sha256("abc")).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
        expect(hmacSha256("key", "The quick brown fox jumps over the lazy dog")).toBe(
            "f7bc83f430538424b13298e6aa6fb143ef4d59a14946175997479dbc2d1a3cd8",
        );
    });
});

describe("http text", () => {
    it("round-trips a request through raw text", () => {
        const original = request("POST", "/books?x=1", { "Content-Type": "application/json" }, '{"a":1}');
        const parsed = parseRawRequest(toRawRequest(original));
        expect(parsed.ok).toBe(true);
        expect(parsed.request.method).toBe("POST");
        expect(parsed.request.url).toBe("/books?x=1");
        expect(parsed.request.headers["content-type"]).toBe("application/json");
        expect(parsed.request.body).toBe('{"a":1}');
    });

    it("parses typed URLs", () => {
        const url = parseUrl("https://api.shelf.test/books/?genre=sci%20fi&genre=x#top");
        expect(url).toMatchObject({ scheme: "https", host: "api.shelf.test", path: "/books" });
        expect(url.query).toEqual([
            ["genre", "sci fi"],
            ["genre", "x"],
        ]);
    });
});

describe("books", () => {
    it("lists, filters, sorts and pages", () => {
        const s = new Session("A");
        const list = s.send(request("GET", "/books"));
        expect(list.status).toBe(200);
        expect((list.json as { data: unknown[]; meta: { total: number } }).data).toHaveLength(5);
        expect((list.json as { meta: { total: number } }).meta.total).toBe(14);
        expect(list.response.headers["link"]).toContain('rel="next"');

        const scifi = s.send(request("GET", "/books?genre=scifi&per_page=20&sort=-rating"));
        const titles = (scifi.json as { data: { title: string }[] }).data.map(book => book.title);
        expect(titles[0]).toBe("Dune");
        expect(titles).toHaveLength(4);

        const ignored = s.send(request("GET", "/books?gender=scifi"));
        expect(ignored.response.headers["x-ignored-params"]).toBe("gender");
        expect(s.send(request("GET", "/books?per_page=100")).status).toBe(400);
        expect(s.send(request("GET", "/books?genre=poetry")).status).toBe(400);
    });

    it("negotiates content types", () => {
        const s = new Session("A");
        const csv = s.send(request("GET", "/books?per_page=3", { Accept: "text/csv" }));
        expect(csv.response.headers["content-type"]).toContain("text/csv");
        expect(csv.response.body.split("\n")[0]).toBe("id,title,author,genre,year,rating");
        expect(s.send(request("GET", "/books", { Accept: "application/xml" })).status).toBe(406);
    });

    it("creates with validation, 415, 400 and 409", () => {
        const s = new Session("A");
        const body = { title: "New", author_id: 1, genre: "scifi", year: 2020 };
        expect(s.send(request("POST", "/books", {}, json(body))).status).toBe(415);
        expect(s.send(request("POST", "/books", JSON_HEADERS, "{oops")).status).toBe(400);
        const bad = s.send(request("POST", "/books", JSON_HEADERS, json({ ...body, year: "2020" })));
        expect(bad.status).toBe(422);
        expect(JSON.stringify(bad.json)).toContain("must be an integer");
        const ok = s.send(request("POST", "/books", JSON_HEADERS, json({ ...body, isbn: "X-1" })));
        expect(ok.status).toBe(201);
        expect(ok.response.headers["location"]).toBe("/books/15");
        expect(s.send(request("POST", "/books", JSON_HEADERS, json({ ...body, isbn: "X-1" }))).status).toBe(409);
    });

    it("PUT replaces, PATCH changes one field, DELETE removes", () => {
        const s = new Session("A");
        const patched = s.send(request("PATCH", "/books/1", JSON_HEADERS, json({ year: 1966 })));
        expect(patched.json).toMatchObject({ id: 1, year: 1966, rating: 4.6 });
        const put = s.send(request("PUT", "/books/1", JSON_HEADERS, json({ title: "Dune", author_id: 1, genre: "scifi", year: 1965 })));
        expect(put.json).toMatchObject({ rating: 0 });
        expect(s.send(request("PUT", "/books/1", JSON_HEADERS, json({ year: 1965 }))).status).toBe(422);
        expect(s.send(request("DELETE", "/books/2")).status).toBe(204);
        expect(s.send(request("DELETE", "/books/2")).status).toBe(404);
        expect(s.send(request("GET", "/books/2")).status).toBe(404);
        expect(s.send(request("PATCH", "/books", JSON_HEADERS, "{}")).status).toBe(405);
    });

    it("answers 304 to a matching If-None-Match and 412 to a stale If-Match", () => {
        const s = new Session("A");
        const first = s.send(request("GET", "/books/3"));
        const etag = first.response.headers["etag"]!;
        expect(s.send(request("GET", "/books/3", { "If-None-Match": etag })).status).toBe(304);
        expect(s.send(request("PATCH", "/books/3", { ...JSON_HEADERS, "If-Match": etag }, json({ rating: 4.9 }))).status).toBe(200);
        expect(s.send(request("PATCH", "/books/3", { ...JSON_HEADERS, "If-Match": etag }, json({ rating: 1 }))).status).toBe(412);
    });

    it("redirects the old address and plain http", () => {
        const s = new Session("A");
        const moved = s.send(request("GET", "/v1/books/4?x=1"));
        expect(moved.status).toBe(301);
        expect(moved.response.headers["location"]).toBe("/books/4?x=1");
        expect(s.send(request("GET", "http://api.shelf.test/books")).status).toBe(301);
        expect(s.send(request("GET", "https://elsewhere.test/books")).response.networkError).toContain("elsewhere.test");
    });
});

describe("auth", () => {
    it("401 without a token, 403 without the role, 200 with both", () => {
        const s = new Session("A");
        expect(s.send(request("GET", "/me")).status).toBe(401);
        const token = login(s);
        const me = s.send(request("GET", "/me", { Authorization: `Bearer ${token}` }));
        expect(me.json).toMatchObject({ email: "ada@example.com" });
        expect(s.send(request("DELETE", "/users/4", { Authorization: `Bearer ${token}` })).status).toBe(403);
        const admin = login(s, "root@example.com", "admin-pass");
        expect(s.send(request("DELETE", "/users/4", { Authorization: `Bearer ${admin}` })).status).toBe(204);
        expect(s.send(request("POST", "/auth/login", JSON_HEADERS, json({ email: "ada@example.com", password: "no" }))).status).toBe(401);
        expect(s.send(request("GET", "/me", { Authorization: `Basic ${token}` })).status).toBe(401);
    });

    it("locks writes when asked", () => {
        const s = new Session("A", { writes: "auth" });
        const body = json({ title: "New", author_id: 1, genre: "scifi", year: 2020 });
        expect(s.send(request("POST", "/books", JSON_HEADERS, body)).status).toBe(401);
        const token = login(s);
        expect(s.send(request("POST", "/books", { ...JSON_HEADERS, Authorization: `Bearer ${token}` }, body)).status).toBe(201);
    });

    it("expires tokens and refreshes them through the form endpoint", () => {
        const s = new Session("A", { tokenTtlSec: 60 });
        const form = { "Content-Type": "application/x-www-form-urlencoded" };
        expect(s.send(request("POST", "/oauth/token", JSON_HEADERS, "{}")).status).toBe(400);
        const grant = s.send(request("POST", "/oauth/token", form, "grant_type=password&username=ada%40example.com&password=pages-1"));
        const { access_token, refresh_token } = grant.json as { access_token: string; refresh_token: string };
        expect(s.send(request("GET", "/me", { Authorization: `Bearer ${access_token}` })).status).toBe(200);
        s.wait(61);
        const expired = s.send(request("GET", "/me", { Authorization: `Bearer ${access_token}` }));
        expect(expired.status).toBe(401);
        expect(expired.response.headers["www-authenticate"]).toContain("expired");
        const next = s.send(request("POST", "/oauth/token", form, `grant_type=refresh_token&refresh_token=${refresh_token}`));
        expect(next.status).toBe(200);
        expect(s.send(request("POST", "/oauth/token", form, `grant_type=refresh_token&refresh_token=${refresh_token}`)).status).toBe(400);
    });

    it("wants API keys in a header, not in the URL", () => {
        const s = new Session("A");
        expect(s.send(request("GET", "/stats")).status).toBe(401);
        expect(s.send(request("GET", "/stats?api_key=key_demo_123")).status).toBe(400);
        expect(s.send(request("GET", "/stats", { "X-API-Key": "nope" })).status).toBe(401);
        expect(s.send(request("GET", "/stats", { "X-API-Key": "key_demo_123" })).status).toBe(200);
    });
});

describe("loans", () => {
    it("makes a POST safe to retry with an Idempotency-Key", () => {
        const s = new Session("A");
        const auth = { ...JSON_HEADERS, Authorization: `Bearer ${login(s, "grace@example.com", "pages-2")}` };
        const body = json({ book_id: 2 });
        const first = s.send(request("POST", "/loans", { ...auth, "Idempotency-Key": "k1" }, body));
        const again = s.send(request("POST", "/loans", { ...auth, "Idempotency-Key": "k1" }, body));
        expect(first.status).toBe(201);
        expect(again.status).toBe(201);
        expect(again.response.headers["idempotent-replayed"]).toBe("true");
        expect(s.world.loans.filter(loan => loan.book_id === 2)).toHaveLength(1);
        // Without the key the second try is a conflict, not a replay.
        expect(s.send(request("POST", "/loans", auth, body)).status).toBe(409);
        expect(s.send(request("POST", "/loans", { ...auth, "Idempotency-Key": "k1" }, json({ book_id: 3 }))).status).toBe(422);
    });
});

describe("rate limits, clock and async work", () => {
    it("answers 429 with Retry-After, and recovers after waiting", () => {
        const s = new Session("A", { rateLimit: { limit: 3, windowSec: 10 } });
        for (let i = 0; i < 3; i += 1) expect(s.send(request("GET", "/books")).status).toBe(200);
        const limited = s.send(request("GET", "/books"));
        expect(limited.status).toBe(429);
        expect(limited.response.headers["retry-after"]).toBe("10");
        s.wait(10);
        expect(s.send(request("GET", "/books")).status).toBe(200);
    });

    it("runs an export in the background", () => {
        const s = new Session("A");
        const start = s.send(request("POST", "/exports", JSON_HEADERS, json({ format: "csv" })));
        expect(start.status).toBe(202);
        expect(start.response.headers["location"]).toBe("/exports/1");
        expect(s.send(request("GET", "/exports/1")).json).toMatchObject({ status: "processing" });
        s.wait(6);
        const done = s.send(request("GET", "/exports/1"));
        expect(done.status).toBe(303);
        expect(s.send(request("GET", done.response.headers["location"]!)).response.body).toContain("id,title");
    });

    it("fails twice, then works", () => {
        const s = new Session("A");
        expect(s.send(request("GET", "/flaky")).status).toBe(503);
        expect(s.send(request("GET", "/flaky")).status).toBe(503);
        expect(s.send(request("GET", "/flaky")).status).toBe(200);
    });
});

describe("cursor pagination and CORS", () => {
    it("walks the feed with next_cursor", () => {
        const s = new Session("A");
        let cursor: string | null = null;
        let pages = 0;
        do {
            const page = s.send(request("GET", `/events?limit=4${cursor ? `&after=${cursor}` : ""}`));
            cursor = (page.json as { next_cursor: string | null }).next_cursor;
            pages += 1;
        } while (cursor);
        expect(pages).toBe(3);
        expect(s.send(request("GET", "/events?after=nope")).status).toBe(400);
    });

    it("answers preflights", () => {
        const s = new Session("A");
        const ok = s.send(request("OPTIONS", "/books/1", { Origin: "https://shop.example", "Access-Control-Request-Method": "DELETE" }));
        expect(ok.status).toBe(204);
        expect(ok.response.headers["access-control-allow-origin"]).toBe("https://shop.example");
        expect(ok.response.headers["access-control-allow-methods"]).not.toContain("DELETE");
        const denied = s.send(request("OPTIONS", "/books/1", { Origin: "https://evil.test", "Access-Control-Request-Method": "GET" }));
        expect(denied.response.headers["access-control-allow-origin"]).toBeUndefined();
        const get = s.send(request("GET", "/books/1", { Origin: "https://shop.example" }));
        expect(get.response.headers["access-control-allow-origin"]).toBe("https://shop.example");
    });
});

describe("webhooks", () => {
    it("signs and delivers events to a working endpoint", () => {
        const s = new Session("A", { writes: "auth" });
        const auth = { ...JSON_HEADERS, Authorization: `Bearer ${login(s)}` };
        const hook = s.send(request("POST", "/webhooks", auth, json({ url: "https://hooks.example.com/ok", events: ["loan.created"] })));
        expect(hook.status).toBe(201);
        s.send(request("POST", "/loans", auth, json({ book_id: 5 })));
        const deliveries = s.send(request("GET", "/webhooks/deliveries", auth)).json as { data: { status: string; signature: string; payload: string; timestamp: number }[] };
        expect(deliveries.data).toHaveLength(1);
        expect(deliveries.data[0]!.status).toBe("delivered");
        const secret = (hook.json as { secret: string }).secret;
        expect(deliveries.data[0]!.signature).toBe(`sha256=${hmacSha256(secret, `${deliveries.data[0]!.timestamp}.${deliveries.data[0]!.payload}`)}`);
    });

    it("fails a broken endpoint and redelivers after the fix", () => {
        const s = new Session("A", { writes: "auth" });
        const auth = { ...JSON_HEADERS, Authorization: `Bearer ${login(s)}` };
        s.send(request("POST", "/webhooks", auth, json({ url: "https://hooks.example.com/broken", events: ["*"] })));
        s.send(request("POST", "/loans", auth, json({ book_id: 5 })));
        expect(s.world.deliveries[0]!.status).toBe("failed");
        s.send(request("PATCH", "/webhooks/1", auth, json({ url: "https://hooks.example.com/ok" })));
        expect(s.send(request("POST", "/webhooks/deliveries/1/redeliver", auth)).status).toBe(200);
        expect(s.world.deliveries[0]!.status).toBe("delivered");
    });
});

describe("graphql", () => {
    const gql = (s: Session, query: string, variables?: unknown, operationName?: string) =>
        s.send(request("POST", "/graphql", JSON_HEADERS, json({ query, variables, operationName }))).json as {
            data?: Record<string, unknown>;
            errors?: { message: string }[];
        };

    it("runs queries with nested selections, arguments and aliases", () => {
        const s = new Session("A");
        const result = gql(s, '{ books(genre: SCIFI, limit: 2) { title author { name } } first: book(id: 1) { title } }');
        expect(result.data).toEqual({
            books: [
                { title: "Dune", author: { name: "Frank Herbert" } },
                { title: "The Left Hand of Darkness", author: { name: "Ursula Le Guin" } },
            ],
            first: { title: "Dune" },
        });
    });

    it("uses variables and operation names", () => {
        const s = new Session("A");
        const query = "query One($id: ID!) { book(id: $id) { title } } query Two { authors { name } }";
        expect(gql(s, query, { id: 3 }, "One").data).toEqual({ book: { title: "A Wizard of Earthsea" } });
        expect(gql(s, query, {}, "One").errors?.[0]?.message).toContain('"$id" of required type "ID!" was not provided');
        expect(gql(s, query).errors?.[0]?.message).toContain("operation name");
    });

    it("reports mistakes as errors with HTTP 200", () => {
        const s = new Session("A");
        const typo = s.send(request("POST", "/graphql", JSON_HEADERS, json({ query: "{ books { titel } }" })));
        expect(typo.status).toBe(200);
        expect(JSON.stringify(typo.json)).toContain('Did you mean \\"title\\"');
        expect(gql(s, "{ books { author } }").errors?.[0]?.message).toContain("must have a selection");
        expect(gql(s, '{ books(genre: "scifi") { title } }').errors?.[0]?.message).toContain("Enum");
        expect(gql(s, "{ books { title }").errors?.[0]?.message).toContain("Syntax Error");
    });

    it("reports a wrong field once, not once per row", () => {
        const s = new Session("A");
        expect(gql(s, "{ authors { name year } }").errors).toEqual([
            { message: expect.stringContaining('Cannot query field "year" on type "Author".'), locations: [{ line: 1, column: 18 }] },
        ]);
        expect(gql(s, "{ authors { year books { titel author } } }").errors).toHaveLength(3);
        expect(gql(s, "{ authors { a: year b: year } }").errors).toHaveLength(2);
    });

    it("refuses two answers under one name, before it changes anything", () => {
        const s = new Session("A");
        const conflict = gql(s, "{ books(genre: SCIFI) { title } books(genre: FANTASY) { title } }");
        expect(conflict.data).toBeUndefined();
        expect(conflict.errors?.map(error => error.message)).toEqual([
            'Fields "books" conflict because they have differing arguments. Use different aliases on the fields to fetch both if this was intentional.',
        ]);
        expect(gql(s, "{ authors { name: born name } }").errors?.[0]?.message).toContain('"born" and "name" are different fields');
        // The same question twice is one answer.
        expect(gql(s, "{ book(id: 1) { title title } book(id: 1) { title } }").data).toEqual({ book: { title: "Dune" } });
        const add = (title: string) => `addBook(title: "${title}", authorId: 2, genre: SCIFI, year: 2024) { id }`;
        expect(gql(s, `mutation { ${add("X")} ${add("Y")} }`).errors).toHaveLength(1);
        expect(s.world.books).toHaveLength(14);
    });

    it("adds a book with a mutation", () => {
        const s = new Session("A");
        const result = gql(s, 'mutation { addBook(title: "X", authorId: 2, genre: SCIFI, year: 2024) { id title author { name } } }');
        expect(result.data).toEqual({ addBook: { id: "15", title: "X", author: { name: "Ursula Le Guin" } } });
        expect(s.world.books).toHaveLength(15);
    });
});

describe("the authorization code flow with PKCE", () => {
    const FORM = { "Content-Type": "application/x-www-form-urlencoded" };
    // The example of RFC 7636, appendix B.
    const VERIFIER = "dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk";
    const CHALLENGE = "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM";
    const CALLBACK = "https://app.shelf.test/callback";
    const good = {
        response_type: "code",
        client_id: "shelf-app",
        redirect_uri: CALLBACK,
        state: "a b&c",
        code_challenge: CHALLENGE,
        code_challenge_method: "S256",
    };

    const authorize = (s: Session, changes: Partial<Record<keyof typeof good, string | undefined>> = {}) => {
        const params = Object.entries({ ...good, ...changes }).filter((pair): pair is [string, string] => pair[1] !== undefined);
        return s.send(request("GET", `/oauth/authorize?${new URLSearchParams(params).toString()}`));
    };
    const back = (location: string | undefined) => Object.fromEntries(new URL(location!).searchParams);
    const token = (s: Session, code: string, changes: Record<string, string> = {}) =>
        s.send(
            request(
                "POST",
                "/oauth/token",
                FORM,
                new URLSearchParams({ grant_type: "authorization_code", client_id: "shelf-app", redirect_uri: CALLBACK, code, code_verifier: VERIFIER, ...changes }).toString(),
            ),
        );
    const errorOf = (body: unknown) => (body as { error: string }).error;

    it("computes the S256 challenge of the RFC's example", () => {
        expect(sha256Base64Url(VERIFIER)).toBe(CHALLENGE);
        const tool = new Session("A").send(request("POST", "/tools/sha256", {}, `${VERIFIER}\n`));
        expect(tool.json).toEqual({ hex: createHash("sha256").update(VERIFIER).digest("hex"), base64url: CHALLENGE });
    });

    it("redirects with code and state, and swaps the code once for a token that works", () => {
        const s = new Session("A");
        const redirect = authorize(s);
        expect(redirect.status).toBe(302);
        const answer = back(redirect.response.headers["location"]);
        expect(answer.state).toBe("a b&c");
        const first = token(s, answer.code!);
        expect(first.status).toBe(200);
        const access = (first.json as { access_token: string }).access_token;
        expect(s.send(request("GET", "/me", { Authorization: `Bearer ${access}` })).json).toMatchObject({ email: "ada@example.com" });

        // A second use is refused, and what the code gave out stops working (RFC 6749, 4.1.2).
        const again = token(s, answer.code!);
        expect(again.status).toBe(400);
        expect(errorOf(again.json)).toBe("invalid_grant");
        expect(s.send(request("GET", "/me", { Authorization: `Bearer ${access}` })).status).toBe(401);
    });

    it("never redirects for an unknown app or another address", () => {
        const s = new Session("A");
        for (const changes of [{ client_id: "other" }, { client_id: undefined }, { redirect_uri: `${CALLBACK}/` }, { redirect_uri: "https://evil.example/callback" }]) {
            const answer = authorize(s, changes);
            expect(answer.status).toBe(400);
            expect(answer.response.headers["location"]).toBeUndefined();
        }
    });

    it("sends every other mistake back to the app as an error", () => {
        const s = new Session("A");
        const failure = (changes: Parameters<typeof authorize>[1]) => {
            const answer = back(authorize(s, changes).response.headers["location"]);
            expect(answer.code).toBeUndefined();
            expect(answer.state).toBe("a b&c");
            return answer.error;
        };
        expect(failure({ response_type: "token" })).toBe("unsupported_response_type");
        expect(failure({ response_type: undefined })).toBe("invalid_request");
        expect(failure({ code_challenge: undefined })).toBe("invalid_request");
        expect(failure({ code_challenge_method: undefined })).toBe("invalid_request");
        expect(failure({ code_challenge_method: "plain" })).toBe("invalid_request");
        expect(failure({ code_challenge: VERIFIER.slice(1) })).toBe("invalid_request");
    });

    it("refuses an exchange that does not fit the code", () => {
        const s = new Session("A");
        const code = back(authorize(s).response.headers["location"]).code!;
        expect(errorOf(token(s, code, { code_verifier: "x".repeat(43) }).json)).toBe("invalid_grant");
        expect(errorOf(token(s, code, { code_verifier: "too-short" }).json)).toBe("invalid_request");
        expect(errorOf(token(s, code, { code_verifier: "" }).json)).toBe("invalid_request");
        expect(errorOf(token(s, code, { redirect_uri: "https://app.shelf.test/other" }).json)).toBe("invalid_grant");
        expect(errorOf(token(s, "code_unknown").json)).toBe("invalid_grant");
        expect(errorOf(token(s, code, { client_id: "other" }).json)).toBe("invalid_client");
        s.wait(601);
        expect(errorOf(token(s, code).json)).toBe("invalid_grant");
    });

    it("answers the app's callback page when the redirect is followed", () => {
        expect(new Session("A").send(request("GET", `${CALLBACK}?code=x&state=y`)).status).toBe(200);
        expect(new Session("A").send(request("GET", "https://app.shelf.test/other")).status).toBe(0);
    });
});

describe("caching headers", () => {
    it("says how long each answer may be reused", () => {
        const s = new Session("A");
        const cache = (url: string) => s.send(request("GET", url, { "X-API-Key": "key_demo_123" })).response.headers["cache-control"];
        expect(cache("/books/1")).toBe("max-age=60");
        expect(cache("/authors/1")).toBe("max-age=3600");
        expect(cache("/stats")).toBe("no-store");
    });
});

describe("signatures", () => {
    const hmac = (text: string) => `sha256=${createHmac("sha256", "whsec_library_demo").update(text).digest("hex")}`;

    it("signs the receiver's requests so that only the changed one fails, and only one is old", () => {
        const inbox = new Session("A").world.inbox;
        expect(inbox.map(entry => entry.signature === hmac(`${entry.timestamp}.${entry.body}`))).toEqual([true, true, false, true]);
        expect(inbox.map(entry => entry.receivedAt - entry.timestamp > 300)).toEqual([false, true, false, false]);
        expect(inbox[3]).toMatchObject({ body: inbox[0]!.body, signature: inbox[0]!.signature, timestamp: inbox[0]!.timestamp });
        expect(new Set(inbox.slice(0, 3).map(entry => (JSON.parse(entry.body) as { id: string }).id)).size).toBe(3);
    });

    it("shows the requests as text from which the signature can be computed", () => {
        const s = new Session("A");
        const text = s.send(request("GET", "/receiver/inbox")).response.body;
        const stamps = [...text.matchAll(/^X-Shelf-Timestamp: (\d+)$/gm)].map(match => match[1]);
        const bodies = [...text.matchAll(/^\{.*\}$/gm)].map(match => match[0]);
        expect(bodies).toHaveLength(4);
        const computed = s.send(request("POST", "/tools/hmac", { "X-Secret": "whsec_library_demo" }, `${stamps[0]}.${bodies[0]}\n`));
        expect(computed.json).toEqual({ signature: s.world.inbox[0]!.signature });
        expect(text).toContain(`X-Shelf-Signature: ${s.world.inbox[0]!.signature}`);
    });

    it("asks for the secret, the text and a known reason", () => {
        const s = new Session("A");
        expect(s.send(request("POST", "/tools/hmac", {}, "x")).status).toBe(400);
        expect(s.send(request("POST", "/tools/hmac", { "X-Secret": "k" })).status).toBe(400);
        expect(s.send(request("POST", "/receiver/inbox/9/accept")).status).toBe(404);
        expect(s.send(request("POST", "/receiver/inbox/1/reject", JSON_HEADERS, json({ reason: "no" }))).status).toBe(422);
        expect(s.send(request("GET", "/receiver/inbox/1")).status).toBe(200);
    });

    it("stamps and signs a redelivery anew, with the same payload", () => {
        const s = new Session("A");
        s.send(request("POST", "/webhooks", JSON_HEADERS, json({ url: "https://hooks.example.com/ok", events: ["book.created"] })));
        s.send(request("POST", "/books", JSON_HEADERS, json({ title: "Hyperion", author_id: 2, genre: "scifi", year: 1989 })));
        const before = { ...s.world.deliveries[0]! };
        s.wait(60);
        s.send(request("POST", "/webhooks/deliveries/1/redeliver"));
        const after = s.world.deliveries[0]!;
        expect(after.payload).toBe(before.payload);
        expect(after.timestamp).toBe(before.timestamp + 60);
        expect(after.signature).not.toBe(before.signature);
    });
});

describe("the hidden dataset", () => {
    it("has the same shape as the visible one but other data", () => {
        const a = new Session("A").world;
        const b = new Session("B").world;
        expect(b.books.map(book => book.id)).toEqual(a.books.map(book => book.id));
        expect(b.authors.map(author => author.id)).toEqual(a.authors.map(author => author.id));
        expect(b.books.map(book => book.title)).not.toEqual(a.books.map(book => book.title));
    });

    it("replays a history on the other dataset", () => {
        const a = new Session("A");
        a.send(request("GET", "/books?genre=scifi&per_page=20"));
        const b = a.replayOn("B");
        const titles = (b.exchanges[0]!.json as { data: { title: string }[] }).data.map(book => book.title);
        expect(titles).not.toContain("Dune");
        expect(titles).toContain("Foundation");
    });
});
