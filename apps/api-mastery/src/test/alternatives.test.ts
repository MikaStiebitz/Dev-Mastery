import { describe, expect, it } from "vitest";

import { ALL_LEVELS, EXAMS } from "~/content";
import type { TaskBase } from "~/content/types";
import { grade, startTask, type Grade } from "~/lib/grade";
import { sha256Base64Url } from "~/sim/hash";
import { parseUrl, queryValue, request } from "~/sim/http";
import { negotiate } from "~/sim/server";
import { Session } from "~/sim/session";

/**
 * The content tests prove that every task is solved by its reference solution. These go one step
 * further: other correct ways to send the same thing must pass too, and sloppy shortcuts must not.
 */

function task(id: string): TaskBase {
    const level = ALL_LEVELS.find(entry => entry.level.id === id)?.level;
    if (level && level.kind === "challenge") return level;
    for (const exam of Object.values(EXAMS)) {
        const found = exam.pool.find(entry => entry.id === id);
        if (found) return found;
    }
    throw new Error(`No task "${id}"`);
}

type Step = [method: string, url: string, headers?: Record<string, string>, body?: string] | number;

/** Plays requests (and waits, as plain numbers) on a task. A function step reads earlier answers. */
function play(id: string, steps: (Step | ((session: Session) => Step))[]): Grade {
    const target = task(id);
    const session = startTask(target);
    for (const raw of steps) {
        const step = typeof raw === "function" ? raw(session) : raw;
        if (typeof step === "number") session.wait(step);
        else session.send(request(step[0], step[1], step[2] ?? {}, step[3] ?? ""));
    }
    return grade(target, session);
}

const JSON_TYPE = { "Content-Type": "application/json" };
const FORM = { "Content-Type": "application/x-www-form-urlencoded" };
const last = (session: Session) => session.exchanges[session.exchanges.length - 1]!;
const field = (session: Session, name: string, index = -1) => {
    const entry = index < 0 ? last(session) : session.exchanges[index]!;
    return String((entry.json as Record<string, unknown>)[name]);
};

describe("other correct requests pass", () => {
    it("takes a full URL, a lower-case method and a trailing slash", () => {
        expect(play("first-request", [["get", "https://api.shelf.test/books/"]]).complete).toBe(true);
    });

    it("takes query parameters in any order", () => {
        expect(play("combine-filters", [["GET", "/books?min_rating=4.4&min_year=1980&genre=fantasy"]]).solved).toBe(
            true,
        );
    });

    it("takes the token of a second login and a lower-case scheme", () => {
        const login: Step = ["POST", "/auth/login", JSON_TYPE, '{"email":"ada@example.com","password":"pages-1"}'];
        const result = play("login-token", [
            login,
            login,
            session => ["GET", "/me", { authorization: `bearer ${field(session, "access_token")}` }],
        ]);
        expect(result.complete).toBe(true);
    });

    it("takes books with the same rating in either order", () => {
        expect(play("sort-limit", [["GET", "/books?sort=-rating,-year&per_page=3"]]).complete).toBe(true);
    });

    it("takes the token of a second refresh", () => {
        const refresh =
            (index: number) =>
            (session: Session): Step => [
                "POST",
                "/oauth/token",
                FORM,
                `grant_type=refresh_token&refresh_token=${field(session, "refresh_token", index)}`,
            ];
        const result = play("refresh-token", [
            ["POST", "/oauth/token", FORM, "grant_type=password&username=ada%40example.com&password=pages-1"],
            130,
            session => ["GET", "/me", { Authorization: `Bearer ${field(session, "access_token", 0)}` }],
            refresh(0),
            refresh(2),
            session => ["GET", "/me", { Authorization: `Bearer ${field(session, "access_token")}` }],
        ]);
        expect(result.complete).toBe(true);
    });

    it("takes a careful PUT with If-Match where the task only asks for a safe change", () => {
        const result = play("a3-safe-edit", [
            ["GET", "/books/6"],
            session => {
                const book = last(session);
                return [
                    "PUT",
                    "/books/6",
                    { ...JSON_TYPE, "If-Match": book.response.headers["etag"]! },
                    JSON.stringify({ ...(book.json as object), rating: 3.5 }),
                ];
            },
        ]);
        expect(result.complete).toBe(true);
    });

    it("takes a PUT without the isbn, which stays, as the lesson and the docs say", () => {
        const body =
            '{"title":"A Wizard of Earthsea","author_id":2,"genre":"fantasy","year":1970,"rating":4.2,"copies":2}';
        expect(play("put-whole", [["PUT", "/books/3", JSON_TYPE, body]]).complete).toBe(true);
    });

    it("follows a redirect that carries a query", () => {
        expect(
            play("follow-redirect", [
                ["GET", "/v1/books/2"],
                ["GET", "/books/2?expand=author"],
            ]).done[1],
        ).toBe(true);
    });

    it("does not punish one request with another page size in a feed", () => {
        const pages = (limit: number): (Step | ((session: Session) => Step))[] => [
            ["GET", `/events?limit=${limit}`],
            ...Array.from({ length: 6 }, () => (session: Session): Step => {
                const cursor = (last(session).json as Record<string, unknown>).next_cursor;
                return typeof cursor === "string"
                    ? ["GET", `/events?limit=${limit}&after=${encodeURIComponent(cursor)}`]
                    : ["GET", `/events?limit=${limit}`];
            }),
        ];
        expect(play("cursor-feed", [["GET", "/events"], ...pages(4)]).complete).toBe(true);
        expect(play("a2-feed", [["GET", "/events"], ...pages(5)]).complete).toBe(true);
        // Reading it all in one go is still not the task.
        expect(play("cursor-feed", [["GET", "/events?limit=50"]]).complete).toBe(false);
    });

    it("lets a careful client stay under the rate limit without ever seeing a 429", () => {
        const read = (id: number): Step => ["GET", `/books/${id}`];
        expect(
            play("rate-limit", [read(1), read(2), read(3), read(4), read(5), 10, read(6), read(7), read(8)]).complete,
        ).toBe(true);
    });
});

describe("sloppy answers fail", () => {
    it("wants the token to have expired, not just any 401", () => {
        const result = play("refresh-token", [
            ["POST", "/oauth/token", FORM, "grant_type=password&username=ada%40example.com&password=pages-1"],
            ["GET", "/me"],
            session => [
                "POST",
                "/oauth/token",
                FORM,
                `grant_type=refresh_token&refresh_token=${field(session, "refresh_token", 0)}`,
            ],
            session => ["GET", "/me", { Authorization: `Bearer ${field(session, "access_token")}` }],
        ]);
        expect(result.done[0]).toBe(false);
        expect(result.complete).toBe(false);
    });

    it("wants the full Retry-After after a 503, and says when the run is lost", () => {
        const short = play("retry-503", [["GET", "/flaky"], 1, ["GET", "/flaky"], 2, ["GET", "/flaky"]]);
        expect(short.done).toEqual([true, false]);
        expect(short.lost).toEqual([1]);
        const patient = play("retry-503", [["GET", "/flaky"], 1, 1, ["GET", "/flaky"], 2, ["GET", "/flaky"]]);
        expect(patient.complete).toBe(true);
        expect(patient.lost).toEqual([]);
        // A 503 alone ticks nothing: the wait has to happen first.
        expect(play("retry-503", [["GET", "/flaky"]]).done).toEqual([false, false]);
        expect(play("retry-503", [["GET", "/flaky"], 2]).done).toEqual([false, true]);
        // Nothing is ticked before anything was sent.
        expect(play("retry-503", []).done).toEqual([false, false]);
        expect(play("rate-limit", []).done).toEqual([false, false]);
    });

    it("marks a rate-limit run as lost after hammering on", () => {
        const read = (id: number): Step => ["GET", `/books/${id}`];
        const result = play("rate-limit", [read(1), read(2), read(3), read(4), read(5), read(6), read(6)]);
        expect(result.lost).toEqual([1]);
    });

    it("catches a copied threshold for the best three on the hidden dataset", () => {
        const result = play("sort-limit", [["GET", "/books?min_rating=4.5&sort=-rating"]]);
        expect(result.solved).toBe(true);
        expect(result.onlyHere).toBe(true);
    });

    it("wants a real preflight from the foreign origin", () => {
        expect(play("cors-denied", [["OPTIONS", "/books/1", { Origin: "https://evil.example" }]]).done[0]).toBe(false);
        expect(
            play("cors-denied", [
                ["OPTIONS", "/books/1", { Origin: "https://evil.example", "Access-Control-Request-Method": "POST" }],
            ]).done[0],
        ).toBe(true);
    });

    it("does not count looking at an empty delivery list", () => {
        const result = play("webhook-create", [["GET", "/webhooks/deliveries"]]);
        expect(result.done[2]).toBe(false);
    });

    it("does not count a replayed refusal as a safe retry", () => {
        const login: Step = ["POST", "/auth/login", JSON_TYPE, '{"email":"ada@example.com","password":"pages-1"}'];
        const borrow =
            (key?: string) =>
            (session: Session): Step => [
                "POST",
                "/loans",
                {
                    ...JSON_TYPE,
                    Authorization: `Bearer ${field(session, "access_token", 0)}`,
                    ...(key ? { "Idempotency-Key": key } : {}),
                },
                '{"book_id":5}',
            ];
        // The loan came from a POST without a key; the keyed pair only ever got 409 and its replay.
        const result = play("idempotency", [login, borrow(), borrow("k"), borrow("k")]);
        expect(result.done).toEqual([true, false, true]);
        expect(play("idempotency", [login, borrow("k"), borrow("k")]).complete).toBe(true);
    });

    it("wants every filter, even where two of them give the same list", () => {
        expect(play("combine-filters", [["GET", "/books?genre=fantasy&min_rating=4.4"]]).solved).toBe(false);
    });

    it("does not take an order or a shortlist that is right by luck", () => {
        expect(play("b2-mystery-newest", [["GET", "/books?genre=mystery&sort=-rating"]]).solved).toBe(false);
        expect(play("b2-two-oldest", [["GET", "/books?genre=classic&sort=year"]]).solved).toBe(false);
    });

    it("wants a real ETag, not *", () => {
        const any = play("if-match", [["PATCH", "/books/2", { ...JSON_TYPE, "If-Match": "*" }, '{"rating":4.8}']]);
        expect(any.done[1]).toBe(false);
        const cached = play("etag-304", [
            ["GET", "/books/1"],
            ["GET", "/books/1", { "If-None-Match": "*" }],
        ]);
        expect(cached.done[1]).toBe(false);
    });

    it("wants the 412 for the ETag that worked before, not for a made-up one", () => {
        const patch = (etag: string): Step => [
            "PATCH",
            "/books/2",
            { ...JSON_TYPE, "If-Match": etag },
            '{"rating":4.8}',
        ];
        let etag = "";
        const good = (session: Session) => patch((etag = last(session).response.headers.etag!));
        const made = play("if-match", [patch('"made-up"'), ["GET", "/books/2"], good]);
        expect(made.done).toEqual([true, true, false]);
        expect(play("if-match", [["GET", "/books/2"], good, () => patch(etag)]).done).toEqual([true, true, true]);
    });

    it("notices a PUT that changes the author or the genre", () => {
        const body =
            '{"title":"A Wizard of Earthsea","author_id":1,"genre":"scifi","year":1970,"rating":4.2,"copies":2}';
        expect(play("put-whole", [["PUT", "/books/3", JSON_TYPE, body]]).done).toEqual([true, true, false]);
    });

    it("wants the preflight for the method the task names", () => {
        const preflight = (origin: string, method: string): Step => [
            "OPTIONS",
            "/books/2",
            { Origin: origin, "Access-Control-Request-Method": method },
        ];
        expect(play("cors-denied", [preflight("https://evil.example", "GET")]).done[0]).toBe(false);
        expect(play("p1-cors-no", [preflight("https://spy.example", "DELETE")]).solved).toBe(false);
    });

    it("notices a PATCH that changes more than it should", () => {
        expect(play("patch-book", [["PATCH", "/books/4", JSON_TYPE, '{"year":1935,"copies":9}']]).done).toEqual([
            true,
            true,
            false,
        ]);
        expect(play("patch-book", [["PATCH", "/books/4", JSON_TYPE, '{"year":1935}']]).complete).toBe(true);
    });
});

describe("the simulator keeps to HTTP", () => {
    it("redelivers the same event under the same id", () => {
        const session = new Session("A");
        const hook = '{"url":"https://hooks.example.com/broken","events":["book.created"]}';
        session.send(request("POST", "/webhooks", JSON_TYPE, hook));
        const book = '{"title":"X","author_id":2,"genre":"scifi","year":1989}';
        session.send(request("POST", "/books", JSON_TYPE, book));
        const first = session.world.deliveries[0]!.payload;
        session.wait(30);
        session.send(request("POST", "/webhooks/deliveries/1/redeliver"));
        expect(session.world.deliveries[0]!.payload).toBe(first);
    });

    it("never hands out more books per page than its limit, also without per_page", () => {
        const answer = new Session("A", { maxPerPage: 4 }).send(request("GET", "/books"));
        expect((answer.json as { data: unknown[] }).data).toHaveLength(4);
    });

    it("negotiates the content type by specificity and weight", () => {
        const offered = ["application/json", "text/csv"];
        expect(negotiate(undefined, offered)).toBe("application/json");
        expect(negotiate("*/*", offered)).toBe("application/json");
        expect(negotiate("text/*", offered)).toBe("text/csv");
        expect(negotiate("text/csv, application/json;q=0.5", offered)).toBe("text/csv");
        expect(negotiate("application/json;q=0.2, text/csv;q=0.8", offered)).toBe("text/csv");
        expect(negotiate("text/csv;q=0, */*", offered)).toBe("application/json");
        expect(negotiate("TEXT/CSV; charset=utf-8", offered)).toBe("text/csv");
        expect(negotiate("image/png", offered)).toBeNull();
        expect(negotiate("application/json;q=0", ["application/json"])).toBeNull();
    });

    it("answers a list by the Accept header and says so in Vary", () => {
        const session = new Session("A");
        const csv = session.send(request("GET", "/books", { Accept: "text/*" }));
        expect(csv.status).toBe(200);
        expect(csv.response.headers["content-type"]).toContain("text/csv");
        expect(csv.response.headers["vary"]).toBe("Accept");
        expect(session.send(request("GET", "/books", { Accept: "image/png" })).status).toBe(406);
    });

    it("lists in Allow the methods each URL really takes when asked with OPTIONS", () => {
        const session = new Session("A");
        const allow = (path: string) => session.send(request("OPTIONS", path)).response.headers["allow"];
        expect(allow("/auth/login")).toBe("POST, OPTIONS");
        expect(allow("/oauth/token")).toBe("POST, OPTIONS");
        expect(allow("/webhooks")).toBe("GET, POST, OPTIONS");
        expect(allow("/webhooks/1")).toBe("GET, PATCH, DELETE, OPTIONS");
        expect(allow("/loans/1")).toBe("GET, PATCH, OPTIONS");
        expect(allow("/graphql/schema")).toBe("GET, OPTIONS");
        expect(allow("/oauth/authorize")).toBe("GET, HEAD, OPTIONS");
        expect(allow("/tools/hmac")).toBe("POST, OPTIONS");
        expect(allow("/receiver/inbox")).toBe("GET, HEAD, OPTIONS");
        expect(allow("/receiver/inbox/1/accept")).toBe("POST, OPTIONS");
        // The 405 for a method the URL does not take names the same list.
        const refused = session.send(request("GET", "/auth/login"));
        expect(refused.status).toBe(405);
        expect(refused.response.headers["allow"]).toBe("POST, OPTIONS");
    });

    it("answers 401, not 403, for an API key it does not know", () => {
        const answer = new Session("A").send(request("GET", "/stats", { "X-API-Key": "nope" }));
        expect(answer.status).toBe(401);
        expect(answer.response.headers["www-authenticate"]).toBe("ApiKey");
    });

    it("treats the same JSON with other spacing as the same idempotent request", () => {
        const session = new Session("A");
        session.send(request("POST", "/auth/login", JSON_TYPE, '{"email":"ada@example.com","password":"pages-1"}'));
        const auth = {
            ...JSON_TYPE,
            Authorization: `Bearer ${field(session, "access_token")}`,
            "Idempotency-Key": "k-1",
        };
        expect(session.send(request("POST", "/loans", auth, '{"book_id":5}')).status).toBe(201);
        const again = session.send(request("POST", "/loans", auth, '{ "book_id": 5 }'));
        expect(again.status).toBe(201);
        expect(again.response.headers["idempotent-replayed"]).toBe("true");
        expect(session.send(request("POST", "/loans", auth, '{"book_id":2}')).status).toBe(422);
    });

    it("replays a refusal under the same key instead of deciding again", () => {
        const session = new Session("A");
        session.send(request("POST", "/auth/login", JSON_TYPE, '{"email":"ada@example.com","password":"pages-1"}'));
        const auth = { ...JSON_TYPE, Authorization: `Bearer ${field(session, "access_token")}` };
        expect(session.send(request("POST", "/loans", auth, '{"book_id":5}')).status).toBe(201);
        const keyed = { ...auth, "Idempotency-Key": "k-2" };
        expect(session.send(request("POST", "/loans", keyed, '{"book_id":5}')).status).toBe(409);
        const again = session.send(request("POST", "/loans", keyed, '{"book_id":5}'));
        expect(again.status).toBe(409);
        expect(again.response.headers["idempotent-replayed"]).toBe("true");
    });

    it("rejects a GraphQL variable that was never declared or has the wrong type", () => {
        const session = new Session("A");
        const ask = (query: string) =>
            session.send(
                request("POST", "/graphql", JSON_TYPE, JSON.stringify({ query, variables: { genre: "MYSTERY" } })),
            ).json as { data?: unknown; errors?: { message: string }[] };
        expect(ask("{ books(genre: $genre) { title } }").errors?.[0]?.message).toBe(
            'Variable "$genre" is not defined.',
        );
        expect(ask("query Q($genre: String!) { books(genre: $genre) { title } }").errors?.[0]?.message).toBe(
            'Variable "$genre" of type "String!" used in position expecting type "Genre".',
        );
        expect(ask("query Q($genre: Genre) { books(genre: $genre) { title } }").errors).toBeUndefined();
        expect(ask("query Q($id: ID) { book(id: $id) { title } }").errors?.[0]?.message).toBe(
            'Variable "$id" of type "ID" used in position expecting type "ID!".',
        );
    });
});

describe("the full Retry-After of the rate limit", () => {
    const read = (id: number): Step => ["GET", `/books/${id}`];
    const toTheLimit = [1, 2, 3, 4, 5, 6].map(read);
    const rest = [read(6), read(7), read(8)];

    it("takes the wait in one piece or in several", () => {
        expect(play("rate-limit", [...toTheLimit, 10, ...rest]).complete).toBe(true);
        expect(play("rate-limit", [...toTheLimit, 5, 5, ...rest]).complete).toBe(true);
        expect(play("rate-limit", [...toTheLimit, 30, ...rest]).complete).toBe(true);
    });

    it("refuses a shorter wait and says the run is lost", () => {
        for (const short of [1, 5, 9]) {
            const result = play("rate-limit", [...toTheLimit, short, ...rest]);
            expect(result.done[1], `after ${short} s`).toBe(false);
            expect(result.lost, `after ${short} s`).toEqual([1]);
        }
        // Creeping up to the full time with requests in between is hammering too.
        expect(play("rate-limit", [...toTheLimit, 5, read(6), 5, ...rest]).lost).toEqual([1]);
    });
});

const VERIFIER = "0123456789012345678901234567890123456789abc";

/** The authorize request with the challenge of `VERIFIER`, and the code exchange for what it returns. */
const authorize = (
    extra = "",
    base = "response_type=code&client_id=shelf-app&redirect_uri=https%3A%2F%2Fapp.shelf.test%2Fcallback&state=xyz",
): Step => [
    "GET",
    `/oauth/authorize?${base}&code_challenge=${sha256Base64Url(VERIFIER)}&code_challenge_method=S256${extra}`,
];
const codeFrom = (session: Session, index = 0) => {
    const redirect = session.exchanges.filter(entry => entry.path === "/oauth/authorize")[index]!;
    return queryValue(parseUrl(redirect.response.headers["location"]!), "code")!;
};
const swap =
    (verifier = VERIFIER) =>
    (session: Session): Step => [
        "POST",
        "/oauth/token",
        FORM,
        `grant_type=authorization_code&client_id=shelf-app&code=${codeFrom(session)}&redirect_uri=https://app.shelf.test/callback&code_verifier=${verifier}`,
    ];
const me = (session: Session): Step => ["GET", "/me", { Authorization: `Bearer ${field(session, "access_token")}` }];

describe("the PKCE level", () => {
    it("takes any verifier and state, with or without the hashing tool, the redirect followed or not", () => {
        const result = play("oauth-pkce", [
            authorize(),
            session => ["GET", session.exchanges[0]!.response.headers["location"]!],
            swap(),
            me,
        ]);
        expect(result.complete).toBe(true);
        expect(result.mistakes).toBe(0);
    });

    it("is not solved with the password grant, or without a state", () => {
        const password = play("oauth-pkce", [
            ["POST", "/oauth/token", FORM, "grant_type=password&username=ada%40example.com&password=pages-1"],
            me,
        ]);
        expect(password.done).toEqual([false, false, false]);
        const stateless = "response_type=code&client_id=shelf-app&redirect_uri=https://app.shelf.test/callback";
        const result = play("oauth-pkce", [authorize("", stateless), swap(), me]);
        expect(result.done).toEqual([false, true, true]);
    });

    it("gets no token for a wrong verifier, and none for the challenge sent as the verifier", () => {
        expect(play("oauth-pkce", [authorize(), swap(`${VERIFIER}x`), me]).done).toEqual([true, false, false]);
        expect(play("oauth-pkce", [authorize(), swap(sha256Base64Url(VERIFIER)), me]).done).toEqual([
            true,
            false,
            false,
        ]);
    });
});

describe("the Cache-Control level", () => {
    const key = { "X-API-Key": "key_demo_123" };
    const first: Step[] = [
        ["GET", "/books/1"],
        ["GET", "/authors/1"],
        ["GET", "/stats", key],
    ];
    const revalidate = (session: Session): Step => [
        "GET",
        "/books/1",
        { "If-None-Match": session.exchanges[0]!.response.headers["etag"]! },
    ];
    const stats: Step = ["GET", "/stats", key];

    it("takes the wait in pieces and the requests in any order", () => {
        const result = play("cache-control", [
            ...first.slice().reverse(),
            60,
            60,
            stats,
            session => revalidate({ exchanges: [session.exchanges[2]!] } as unknown as Session),
        ]);
        expect(result.complete).toBe(true);
        expect(play("cache-control", [...first, 300, revalidate, stats]).complete).toBe(true);
    });

    it("marks the run lost when a fresh copy was asked for again", () => {
        expect(play("cache-control", [...first, 120, revalidate, stats, ["GET", "/authors/1"]]).lost).toEqual([3]);
        expect(play("cache-control", [...first, 30, revalidate]).lost).toEqual([3]);
        // Once renewed by the 304, the book is fresh for another minute.
        expect(play("cache-control", [...first, 120, revalidate, stats, revalidate]).lost).toEqual([3]);
    });

    it("wants the wait, the condition for the book and the full stats", () => {
        expect(play("cache-control", first).done).toEqual([true, false, false, false]);
        expect(play("cache-control", [...first, 60, revalidate, stats]).done).toEqual([true, false, false, false]);
        expect(play("cache-control", [...first, 120, ["GET", "/books/1"], stats]).done).toEqual([
            true,
            false,
            true,
            false,
        ]);
        expect(play("cache-control", [...first, 120, revalidate]).done).toEqual([true, true, false, false]);
    });
});

describe("the signature level", () => {
    const hmac =
        (id: number, secret = "whsec_library_demo") =>
        (session: Session): Step => {
            const entry = session.world.inbox[id - 1]!;
            return [
                "POST",
                "/tools/hmac",
                { "X-Secret": secret, "Content-Type": "text/plain" },
                `${entry.timestamp}.${entry.body}`,
            ];
        };
    const accept = (id: number): Step => ["POST", `/receiver/inbox/${id}/accept`];
    const reject = (id: number, reason: string): Step => [
        "POST",
        `/receiver/inbox/${id}/reject`,
        JSON_TYPE,
        `{"reason":"${reason}"}`,
    ];
    const others = [reject(2, "too_old"), reject(3, "bad_signature")];

    it("takes either delivery of the genuine event as the one to keep, in any order", () => {
        expect(play("webhook-verify", [...others, reject(1, "duplicate"), hmac(4), accept(4)]).complete).toBe(true);
    });

    it("lets a rejection be corrected, but not an acceptance", () => {
        const corrected = play("webhook-verify", [
            reject(2, "bad_signature"),
            hmac(1),
            accept(1),
            reject(4, "duplicate"),
            ...others,
        ]);
        expect(corrected.complete).toBe(true);
        const session = startTask(task("webhook-verify"));
        session.send(request("POST", "/receiver/inbox/3/accept"));
        expect(
            session.send(request("POST", "/receiver/inbox/3/reject", JSON_TYPE, '{"reason":"bad_signature"}')).status,
        ).toBe(409);
    });

    it("is lost by trusting the forged, the old, the second or an unchecked request", () => {
        expect(play("webhook-verify", [accept(3)]).lost).toEqual([0, 3]);
        expect(play("webhook-verify", [hmac(2), accept(2)]).lost).toEqual([4]);
        expect(play("webhook-verify", [hmac(1), accept(1), accept(4)]).lost).toEqual([1, 2]);
        expect(play("webhook-verify", [accept(1), reject(4, "duplicate"), ...others]).lost).toEqual([0]);
        expect(play("webhook-verify", [hmac(1, "guess"), accept(1)]).lost).toEqual([0]);
        // Computing it afterwards is not verifying before acting.
        expect(play("webhook-verify", [accept(1), hmac(1)]).lost).toEqual([0]);
    });

    it("does not take rejecting everything, or the wrong reasons", () => {
        const all = play("webhook-verify", [reject(1, "duplicate"), ...others, reject(4, "duplicate")]);
        expect(all.done).toEqual([false, false, false, true, true]);
        const swapped = play("webhook-verify", [
            hmac(1),
            accept(1),
            reject(2, "duplicate"),
            reject(3, "too_old"),
            reject(4, "too_old"),
        ]);
        expect(swapped.done).toEqual([true, true, false, false, false]);
    });
});
