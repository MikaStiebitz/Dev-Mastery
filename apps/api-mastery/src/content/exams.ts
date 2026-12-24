import { asRecord, bearerOf, errorCode, eventsSeen, followed, got, header, L, listIds, loginAs, m, namesETag, nextLink, objective, patientAfter, responseHeader, rushedAfter, sameList, sameSet, seenIds, truth, unchanged, usedRefreshedToken } from "./dsl";
import type { Ctx, ExamDef, ExamTask } from "./types";
import { DEMO_API_KEY } from "~/sim/server";
import type { Exchange } from "~/sim/session";

/**
 * The final exams. Each has five slots with two variants; an attempt draws one task per slot, so a
 * retake is not the same paper. Tasks are solved like the lessons' tasks (and checked on the hidden
 * dataset), but without a lesson or hints: only the goal and the checklist of the objectives.
 */

const JSON_TYPE = [["Content-Type", "application/json"]] as const;

type Pick = Omit<ExamTask, "slot" | "points" | "hints"> & { hints?: ExamTask["hints"] };

const slot = (slotNumber: number, points: number, task: Pick): ExamTask => ({ hints: [], ...task, slot: slotNumber, points });

const newest = (a: { year: number; id: number }, b: { year: number; id: number }) => b.year - a.year || a.id - b.id;
const oldest = (a: { year: number; id: number }, b: { year: number; id: number }) => a.year - b.year || a.id - b.id;

const listing = (c: Ctx, pattern: RegExp): Exchange[] => c.exchanges.filter(entry => entry.method === "GET" && entry.status === 200 && pattern.test(entry.path));

function titlesOf(value: unknown, key = "title"): string[] {
    return Array.isArray(value) ? value.map(item => String(asRecord(item)?.[key])).sort() : [];
}
const sameNames = (a: string[], b: string[]) => a.length === b.length && a.every((name, index) => name === b[index]);

const gql = (c: Ctx) => got(c, "POST", "/graphql", 200);
const gqlData = (entry: Exchange) => asRecord(asRecord(entry.json)?.data);

// ── Beginner ────────────────────────────────────────────────────────────────

const beginnerPool: ExamTask[] = [
    slot(1, 20, {
        id: "b1-one-book",
        title: L("Look up a book", "Ein Buch nachschlagen"),
        story: L("A reader asks about the book with the number 11.", "Eine Leserin fragt nach dem Buch mit der Nummer 11."),
        goal: L("Read book 11.", "Lies Buch 11."),
        docs: ["get-book"],
        starter: { method: "GET", url: "/books" },
        objectives: [objective("read", L("Book 11 was read (200)", "Buch 11 wurde gelesen (200)"), c => got(c, "GET", "/books/11", 200).length > 0)],
        solve: api => void api.send("GET", "/books/11"),
    }),
    slot(1, 20, {
        id: "b1-author-books",
        title: L("An author's books", "Die Bücher eines Autors"),
        story: L("A reader wants everything by author 5.", "Eine Leserin will alles von Autor 5."),
        goal: L("List exactly the books of author 5.", "Liste genau die Bücher von Autor 5 auf."),
        docs: ["list-books", "authors"],
        starter: { method: "GET", url: "/books" },
        objectives: [
            objective(
                "mine",
                L("The response has exactly the books of author 5", "Die Response enthält genau die Bücher von Autor 5"),
                c => listing(c, /^\/(books|authors\/5\/books)$/).some(entry => sameSet(listIds(entry), truth(c, book => book.author_id === 5))),
            ),
        ],
        solve: api => void api.send("GET", "/books?author_id=5"),
    }),
    slot(2, 20, {
        id: "b2-mystery-newest",
        title: L("Newest mysteries first", "Neueste Krimis zuerst"),
        story: L("The crime shelf should start with the most recent book.", "Das Krimi-Regal soll mit dem jüngsten Buch beginnen."),
        goal: L("List the mystery books, newest first.", "Liste die Krimis auf, die neuesten zuerst."),
        docs: ["list-books"],
        starter: { method: "GET", url: "/books" },
        objectives: [
            objective(
                "sorted",
                L("The mystery books arrive newest first", "Die Krimis kommen sortiert an, die neuesten zuerst"),
                c =>
                    listing(c, /^\/books$/).some(entry =>
                        // With two books an order can be right by luck, so the server has to sort by year.
                        entry.query.sort?.split(",")[0] === "-year" &&
                        sameList(
                            listIds(entry),
                            c.world.books
                                .filter(book => book.genre === "mystery")
                                .sort(newest)
                                .map(book => book.id),
                        ),
                    ),
            ),
        ],
        solve: api => void api.send("GET", "/books?genre=mystery&sort=-year"),
    }),
    slot(2, 20, {
        id: "b2-two-oldest",
        title: L("The two oldest books", "Die zwei ältesten Bücher"),
        story: L("A display wants the two oldest books of the library.", "Eine Vitrine will die zwei ältesten Bücher der Bibliothek."),
        goal: L("Get exactly the 2 books with the earliest year, oldest first.", "Hol genau die 2 Bücher mit dem frühesten Jahr, das älteste zuerst."),
        docs: ["list-books"],
        starter: { method: "GET", url: "/books" },
        objectives: [
            objective(
                "oldest",
                L("The response has the two oldest books in order", "Die Response enthält die zwei ältesten Bücher in Reihenfolge"),
                c =>
                    listing(c, /^\/books$/).some(entry =>
                        // The two oldest of the whole library: no filter may narrow the list first.
                        asRecord(asRecord(entry.json)?.meta)?.total === c.world.books.length &&
                        sameList(
                            listIds(entry),
                            [...c.world.books]
                                .sort(oldest)
                                .slice(0, 2)
                                .map(book => book.id),
                        ),
                    ),
            ),
        ],
        solve: api => void api.send("GET", "/books?sort=year&per_page=2"),
    }),
    slot(3, 20, {
        id: "b3-create-classic",
        title: L("Catalogue a classic", "Einen Klassiker aufnehmen"),
        story: L(m`"${"Bleak House"}" has arrived.`, m`"${"Bleak House"}" ist angekommen.`),
        goal: L(m`Add "${"Bleak House"}": ${"classic"}, 1853, author 4.`, m`Lege "${"Bleak House"}" an: ${"classic"}, 1853, Autor 4.`),
        docs: ["create-book"],
        starter: { method: "POST", url: "/books" },
        objectives: [
            objective("created", L("The POST answered 201", "Der POST antwortete mit 201"), c => got(c, "POST", "/books", 201).length > 0),
            objective("data", L("The book is in the catalogue with these values", "Das Buch steht mit diesen Werten im Katalog"), c => c.world.books.some(book => book.title === "Bleak House" && book.genre === "classic" && book.year === 1853 && book.author_id === 4)),
        ],
        solve: api => void api.send("POST", "/books", { json: { title: "Bleak House", author_id: 4, genre: "classic", year: 1853 } }),
    }),
    slot(3, 20, {
        id: "b3-create-copies",
        title: L("A book with three copies", "Ein Buch mit drei Exemplaren"),
        story: L(m`"${"Mort"}" came in three copies.`, m`"${"Mort"}" kam in drei Exemplaren.`),
        goal: L(m`Add "${"Mort"}": ${"fantasy"}, 1987, author 5, 3 copies.`, m`Lege "${"Mort"}" an: ${"fantasy"}, 1987, Autor 5, 3 Exemplare.`),
        docs: ["create-book"],
        starter: { method: "POST", url: "/books" },
        objectives: [
            objective("data", L(m`"${"Mort"}" exists with 3 copies`, m`"${"Mort"}" existiert mit 3 Exemplaren`), c => c.world.books.some(book => book.title === "Mort" && book.genre === "fantasy" && book.year === 1987 && book.author_id === 5 && book.copies === 3)),
        ],
        solve: api => void api.send("POST", "/books", { json: { title: "Mort", author_id: 5, genre: "fantasy", year: 1987, copies: 3 } }),
    }),
    slot(4, 20, {
        id: "b4-patch-rating",
        title: L("Correct a rating", "Eine Bewertung korrigieren"),
        story: L("Book 8 deserves a better rating.", "Buch 8 verdient eine bessere Bewertung."),
        goal: L("Set the rating of book 8 to `4.9` and leave everything else as it is.", "Setze die Bewertung von Buch 8 auf `4.9` und lass alles andere, wie es ist."),
        docs: ["patch-book"],
        starter: { method: "GET", url: "/books/8" },
        objectives: [
            objective("rating", L("Book 8 has the rating 4.9", "Buch 8 hat die Bewertung 4,9"), c => c.world.books.find(book => book.id === 8)?.rating === 4.9),
            objective(
                "rest",
                L("Everything else about book 8 is unchanged", "Alles andere an Buch 8 ist unverändert"),
                c => unchanged(c, 8, ["rating"]),
            ),
        ],
        solve: api => void api.send("PATCH", "/books/8", { json: { rating: 4.9 } }),
    }),
    slot(4, 20, {
        id: "b4-delete-verify",
        title: L("Remove and confirm", "Entfernen und bestätigen"),
        story: L("Book 13 is damaged beyond repair.", "Buch 13 ist nicht mehr zu retten."),
        goal: L("Delete book 13 and prove with a request that it is gone.", "Lösche Buch 13 und beweise mit einem Request, dass es weg ist."),
        docs: ["delete-book"],
        expected: [404],
        starter: { method: "DELETE", url: "/books/13" },
        objectives: [
            objective("deleted", L("DELETE /books/13 answered 204", "DELETE /books/13 antwortete mit 204"), c => got(c, "DELETE", "/books/13", 204).length > 0),
            objective("proof", L("A later GET answered 404", "Ein späteres GET antwortete mit 404"), c => got(c, "GET", "/books/13", 404).length > 0),
        ],
        solve: api => {
            api.send("DELETE", "/books/13");
            api.send("GET", "/books/13");
        },
    }),
    slot(5, 20, {
        id: "b5-repair",
        title: L("Repair a request", "Einen Request reparieren"),
        story: L("This request was copied from a script. It fails.", "Dieser Request stammt aus einem Skript. Er scheitert."),
        goal: L(m`Make it work so that "${"Emma Woodhouse"}" is created.`, m`Bring ihn zum Laufen, sodass "${"Emma Woodhouse"}" angelegt wird.`),
        docs: ["create-book", "authors"],
        expected: [422, 415, 400],
        starter: { method: "POST", url: "/books", headers: [["Content-Type", "text/plain"]], body: '{ "title": "Emma Woodhouse", "author_id": "4", "genre": "classic", "year": 1815 }' },
        objectives: [objective("created", L(m`"${"Emma Woodhouse"}" was created (201)`, m`"${"Emma Woodhouse"}" wurde angelegt (201)`), c => got(c, "POST", "/books", 201).length > 0 && c.world.books.some(book => book.title === "Emma Woodhouse"))],
        solve: api => {
            api.send("POST", "/books", { headers: { "Content-Type": "text/plain" }, body: '{ "title": "Emma Woodhouse", "author_id": "4", "genre": "classic", "year": 1815 }' });
            api.send("POST", "/books", { json: { title: "Emma Woodhouse", author_id: 4, genre: "classic", year: 1815 } });
        },
    }),
    slot(5, 20, {
        id: "b5-redirect",
        title: L("Follow the signpost", "Dem Wegweiser folgen"),
        story: L("An old link points to /catalog.", "Ein alter Link zeigt auf /catalog."),
        goal: L("Request /catalog and then the address it points to.", "Frag /catalog an und dann die Adresse, auf die es verweist."),
        docs: ["old-address"],
        starter: { method: "GET", url: "/catalog" },
        objectives: [
            objective("moved", L("/catalog answered with a redirect", "/catalog antwortete mit einer Weiterleitung"), c => got(c, "GET", "/catalog", 302).length > 0),
            objective(
                "followed",
                L("The address from Location was requested (200)", "Die Adresse aus Location wurde angefragt (200)"),
                c => got(c, "GET", "/catalog", 302).some(move => followed(c, move)),
            ),
        ],
        solve: api => {
            const move = api.send("GET", "/catalog");
            api.send("GET", responseHeader(move, "location")!);
        },
    }),
];

// ── Advanced ────────────────────────────────────────────────────────────────

const advancedPool: ExamTask[] = [
    slot(1, 20, {
        id: "a1-grace-me",
        title: L("Who am I?", "Wer bin ich?"),
        story: L("Check which account a token belongs to.", "Prüfe, zu welchem Konto ein Token gehört."),
        goal: L("Log in as grace@example.com (pages-2) and read /me with her token.", "Logge dich als grace@example.com (pages-2) ein und lies /me mit ihrem Token."),
        docs: ["login", "me"],
        starter: { method: "POST", url: "/auth/login" },
        expected: [401, 422],
        objectives: [objective("me", L("/me answered 200 for Grace", "/me antwortete mit 200 für Grace"), c => got(c, "GET", "/me", 200).some(entry => asRecord(entry.json)?.email === "grace@example.com" && Boolean(bearerOf(entry))))],
        solve: api => void api.send("GET", "/me", { headers: loginAs(api, "grace@example.com", "pages-2") }),
    }),
    slot(1, 20, {
        id: "a1-stats-key",
        title: L("The reporting key", "Der Report-Key"),
        story: L("A service reads the library numbers.", "Ein Dienst liest die Zahlen der Bibliothek."),
        goal: L("Read /stats with the API key key_demo_123, sent where it belongs.", "Lies /stats mit dem API-Key key_demo_123, dort gesendet, wo er hingehört."),
        docs: ["stats"],
        expected: [400, 401, 403],
        starter: { method: "GET", url: "/stats" },
        objectives: [objective("stats", L("/stats answered 200 and the key was not in the URL", "/stats antwortete mit 200 und der Key stand nicht in der URL"), c => got(c, "GET", "/stats", 200).some(entry => header(entry, "x-api-key") === DEMO_API_KEY && !("api_key" in entry.query)))],
        solve: api => void api.send("GET", "/stats", { headers: { "X-API-Key": DEMO_API_KEY } }),
    }),
    slot(2, 20, {
        id: "a2-all-books",
        title: L("Every book, 4 at a time", "Jedes Buch, 4 auf einmal"),
        story: L("This server hands out at most 4 books per page.", "Dieser Server gibt höchstens 4 Bücher pro Seite aus."),
        goal: L("Read the whole catalogue so that you have seen every book.", "Lies den ganzen Katalog, sodass du jedes Buch gesehen hast."),
        docs: ["list-books"],
        server: { maxPerPage: 4 },
        starter: { method: "GET", url: "/books" },
        objectives: [objective("all", L("Every book appeared in a response", "Jedes Buch kam in einer Response vor"), c => c.world.books.every(book => seenIds(c, "/books").has(book.id)))],
        solve: api => {
            let page = api.send("GET", "/books");
            for (let guard = 0; guard < 10; guard += 1) {
                const next = nextLink(page);
                if (!next) break;
                page = api.send("GET", next);
            }
        },
    }),
    slot(2, 20, {
        id: "a2-feed",
        title: L("The whole feed", "Der ganze Feed"),
        story: L("An audit needs every event of the activity feed.", "Eine Prüfung braucht jedes Ereignis des Aktivitäts-Feeds."),
        goal: L("Read the feed to its end, 5 events per request.", "Lies den Feed bis zum Ende, 5 Ereignisse pro Request."),
        docs: ["events"],
        starter: { method: "GET", url: "/events" },
        objectives: [
            objective(
                "all",
                L("Every event came from a request with limit=5", "Jedes Ereignis kam aus einem Request mit limit=5"),
                c => {
                    const seen = eventsSeen(c, "5");
                    return c.world.events.every(event => seen.has(event.id));
                },
            ),
        ],
        solve: api => {
            let page = api.send("GET", "/events?limit=5");
            for (let guard = 0; guard < 10; guard += 1) {
                const cursor = asRecord(page.json)?.next_cursor;
                if (typeof cursor !== "string") break;
                page = api.send("GET", `/events?limit=5&after=${encodeURIComponent(cursor)}`);
            }
        },
    }),
    slot(3, 20, {
        id: "a3-cache",
        title: L("Ask cheaply", "Günstig fragen"),
        story: L("A dashboard re-reads book 5 often.", "Ein Dashboard liest Buch 5 oft neu."),
        goal: L("Read book 5, then repeat the read so that the server answers 304.", "Lies Buch 5 und wiederhole das Lesen so, dass der Server 304 antwortet."),
        docs: ["get-book"],
        hidden: false,
        starter: { method: "GET", url: "/books/5" },
        objectives: [objective("304", L("A repeat read with If-None-Match answered 304", "Ein erneutes Lesen mit If-None-Match antwortete mit 304"), c => got(c, "GET", "/books/5", 304).some(entry => namesETag(entry, "If-None-Match")))],
        solve: api => {
            const first = api.send("GET", "/books/5");
            api.send("GET", "/books/5", { headers: { "If-None-Match": responseHeader(first, "etag")! } });
        },
    }),
    slot(3, 20, {
        id: "a3-safe-edit",
        title: L("A careful edit", "Eine vorsichtige Änderung"),
        story: L("The server demands If-Match for every change.", "Der Server verlangt für jede Änderung If-Match."),
        goal: L("Set the rating of book 6 to `3.5` without overwriting anyone's change.", "Setze die Bewertung von Buch 6 auf `3.5`, ohne die Änderung eines anderen zu überschreiben."),
        docs: ["get-book", "patch-book"],
        hidden: false,
        server: { requireIfMatch: true },
        expected: [428],
        starter: { method: "PATCH", url: "/books/6", headers: JSON_TYPE, body: '{ "rating": 3.5 }' },
        objectives: [
            objective("rating", L("The rating is 3.5", "Die Bewertung ist 3,5"), c => c.world.books.find(book => book.id === 6)?.rating === 3.5),
            objective("safe", L("The change carried If-Match and nothing else changed", "Die Änderung trug If-Match, sonst blieb alles gleich"), c => [...got(c, "PATCH", "/books/6", 200), ...got(c, "PUT", "/books/6", 200)].some(entry => namesETag(entry, "If-Match")) && unchanged(c, 6, ["rating"])),
        ],
        solve: api => {
            const etag = responseHeader(api.send("GET", "/books/6"), "etag")!;
            api.send("PATCH", "/books/6", { headers: { "If-Match": etag }, json: { rating: 3.5 } });
        },
    }),
    slot(4, 20, {
        id: "a4-limit",
        title: L("Mind the limit", "Das Limit beachten"),
        story: L("Only 3 requests are allowed every 6 seconds.", "Nur 3 Requests alle 6 Sekunden sind erlaubt."),
        goal: L("Read books 1 to 6, one request each, and give up on none.", "Lies die Bücher 1 bis 6, je ein Request, und gib bei keinem auf."),
        docs: ["get-book"],
        server: { rateLimit: { limit: 3, windowSec: 6 } },
        clock: true,
        expected: [429],
        starter: { method: "GET", url: "/books/1" },
        objectives: [objective("all", L("Books 1 to 6 were each read (200)", "Die Bücher 1 bis 6 wurden je gelesen (200)"), c => [1, 2, 3, 4, 5, 6].every(id => got(c, "GET", `/books/${id}`, 200).length > 0))],
        solve: api => {
            for (let id = 1; id <= 6; id += 1) {
                for (let tries = 0; tries < 3; tries += 1) {
                    const answer = api.send("GET", `/books/${id}`);
                    if (answer.status !== 429) break;
                    api.wait(Number(responseHeader(answer, "retry-after") ?? "6"));
                }
            }
        },
    }),
    slot(4, 20, {
        id: "a4-flaky",
        title: L("A stubborn service", "Ein hartnäckiger Dienst"),
        story: L("/flaky is busy three times in a row before it answers.", "/flaky ist dreimal hintereinander ausgelastet, bevor es antwortet."),
        goal: L("Get a 200 from /flaky, waiting as the server asks between tries.", "Hol eine 200 von /flaky und warte zwischen den Versuchen, wie der Server es verlangt."),
        docs: ["flaky"],
        server: { flakyFailures: 3 },
        clock: true,
        expected: [503],
        starter: { method: "GET", url: "/flaky" },
        objectives: [
            objective("ok", L("/flaky answered 200", "/flaky antwortete mit 200"), c => got(c, "GET", "/flaky", 200).length > 0),
            objective(
                "waited",
                L("After every 503 you waited at least as long as Retry-After says", "Nach jeder 503 hast du mindestens so lange gewartet, wie Retry-After sagt"),
                c => patientAfter(c, 503),
                c => rushedAfter(c, 503),
            ),
        ],
        solve: api => {
            for (let tries = 0; tries < 6; tries += 1) {
                const answer = api.send("GET", "/flaky");
                if (answer.status === 200) break;
                api.wait(Number(responseHeader(answer, "retry-after") ?? "2"));
            }
        },
    }),
    slot(5, 20, {
        id: "a5-borrow-once",
        title: L("Borrow exactly once", "Genau einmal ausleihen"),
        story: L("A flaky connection makes the app repeat requests.", "Eine wacklige Verbindung lässt die App Requests wiederholen."),
        goal: L("As grace@example.com (pages-2), borrow book 8, sending the request twice with one Idempotency-Key. She must have exactly one loan of it.", "Leih als grace@example.com (pages-2) Buch 8 aus und sende den Request zweimal mit demselben Idempotency-Key. Sie darf genau eine Ausleihe davon haben."),
        docs: ["login", "loans"],
        starter: { method: "POST", url: "/auth/login" },
        expected: [401, 422],
        objectives: [
            objective("once", L("Grace has exactly one active loan of book 8", "Grace hat genau eine aktive Ausleihe von Buch 8"), c => c.world.loans.filter(loan => loan.user_id === 2 && loan.book_id === 8 && loan.status === "active").length === 1),
            objective("replayed", L("The repeat was answered with the first answer", "Die Wiederholung wurde mit der ersten Antwort beantwortet"), c => c.exchanges.some(entry => entry.status === 201 && responseHeader(entry, "idempotent-replayed") === "true")),
        ],
        solve: api => {
            const options = { headers: { ...loginAs(api, "grace@example.com", "pages-2"), "Idempotency-Key": "grace-8" }, json: { book_id: 8 } };
            api.send("POST", "/loans", options);
            api.send("POST", "/loans", options);
        },
    }),
    slot(5, 20, {
        id: "a5-refresh",
        title: L("A token that expired", "Ein Token, das abgelaufen ist"),
        story: L("Tokens live only 60 seconds here.", "Tokens leben hier nur 60 Sekunden."),
        goal: L("Get a token with grant_type=password (ada@example.com / pages-1), let it expire, then use the refresh token so that /me works again.", "Hol ein Token mit grant_type=password (ada@example.com / pages-1), lass es ablaufen und benutze dann das Refresh-Token, damit /me wieder funktioniert."),
        docs: ["oauth-token", "me"],
        server: { tokenTtlSec: 60 },
        clock: true,
        expected: [401, 400],
        starter: { method: "POST", url: "/oauth/token" },
        objectives: [
            objective("expired", L("/me answered 401 after the expiry", "/me antwortete nach dem Ablauf mit 401"), c => got(c, "GET", "/me", 401).some(entry => errorCode(entry) === "token_expired")),
            objective(
                "again",
                L("/me answered 200 with the refreshed token", "/me antwortete mit 200 mit dem erneuerten Token"),
                usedRefreshedToken,
            ),
        ],
        solve: api => {
            const form = { "Content-Type": "application/x-www-form-urlencoded" };
            const first = asRecord(api.send("POST", "/oauth/token", { headers: form, body: "grant_type=password&username=ada%40example.com&password=pages-1" }).json)!;
            api.wait(70);
            api.send("GET", "/me", { headers: { Authorization: `Bearer ${String(first.access_token)}` } });
            const second = asRecord(api.send("POST", "/oauth/token", { headers: form, body: `grant_type=refresh_token&refresh_token=${String(first.refresh_token)}` }).json)!;
            api.send("GET", "/me", { headers: { Authorization: `Bearer ${String(second.access_token)}` } });
        },
    }),
];

// ── Pro ─────────────────────────────────────────────────────────────────────

const proPool: ExamTask[] = [
    slot(1, 20, {
        id: "p1-cors-ok",
        title: L("The partner page", "Die Partnerseite"),
        story: L("https://app.shelf.test wants to POST from a browser.", "https://app.shelf.test will aus einem Browser per POST senden."),
        goal: L("Send the preflight for POST from https://app.shelf.test to /books and get the allowance.", "Schick den Preflight für POST von https://app.shelf.test an /books und hol die Erlaubnis."),
        docs: ["cors"],
        starter: { method: "OPTIONS", url: "/books" },
        objectives: [objective("ok", L("The preflight was allowed for this origin and POST", "Der Preflight wurde für diese Origin und POST erlaubt"), c => c.exchanges.some(entry => entry.method === "OPTIONS" && entry.path === "/books" && header(entry, "origin") === "https://app.shelf.test" && header(entry, "access-control-request-method")?.toUpperCase() === "POST" && responseHeader(entry, "access-control-allow-origin") === "https://app.shelf.test" && (responseHeader(entry, "access-control-allow-methods") ?? "").includes("POST")))],
        solve: api => void api.send("OPTIONS", "/books", { headers: { Origin: "https://app.shelf.test", "Access-Control-Request-Method": "POST" } }),
    }),
    slot(1, 20, {
        id: "p1-cors-no",
        title: L("The uninvited page", "Die ungeladene Seite"),
        story: L("https://spy.example wants to GET the library with a token in the Authorization header, so the browser asks first.", "https://spy.example will die Bibliothek per GET lesen, mit einem Token im Header Authorization. Darum fragt der Browser vorher."),
        goal: L("Send the preflight from https://spy.example for GET to /books/2 and see that no allow-origin comes back.", "Schick den Preflight von https://spy.example für GET an /books/2 und sieh, dass kein Allow-Origin zurückkommt."),
        docs: ["cors"],
        starter: { method: "OPTIONS", url: "/books/2" },
        objectives: [objective("no", L("The preflight from spy.example was sent and was not allowed", "Der Preflight von spy.example wurde gesendet und nicht erlaubt"), c => c.exchanges.some(entry => entry.method === "OPTIONS" && entry.path === "/books/2" && header(entry, "origin") === "https://spy.example" && header(entry, "access-control-request-method")?.toUpperCase() === "GET" && entry.status === 204 && !responseHeader(entry, "access-control-allow-origin")))],
        solve: api => void api.send("OPTIONS", "/books/2", { headers: { Origin: "https://spy.example", "Access-Control-Request-Method": "GET" } }),
    }),
    slot(2, 20, {
        id: "p2-hook-book",
        title: L("Tell me about new books", "Sag mir Bescheid über neue Bücher"),
        story: L("Your service wants to hear when a book is added.", "Dein Dienst will erfahren, wenn ein Buch hinzukommt."),
        goal: L("Register a webhook for book.created at https://hooks.example.com/ok, then add a book so an event is delivered.", "Registriere einen Webhook für book.created bei https://hooks.example.com/ok und leg dann ein Buch an, damit ein Ereignis zugestellt wird."),
        docs: ["webhooks", "deliveries", "create-book"],
        starter: { method: "POST", url: "/webhooks" },
        objectives: [objective("delivered", L("A book.created event was delivered", "Ein book.created-Ereignis wurde zugestellt"), c => c.world.deliveries.some(delivery => delivery.event === "book.created" && delivery.status === "delivered"))],
        solve: api => {
            api.send("POST", "/webhooks", { json: { url: "https://hooks.example.com/ok", events: ["book.created"] } });
            api.send("POST", "/books", { json: { title: "Mort", author_id: 5, genre: "fantasy", year: 1987 } });
        },
    }),
    slot(2, 20, {
        id: "p2-hook-return",
        title: L("Tell me about returns", "Sag mir Bescheid über Rückgaben"),
        story: L("Your service wants to hear when a loan ends.", "Dein Dienst will erfahren, wenn eine Ausleihe endet."),
        goal: L("Register a webhook for loan.returned at https://hooks.example.com/ok, then as ada@example.com (pages-1) return her active loan of book 1.", "Registriere einen Webhook für loan.returned bei https://hooks.example.com/ok und gib dann als ada@example.com (pages-1) ihre aktive Ausleihe von Buch 1 zurück."),
        docs: ["webhooks", "login", "loans"],
        starter: { method: "POST", url: "/webhooks" },
        objectives: [objective("delivered", L("The loan of book 1 was returned and loan.returned was delivered", "Die Ausleihe von Buch 1 ist zurückgegeben und loan.returned wurde zugestellt"), c => c.world.loans.some(loan => loan.id === 1 && loan.status === "returned") && c.world.deliveries.some(delivery => delivery.event === "loan.returned" && delivery.status === "delivered"))],
        solve: api => {
            api.send("POST", "/webhooks", { json: { url: "https://hooks.example.com/ok", events: ["loan.returned"] } });
            api.send("PATCH", "/loans/1", { headers: loginAs(api, "ada@example.com", "pages-1"), json: { status: "returned" } });
        },
    }),
    slot(3, 20, {
        id: "p3-gql-authors",
        title: L("The authors, in GraphQL", "Die Autoren in GraphQL"),
        story: L("A widget needs author names and birth years, nothing else.", "Ein Widget braucht Autorennamen und Geburtsjahre, sonst nichts."),
        goal: L("Query all authors with only name and born.", "Frage alle Autoren nur mit name und born ab."),
        docs: ["graphql"],
        starter: { method: "POST", url: "/graphql", headers: JSON_TYPE },
        objectives: [objective("authors", L("The answer lists every author with only name and born", "Die Antwort listet jeden Autor nur mit name und born auf"), c => gql(c).some(entry => { const authors = gqlData(entry)?.authors; return Array.isArray(authors) && authors.length === c.world.authors.length && authors.every(item => Object.keys(asRecord(item) ?? {}).sort().join() === "born,name") && sameNames(titlesOf(authors, "name"), c.world.authors.map(author => author.name).sort()); }))],
        solve: api => void api.send("POST", "/graphql", { json: { query: "{ authors { name born } }" } }),
    }),
    slot(3, 20, {
        id: "p3-gql-mystery",
        title: L("Mysteries and their authors", "Krimis und ihre Autoren"),
        story: L("A page lists the mystery books together with who wrote them.", "Eine Seite listet die Krimis zusammen mit ihren Autoren."),
        goal: L("In one query, get the mystery titles with each author's name.", "Hol in einer Query die Krimi-Titel mit dem Namen jedes Autors."),
        docs: ["graphql"],
        starter: { method: "POST", url: "/graphql", headers: JSON_TYPE },
        objectives: [objective("nested", L("Every mystery book comes with its author's name", "Jeder Krimi kommt mit dem Namen seines Autors"), c => gql(c).some(entry => { const books = gqlData(entry)?.books; return Array.isArray(books) && books.every(item => typeof asRecord(asRecord(item)?.author)?.name === "string") && sameNames(titlesOf(books), c.world.books.filter(book => book.genre === "mystery").map(book => book.title).sort()); }))],
        solve: api => void api.send("POST", "/graphql", { json: { query: "{ books(genre: MYSTERY) { title author { name } } }" } }),
    }),
    slot(4, 20, {
        id: "p4-gql-add",
        title: L("Add a book with GraphQL", "Ein Buch mit GraphQL anlegen"),
        story: L("The admin tool talks GraphQL.", "Das Admin-Werkzeug spricht GraphQL."),
        goal: L(m`With a mutation, add "${"Neverwhere"}" (author 5, FANTASY, 1996) and get back its id and title.`, m`Lege mit einer Mutation "${"Neverwhere"}" an (Autor 5, FANTASY, 1996) und hol die id und den Titel zurück.`),
        docs: ["graphql"],
        starter: { method: "POST", url: "/graphql", headers: JSON_TYPE },
        objectives: [objective("added", L("The mutation created the book and returned it", "Die Mutation legte das Buch an und gab es zurück"), c => gql(c).some(entry => asRecord(gqlData(entry)?.addBook)?.title === "Neverwhere") && c.world.books.some(book => book.title === "Neverwhere" && book.genre === "fantasy" && book.year === 1996 && book.author_id === 5))],
        solve: api => void api.send("POST", "/graphql", { json: { query: 'mutation { addBook(title: "Neverwhere", authorId: 5, genre: FANTASY, year: 1996) { id title } }' } }),
    }),
    slot(4, 20, {
        id: "p4-gql-variable",
        title: L("A query with a variable", "Eine Query mit Variable"),
        story: L("The genre comes from a drop-down, so it must be a variable.", "Das Genre kommt aus einer Auswahlliste, es muss also eine Variable sein."),
        goal: L("List the history titles using a $genre variable that is sent in `variables`.", "Liste die History-Titel mit einer Variable $genre auf, die in `variables` gesendet wird."),
        docs: ["graphql"],
        starter: { method: "POST", url: "/graphql", headers: JSON_TYPE },
        objectives: [objective("variable", L("The query uses $genre and the value HISTORY travels as a variable", "Die Query benutzt $genre und der Wert HISTORY reist als Variable"), c => gql(c).some(entry => { const body = asRecord(entry.bodyJson); const query = String(body?.query ?? ""); return query.includes("$genre") && !/HISTORY/.test(query) && asRecord(body?.variables)?.genre === "HISTORY" && sameNames(titlesOf(gqlData(entry)?.books), c.world.books.filter(book => book.genre === "history").map(book => book.title).sort()); }))],
        solve: api => void api.send("POST", "/graphql", { json: { query: "query Q($genre: Genre!) { books(genre: $genre) { title } }", variables: { genre: "HISTORY" } } }),
    }),
    slot(5, 20, {
        id: "p5-export",
        title: L("The nightly export", "Der nächtliche Export"),
        story: L("A job exports the catalogue as CSV.", "Ein Job exportiert den Katalog als CSV."),
        goal: L("Start an export, poll politely and download the finished file.", "Starte einen Export, frag höflich nach und lade die fertige Datei herunter."),
        docs: ["exports"],
        clock: true,
        starter: { method: "POST", url: "/exports", headers: JSON_TYPE },
        objectives: [objective("file", L("The CSV file was downloaded", "Die CSV-Datei wurde heruntergeladen"), c => got(c, "GET", /^\/exports\/\d+\/file$/, 200).length > 0)],
        solve: api => {
            const start = api.send("POST", "/exports", { json: { format: "csv" } });
            for (let guard = 0; guard < 10; guard += 1) {
                api.wait(3);
                const poll = api.send("GET", responseHeader(start, "location")!);
                if (poll.status === 303) {
                    api.send("GET", responseHeader(poll, "location")!);
                    break;
                }
            }
        },
    }),
    slot(5, 20, {
        id: "p5-loan-cycle",
        title: L("Borrow and give back", "Ausleihen und zurückgeben"),
        story: L("Everything needs a login now.", "Alles braucht jetzt einen Login."),
        goal: L("As ada@example.com (pages-1) borrow book 12, then return that loan. Book 12 must be fully available again.", "Leih als ada@example.com (pages-1) Buch 12 aus und gib diese Ausleihe dann zurück. Buch 12 muss wieder ganz verfügbar sein."),
        docs: ["login", "loans"],
        server: { writes: "auth" },
        expected: [401, 422],
        starter: { method: "POST", url: "/auth/login", headers: JSON_TYPE },
        objectives: [
            objective("returned", L("Ada's loan of book 12 is returned", "Adas Ausleihe von Buch 12 ist zurückgegeben"), c => c.world.loans.some(loan => loan.user_id === 1 && loan.book_id === 12 && loan.status === "returned")),
            objective("available", L("Book 12 has all its copies available", "Alle Exemplare von Buch 12 sind verfügbar"), c => c.world.loans.some(loan => loan.user_id === 1 && loan.book_id === 12 && loan.status === "returned") && c.world.books.find(book => book.id === 12)?.available === c.baseline.books.find(book => book.id === 12)?.available),
        ],
        solve: api => {
            const auth = loginAs(api, "ada@example.com", "pages-1");
            const loan = asRecord(api.send("POST", "/loans", { headers: auth, json: { book_id: 12 } }).json)!;
            api.send("PATCH", `/loans/${String(loan.id)}`, { headers: auth, json: { status: "returned" } });
        },
    }),
];

export const EXAMS: Record<"beginner" | "advanced" | "pro", ExamDef> = {
    beginner: {
        course: "beginner",
        title: L("Final exam: HTTP & REST basics", "Abschlussprüfung: HTTP- & REST-Grundlagen"),
        intro: L("Five tasks, one from each topic. Read the goal, build the request, send it. There are no lessons here.", "Fünf Aufgaben, je eine pro Thema. Lies das Ziel, bau den Request, schick ihn ab. Lektionen gibt es hier nicht."),
        minutes: 30,
        passPercent: 70,
        pool: beginnerPool,
    },
    advanced: {
        course: "advanced",
        title: L("Final exam: auth, paging & reliability", "Abschlussprüfung: Auth, Seiten & Zuverlässigkeit"),
        intro: L("Five tasks on trust and manners. The server has its own rules in each task: read the docs.", "Fünf Aufgaben zu Vertrauen und Manieren. Der Server hat in jeder Aufgabe eigene Regeln: Lies die Doku."),
        minutes: 40,
        passPercent: 70,
        pool: advancedPool,
    },
    pro: {
        course: "pro",
        title: L("Final exam: webhooks, GraphQL & the browser", "Abschlussprüfung: Webhooks, GraphQL & der Browser"),
        intro: L("Five tasks from CORS to GraphQL. Take your time with the order of the steps.", "Fünf Aufgaben von CORS bis GraphQL. Nimm dir Zeit für die Reihenfolge der Schritte."),
        minutes: 50,
        passPercent: 70,
        pool: proPool,
    },
};
