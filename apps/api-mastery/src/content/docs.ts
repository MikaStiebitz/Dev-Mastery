import { L, same } from "./dsl";
import type { Localized } from "./types";

/**
 * The reference for the Shelf API, the way a real API publishes one: what each endpoint is for,
 * what it takes and what it answers. A task shows only the entries it needs (`docs: [...]`); the
 * playground and the reference page show all of them. Reading docs is part of the skill.
 */

export interface DocParam {
    /** The name to type, or words where the entry stands for several names. */
    name: string | Localized;
    in: "path" | "query" | "header" | "body" | "form";
    text: Localized;
    required?: boolean;
}

export interface EndpointDoc {
    id: string;
    method: string;
    path: string;
    summary: Localized;
    auth?: "bearer" | "admin" | "apikey" | "writes";
    params?: readonly DocParam[];
    /** An example request body. */
    example?: string;
    statuses: readonly (readonly [number, Localized])[];
    note?: Localized;
}

const bearer = L("Needs a token: Authorization: Bearer <token>", "Braucht ein Token: Authorization: Bearer <token>");

export const AUTH_LABEL: Record<NonNullable<EndpointDoc["auth"]>, Localized> = {
    bearer,
    admin: L("Needs an admin token", "Braucht ein Admin-Token"),
    apikey: L("Needs the X-API-Key header", "Braucht den Header X-API-Key"),
    writes: L("Open in the first lessons; later it needs a token", "In den ersten Lektionen offen, später mit Token"),
};

export const DOCS: readonly EndpointDoc[] = [
    {
        id: "list-books",
        method: "GET",
        path: "/books",
        summary: L("List books, filtered, sorted and paged.", "Bücher auflisten: filtern, sortieren, seitenweise."),
        params: [
            { name: "genre", in: "query", text: L("scifi, fantasy, mystery, classic or history", "scifi, fantasy, mystery, classic oder history") },
            { name: "author_id", in: "query", text: L("Only books by this author", "Nur Bücher dieses Autors") },
            { name: "year", in: "query", text: L("Published in exactly this year", "Genau in diesem Jahr erschienen") },
            { name: "min_year / max_year", in: "query", text: L("Published from / until this year (the year itself counts)", "Erschienen ab / bis zu diesem Jahr (das Jahr selbst zählt mit)") },
            { name: "min_rating", in: "query", text: L("Rated at least this high (0 to 5)", "Mindestens so gut bewertet (0 bis 5)") },
            { name: "q", in: "query", text: L("The title contains this text", "Der Titel enthält diesen Text") },
            { name: "available", in: "query", text: L("true: a copy is on the shelf", "true: ein Exemplar steht im Regal") },
            { name: "sort", in: "query", text: L("title, year or rating; a leading - means descending: sort=-rating", "title, year oder rating; ein führendes - heißt absteigend: sort=-rating") },
            { name: "page", in: "query", text: L("Page number, from 1", "Seitennummer, ab 1") },
            { name: "per_page", in: "query", text: L("Books per page, 1 to 20 (default 5)", "Bücher pro Seite, 1 bis 20 (Standard 5)") },
            { name: "Accept", in: "header", text: L("application/json (default) or text/csv", "application/json (Standard) oder text/csv") },
        ],
        statuses: [
            [200, L("The page of books, with meta and a Link header", "Die Seite mit Büchern, mit meta und Link-Header")],
            [400, L("A parameter has an invalid value", "Ein Parameter hat einen ungültigen Wert")],
            [406, L("The Accept header asks for a type the server cannot produce", "Der Accept-Header verlangt einen Typ, den der Server nicht liefern kann")],
        ],
        note: L("Unknown parameters are ignored and listed in the X-Ignored-Params header.", "Unbekannte Parameter werden ignoriert und im Header X-Ignored-Params aufgeführt."),
    },
    {
        id: "get-book",
        method: "GET",
        path: "/books/{id}",
        summary: L("One book by its id.", "Ein Buch über seine ID."),
        params: [
            { name: "id", in: "path", text: L("The book's id", "Die ID des Buchs"), required: true },
            { name: "expand", in: "query", text: L("author: include the author", "author: den Autor mitliefern") },
            { name: "If-None-Match", in: "header", text: L("An ETag you already have: unchanged means 304", "Ein ETag, das du schon hast: unverändert heißt 304") },
        ],
        statuses: [
            [200, L("The book, with an ETag header", "Das Buch, mit ETag-Header")],
            [304, L("Not modified: use your copy", "Nicht verändert: nimm deine Kopie")],
            [404, L("There is no such book", "Dieses Buch gibt es nicht")],
        ],
    },
    {
        id: "create-book",
        method: "POST",
        path: "/books",
        summary: L("Add a book.", "Ein Buch hinzufügen."),
        auth: "writes",
        params: [
            { name: "Content-Type", in: "header", text: same("application/json"), required: true },
            { name: "title", in: "body", text: L("Text", "Text", "the type of a field: a string"), required: true },
            { name: "author_id", in: "body", text: L("Integer: an existing author", "Ganzzahl: ein vorhandener Autor"), required: true },
            { name: "genre", in: "body", text: L("scifi, fantasy, mystery, classic or history", "scifi, fantasy, mystery, classic oder history"), required: true },
            { name: "year", in: "body", text: L("Integer, 1400 to 2100", "Ganzzahl, 1400 bis 2100"), required: true },
            { name: "isbn", in: "body", text: L("Text, must be unique", "Text, muss eindeutig sein") },
            { name: "copies", in: "body", text: L("Integer, 1 to 99 (default 1)", "Ganzzahl, 1 bis 99 (Standard 1)") },
            { name: "rating", in: "body", text: L("Number, 0 to 5", "Zahl, 0 bis 5") },
        ],
        example: '{ "title": "Dune Messiah", "author_id": 1, "genre": "scifi", "year": 1969 }',
        statuses: [
            [201, L("Created: the new book and a Location header", "Angelegt: das neue Buch und ein Location-Header")],
            [400, L("The body is empty or not valid JSON", "Der Body ist leer oder kein gültiges JSON")],
            [409, L("The ISBN already exists", "Die ISBN gibt es schon")],
            [415, L("Content-Type is not application/json", "Content-Type ist nicht application/json")],
            [422, L("The JSON is fine but a value is not; details name the fields", "Das JSON ist in Ordnung, aber ein Wert nicht; details nennt die Felder")],
        ],
    },
    {
        id: "put-book",
        method: "PUT",
        path: "/books/{id}",
        summary: L("Replace a book with the body you send. Fields you leave out go back to their defaults.", "Ein Buch durch den gesendeten Body ersetzen. Weggelassene Felder fallen auf ihren Standard zurück."),
        auth: "writes",
        params: [
            { name: "Content-Type", in: "header", text: same("application/json"), required: true },
            { name: "title, author_id, genre, year", in: "body", text: L("All four are required", "Alle vier sind Pflicht"), required: true },
            { name: "rating, copies, isbn", in: "body", text: L("Optional. Left out, rating becomes 0 and copies 1; the isbn stays.", "Optional. Ohne Angabe wird rating 0 und copies 1; die isbn bleibt.") },
            { name: "If-Match", in: "header", text: L("The ETag you last read; a stale one means 412", "Das ETag, das du zuletzt gelesen hast; ein veraltetes heißt 412") },
        ],
        statuses: [
            [200, L("The replaced book", "Das ersetzte Buch")],
            [404, L("There is no such book", "Dieses Buch gibt es nicht")],
            [412, L("If-Match does not match: the book changed", "If-Match passt nicht: das Buch hat sich geändert")],
            [422, L("A required field is missing or invalid", "Ein Pflichtfeld fehlt oder ist ungültig")],
        ],
    },
    {
        id: "patch-book",
        method: "PATCH",
        path: "/books/{id}",
        summary: L("Change only the fields you send.", "Nur die gesendeten Felder ändern."),
        auth: "writes",
        params: [
            { name: "Content-Type", in: "header", text: same("application/json"), required: true },
            { name: L("any book field", "jedes Feld eines Buchs"), in: "body", text: same("title, author_id, genre, year, rating, copies, isbn") },
            { name: "If-Match", in: "header", text: L("The ETag you last read; a stale one means 412, none at all can mean 428", "Das ETag, das du zuletzt gelesen hast; ein veraltetes heißt 412, gar keines kann 428 heißen") },
        ],
        example: '{ "year": 1966 }',
        statuses: [
            [200, L("The updated book", "Das geänderte Buch")],
            [404, L("There is no such book", "Dieses Buch gibt es nicht")],
            [409, L("The new ISBN already exists", "Die neue ISBN gibt es schon")],
            [412, L("If-Match does not match: the book changed", "If-Match passt nicht: das Buch hat sich geändert")],
            [428, L("This server requires If-Match", "Dieser Server verlangt If-Match")],
            [422, L("A value is invalid", "Ein Wert ist ungültig")],
        ],
    },
    {
        id: "delete-book",
        method: "DELETE",
        path: "/books/{id}",
        summary: L("Remove a book.", "Ein Buch entfernen."),
        auth: "writes",
        statuses: [
            [204, L("Deleted: there is no body", "Gelöscht: es gibt keinen Body")],
            [404, L("There is no such book (maybe it is already gone)", "Dieses Buch gibt es nicht (vielleicht ist es schon weg)")],
        ],
    },
    {
        id: "authors",
        method: "GET",
        path: "/authors, /authors/{id}, /authors/{id}/books",
        summary: L("The authors, one author, and the books of one author.", "Die Autoren, ein Autor und die Bücher eines Autors."),
        statuses: [
            [200, L("The data", "Die Daten")],
            [404, L("There is no such author", "Diesen Autor gibt es nicht")],
        ],
    },
    {
        id: "old-address",
        method: "GET",
        path: "/v1/books, /v1/books/{id}, /catalog",
        summary: L("Old addresses that still answer, with a redirect.", "Alte Adressen, die noch antworten: mit einer Weiterleitung."),
        statuses: [
            [301, L("Moved permanently: the Location header has the new address", "Dauerhaft verschoben: der Location-Header nennt die neue Adresse")],
            [302, L("Found: temporarily somewhere else", "Gefunden: vorübergehend woanders")],
        ],
        note: L("Your client does not follow redirects by itself here. You do.", "Dein Client folgt hier Weiterleitungen nicht von selbst. Das machst du."),
    },
    {
        id: "login",
        method: "POST",
        path: "/auth/login",
        summary: L("Log in and get an access token.", "Einloggen und ein Zugriffstoken bekommen."),
        params: [
            { name: "Content-Type", in: "header", text: same("application/json"), required: true },
            { name: "email", in: "body", text: L("Text", "Text", "the type of a field: a string"), required: true },
            { name: "password", in: "body", text: L("Text", "Text", "the type of a field: a string"), required: true },
        ],
        example: '{ "email": "ada@example.com", "password": "pages-1" }',
        statuses: [
            [200, L("access_token, token_type and expires_in", "access_token, token_type und expires_in")],
            [401, L("Email or password is wrong", "E-Mail oder Passwort stimmen nicht")],
            [422, L("A field is missing", "Ein Feld fehlt")],
        ],
        note: L(
            "Practice accounts: ada@example.com / pages-1 (member), grace@example.com / pages-2 (member), root@example.com / admin-pass (admin).",
            "Übungskonten: ada@example.com / pages-1 (Mitglied), grace@example.com / pages-2 (Mitglied), root@example.com / admin-pass (Admin).",
        ),
    },
    {
        id: "oauth-authorize",
        method: "GET",
        path: "/oauth/authorize",
        summary: L("The page where a user lets an app in. It redirects back to the app with a code.", "Die Seite, auf der ein Nutzer eine App hereinlässt. Sie leitet mit einem Code zur App zurück."),
        params: [
            { name: "response_type", in: "query", text: same("code"), required: true },
            { name: "client_id", in: "query", text: same("shelf-app"), required: true },
            { name: "redirect_uri", in: "query", text: L("Exactly https://app.shelf.test/callback", "Genau https://app.shelf.test/callback"), required: true },
            { name: "state", in: "query", text: L("A random value of yours; it comes back with the redirect", "Ein eigener Zufallswert, er kommt mit der Weiterleitung zurück") },
            { name: "code_challenge", in: "query", text: L("BASE64URL of the SHA-256 of your code_verifier", "BASE64URL des SHA-256 deines code_verifier"), required: true },
            { name: "code_challenge_method", in: "query", text: same("S256"), required: true },
        ],
        statuses: [
            [302, L("Location is the redirect_uri with code and state, or with error and error_description", "Location ist die redirect_uri mit code und state, oder mit error und error_description")],
            [400, L("An unknown client_id or redirect_uri: no redirect", "Unbekannte client_id oder redirect_uri: keine Weiterleitung")],
        ],
    },
    {
        id: "oauth-token",
        method: "POST",
        path: "/oauth/token",
        summary: L("Get a token the OAuth way, or swap a refresh token for a new one.", "Ein Token auf OAuth-Art holen oder ein Refresh-Token gegen ein neues tauschen."),
        params: [
            { name: "Content-Type", in: "header", text: same("application/x-www-form-urlencoded"), required: true },
            { name: "grant_type", in: "form", text: L("authorization_code, refresh_token or password", "authorization_code, refresh_token oder password"), required: true },
            { name: "code, redirect_uri, client_id, code_verifier", in: "form", text: L("For grant_type=authorization_code. A code works once.", "Für grant_type=authorization_code. Ein Code gilt nur einmal.") },
            { name: "username, password", in: "form", text: L("For grant_type=password", "Für grant_type=password") },
            { name: "refresh_token", in: "form", text: L("For grant_type=refresh_token. It works once.", "Für grant_type=refresh_token. Es gilt nur einmal.") },
        ],
        example: "grant_type=password&username=ada%40example.com&password=pages-1",
        note: L(
            "grant_type=password is for practice only: real apps must not use it (RFC 9700).",
            "grant_type=password ist nur zum Üben: Echte Apps dürfen es nicht verwenden (RFC 9700).",
        ),
        statuses: [
            [200, L("access_token, expires_in and a refresh_token", "access_token, expires_in und ein refresh_token")],
            [400, L("invalid_request, invalid_grant or unsupported_grant_type", "invalid_request, invalid_grant oder unsupported_grant_type")],
        ],
    },
    {
        id: "me",
        method: "GET",
        path: "/me",
        summary: L("The account the token belongs to.", "Das Konto, zu dem das Token gehört."),
        auth: "bearer",
        statuses: [
            [200, L("Your id, name, email and role", "Deine ID, dein Name, deine E-Mail und deine Rolle")],
            [401, L("No token, a wrong one, or an expired one (see WWW-Authenticate)", "Kein Token, ein falsches oder ein abgelaufenes (siehe WWW-Authenticate)")],
        ],
    },
    {
        id: "users",
        method: "GET / POST / DELETE",
        path: "/users, /users/{id}",
        summary: L("List, create and delete accounts. Admins only.", "Konten auflisten, anlegen und löschen. Nur für Admins."),
        auth: "admin",
        params: [
            { name: "name, email", in: "body", text: L("For POST: both required", "Für POST: beides Pflicht"), required: true },
            { name: "role", in: "body", text: L("member (default) or admin", "member (Standard) oder admin") },
        ],
        example: '{ "name": "Maya Hopper", "email": "maya@example.com" }',
        statuses: [
            [201, L("Created", "Angelegt", "an account was created")],
            [204, L("Deleted", "Gelöscht", "an account was deleted")],
            [401, L("No valid token", "Kein gültiges Token")],
            [403, L("A valid token, but not an admin's", "Ein gültiges Token, aber nicht das eines Admins")],
            [409, L("The email is taken, or you tried to delete yourself", "Die E-Mail ist vergeben, oder du wolltest dich selbst löschen")],
        ],
        note: L("A new account gets the password welcome-1.", "Ein neues Konto bekommt das Passwort welcome-1."),
    },
    {
        id: "loans",
        method: "GET / POST / PATCH",
        path: "/loans, /loans/{id}",
        summary: L("Your loans, borrowing a book, and returning it.", "Deine Ausleihen, ein Buch ausleihen und es zurückgeben."),
        auth: "bearer",
        params: [
            { name: "book_id", in: "body", text: L("For POST: the book to borrow", "Für POST: das Buch, das du ausleihen willst"), required: true },
            { name: "status", in: "body", text: L("For PATCH: returned", "Für PATCH: returned") },
            { name: "status", in: "query", text: L("For GET: active or returned", "Für GET: active oder returned") },
            { name: "Idempotency-Key", in: "header", text: L("POST only: a repeat with the same key is answered with the first answer", "Nur POST: eine Wiederholung mit demselben Key bekommt die erste Antwort noch einmal") },
        ],
        example: '{ "book_id": 5 }',
        statuses: [
            [201, L("Borrowed", "Ausgeliehen", "a book was borrowed")],
            [200, L("The loan, or the loan after it was returned", "Die Ausleihe, oder die Ausleihe nach der Rückgabe")],
            [409, L("No copy is free, you already have it, or it was already returned", "Kein Exemplar frei, du hast es schon, oder es ist schon zurückgegeben")],
            [422, L("The key was used with a different body, or book_id is invalid", "Der Key wurde mit anderem Body benutzt, oder book_id ist ungültig")],
        ],
    },
    {
        id: "stats",
        method: "GET",
        path: "/stats",
        summary: L("Numbers about the library, for services.", "Zahlen zur Bibliothek, für Dienste."),
        auth: "apikey",
        params: [{ name: "X-API-Key", in: "header", text: L("The demo key is key_demo_123", "Der Demo-Key ist key_demo_123"), required: true }],
        statuses: [
            [200, L("The counts", "Die Zahlen")],
            [400, L("The key was sent in the URL", "Der Key wurde in der URL geschickt")],
            [401, L("No key, or one the server does not know", "Kein Key oder einer, den der Server nicht kennt")],
        ],
    },
    {
        id: "tools-sha256",
        method: "POST",
        path: "/tools/sha256",
        summary: L("The SHA-256 of a text, as your own code library would compute it.", "Der SHA-256 eines Textes, wie ihn deine eigene Code-Bibliothek berechnen würde."),
        params: [{ name: "text", in: "body", text: L("The text to hash, as it is, without quotes", "Der zu hashende Text, so wie er ist, ohne Anführungszeichen"), required: true }],
        example: "hello",
        statuses: [
            [200, L("The hash as hex and as base64url", "Der Hash als hex und als base64url")],
            [400, L("The body is empty", "Der Body ist leer")],
        ],
    },
    {
        id: "tools-hmac",
        method: "POST",
        path: "/tools/hmac",
        summary: L("The HMAC-SHA-256 of a text with a secret key, as your own code library would compute it.", "Der HMAC-SHA-256 eines Textes mit einem geheimen Schlüssel, wie ihn deine eigene Code-Bibliothek berechnen würde."),
        params: [
            { name: "X-Secret", in: "header", text: L("The secret key", "Der geheime Schlüssel"), required: true },
            { name: "text", in: "body", text: L("The text to sign, exactly. A line break at the end does not count.", "Der zu signierende Text, ganz genau. Ein Zeilenumbruch am Ende zählt nicht."), required: true },
        ],
        statuses: [
            [200, L("signature, written like the X-Shelf-Signature header", "signature, geschrieben wie der Header X-Shelf-Signature")],
            [400, L("The secret or the body is missing", "Das Secret oder der Body fehlt")],
        ],
    },
    {
        id: "receiver",
        method: "GET / POST",
        path: "/receiver/inbox, /receiver/inbox/{id}/accept, /receiver/inbox/{id}/reject",
        summary: L("Your own webhook receiver: the requests that reached it, and your decision on each.", "Dein eigener Webhook-Empfänger: die Requests, die bei ihm ankamen, und deine Entscheidung zu jedem."),
        params: [{ name: "reason", in: "body", text: L("For reject: bad_signature, too_old or duplicate", "Für reject: bad_signature, too_old oder duplicate") }],
        example: '{ "reason": "duplicate" }',
        statuses: [
            [200, L("The requests as they arrived, or your decision", "Die Requests, wie sie ankamen, oder deine Entscheidung")],
            [409, L("You accepted this request before: that cannot be taken back", "Du hast diesen Request schon angenommen: Das lässt sich nicht zurücknehmen")],
            [422, L("The reason is missing or unknown", "Der Grund fehlt oder ist unbekannt")],
        ],
    },
    {
        id: "events",
        method: "GET",
        path: "/events",
        summary: L("The library's activity feed, in pages by cursor.", "Der Aktivitäts-Feed der Bibliothek, seitenweise per Cursor."),
        params: [
            { name: "limit", in: "query", text: L("1 to 10 (default 3)", "1 bis 10 (Standard 3)") },
            { name: "after", in: "query", text: L("The next_cursor of the previous page", "Der next_cursor der vorigen Seite") },
        ],
        statuses: [
            [200, L("data, next_cursor (null on the last page) and has_more", "data, next_cursor (auf der letzten Seite null) und has_more")],
            [400, L("A cursor or limit that is not valid", "Ein ungültiger Cursor oder limit")],
        ],
    },
    {
        id: "exports",
        method: "POST / GET",
        path: "/exports, /exports/{id}",
        summary: L("Start a CSV export of all books and fetch the result when it is ready.", "Einen CSV-Export aller Bücher starten und das Ergebnis holen, wenn es fertig ist."),
        auth: "writes",
        params: [{ name: "format", in: "body", text: same("csv") }],
        example: '{ "format": "csv" }',
        statuses: [
            [202, L("Accepted: the work is queued. Location says where to ask.", "Angenommen: die Arbeit ist in der Warteschlange. Location sagt, wo du nachfragen kannst.")],
            [200, L("Still processing (see Retry-After)", "Noch in Arbeit (siehe Retry-After)")],
            [303, L("Done: Location is the file", "Fertig: Location ist die Datei")],
        ],
    },
    {
        id: "webhooks",
        method: "POST / GET / PATCH / DELETE",
        path: "/webhooks, /webhooks/{id}",
        summary: L("Ask the library to call your URL when something happens.", "Die Bibliothek bitten, deine URL aufzurufen, wenn etwas passiert."),
        auth: "writes",
        params: [
            { name: "url", in: "body", text: L("An https:// address. https://hooks.example.com/ok works; /broken always fails.", "Eine https://-Adresse. https://hooks.example.com/ok funktioniert; /broken schlägt immer fehl."), required: true },
            { name: "events", in: "body", text: L("A list: book.created, loan.created, loan.returned (or *)", "Eine Liste: book.created, loan.created, loan.returned (oder *)"), required: true },
            { name: "active", in: "body", text: L("For PATCH: true or false", "Für PATCH: true oder false") },
        ],
        example: '{ "url": "https://hooks.example.com/ok", "events": ["loan.created"] }',
        statuses: [
            [201, L("Created, with the signing secret", "Angelegt, mit dem Signatur-Secret")],
            [422, L("The url or the events are not valid", "Die URL oder die Events sind ungültig")],
        ],
    },
    {
        id: "deliveries",
        method: "GET / POST",
        path: "/webhooks/deliveries, /webhooks/deliveries/{id}/redeliver",
        summary: L("What was sent to your webhooks, and a way to send it again.", "Was an deine Webhooks geschickt wurde, und eine Möglichkeit, es noch einmal zu schicken."),
        auth: "writes",
        statuses: [
            [200, L("Each delivery has status, attempts, response_status, payload, timestamp and signature", "Jede Zustellung hat status, attempts, response_status, payload, timestamp und signature")],
        ],
        note: L(
            "Sent as X-Shelf-Timestamp and X-Shelf-Signature. The signature is sha256=<HMAC-SHA-256 of timestamp.payload, keyed with the webhook's secret>.",
            "Gesendet als X-Shelf-Timestamp und X-Shelf-Signature. Die Signatur ist sha256=<HMAC-SHA-256 von timestamp.payload, mit dem Secret des Webhooks als Schlüssel>.",
        ),
    },
    {
        id: "graphql",
        method: "POST",
        path: "/graphql",
        summary: L("The same library as a GraphQL API: one URL, you ask for exactly the fields you want.", "Dieselbe Bibliothek als GraphQL-API: eine URL, und du fragst genau die Felder ab, die du willst."),
        params: [
            { name: "query", in: "body", text: L("The GraphQL document", "Das GraphQL-Dokument"), required: true },
            { name: "variables", in: "body", text: L("An object with the values for $variables", "Ein Objekt mit den Werten für $Variablen") },
            { name: "operationName", in: "body", text: L("Which operation to run when the document has several", "Welche Operation läuft, wenn das Dokument mehrere hat") },
        ],
        example: '{ "query": "{ books(genre: SCIFI, limit: 2) { title author { name } } }" }',
        statuses: [[200, L("data, or errors. Like most GraphQL servers, this one answers 200 even when the query is wrong.", "data oder errors. Wie die meisten GraphQL-Server antwortet dieser auch mit 200, wenn die Query falsch ist.")]],
        note: L(
            "The schema: GET /graphql/schema. Types: Book, Author; enum Genre (SCIFI, FANTASY, …). Mutation: addBook(title, authorId, genre, year).",
            "Das Schema: GET /graphql/schema. Typen: Book, Author; Enum Genre (SCIFI, FANTASY, …). Mutation: addBook(title, authorId, genre, year).",
        ),
    },
    {
        id: "cors",
        method: "OPTIONS",
        path: "/books, /books/{id}, …",
        summary: L("Ask what a browser page on another origin may do.", "Fragen, was eine Browser-Seite von einer anderen Origin darf."),
        params: [
            { name: "Origin", in: "header", text: L("Where the page comes from, e.g. https://shop.example", "Woher die Seite kommt, z. B. https://shop.example") },
            { name: "Access-Control-Request-Method", in: "header", text: L("The method the page wants to use", "Die Methode, die die Seite nutzen will") },
        ],
        statuses: [[204, L("The Access-Control-Allow-* headers say what is allowed. No allow-origin header means: not for this origin.", "Die Access-Control-Allow-*-Header sagen, was erlaubt ist. Kein Allow-Origin-Header heißt: nicht für diese Origin.")]],
        note: L("Allowed origins: https://shop.example and https://app.shelf.test.", "Erlaubte Origins: https://shop.example und https://app.shelf.test."),
    },
    {
        id: "flaky",
        method: "GET",
        path: "/flaky, /boom, /health",
        summary: L("Test endpoints: /flaky fails a few times before it works, /boom is always a server error, /health is fine.", "Testendpunkte: /flaky scheitert ein paarmal, bevor es klappt, /boom ist immer ein Serverfehler, /health ist in Ordnung."),
        statuses: [
            [200, same("OK")],
            [500, L("/boom: the server's fault", "/boom: der Fehler liegt beim Server")],
            [503, L("/flaky: try again after Retry-After seconds", "/flaky: probiere es nach Retry-After Sekunden noch einmal")],
        ],
    },
];

export function findDoc(id: string): EndpointDoc | undefined {
    return DOCS.find(entry => entry.id === id);
}
