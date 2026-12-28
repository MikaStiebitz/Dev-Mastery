import { L } from "@mastery/i18n/text";
import type { CheatGroup } from "@mastery/app/cheatsheet";

/** The API cheat sheet: HTTP and REST to look up while building or reading an API. */
export const CHEAT_GROUPS: readonly CheatGroup[] = [
    {
        id: "requests",
        title: L("Requests", "Requests"),
        entries: [
            {
                id: "request-anatomy",
                name: L("Request", "Request"),
                summary: L("Method, path, headers, optional body: that is all a request is.", "Methode, Pfad, Header, optional ein Body: mehr ist ein Request nicht."),
                syntax: "POST /orders HTTP/1.1\nHost: api.example.com\nContent-Type: application/json\nAuthorization: Bearer <token>\n\n{\"sku\": \"A1\", \"qty\": 2}",
                parts: [
                    [L("Method", "Methode"), L("What you want to do", "Was du tun willst")],
                    [L("Path + query", "Pfad + Query"), L("Which thing, and how to filter it", "Welche Ressource, und wie gefiltert")],
                    [L("Headers", "Header"), L("Metadata: format, auth, caching", "Metadaten: Format, Anmeldung, Caching")],
                    [L("Body", "Body"), L("The data you send (POST, PUT, PATCH)", "Die Daten, die du sendest (POST, PUT, PATCH)")],
                ],
                examples: [["curl -i https://api.example.com/orders/7", L("-i also shows the response headers", "-i zeigt auch die Antwort-Header")]],
            },
            {
                id: "methods",
                name: "GET POST PUT PATCH DELETE",
                summary: L("The method says what you mean. Safe methods never change data; idempotent ones can be repeated.", "Die Methode sagt, was du meinst. Sichere Methoden ändern nie Daten; idempotente darfst du wiederholen."),
                parts: [
                    ["GET", L("Read. Safe and idempotent", "Lesen. Sicher und idempotent")],
                    ["POST", L("Create or run an action. Not idempotent", "Anlegen oder Aktion auslösen. Nicht idempotent")],
                    ["PUT", L("Replace the whole thing. Idempotent", "Komplett ersetzen. Idempotent")],
                    ["PATCH", L("Change some fields", "Einzelne Felder ändern")],
                    ["DELETE", L("Remove. Idempotent", "Entfernen. Idempotent")],
                ],
                examples: [
                    ["GET /users/7", L("Read one user", "Einen Nutzer lesen")],
                    ["PATCH /users/7  {\"name\": \"Ada\"}", L("Change just the name", "Nur den Namen ändern")],
                ],
            },
            {
                id: "query-params",
                name: L("Query parameters", "Query-Parameter"),
                summary: L("Filter, sort and page a collection, after the ? in the URL.", "Eine Sammlung filtern, sortieren und seitenweise abrufen, hinter dem ? in der URL."),
                syntax: "GET /orders?status=open&sort=-created&limit=20",
                parts: [
                    ["&", L("Separates parameters", "Trennt Parameter")],
                    ["%20 %26", L("Special characters must be percent-encoded", "Sonderzeichen müssen prozentkodiert werden")],
                ],
                examples: [["GET /search?q=rock%20%26%20roll", L("Searches for 'rock & roll'", "Sucht nach 'rock & roll'")]],
            },
            {
                id: "content-negotiation",
                name: "Content-Type / Accept",
                summary: L("Content-Type: what you send. Accept: what you would like back.", "Content-Type: was du sendest. Accept: was du zurückhaben möchtest."),
                parts: [
                    ["application/json", L("JSON body", "JSON-Body")],
                    ["application/x-www-form-urlencoded", L("Classic form fields", "Klassische Formularfelder")],
                    ["multipart/form-data", L("Files and forms together", "Dateien und Formulare zusammen")],
                ],
                examples: [["Accept: application/json", L("Ask for JSON", "JSON anfordern")]],
            },
        ],
    },
    {
        id: "responses",
        title: L("Responses", "Antworten"),
        entries: [
            {
                id: "status-2xx",
                name: "2xx",
                summary: L("It worked.", "Es hat geklappt."),
                parts: [
                    ["200 OK", L("Success with a body", "Erfolg mit Body")],
                    ["201 Created", L("Made something; send a Location header", "Etwas angelegt; sende einen Location-Header")],
                    ["202 Accepted", L("Taken, will be processed later", "Angenommen, wird später verarbeitet")],
                    ["204 No Content", L("Success, nothing to send back", "Erfolg, nichts zurückzusenden")],
                ],
                examples: [["201 Created\nLocation: /orders/42", L("Tells the client where the new order lives", "Sagt dem Client, wo die neue Bestellung liegt")]],
            },
            {
                id: "status-3xx",
                name: "3xx",
                summary: L("Look somewhere else, or use your cached copy.", "Schau woanders hin, oder nutze deine Kopie aus dem Cache."),
                parts: [
                    ["301 / 308", L("Moved for good", "Dauerhaft umgezogen")],
                    ["302 / 307", L("Moved for now", "Vorübergehend umgezogen")],
                    ["304 Not Modified", L("Your cached copy is still good", "Deine Kopie im Cache ist noch gültig")],
                ],
                examples: [["304 Not Modified", L("The answer to a conditional GET with a matching ETag", "Die Antwort auf ein bedingtes GET mit passendem ETag")]],
            },
            {
                id: "status-4xx",
                name: "4xx",
                summary: L("The client did something wrong. Do not retry unchanged (429: wait, then retry).", "Der Client hat etwas falsch gemacht. Nicht unverändert wiederholen (429: erst warten)."),
                parts: [
                    ["400", L("Malformed request", "Fehlerhafter Request")],
                    ["401", L("Not signed in (really: unauthenticated)", "Nicht angemeldet (eigentlich: nicht authentifiziert)")],
                    ["403", L("Signed in, but not allowed", "Angemeldet, aber nicht erlaubt")],
                    ["404", L("No such thing", "Gibt es nicht")],
                    ["409", L("Conflicts with the current state", "Steht im Konflikt mit dem aktuellen Zustand")],
                    ["422", L("Well-formed, but the values are invalid", "Wohlgeformt, aber die Werte sind ungültig")],
                    ["429", L("Too many requests: slow down", "Zu viele Requests: langsamer")],
                ],
                examples: [["429 Too Many Requests\nRetry-After: 30", L("Wait 30 seconds, then try again", "30 Sekunden warten, dann erneut versuchen")]],
            },
            {
                id: "status-5xx",
                name: "5xx",
                summary: L("The server failed. Retrying with backoff can help.", "Der Server ist gescheitert. Wiederholen mit Backoff kann helfen."),
                parts: [
                    ["500", L("Unexpected server error", "Unerwarteter Serverfehler")],
                    ["502 / 504", L("A server behind it failed or timed out", "Ein Server dahinter ist ausgefallen oder zu langsam")],
                    ["503", L("Overloaded or down for maintenance", "Überlastet oder in Wartung")],
                ],
                examples: [["delay = min(30, 2 ** attempt) + random()", L("Exponential backoff with jitter", "Exponentielles Backoff mit Jitter")]],
            },
            {
                id: "error-body",
                name: L("Error body", "Fehlerantwort"),
                summary: L("Return the same error shape every time. A common standard is RFC 9457 problem details.", "Gib jedes Mal dieselbe Fehlerform zurück. Ein verbreiteter Standard ist RFC 9457 (Problem Details)."),
                syntax: "HTTP/1.1 422\nContent-Type: application/problem+json\n\n{\"type\": \"/errors/validation\", \"title\": \"Invalid\", \"status\": 422, \"detail\": \"qty must be at least 1\"}",
                examples: [["{\"errors\": [{\"field\": \"qty\", \"message\": \"must be at least 1\"}]}", L("Name the field so a form can mark it", "Nenne das Feld, damit ein Formular es markieren kann")]],
            },
        ],
    },
    {
        id: "design",
        title: L("Design", "Entwurf", "designing an API"),
        entries: [
            {
                id: "rest-urls",
                name: L("REST URLs", "REST-URLs"),
                summary: L("Nouns in the path, the method is the verb. Plural, lowercase, nested only one level.", "Substantive im Pfad, die Methode ist das Verb. Plural, kleingeschrieben, höchstens eine Ebene verschachtelt."),
                parts: [
                    ["/orders", L("The collection", "Die Sammlung")],
                    ["/orders/42", L("One item", "Ein Element")],
                    ["/orders/42/items", L("A sub-collection", "Eine Untersammlung")],
                ],
                examples: [
                    ["POST /orders/42/cancel", L("An action that is not CRUD is fine as a sub-resource", "Eine Aktion, die kein CRUD ist, geht als Unterressource")],
                    ["GET /users/7/orders?status=open", L("Filter, do not invent new paths", "Filtern, keine neuen Pfade erfinden")],
                ],
            },
            {
                id: "pagination",
                name: L("Pagination", "Seitenweise Abrufen"),
                summary: L("Never return an unbounded list.", "Gib nie eine unbegrenzte Liste zurück."),
                parts: [
                    ["?limit=20&offset=40", L("Simple, but slow and shaky on big, changing data", "Einfach, aber langsam und wacklig bei großen, sich ändernden Daten")],
                    ["?limit=20&cursor=abc", L("Cursor: stable and fast. Prefer it", "Cursor: stabil und schnell. Bevorzugen")],
                ],
                examples: [["{\"data\": [...], \"next\": \"eyJpZCI6NDJ9\"}", L("Give the cursor for the next page, and none on the last", "Gib den Cursor für die nächste Seite, auf der letzten keinen")]],
            },
            {
                id: "versioning",
                name: L("Versioning", "Versionierung"),
                summary: L("Change without breaking clients. Adding fields is safe; removing or renaming is not.", "Ändern, ohne Clients kaputt zu machen. Felder hinzufügen ist sicher; Entfernen oder Umbenennen nicht."),
                parts: [
                    ["/v2/orders", L("Version in the path: simple and visible", "Version im Pfad: einfach und sichtbar")],
                    ["Sunset: <date>", L("Header that announces the end of an old version", "Header, der das Ende einer alten Version ankündigt")],
                ],
                examples: [["Sunset: Thu, 01 Jul 2027 00:00:00 GMT", L("Warn clients before you switch it off", "Clients warnen, bevor du abschaltest")]],
            },
            {
                id: "idempotency",
                name: "Idempotency-Key",
                summary: L("Make a POST safe to retry: the same key gives the same result.", "Ein POST wird wiederholbar: derselbe Schlüssel liefert dasselbe Ergebnis."),
                syntax: "POST /payments\nIdempotency-Key: 7c1f-...",
                examples: [["if key in store: return store[key]", L("The server remembers the first answer for each key", "Der Server merkt sich die erste Antwort je Schlüssel")]],
            },
        ],
    },
    {
        id: "security",
        title: L("Security and caching", "Sicherheit und Caching"),
        entries: [
            {
                id: "auth-schemes",
                name: "Authorization",
                summary: L("Prove who you are on every request. Always over HTTPS.", "Weise bei jedem Request nach, wer du bist. Immer über HTTPS."),
                parts: [
                    ["Bearer <token>", L("A token (often a JWT or an opaque key)", "Ein Token (oft ein JWT oder ein undurchsichtiger Schlüssel)")],
                    ["Basic <base64>", L("user:password, only for simple cases", "Nutzer:Passwort, nur für einfache Fälle")],
                    ["X-API-Key: <key>", L("A key in a custom header", "Ein Schlüssel in einem eigenen Header")],
                ],
                examples: [["Authorization: Bearer eyJhbGciOi...", L("Never put tokens in URLs: they end up in logs", "Nie Tokens in URLs: sie landen in Logs")]],
            },
            {
                id: "cors",
                name: "CORS",
                summary: L("The browser blocks cross-origin calls unless the server allows them.", "Der Browser blockiert Aufrufe an eine andere Origin, außer der Server erlaubt sie."),
                parts: [
                    ["Access-Control-Allow-Origin", L("Which origin may read the answer", "Welche Origin die Antwort lesen darf")],
                    ["Access-Control-Allow-Methods / -Headers", L("What a preflight may ask for", "Was ein Preflight anfragen darf")],
                    ["OPTIONS", L("The preflight request the browser sends first", "Der Preflight-Request, den der Browser zuerst sendet")],
                ],
                examples: [["Access-Control-Allow-Origin: https://app.example.com", L("Name the origin: * does not work with credentials", "Die Origin nennen: * geht nicht mit Zugangsdaten")]],
            },
            {
                id: "etag",
                name: "ETag / If-None-Match",
                summary: L("Ask 'did it change?' and save the transfer when it did not.", "Frage 'hat es sich geändert?' und spare die Übertragung, wenn nicht."),
                syntax: "GET /orders/7\nIf-None-Match: \"v12\"",
                parts: [
                    ["ETag", L("A fingerprint of the current version", "Ein Fingerabdruck der aktuellen Version")],
                    ["If-Match", L("On a write: only if nobody changed it meanwhile (else 412)", "Beim Schreiben: nur wenn zwischendurch niemand etwas geändert hat (sonst 412)")],
                ],
                examples: [["304 Not Modified", L("No body: use your copy", "Kein Body: nimm deine Kopie")]],
            },
            {
                id: "cache-control",
                name: "Cache-Control",
                summary: L("Say how long and where an answer may be reused.", "Sage, wie lange und wo eine Antwort wiederverwendet werden darf."),
                parts: [
                    ["max-age=3600", L("Fresh for an hour", "Eine Stunde frisch")],
                    ["no-store", L("Never keep it (private data)", "Nie speichern (private Daten)")],
                    ["no-cache", L("Keep it, but check with the server before each use", "Speichern, aber vor jeder Benutzung beim Server nachfragen")],
                    ["private / public", L("Only the browser / shared caches too", "Nur der Browser / auch geteilte Caches")],
                    ["stale-while-revalidate=60", L("Serve old, refresh in the background", "Altes ausliefern, im Hintergrund erneuern")],
                ],
                examples: [["Cache-Control: public, max-age=300", L("A cheap win for public GET endpoints", "Ein günstiger Gewinn für öffentliche GET-Endpunkte")]],
            },
            {
                id: "rate-limits",
                name: L("Rate limits", "Rate-Limits"),
                summary: L("Protect the server. Tell clients where they stand.", "Schütze den Server und sag den Clients, wo sie stehen."),
                parts: [
                    ["429 + Retry-After", L("Over the limit: wait this many seconds", "Über dem Limit: so viele Sekunden warten")],
                    ["X-RateLimit-Remaining", L("Calls left in this window", "Verbleibende Aufrufe in diesem Zeitfenster")],
                ],
                examples: [["X-RateLimit-Limit: 100\nX-RateLimit-Remaining: 12", L("Show the budget on every response", "Das Budget in jeder Antwort zeigen")]],
            },
        ],
    },
    {
        id: "beyond",
        title: L("Beyond plain REST", "Jenseits von REST"),
        entries: [
            {
                id: "webhooks",
                name: L("Webhooks", "Webhooks"),
                summary: L("The server calls you when something happens, instead of you polling.", "Der Server ruft dich an, wenn etwas passiert, statt dass du abfragst."),
                parts: [
                    [L("Signature header", "Signatur-Header"), L("Verify it (HMAC) before you trust the body", "Prüfe die Signatur (HMAC), bevor du dem Body traust")],
                    [L("Signed timestamp", "Signierter Zeitstempel"), L("Reject old requests: it stops replays", "Lehne alte Requests ab: das stoppt Replays")],
                    [L("Respond 2xx fast", "Schnell mit 2xx antworten"), L("Do the work afterwards, or it is retried", "Arbeite danach, sonst wird wiederholt")],
                    [L("Dedupe by event id", "Doppelte an der Ereignis-ID erkennen"), L("Deliveries can repeat", "Zustellungen können sich wiederholen")],
                ],
                examples: [["expected = hmac(secret, timestamp + \".\" + raw_body)\nassert compare_digest(expected, signature)\nassert now - int(timestamp) <= 300", L("Compare in constant time", "In konstanter Zeit vergleichen")]],
            },
            {
                id: "graphql",
                name: "GraphQL",
                summary: L("One endpoint; the client asks for exactly the fields it needs.", "Ein Endpunkt; der Client fragt genau die Felder an, die er braucht."),
                syntax: "query {\n  user(id: 7) {\n    name\n    orders(first: 3) { id total }\n  }\n}",
                parts: [
                    ["query", L("Read", "Lesen", "what a GraphQL operation does")],
                    ["mutation", L("Change", "Ändern", "what a GraphQL operation does")],
                    ["errors[]", L("Errors are in the body, usually with status 200", "Fehler stehen im Body, meist mit Status 200")],
                ],
                examples: [["POST /graphql  {\"query\": \"{ me { name } }\"}", L("A POST to the one endpoint", "Ein POST an den einen Endpunkt")]],
            },
            {
                id: "sse-websocket",
                name: "SSE / WebSocket",
                summary: L("Push data to the client as it happens.", "Daten an den Client schicken, sobald sie entstehen."),
                parts: [
                    ["Server-Sent Events", L("One-way stream over plain HTTP; auto-reconnects", "Einseitiger Strom über normales HTTP; verbindet sich selbst neu")],
                    ["WebSocket", L("Two-way, for chat or games", "Zweiseitig, für Chat oder Spiele")],
                ],
                examples: [["new EventSource('/events').onmessage = e => ...", L("The browser side of SSE", "Die Browserseite von SSE")]],
            },
            {
                id: "openapi",
                name: "OpenAPI",
                summary: L("A machine-readable description of your API: docs, clients and tests come from it.", "Eine maschinenlesbare Beschreibung deiner API: Doku, Clients und Tests entstehen daraus."),
                syntax: "paths:\n  /orders/{id}:\n    get:\n      responses:\n        '200': { description: The order }",
                examples: [["npx @redocly/cli lint openapi.yaml", L("Check the description for mistakes", "Die Beschreibung auf Fehler prüfen")]],
            },
        ],
    },
];
