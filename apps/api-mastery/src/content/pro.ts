import { asRecord, got, header, L, loginAs, m, objective, responseHeader, same, sent } from "./dsl";
import type { CourseDef, Ctx } from "./types";
import { RECEIVER_SECRET } from "~/sim/world";
import type { Exchange } from "~/sim/session";

/**
 * Pro: the API as a product. Browsers and origins (CORS), long-running work, webhooks (events that
 * arrive by themselves), GraphQL as another way to ask, and a full working day with the API.
 */

const JSON_TYPE = [["Content-Type", "application/json"]] as const;

/** The `data` object of a GraphQL answer. */
function gqlData(entry: Exchange): Record<string, unknown> | undefined {
    return asRecord(asRecord(entry.json)?.data);
}

const graphqlCalls = (c: Ctx) => got(c, "POST", "/graphql", 200);

function titles(value: unknown): string[] {
    return Array.isArray(value) ? value.map(item => String(asRecord(item)?.title)).sort() : [];
}

const titlesWhere = (c: Ctx, keep: (genre: string) => boolean) =>
    c.world.books
        .filter(book => keep(book.genre))
        .map(book => book.title)
        .sort();

const sameTitles = (a: string[], b: string[]) => a.length === b.length && a.every((title, index) => title === b[index]);

/** The receiver's inbox (world.ts): 1 and 4 are the same genuine event, 2 is old, 3 was changed. */
const incoming = (c: Ctx, id: number) => c.world.inbox.find(entry => entry.id === id)!;
const acceptedGenuine = (c: Ctx) => [1, 4].filter(id => incoming(c, id).verdict === "accepted").length;
const refusedAs = (c: Ctx, id: number, reason: string) => incoming(c, id).verdict === "rejected" && incoming(c, id).reason === reason;

/** True when every acceptance came after the learner had computed exactly the signature it carried. */
function acceptedOnlyChecked(c: Ctx): boolean {
    return sent(c, "POST", /^\/receiver\/inbox\/\d+\/accept$/)
        .filter(accept => accept.status === 200)
        .every(accept => {
            const signature = incoming(c, Number(accept.path.split("/")[3])).signature;
            return got(c, "POST", "/tools/hmac", 200).some(entry => entry.id < accept.id && asRecord(entry.json)?.signature === signature);
        });
}

export const pro: CourseDef = {
    id: "pro",
    tier: "pro",
    title: L("Webhooks, GraphQL & the browser", "Webhooks, GraphQL & der Browser"),
    description: L(
        "CORS preflights, long-running jobs, signed webhooks with redelivery, GraphQL queries and mutations, and a full workflow.",
        "CORS-Preflights, lang laufende Aufträge, signierte Webhooks mit erneuter Zustellung, GraphQL-Abfragen und -Mutationen und ein kompletter Ablauf.",
    ),
    levels: [
        {
            kind: "challenge",
            id: "cors-allowed",
            title: L("May this web page call the API?", "Darf diese Webseite die API aufrufen?"),
            story: L(
                "The web shop at https://shop.example wants to PATCH books straight from the browser.",
                "Der Webshop auf https://shop.example will Bücher direkt aus dem Browser per PATCH ändern.",
            ),
            lesson: [
                L(
                    "A browser protects you: a page from one **origin** (scheme + host + port, like `https://shop.example`) may not read answers from another origin, unless that server agrees. The agreement is called **CORS**.",
                    "Ein Browser schützt dich: Eine Seite von einer **Origin** (Schema + Host + Port, wie `https://shop.example`) darf Antworten einer anderen Origin nicht lesen, wenn dieser Server nicht zustimmt. Die Zustimmung heißt **CORS**.",
                ),
                L(
                    "For anything beyond a simple request (a plain GET or a form POST), the browser asks first with a **preflight**: an `OPTIONS` request with the headers `Origin` and `Access-Control-Request-Method`. The server's answer lists what it allows (`Access-Control-Allow-Origin`, `-Methods`, `-Headers`). Only if that matches does the browser send the real request.",
                    "Bei allem, was über einen einfachen Request hinausgeht (ein schlichtes GET oder ein Formular-POST), fragt der Browser vorher mit einem **Preflight**: ein `OPTIONS`-Request mit den Headern `Origin` und `Access-Control-Request-Method`. Die Antwort des Servers nennt, was er erlaubt (`Access-Control-Allow-Origin`, `-Methods`, `-Headers`). Nur wenn das passt, schickt der Browser den eigentlichen Request.",
                ),
            ],
            goal: L("Send the preflight the browser would send for a PATCH from https://shop.example, and read the answer.", "Schick den Preflight, den der Browser für ein PATCH von https://shop.example schicken würde, und lies die Antwort."),
            hints: [
                L("Method `OPTIONS`, path `/books/1`.", "Methode `OPTIONS`, Pfad `/books/1`."),
                L("Headers: `Origin: https://shop.example` and `Access-Control-Request-Method: PATCH`.", "Header: `Origin: https://shop.example` und `Access-Control-Request-Method: PATCH`."),
            ],
            docs: ["cors"],
            starter: { method: "OPTIONS", url: "/books/1" },
            objectives: [
                objective(
                    "allowed",
                    L("The preflight for PATCH from https://shop.example was allowed", "Der Preflight für PATCH von https://shop.example wurde erlaubt"),
                    c =>
                        c.exchanges.some(
                            entry =>
                                entry.method === "OPTIONS" &&
                                header(entry, "origin") === "https://shop.example" &&
                                header(entry, "access-control-request-method")?.toUpperCase() === "PATCH" &&
                                responseHeader(entry, "access-control-allow-origin") === "https://shop.example" &&
                                (responseHeader(entry, "access-control-allow-methods") ?? "").includes("PATCH"),
                        ),
                ),
            ],
            solve: api => void api.send("OPTIONS", "/books/1", { headers: { Origin: "https://shop.example", "Access-Control-Request-Method": "PATCH" } }),
        },
        {
            kind: "challenge",
            id: "cors-denied",
            title: L("A stranger and a forbidden verb", "Ein Fremder und ein verbotenes Verb"),
            story: L(
                "Two more pages want in: https://evil.example, and the allowed https://app.shelf.test that wants to DELETE.",
                "Zwei weitere Seiten wollen hinein: https://evil.example und das erlaubte https://app.shelf.test, das DELETE benutzen will.",
            ),
            lesson: [
                L(
                    "A server needs no error status to say no. Here a refused preflight is an ordinary `204` that simply has **no** `Access-Control-Allow-Origin` header: the browser then blocks the page, and you see the problem only in its console.",
                    "Ein Server braucht keinen Fehlerstatus, um Nein zu sagen. Hier ist ein abgelehnter Preflight ein gewöhnliches `204`, das einfach **keinen** Header `Access-Control-Allow-Origin` hat: Der Browser blockiert dann die Seite, und das Problem siehst du nur in seiner Konsole.",
                ),
                L(
                    "Also compare the verb you want with `Access-Control-Allow-Methods`. An allowed origin does not allow every method.",
                    "Vergleiche auch das gewünschte Verb mit `Access-Control-Allow-Methods`. Eine erlaubte Origin erlaubt nicht jede Methode.",
                ),
            ],
            goal: L(
                "Send a preflight for POST from https://evil.example and one for DELETE from https://app.shelf.test. Compare what you get back.",
                "Schick einen Preflight für POST von https://evil.example und einen für DELETE von https://app.shelf.test. Vergleiche, was zurückkommt.",
            ),
            hints: [
                L("Same request as before, only the values of `Origin` and `Access-Control-Request-Method` change.", "Derselbe Request wie vorher, nur die Werte von `Origin` und `Access-Control-Request-Method` ändern sich."),
                L("evil.example gets no allow-origin at all. app.shelf.test gets one, but its allowed methods do not list DELETE.", "evil.example bekommt gar kein Allow-Origin. app.shelf.test bekommt eins, aber seine erlaubten Methoden nennen DELETE nicht."),
            ],
            docs: ["cors"],
            starter: { method: "OPTIONS", url: "/books/1", headers: [["Origin", "https://evil.example"], ["Access-Control-Request-Method", "POST"]] },
            objectives: [
                objective(
                    "stranger",
                    L("The preflight from https://evil.example was sent and got no allow-origin", "Der Preflight von https://evil.example wurde gesendet und bekam kein Allow-Origin"),
                    c => c.exchanges.some(entry => entry.method === "OPTIONS" && header(entry, "origin") === "https://evil.example" && header(entry, "access-control-request-method")?.toUpperCase() === "POST" && entry.status === 204 && !responseHeader(entry, "access-control-allow-origin")),
                ),
                objective(
                    "delete",
                    L("The preflight for DELETE from https://app.shelf.test was sent", "Der Preflight für DELETE von https://app.shelf.test wurde gesendet"),
                    c =>
                        c.exchanges.some(
                            entry =>
                                entry.method === "OPTIONS" &&
                                header(entry, "origin") === "https://app.shelf.test" &&
                                header(entry, "access-control-request-method")?.toUpperCase() === "DELETE" &&
                                responseHeader(entry, "access-control-allow-origin") === "https://app.shelf.test" &&
                                !(responseHeader(entry, "access-control-allow-methods") ?? "").includes("DELETE"),
                        ),
                ),
            ],
            solve: api => {
                api.send("OPTIONS", "/books/1", { headers: { Origin: "https://evil.example", "Access-Control-Request-Method": "POST" } });
                api.send("OPTIONS", "/books/1", { headers: { Origin: "https://app.shelf.test", "Access-Control-Request-Method": "DELETE" } });
            },
        },
        {
            kind: "challenge",
            id: "async-export",
            title: L("Start a job, come back later", "Einen Auftrag starten, später wiederkommen"),
            story: L(
                "The CSV export of all books takes a few seconds. The API does not make you wait on one request.",
                "Der CSV-Export aller Bücher dauert ein paar Sekunden. Die API lässt dich dafür nicht auf einem Request warten.",
            ),
            lesson: [
                L(
                    "For slow work an API answers at once with **202 Accepted**: \"I took the job\". The `Location` header is where to ask about it. You **poll** that address. While it is running you get `200` with a `status` and a `Retry-After` hint; when it is done you get **303 See Other** pointing to the result.",
                    "Bei langsamer Arbeit antwortet eine API sofort mit **202 Accepted**: \"Ich habe den Auftrag\". Der Header `Location` nennt, wo du nachfragen kannst. Du **fragst** diese Adresse **wiederholt ab** (Polling). Solange er läuft, bekommst du `200` mit einem `status` und einem Hinweis `Retry-After`; ist er fertig, bekommst du **303 See Other** mit dem Ziel des Ergebnisses.",
                ),
                L(
                    "Do not poll in a tight loop. Wait as long as `Retry-After` says. Asking for the file too early gives 409.",
                    "Frag nicht in einer engen Schleife. Warte so lange, wie `Retry-After` sagt. Die Datei zu früh anzufragen gibt 409.",
                ),
            ],
            goal: L("Start an export and download the finished CSV file.", "Starte einen Export und lade die fertige CSV-Datei herunter."),
            hints: [
                L("`POST /exports` with `{ \"format\": \"csv\" }` and the JSON header.", "`POST /exports` mit `{ \"format\": \"csv\" }` und dem JSON-Header."),
                L("Wait with the clock, then `GET` the `Location` from the 202. Repeat until it answers 303.", "Warte mit der Uhr und frag dann per `GET` die `Location` aus der 202 ab. Wiederhole, bis 303 kommt."),
                L("Then `GET` the `Location` of the 303: that is the file.", "Dann `GET` auf die `Location` der 303: Das ist die Datei."),
            ],
            docs: ["exports"],
            clock: true,
            starter: { method: "POST", url: "/exports", headers: JSON_TYPE, body: '{ "format": "csv" }' },
            objectives: [
                objective("accepted", L("The export was accepted (202)", "Der Export wurde angenommen (202)"), c => got(c, "POST", "/exports", 202).length > 0),
                objective("done", L("A poll answered 303: the job is done", "Eine Abfrage antwortete mit 303: Der Auftrag ist fertig"), c => got(c, "GET", /^\/exports\/\d+$/, 303).length > 0),
                objective(
                    "file",
                    L("The CSV file was downloaded (200, text/csv)", "Die CSV-Datei wurde heruntergeladen (200, text/csv)"),
                    c => got(c, "GET", /^\/exports\/\d+\/file$/, 200).some(entry => (responseHeader(entry, "content-type") ?? "").startsWith("text/csv")),
                ),
            ],
            solve: api => {
                const start = api.send("POST", "/exports", { json: { format: "csv" } });
                const status = responseHeader(start, "location")!;
                for (let guard = 0; guard < 10; guard += 1) {
                    api.wait(3);
                    const poll = api.send("GET", status);
                    if (poll.status === 303) {
                        api.send("GET", responseHeader(poll, "location")!);
                        break;
                    }
                }
            },
        },
        {
            kind: "challenge",
            id: "webhook-create",
            title: L("Let the library call you", "Die Bibliothek ruft dich an"),
            story: L(
                "Instead of asking every minute whether a book was borrowed, you want to be told.",
                "Statt jede Minute zu fragen, ob ein Buch ausgeliehen wurde, willst du Bescheid bekommen.",
            ),
            lesson: [
                L(
                    "Polling asks again and again. A **webhook** turns it around: you register a URL of your own, and when something happens the API sends **you** an HTTP `POST` with the event. You are the server now.",
                    "Polling fragt immer wieder. Ein **Webhook** dreht das um: Du registrierst eine eigene URL, und wenn etwas passiert, schickt die API **dir** einen HTTP-`POST` mit dem Ereignis. Jetzt bist du der Server.",
                ),
                L(
                    "You choose the event types (`loan.created`, …). The response to the registration contains a **secret**: you will need it to check that deliveries are genuine. In this practice network your receiving address is `https://hooks.example.com/ok`.",
                    "Du wählst die Ereignistypen (`loan.created`, …). Die Antwort auf die Registrierung enthält ein **Secret**: Du brauchst es, um zu prüfen, dass Zustellungen echt sind. In diesem Übungsnetz lautet deine Empfangsadresse `https://hooks.example.com/ok`.",
                ),
            ],
            goal: L(
                "Register a webhook for loan.created at https://hooks.example.com/ok. Then make an event happen: log in as ada@example.com (pages-1) and borrow book 7. Look at the delivery.",
                "Registriere einen Webhook für loan.created bei https://hooks.example.com/ok. Lass dann ein Ereignis passieren: Logge dich als ada@example.com (pages-1) ein und leih Buch 7 aus. Sieh dir die Zustellung an.",
            ),
            hints: [
                L("`POST /webhooks` with `{ \"url\": \"https://hooks.example.com/ok\", \"events\": [\"loan.created\"] }`.", "`POST /webhooks` mit `{ \"url\": \"https://hooks.example.com/ok\", \"events\": [\"loan.created\"] }`."),
                L("Then log in, and `POST /loans` with `{ \"book_id\": 7 }`.", "Dann einloggen und `POST /loans` mit `{ \"book_id\": 7 }`."),
                L("`GET /webhooks/deliveries` shows what was sent.", "`GET /webhooks/deliveries` zeigt, was gesendet wurde."),
            ],
            docs: ["webhooks", "deliveries", "login", "loans"],
            starter: { method: "POST", url: "/webhooks", headers: JSON_TYPE, body: '{ "url": "https://hooks.example.com/ok", "events": ["loan.created"] }' },
            objectives: [
                objective("registered", L("A webhook was created (201)", "Ein Webhook wurde angelegt (201)"), c => got(c, "POST", "/webhooks", 201).length > 0),
                objective("delivered", L("A loan.created event was delivered", "Ein loan.created-Ereignis wurde zugestellt"), c => c.world.deliveries.some(delivery => delivery.event === "loan.created" && delivery.status === "delivered")),
                objective(
                    "looked",
                    L("You looked at the delivery of loan.created", "Du hast dir die Zustellung von loan.created angesehen"),
                    c => got(c, "GET", "/webhooks/deliveries", 200).some(entry => (asRecord(entry.json)?.data as unknown[] | undefined)?.some(item => asRecord(item)?.event === "loan.created") === true),
                ),
            ],
            solve: api => {
                api.send("POST", "/webhooks", { json: { url: "https://hooks.example.com/ok", events: ["loan.created"] } });
                api.send("POST", "/loans", { headers: loginAs(api, "ada@example.com", "pages-1"), json: { book_id: 7 } });
                api.send("GET", "/webhooks/deliveries");
            },
        },
        {
            kind: "challenge",
            id: "webhook-redeliver",
            title: L("When your endpoint is down", "Wenn dein Endpunkt ausfällt"),
            story: L(
                "Your receiver was broken when a book was created. The delivery failed. You fixed the receiver: now get the event.",
                "Dein Empfänger war kaputt, als ein Buch angelegt wurde. Die Zustellung scheiterte. Du hast den Empfänger repariert: Hol jetzt das Ereignis nach.",
            ),
            lesson: [
                L(
                    "The sender calls your URL and expects a `2xx` quickly. Anything else counts as failed, and a good API **retries** a few times (see `attempts`) and finally gives up. Your receiver should answer fast and process later, and handle the same event twice without harm, because retries and redeliveries happen.",
                    "Der Sender ruft deine URL auf und erwartet schnell ein `2xx`. Alles andere gilt als gescheitert, und eine gute API **versucht es** ein paarmal **erneut** (siehe `attempts`) und gibt schließlich auf. Dein Empfänger sollte schnell antworten und später verarbeiten und dasselbe Ereignis zweimal verkraften, denn Wiederholungen und erneute Zustellungen kommen vor.",
                ),
                L(
                    "Failed deliveries can be sent again by hand: `POST /webhooks/deliveries/{id}/redeliver`.",
                    "Gescheiterte Zustellungen kann man von Hand erneut senden: `POST /webhooks/deliveries/{id}/redeliver`.",
                ),
            ],
            goal: L(
                "Register a webhook for book.created at https://hooks.example.com/broken (this address always answers 500). Create a book to trigger it, see the failed delivery, change the webhook's url to https://hooks.example.com/ok and redeliver.",
                "Registriere einen Webhook für book.created bei https://hooks.example.com/broken (diese Adresse antwortet immer mit 500). Leg ein Buch an, um ihn auszulösen, sieh dir die gescheiterte Zustellung an, ändere die URL des Webhooks auf https://hooks.example.com/ok und stell erneut zu.",
            ),
            hints: [
                L("`POST /webhooks`, then `POST /books` (any valid book).", "`POST /webhooks`, dann `POST /books` (irgendein gültiges Buch)."),
                L("`GET /webhooks/deliveries` shows the failure and its id.", "`GET /webhooks/deliveries` zeigt den Fehler und seine ID."),
                L("`PATCH /webhooks/<id>` with a new `url`, then `POST /webhooks/deliveries/<id>/redeliver`.", "`PATCH /webhooks/<id>` mit neuer `url`, dann `POST /webhooks/deliveries/<id>/redeliver`."),
            ],
            docs: ["webhooks", "deliveries", "create-book"],
            starter: { method: "POST", url: "/webhooks", headers: JSON_TYPE, body: '{ "url": "https://hooks.example.com/broken", "events": ["book.created"] }' },
            objectives: [
                objective("failed", L("A delivery failed first (the receiver answered 500)", "Eine Zustellung scheiterte zuerst (der Empfänger antwortete mit 500)"), c => c.exchanges.some(entry => entry.method === "GET" && /^\/webhooks\/deliveries(\/\d+)?$/.test(entry.path) && JSON.stringify(entry.json).includes('"failed"'))),
                objective("fixed", L("The webhook's url now points to /ok", "Die URL des Webhooks zeigt jetzt auf /ok"), c => c.world.webhooks.some(hook => hook.url.endsWith("/ok"))),
                objective("redelivered", L("The delivery was sent again and arrived", "Die Zustellung wurde erneut gesendet und kam an"), c => got(c, "POST", /^\/webhooks\/deliveries\/\d+\/redeliver$/, 200).some(entry => asRecord(entry.json)?.status === "delivered" && asRecord(entry.json)?.event === "book.created")),
            ],
            solve: api => {
                const hook = asRecord(api.send("POST", "/webhooks", { json: { url: "https://hooks.example.com/broken", events: ["book.created"] } }).json)!;
                api.send("POST", "/books", { json: { title: "Hyperion", author_id: 2, genre: "scifi", year: 1989 } });
                const list = asRecord(api.send("GET", "/webhooks/deliveries").json)!;
                const delivery = asRecord((list.data as unknown[])[0])!;
                api.send("PATCH", `/webhooks/${String(hook.id)}`, { json: { url: "https://hooks.example.com/ok" } });
                api.send("POST", `/webhooks/deliveries/${String(delivery.id)}/redeliver`);
            },
        },
        {
            kind: "challenge",
            id: "webhook-verify",
            title: L("Check the signature", "Prüf die Signatur"),
            story: L(
                "Four requests arrived at your receiver, and all claim to come from the library. Not all of them should be believed.",
                "Vier Requests sind bei deinem Empfänger angekommen, und alle behaupten, von der Bibliothek zu kommen. Nicht allen solltest du glauben.",
            ),
            lesson: [
                L(
                    "A receiver is a public address: anyone can POST to it. So each delivery is signed. `X-Shelf-Timestamp` says when it was sent (in seconds since 1970), and `X-Shelf-Signature` holds `sha256=` plus an **HMAC-SHA-256** of `timestamp.body`, keyed with your secret. An **HMAC** is a fingerprint of a text that only someone with the secret key can compute.",
                    "Ein Empfänger ist eine öffentliche Adresse: Jeder kann an ihn POSTen. Deshalb ist jede Zustellung signiert. `X-Shelf-Timestamp` sagt, wann sie gesendet wurde (in Sekunden seit 1970), und `X-Shelf-Signature` enthält `sha256=` plus ein **HMAC-SHA-256** von `timestamp.body`, mit deinem Secret als Schlüssel. Ein **HMAC** ist ein Fingerabdruck eines Textes, den nur berechnen kann, wer den geheimen Schlüssel hat.",
                ),
                L(
                    "To verify, take the timestamp, a dot, and the body exactly as it arrived, character for character. Compute the HMAC with your secret and compare it with the header (real code compares in constant time). If they differ, refuse it as `bad_signature`.",
                    "Zum Prüfen nimmst du den Zeitstempel, einen Punkt und den Body genau so, wie er ankam, Zeichen für Zeichen. Berechne den HMAC mit deinem Secret und vergleiche ihn mit dem Header (echter Code vergleicht in konstanter Zeit). Weichen sie ab, lehne mit `bad_signature` ab.",
                ),
                L(
                    "A correct signature is not enough: someone who recorded a real request can send it again, a **replay**. So refuse a request that arrives more than 5 minutes (300 seconds) after its timestamp, as `too_old`. The timestamp is signed, so nobody can freshen it. Inside those 5 minutes the event's `id` protects you: the same id again is a `duplicate`.",
                    "Eine richtige Signatur reicht nicht: Wer einen echten Request mitgeschnitten hat, kann ihn noch einmal senden, ein **Replay**. Lehne deshalb einen Request, der mehr als 5 Minuten (300 Sekunden) nach seinem Zeitstempel ankommt, mit `too_old` ab. Der Zeitstempel ist mitsigniert, also kann ihn niemand auffrischen. Innerhalb dieser 5 Minuten schützt dich die `id` des Ereignisses: Dieselbe ID noch einmal ist ein `duplicate`.",
                ),
            ],
            goal: L(
                "Your secret is `whsec_library_demo`. Read the requests in /receiver/inbox, accept the genuine, fresh event exactly once, and reject every other request with the right reason.",
                "Dein Secret ist `whsec_library_demo`. Lies die Requests in /receiver/inbox, nimm das echte, frische Ereignis genau einmal an und lehne jeden anderen Request mit dem richtigen Grund ab.",
            ),
            hints: [
                L(
                    "`POST /tools/hmac` computes the HMAC: header `X-Secret: whsec_library_demo`, and as the body the timestamp, a dot and the request's body line.",
                    "`POST /tools/hmac` berechnet den HMAC: Header `X-Secret: whsec_library_demo` und als Body den Zeitstempel, einen Punkt und die Body-Zeile des Requests.",
                ),
                L("Compare the result with `X-Shelf-Signature` before you accept anything.", "Vergleiche das Ergebnis mit `X-Shelf-Signature`, bevor du irgendetwas annimmst."),
                L(
                    "Subtract `X-Shelf-Timestamp` from the time of arrival: more than 300 is `too_old`. An event id you have accepted already is a `duplicate`.",
                    "Zieh `X-Shelf-Timestamp` von der Ankunftszeit ab: mehr als 300 ist `too_old`. Eine Ereignis-ID, die du schon angenommen hast, ist ein `duplicate`.",
                ),
                L(
                    "`POST /receiver/inbox/1/accept`, or `POST /receiver/inbox/2/reject` with `{ \"reason\": \"…\" }`.",
                    "`POST /receiver/inbox/1/accept` oder `POST /receiver/inbox/2/reject` mit `{ \"reason\": \"…\" }`.",
                ),
            ],
            docs: ["receiver", "tools-hmac"],
            starter: { method: "GET", url: "/receiver/inbox" },
            hidden: false,
            objectives: [
                objective(
                    "checked",
                    L("You computed the matching signature before accepting an event", "Du hast die passende Signatur berechnet, bevor du ein Ereignis angenommen hast"),
                    c => acceptedGenuine(c) > 0 && acceptedOnlyChecked(c),
                    c => !acceptedOnlyChecked(c),
                ),
                objective("once", L("The genuine, fresh event was accepted exactly once", "Das echte, frische Ereignis wurde genau einmal angenommen"), c => acceptedGenuine(c) === 1, c => acceptedGenuine(c) > 1),
                objective(
                    "copy",
                    L("Its second delivery was rejected as duplicate", "Seine zweite Zustellung wurde als duplicate abgelehnt"),
                    c => acceptedGenuine(c) === 1 && (refusedAs(c, 1, "duplicate") || refusedAs(c, 4, "duplicate")),
                    c => acceptedGenuine(c) > 1,
                ),
                objective(
                    "changed",
                    L("The changed request was rejected as bad_signature", "Der veränderte Request wurde als bad_signature abgelehnt"),
                    c => refusedAs(c, 3, "bad_signature"),
                    c => incoming(c, 3).verdict === "accepted",
                ),
                objective(
                    "old",
                    L("The replayed old request was rejected as too_old", "Der erneut gesendete alte Request wurde als too_old abgelehnt"),
                    c => refusedAs(c, 2, "too_old"),
                    c => incoming(c, 2).verdict === "accepted",
                ),
            ],
            solve: api => {
                api.send("GET", "/receiver/inbox");
                const genuine = api.world.inbox[0]!;
                api.send("POST", "/tools/hmac", { headers: { "X-Secret": RECEIVER_SECRET }, body: `${genuine.timestamp}.${genuine.body}` });
                api.send("POST", "/receiver/inbox/1/accept");
                api.send("POST", "/receiver/inbox/2/reject", { json: { reason: "too_old" } });
                api.send("POST", "/receiver/inbox/3/reject", { json: { reason: "bad_signature" } });
                api.send("POST", "/receiver/inbox/4/reject", { json: { reason: "duplicate" } });
            },
        },
        {
            kind: "quiz",
            id: "webhooks-quiz",
            title: L("Quiz: webhooks", "Quiz: Webhooks"),
            story: L("Anyone on the internet can POST to your receiver. How do you know it is the library?", "Jeder im Internet kann an deinen Empfänger POSTen. Woher weißt du, dass es die Bibliothek ist?"),
            lesson: [
                L(
                    "Each delivery carries a **signature**: `sha256=` plus an **HMAC-SHA-256** of its timestamp, a dot and the exact payload, keyed with your webhook's secret. You compute the same HMAC over what you received. If it matches, the sender knew the secret and nothing was changed on the way. If it does not, throw the request away.",
                    "Jede Zustellung trägt eine **Signatur**: `sha256=` plus ein **HMAC-SHA-256** aus ihrem Zeitstempel, einem Punkt und dem exakten Payload, mit dem Secret deines Webhooks als Schlüssel. Du berechnest denselben HMAC über das Empfangene. Stimmt er überein, kannte der Absender das Secret und unterwegs wurde nichts verändert. Stimmt er nicht, wirf den Request weg.",
                ),
                L(
                    "An **HMAC** is a fingerprint of a text that can only be computed with a secret key. Without the secret nobody can make one that fits.",
                    "Ein **HMAC** ist ein Fingerabdruck eines Textes, den man nur mit einem geheimen Schlüssel berechnen kann. Ohne das Secret kann niemand einen passenden erzeugen.",
                ),
            ],
            questions: [
                {
                    id: "why-signature",
                    prompt: L("What does a valid signature prove?", "Was beweist eine gültige Signatur?"),
                    options: [
                        { text: L("The sender knows the secret and the body is unchanged", "Der Absender kennt das Secret und der Body ist unverändert"), correct: true },
                        { text: L("Your server is fast enough", "Dein Server ist schnell genug") },
                        { text: L("The event will not come twice", "Das Ereignis kommt nicht zweimal") },
                    ],
                    explain: L("An HMAC needs the secret to be produced, and changes if one byte of the body changes.", "Ein HMAC braucht zum Erzeugen das Secret und ändert sich, wenn sich ein Byte des Bodys ändert."),
                },
                {
                    id: "answer-fast",
                    prompt: L("How should your receiver react to a delivery?", "Wie sollte dein Empfänger auf eine Zustellung reagieren?"),
                    options: [
                        { text: L("Do the long work first, then answer 200", "Erst die lange Arbeit erledigen, dann 200 antworten") },
                        { text: L("Answer 2xx quickly, process afterwards", "Schnell mit 2xx antworten, danach verarbeiten"), correct: true },
                        { text: L("Answer 404 so nobody tries again", "404 antworten, damit es niemand noch einmal versucht") },
                    ],
                    explain: L("A slow answer looks like a failure to the sender and triggers retries.", "Eine langsame Antwort sieht für den Absender wie ein Fehler aus und löst Wiederholungen aus."),
                },
                {
                    id: "twice",
                    prompt: L("The same event arrives twice. What is the right design?", "Dasselbe Ereignis kommt zweimal an. Was ist das richtige Design?"),
                    options: [
                        { text: L("Handle it twice: it is the sender's fault", "Es zweimal verarbeiten: Das ist die Schuld des Absenders") },
                        { text: L("Remember event ids and ignore ones you have processed", "Ereignis-IDs merken und schon verarbeitete ignorieren"), correct: true },
                        { text: L("Turn the webhook off", "Den Webhook ausschalten") },
                    ],
                    explain: L("Retries are normal. Make processing idempotent.", "Wiederholungen sind normal. Mach die Verarbeitung idempotent."),
                },
                {
                    id: "secret-where",
                    prompt: L("Where may the webhook secret appear?", "Wo darf das Webhook-Secret vorkommen?"),
                    options: [
                        { text: L("On your server, in configuration", "Auf deinem Server, in der Konfiguration"), correct: true },
                        { text: L("In the JavaScript of your public web page", "Im JavaScript deiner öffentlichen Webseite") },
                        { text: L("In every URL you share", "In jeder URL, die du teilst") },
                    ],
                    explain: L("Whoever has the secret can forge signatures.", "Wer das Secret hat, kann Signaturen fälschen."),
                },
                {
                    id: "why-timestamp",
                    prompt: L("Why is the timestamp part of what is signed?", "Warum wird der Zeitstempel mitsigniert?"),
                    options: [
                        { text: L("So events arrive in the right order", "Damit Ereignisse in der richtigen Reihenfolge ankommen") },
                        { text: L("So nobody can give a recorded request a new time and send it again", "Damit niemand einem mitgeschnittenen Request eine neue Zeit geben und ihn erneut senden kann"), correct: true },
                        { text: L("So the signature becomes longer", "Damit die Signatur länger wird") },
                    ],
                    explain: L("A changed timestamp breaks the signature, and an unchanged old one is refused as too old.", "Ein geänderter Zeitstempel passt nicht mehr zur Signatur, und ein unveränderter alter wird als zu alt abgelehnt."),
                },
                {
                    id: "polling-vs-hook",
                    prompt: L("When is a webhook better than polling?", "Wann ist ein Webhook besser als Polling?"),
                    options: [
                        { text: L("When you want to know quickly, without asking all the time", "Wenn du schnell Bescheid wissen willst, ohne ständig zu fragen"), correct: true },
                        { text: L("When your server has no public address", "Wenn dein Server keine öffentliche Adresse hat") },
                        { text: L("Never: polling is always better", "Nie: Polling ist immer besser") },
                    ],
                    explain: L("A webhook needs a reachable URL. Without one, you poll.", "Ein Webhook braucht eine erreichbare URL. Ohne die fragst du per Polling."),
                },
            ],
        },
        {
            kind: "challenge",
            id: "gql-query",
            title: L("GraphQL: ask for exactly what you need", "GraphQL: genau das abfragen, was du brauchst"),
            story: L(
                "A widget shows sci-fi titles with their year. Nothing else. REST sends everything; GraphQL sends what you name.",
                "Ein Widget zeigt Science-Fiction-Titel mit Jahr. Sonst nichts. REST schickt alles, GraphQL schickt, was du nennst.",
            ),
            lesson: [
                L(
                    "**GraphQL** is another way to talk to an API. There is one URL (`POST /graphql`) and you send a **query** that lists the fields you want. The answer has exactly that shape, no more, no less.",
                    "**GraphQL** ist eine andere Art, mit einer API zu sprechen. Es gibt eine URL (`POST /graphql`), und du schickst eine **Query**, die die gewünschten Felder aufzählt. Die Antwort hat genau diese Form, nicht mehr und nicht weniger.",
                ),
                L(
                    "The body is JSON with the query as a string: `{ \"query\": \"{ books(genre: SCIFI) { title year } }\" }`. Genres are an **enum**, written without quotes and in capitals. The schema is at `GET /graphql/schema`.",
                    "Der Body ist JSON mit der Query als String: `{ \"query\": \"{ books(genre: SCIFI) { title year } }\" }`. Genres sind ein **Enum**, ohne Anführungszeichen und in Großbuchstaben. Das Schema liegt unter `GET /graphql/schema`.",
                ),
            ],
            goal: L("List the sci-fi books with only title and year.", "Liste die Science-Fiction-Bücher nur mit Titel und Jahr auf."),
            hints: [
                L("Send the example from the lesson: `POST /graphql` with the JSON header.", "Schick das Beispiel aus der Lektion: `POST /graphql` mit dem JSON-Header."),
                L("Ask for `title` and `year` and nothing else. The server fills in exactly these.", "Verlange `title` und `year` und sonst nichts. Der Server liefert genau diese."),
            ],
            docs: ["graphql"],
            starter: { method: "POST", url: "/graphql", headers: JSON_TYPE, body: '{ "query": "{ books(genre: SCIFI) { title } }" }' },
            objectives: [
                objective(
                    "shape",
                    L("The answer has exactly the sci-fi books, each with only title and year", "Die Antwort hat genau die Science-Fiction-Bücher, jedes nur mit Titel und Jahr"),
                    c =>
                        graphqlCalls(c).some(entry => {
                            const books = gqlData(entry)?.books;
                            return (
                                Array.isArray(books) &&
                                books.every(item => Object.keys(asRecord(item) ?? {}).sort().join() === "title,year") &&
                                sameTitles(titles(books), titlesWhere(c, genre => genre === "scifi"))
                            );
                        }),
                ),
            ],
            solve: api => void api.send("POST", "/graphql", { json: { query: "{ books(genre: SCIFI) { title year } }" } }),
        },
        {
            kind: "challenge",
            id: "gql-nested",
            title: L("GraphQL: follow a relation", "GraphQL: einer Beziehung folgen"),
            story: L(
                "The widget now needs the author's name next to each fantasy title.",
                "Das Widget braucht jetzt neben jedem Fantasy-Titel den Namen des Autors.",
            ),
            lesson: [
                L(
                    "With REST that is two steps: get the books, then fetch each author. In GraphQL a field can lead to another object, and you just keep selecting inside it: `author { name }`. One request, one round trip.",
                    "Mit REST sind das zwei Schritte: die Bücher holen, dann jeden Autor einzeln. In GraphQL kann ein Feld zu einem anderen Objekt führen, und du wählst einfach darin weiter aus: `author { name }`. Ein Request, eine Runde.",
                ),
            ],
            goal: L("List the fantasy books with title and the author's name, in one request.", "Liste die Fantasy-Bücher mit Titel und Namen des Autors auf, in einem Request."),
            hints: [
                L("`{ books(genre: FANTASY) { title author { name } } }`", "`{ books(genre: FANTASY) { title author { name } } }`"),
            ],
            docs: ["graphql"],
            starter: { method: "POST", url: "/graphql", headers: JSON_TYPE, body: '{ "query": "{ books(genre: FANTASY) { title } }" }' },
            objectives: [
                objective(
                    "nested",
                    L("One answer has every fantasy book with title and author name", "Eine Antwort enthält jedes Fantasy-Buch mit Titel und Autorennamen"),
                    c =>
                        graphqlCalls(c).some(entry => {
                            const books = gqlData(entry)?.books;
                            return (
                                Array.isArray(books) &&
                                books.every(item => typeof asRecord(asRecord(item)?.author)?.name === "string") &&
                                sameTitles(titles(books), titlesWhere(c, genre => genre === "fantasy"))
                            );
                        }),
                ),
            ],
            solve: api => void api.send("POST", "/graphql", { json: { query: "{ books(genre: FANTASY) { title author { name } } }" } }),
        },
        {
            kind: "challenge",
            id: "gql-variables",
            title: L("GraphQL: variables, not string gluing", "GraphQL: Variablen statt Zusammenkleben"),
            story: L(
                "A search box passes the genre. Building the query text by hand for each genre would be fragile.",
                "Ein Suchfeld liefert das Genre. Den Query-Text für jedes Genre von Hand zu bauen wäre fragil.",
            ),
            lesson: [
                L(
                    "Keep the query fixed and pass the changing values separately as **variables**. You name the operation, declare the variable with its type, and use it with `$`:",
                    "Halte die Query fest und übergib die wechselnden Werte getrennt als **Variablen**. Du benennst die Operation, deklarierst die Variable mit ihrem Typ und benutzt sie mit `$`:",
                ),
                L(
                    "`query ByGenre($genre: Genre!) { books(genre: $genre) { title } }`",
                    "`query ByGenre($genre: Genre!) { books(genre: $genre) { title } }`",
                ),
                L(
                    "The JSON body then has a second key: `\"variables\": { \"genre\": \"MYSTERY\" }`. This is the GraphQL version of parameters instead of gluing text together, and it keeps user input out of the query itself.",
                    "Der JSON-Body hat dann einen zweiten Schlüssel: `\"variables\": { \"genre\": \"MYSTERY\" }`. Das ist die GraphQL-Variante von Parametern statt Text zusammenkleben, und es hält Nutzereingaben aus der Query selbst heraus.",
                ),
            ],
            goal: L("List the mystery titles with a $genre variable, not a hard-coded genre.", "Liste die Mystery-Titel mit einer Variable $genre auf, nicht mit festem Genre."),
            hints: [
                L("Body keys: `query` and `variables`.", "Schlüssel im Body: `query` und `variables`."),
                L("The query must contain `$genre` and must not contain the word MYSTERY.", "Die Query muss `$genre` enthalten und darf das Wort MYSTERY nicht enthalten."),
            ],
            docs: ["graphql"],
            starter: { method: "POST", url: "/graphql", headers: JSON_TYPE, body: '{\n  "query": "{ books(genre: MYSTERY) { title } }"\n}' },
            objectives: [
                objective(
                    "variable",
                    L("The query uses $genre and the value is sent as a variable", "Die Query benutzt $genre und der Wert wird als Variable gesendet"),
                    c =>
                        graphqlCalls(c).some(entry => {
                            const body = asRecord(entry.bodyJson);
                            const query = String(body?.query ?? "");
                            return query.includes("$genre") && !/MYSTERY/.test(query) && asRecord(body?.variables)?.genre === "MYSTERY" && sameTitles(titles(gqlData(entry)?.books), titlesWhere(c, genre => genre === "mystery"));
                        }),
                ),
            ],
            solve: api =>
                void api.send("POST", "/graphql", {
                    json: { query: "query ByGenre($genre: Genre!) { books(genre: $genre) { title } }", operationName: "ByGenre", variables: { genre: "MYSTERY" } },
                }),
        },
        {
            kind: "challenge",
            id: "gql-aliases",
            title: L("GraphQL: two questions, one request", "GraphQL: zwei Fragen, ein Request"),
            story: L(
                "The start page shows a sci-fi shelf and a fantasy shelf. Two REST calls, or one GraphQL one?",
                "Die Startseite zeigt ein Science-Fiction- und ein Fantasy-Regal. Zwei REST-Aufrufe oder ein GraphQL-Aufruf?",
            ),
            lesson: [
                L(
                    "You can ask for several things in one query. When you ask for the same field twice with different arguments, give each a name of your own with an **alias**: `name: field(args)`. Without the alias both answers would have the same name, so the server refuses the query.",
                    "Du kannst in einer Query mehrere Dinge erfragen. Fragst du dasselbe Feld zweimal mit verschiedenen Argumenten ab, gib jedem mit einem **Alias** einen eigenen Namen: `name: feld(args)`. Ohne Alias hätten beide Antworten denselben Namen, darum lehnt der Server die Query ab.",
                ),
            ],
            goal: L("In ONE request, get the sci-fi titles as `scifi` and the fantasy titles as `fantasy`.", "Hol in EINEM Request die Science-Fiction-Titel als `scifi` und die Fantasy-Titel als `fantasy`."),
            hints: [
                L("`{ scifi: books(genre: SCIFI) { title } fantasy: books(genre: FANTASY) { title } }`", "`{ scifi: books(genre: SCIFI) { title } fantasy: books(genre: FANTASY) { title } }`"),
            ],
            docs: ["graphql"],
            starter: { method: "POST", url: "/graphql", headers: JSON_TYPE, body: '{ "query": "{ books(genre: SCIFI) { title } }" }' },
            objectives: [
                objective(
                    "both",
                    L("One answer has `scifi` and `fantasy`, each with the right titles", "Eine Antwort hat `scifi` und `fantasy`, jeweils mit den richtigen Titeln"),
                    c =>
                        graphqlCalls(c).some(entry => {
                            const data = gqlData(entry);
                            return Boolean(data) && sameTitles(titles(data!.scifi), titlesWhere(c, genre => genre === "scifi")) && sameTitles(titles(data!.fantasy), titlesWhere(c, genre => genre === "fantasy"));
                        }),
                ),
            ],
            solve: api => void api.send("POST", "/graphql", { json: { query: "{ scifi: books(genre: SCIFI) { title } fantasy: books(genre: FANTASY) { title } }" } }),
        },
        {
            kind: "challenge",
            id: "gql-mutation",
            title: L("GraphQL: change data, read the error", "GraphQL: Daten ändern, den Fehler lesen"),
            story: L(
                "A mutation adds a book. The draft below has a typo, and GraphQL reports problems differently from REST.",
                "Eine Mutation legt ein Buch an. Der Entwurf unten hat einen Tippfehler, und GraphQL meldet Probleme anders als REST.",
            ),
            lesson: [
                L(
                    "Reading is a **query**; changing is a **mutation**. Write `mutation { addBook(...) { id title } }` and select what you want back from the new book.",
                    "Lesen ist eine **Query**, Ändern eine **Mutation**. Schreib `mutation { addBook(...) { id title } }` und wähle aus, was du vom neuen Buch zurückhaben willst.",
                ),
                L(
                    "Here is the surprise: most GraphQL servers, this one included, answer **HTTP 200 even when the query is wrong**. Problems are in an `errors` list in the body, with a message that often suggests the fix. So with GraphQL you cannot trust the status code alone: always check the body.",
                    "Hier die Überraschung: Die meisten GraphQL-Server, auch dieser, antworten **mit HTTP 200, auch wenn die Query falsch ist**. Probleme stehen in einer Liste `errors` im Body, mit einer Meldung, die oft den Fix vorschlägt. Bei GraphQL kannst du dich also nicht allein auf den Statuscode verlassen: Prüfe immer den Body.",
                ),
            ],
            goal: L(m`Add the book "${"Hyperion"}" (author 2, SCIFI, 1989) with a mutation. Send the draft first and read the error.`, m`Leg das Buch "${"Hyperion"}" (Autor 2, SCIFI, 1989) mit einer Mutation an. Schick erst den Entwurf ab und lies den Fehler.`),
            hints: [
                L("The error names the problem and what it expected.", "Der Fehler nennt das Problem und was erwartet wurde."),
                L("Enum values are written in capitals: `SCIFI`.", "Enum-Werte werden in Großbuchstaben geschrieben: `SCIFI`."),
            ],
            docs: ["graphql"],
            starter: {
                method: "POST",
                url: "/graphql",
                headers: JSON_TYPE,
                body: '{\n  "query": "mutation { addBook(title: \\"Hyperion\\", authorId: 2, genre: scifi, year: 1989) { id title } }"\n}',
            },
            objectives: [
                objective(
                    "created",
                    L(m`The mutation created "${"Hyperion"}" and returned it`, m`Die Mutation legte "${"Hyperion"}" an und gab es zurück`),
                    c => graphqlCalls(c).some(entry => asRecord(gqlData(entry)?.addBook)?.title === "Hyperion") && c.world.books.some(book => book.title === "Hyperion" && book.genre === "scifi" && book.year === 1989 && book.author_id === 2),
                ),
            ],
            solve: api =>
                void api.send("POST", "/graphql", {
                    json: { query: 'mutation { addBook(title: "Hyperion", authorId: 2, genre: SCIFI, year: 1989) { id title } }' },
                }),
        },
        {
            kind: "quiz",
            id: "graphql-quiz",
            title: L("Quiz: REST or GraphQL?", "Quiz: REST oder GraphQL?"),
            story: L("Neither is better. Each fits some problems.", "Keines ist besser. Jedes passt zu manchen Problemen."),
            lesson: [
                L(
                    "REST: many URLs, standard HTTP features (caching, status codes), simple. GraphQL: one URL, the client picks the fields, fewer round trips, but caching and error handling work differently.",
                    "REST: viele URLs, Standard-HTTP-Funktionen (Caching, Statuscodes), einfach. GraphQL: eine URL, der Client wählt die Felder, weniger Runden, aber Caching und Fehlerbehandlung funktionieren anders.",
                ),
            ],
            questions: [
                {
                    id: "gql-status",
                    prompt: L("A GraphQL query asks this server for a field that does not exist. What does the HTTP status say?", "Eine GraphQL-Query fragt bei diesem Server ein Feld ab, das es nicht gibt. Was sagt der HTTP-Status?"),
                    options: [
                        { text: L("404: the field was not found", "404: das Feld wurde nicht gefunden") },
                        { text: L("200: look into the body for `errors`", "200: schau im Body nach `errors`"), correct: true },
                        { text: same("500") },
                    ],
                    explain: L("Most GraphQL servers report query errors in the body, with status 200. Some answer 400, so always read the body.", "Die meisten GraphQL-Server melden Query-Fehler im Body, mit Status 200. Manche antworten mit 400, lies also immer den Body."),
                },
                {
                    id: "overfetch",
                    prompt: L("What problem does GraphQL fix well?", "Welches Problem löst GraphQL gut?"),
                    options: [
                        { text: L("Getting too much (or too little) data per request", "Zu viele (oder zu wenige) Daten pro Request"), correct: true },
                        { text: L("Passwords being too short", "Zu kurze Passwörter") },
                        { text: L("Slow servers", "Langsame Server") },
                    ],
                    explain: L("The client lists the fields it needs, so nothing extra travels.", "Der Client nennt die Felder, die er braucht, also reist nichts Überflüssiges mit."),
                },
                {
                    id: "gql-verbs",
                    prompt: L("Which HTTP method do GraphQL queries normally use?", "Welche HTTP-Methode benutzen GraphQL-Queries normalerweise?"),
                    options: [
                        { text: L("GET for queries, DELETE for removing", "GET für Queries, DELETE zum Löschen") },
                        { text: L("POST for everything, to one URL", "POST für alles, an eine URL"), correct: true },
                        { text: same("PUT") },
                    ],
                    explain: L("The operation is in the body, so the verb is normally POST.", "Die Operation steht im Body, das Verb ist also normalerweise POST."),
                },
                {
                    id: "alias-why",
                    prompt: L("Why do you need an alias?", "Wozu braucht man einen Alias?"),
                    options: [
                        { text: L("To ask for the same field twice with different arguments", "Um dasselbe Feld zweimal mit verschiedenen Argumenten zu erfragen"), correct: true },
                        { text: L("To make queries faster", "Um Queries schneller zu machen") },
                        { text: L("To log in", "Um sich einzuloggen") },
                    ],
                    explain: L("Without an alias the answers would share one key.", "Ohne Alias würden sich die Antworten einen Schlüssel teilen."),
                },
                {
                    id: "gql-cache",
                    prompt: L("Why is HTTP caching harder with GraphQL?", "Warum ist HTTP-Caching mit GraphQL schwieriger?"),
                    options: [
                        { text: L("Every query is a POST to the same URL, so the URL does not say what was asked", "Jede Query ist ein POST an dieselbe URL, die URL sagt also nicht, was gefragt wurde"), correct: true },
                        { text: L("GraphQL forbids caching", "GraphQL verbietet Caching") },
                        { text: L("Responses are too small", "Antworten sind zu klein") },
                    ],
                    explain: L("REST's one-URL-per-resource lets caches key on the URL.", "Bei REST hat jede Ressource ihre eigene URL, und daran erkennt ein Cache, was gefragt wurde."),
                },
            ],
        },
        {
            kind: "challenge",
            id: "capstone-loan",
            title: L("A full workflow", "Ein kompletter Ablauf"),
            story: L(
                "Grace borrows a book, checks her loans and returns it. Every step needs her token now.",
                "Grace leiht ein Buch aus, prüft ihre Ausleihen und gibt es zurück. Jeder Schritt braucht jetzt ihr Token.",
            ),
            lesson: [
                L(
                    "Real work chains requests: the answer of one gives you the **id** or **token** for the next. Read each response before you build the next request.",
                    "Echte Arbeit verkettet Requests: Die Antwort des einen liefert dir die **ID** oder das **Token** für den nächsten. Lies jede Response, bevor du den nächsten Request baust.",
                ),
                L(
                    "Everything from this course comes together: login, bearer token, JSON body, a `201` and its `Location`, a list with a filter, and a `PATCH` to change state.",
                    "Alles aus diesem Kurs kommt zusammen: Login, Bearer-Token, JSON-Body, eine `201` und ihre `Location`, eine Liste mit Filter und ein `PATCH`, um den Zustand zu ändern.",
                ),
            ],
            goal: L(
                "As grace@example.com (pages-2): borrow book 9, list your active loans, and return the loan. The book must be available again at the end.",
                "Als grace@example.com (pages-2): leih Buch 9 aus, liste deine aktiven Ausleihen auf und gib die Ausleihe zurück. Das Buch muss am Ende wieder verfügbar sein.",
            ),
            hints: [
                L("`POST /auth/login`, then `POST /loans` with `{ \"book_id\": 9 }` and the token.", "`POST /auth/login`, dann `POST /loans` mit `{ \"book_id\": 9 }` und dem Token."),
                L("`GET /loans?status=active`.", "`GET /loans?status=active`."),
                L("`PATCH /loans/<id>` with `{ \"status\": \"returned\" }`. The id is in the response to the POST.", "`PATCH /loans/<id>` mit `{ \"status\": \"returned\" }`. Die ID steht in der Response auf den POST."),
            ],
            docs: ["login", "loans"],
            server: { writes: "auth" },
            starter: { method: "POST", url: "/auth/login", headers: JSON_TYPE, body: '{ "email": "grace@example.com", "password": "pages-2" }' },
            expected: [401],
            objectives: [
                objective("borrowed", L("Grace borrowed book 9 (201)", "Grace hat Buch 9 ausgeliehen (201)"), c => got(c, "POST", "/loans", 201).some(entry => asRecord(entry.bodyJson)?.book_id === 9)),
                objective("listed", L("She listed her active loans", "Sie hat ihre aktiven Ausleihen aufgelistet"), c => got(c, "GET", "/loans", 200).some(entry => entry.query.status === "active")),
                objective("returned", L("The loan is returned", "Die Ausleihe ist zurückgegeben"), c => c.world.loans.some(loan => loan.user_id === 2 && loan.book_id === 9 && loan.status === "returned")),
                objective(
                    "available",
                    L("Book 9 has all its copies on the shelf again", "Buch 9 steht wieder mit allen Exemplaren im Regal"),
                    // Only after a return: before anything is borrowed the shelf is full anyway.
                    c =>
                        c.world.loans.some(loan => loan.user_id === 2 && loan.book_id === 9 && loan.status === "returned") &&
                        c.world.books.find(book => book.id === 9)?.available === c.baseline.books.find(book => book.id === 9)?.available,
                ),
            ],
            solve: api => {
                const auth = loginAs(api, "grace@example.com", "pages-2");
                const loan = asRecord(api.send("POST", "/loans", { headers: auth, json: { book_id: 9 } }).json)!;
                api.send("GET", "/loans?status=active", { headers: auth });
                api.send("PATCH", `/loans/${String(loan.id)}`, { headers: auth, json: { status: "returned" } });
            },
        },
        {
            kind: "quiz",
            id: "design-quiz",
            title: L("Quiz: designing a good API", "Quiz: eine gute API entwerfen"),
            story: L("The questions an API designer answers every day.", "Die Fragen, die ein API-Designer jeden Tag beantwortet."),
            lesson: [
                L(
                    "Good APIs are predictable: nouns for resources, verbs from HTTP, honest status codes, errors that say what to fix, lists that can be paged, and changes that can be repeated safely.",
                    "Gute APIs sind vorhersehbar: Substantive für Ressourcen, Verben von HTTP, ehrliche Statuscodes, Fehler, die sagen, was zu beheben ist, Listen, die man seitenweise lesen kann, und Änderungen, die sich sicher wiederholen lassen.",
                ),
                L(
                    "`409 Conflict` says a request clashes with data that is already there. And when a change would break existing clients, it gets a new **version**, such as `/v2`.",
                    "`409 Conflict` sagt, dass ein Request mit schon vorhandenen Daten kollidiert. Und wenn eine Änderung bestehende Clients kaputt machen würde, bekommt sie eine neue **Version**, etwa `/v2`.",
                ),
            ],
            questions: [
                {
                    id: "noun",
                    prompt: L("Which URL fits REST best for \"delete book 7\"?", "Welche URL passt am besten zu REST für \"Buch 7 löschen\"?"),
                    options: [
                        { text: same("POST /deleteBook?id=7") },
                        { text: same("DELETE /books/7"), correct: true },
                        { text: same("GET /books/7/delete") },
                    ],
                    explain: L("The URL names the thing; the method says what to do with it. A GET must never change data.", "Die URL nennt die Sache, die Methode sagt, was damit zu tun ist. Ein GET darf nie Daten ändern."),
                },
                {
                    id: "422-vs-400",
                    prompt: L("The JSON is well-formed but `year` is the string \"abc\". Which status is the most precise?", "Das JSON ist wohlgeformt, aber `year` ist der String \"abc\". Welcher Status ist am genauesten?"),
                    options: [
                        { text: L("400: the request cannot be parsed", "400: der Request lässt sich nicht lesen") },
                        { text: L("422: the request is understood but a value is invalid", "422: der Request ist verstanden, aber ein Wert ist ungültig"), correct: true },
                        { text: same("500") },
                    ],
                    explain: L("400 is for a broken request, 422 for a request whose content does not pass validation.", "400 ist für einen kaputten Request, 422 für einen, dessen Inhalt die Prüfung nicht besteht."),
                },
                {
                    id: "409",
                    prompt: L("You POST a book whose ISBN already exists. What fits best?", "Du schickst per POST ein Buch, dessen ISBN es schon gibt. Was passt am besten?"),
                    options: [
                        { text: same("409 Conflict"), correct: true },
                        { text: same("404 Not Found") },
                        { text: L("200 OK, quietly ignoring it", "200 OK, es still ignorieren") },
                    ],
                    explain: L("409 says: the request clashes with the current state of the data.", "409 sagt: Der Request kollidiert mit dem aktuellen Zustand der Daten."),
                },
                {
                    id: "error-body",
                    prompt: L("What makes an error response useful?", "Was macht eine Fehler-Response nützlich?"),
                    options: [
                        { text: L("A code, a message, and which field is wrong", "Ein Code, eine Meldung und welches Feld falsch ist"), correct: true },
                        { text: L("Just the word \"error\"", "Nur das Wort \"error\"") },
                        { text: L("A stack trace with server paths", "Ein Stacktrace mit Serverpfaden") },
                    ],
                    explain: L("The client must be able to fix its request; internals should stay inside.", "Der Client muss seinen Request korrigieren können, Interna sollen drinnen bleiben."),
                },
                {
                    id: "versioning",
                    prompt: L("Why do APIs have versions (like /v1)?", "Warum haben APIs Versionen (wie /v1)?"),
                    options: [
                        { text: L("So breaking changes do not break existing clients", "Damit inkompatible Änderungen bestehende Clients nicht kaputt machen"), correct: true },
                        { text: L("To make the URLs longer", "Um die URLs länger zu machen") },
                        { text: L("Because browsers require it", "Weil Browser es verlangen") },
                    ],
                    explain: L("Others depend on your API. Changes that break them need a new version, and the old one stays for a while.", "Andere hängen von deiner API ab. Inkompatible Änderungen brauchen eine neue Version, und die alte bleibt eine Weile."),
                },
                {
                    id: "delete-twice",
                    prompt: L("A client sends DELETE /books/7 twice. Is that safe?", "Ein Client schickt DELETE /books/7 zweimal. Ist das sicher?"),
                    options: [
                        { text: L("Yes: DELETE is idempotent, the end state is the same (the second answer is a 404)", "Ja: DELETE ist idempotent, der Endzustand ist derselbe (die zweite Antwort ist 404)"), correct: true },
                        { text: L("No: the second call deletes another book", "Nein: der zweite Aufruf löscht ein anderes Buch") },
                        { text: L("No: the server crashes", "Nein: der Server stürzt ab") },
                    ],
                    explain: L("Same effect, even if the status differs.", "Gleiche Wirkung, auch wenn der Status anders ist."),
                },
            ],
        },
    ],
};
