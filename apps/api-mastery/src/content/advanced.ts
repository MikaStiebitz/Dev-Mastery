import { asRecord, askedWhileFresh, bearerOf, errorCode, eventsSeen, got, header, L, loginAs, m, namesETag, nextLink, objective, patientAfter, responseHeader, rushedAfter, seenIds, tokenOf, unchanged, usedRefreshedToken } from "./dsl";
import type { CourseDef, Ctx } from "./types";
import { parseForm, parseUrl, queryValue } from "~/sim/http";
import { DEMO_API_KEY, OAUTH_CLIENT_ID, OAUTH_REDIRECT_URI } from "~/sim/server";
import type { Exchange } from "~/sim/session";

/**
 * Advanced: the parts of an API that are about trust and manners. Logging in and tokens, API keys,
 * paging through long lists, caching, not overwriting someone else's change, retrying safely, and
 * living with a rate limit.
 */

const FORM = { "Content-Type": "application/x-www-form-urlencoded" };

const AUTHORIZE = `/oauth/authorize?response_type=code&client_id=${OAUTH_CLIENT_ID}&redirect_uri=${OAUTH_REDIRECT_URI}&state=af0ifjsldkj`;

/** The successful swaps of an authorization code for a token. The server checks the verifier. */
const codeExchanges = (c: Ctx): Exchange[] => got(c, "POST", "/oauth/token", 200).filter(entry => parseForm(entry.request.body).grant_type === "authorization_code");

/** True when this answer redirected back to the app with a code and the `state` that was sent. */
function redirectsWithCode(entry: Exchange): boolean {
    const location = responseHeader(entry, "location");
    if (!location) return false;
    const back = parseUrl(location);
    return Boolean(queryValue(back, "code")) && Boolean(queryValue(back, "state"));
}

/** Seconds between the first time this address was read and a later request. */
const since = (c: Ctx, path: string, entry: Exchange) => entry.at - (got(c, "GET", path, 200)[0]?.at ?? Infinity);

/** What the Cache-Control task reads, then keeps or throws away. */
const revalidatedBook = (c: Ctx) => got(c, "GET", "/books/1", 304).some(entry => namesETag(entry, "If-None-Match") && since(c, "/books/1", entry) >= 120);
const refetchedStats = (c: Ctx) => got(c, "GET", "/stats", 200).some(entry => since(c, "/stats", entry) >= 120);
const askedTooSoon = (c: Ctx) => askedWhileFresh(c, "/books/1") || askedWhileFresh(c, "/authors/1");

export const advanced: CourseDef = {
    id: "advanced",
    tier: "advanced",
    title: L("Auth, paging & reliability", "Auth, Seiten & Zuverlässigkeit"),
    description: L(
        "Log in, handle tokens and API keys, page through long lists, cache, avoid lost updates and survive rate limits.",
        "Einloggen, mit Tokens und API-Keys umgehen, durch lange Listen blättern, cachen, verlorene Änderungen vermeiden und Rate-Limits überstehen.",
    ),
    levels: [
        {
            kind: "challenge",
            id: "login-token",
            title: L("Log in, use the token", "Einloggen, Token benutzen"),
            story: L(
                "/me tells you who you are, but only if the server knows you.",
                "/me sagt dir, wer du bist, aber nur, wenn der Server dich kennt.",
            ),
            lesson: [
                L(
                    "**Authentication** answers \"who are you?\". A common way: you send your email and password **once** to a login endpoint, and get back an **access token**, a long random string that stands for you for a while.",
                    "**Authentifizierung** beantwortet \"wer bist du?\". Ein üblicher Weg: Du schickst E-Mail und Passwort **einmal** an einen Login-Endpunkt und bekommst ein **Access-Token** zurück, eine lange Zufallszeichenfolge, die eine Weile für dich steht.",
                ),
                L(
                    "From then on every request carries the token in the `Authorization` header, in the form `Authorization: Bearer <token>`. \"Bearer\" means: whoever bears this token is let in, so keep it secret.",
                    "Danach trägt jeder Request das Token im Header `Authorization`, in der Form `Authorization: Bearer <token>`. \"Bearer\" heißt: Wer dieses Token trägt, wird eingelassen, halte es also geheim.",
                ),
                L("Without it you get **401 Unauthorized**, which really means \"unauthenticated\".", "Ohne Token bekommst du **401 Unauthorized**, was eigentlich \"nicht authentifiziert\" bedeutet."),
            ],
            goal: L(
                "Log in as ada@example.com (password pages-1), then call /me with her token.",
                "Logge dich als ada@example.com ein (Passwort pages-1) und ruf dann /me mit ihrem Token auf.",
            ),
            hints: [
                L("`POST /auth/login` with a JSON body of email and password.", "`POST /auth/login` mit einem JSON-Body aus E-Mail und Passwort."),
                L("Copy `access_token` from the response into the header `Authorization: Bearer …`.", "Kopiere `access_token` aus der Response in den Header `Authorization: Bearer …`."),
                L("The word `Bearer`, a space, and then the token. Nothing else.", "Das Wort `Bearer`, ein Leerzeichen, dann das Token. Sonst nichts."),
            ],
            docs: ["login", "me"],
            starter: {
                method: "POST",
                url: "/auth/login",
                headers: [["Content-Type", "application/json"]],
                body: '{\n  "email": "ada@example.com",\n  "password": "pages-1"\n}',
            },
            expected: [401],
            objectives: [
                objective("login", L("A login answered 200", "Ein Login antwortete mit 200"), c => got(c, "POST", "/auth/login", 200).length > 0),
                objective(
                    "me",
                    L("/me answered 200 for Ada, with her token", "/me antwortete mit 200 für Ada, mit ihrem Token"),
                    // The server answers 200 with Ada's account only for a valid token of hers, whichever login it came from.
                    c => got(c, "GET", "/me", 200).some(entry => Boolean(bearerOf(entry)) && asRecord(entry.json)?.email === "ada@example.com"),
                ),
            ],
            solve: api => {
                const auth = loginAs(api, "ada@example.com", "pages-1");
                api.send("GET", "/me", { headers: auth });
            },
        },
        {
            kind: "challenge",
            id: "roles-403",
            title: L("401 or 403?", "401 oder 403?"),
            story: L(
                "The user list is for admins. Find out what a normal member gets to see.",
                "Die Nutzerliste ist für Admins. Finde heraus, was ein normales Mitglied zu sehen bekommt.",
            ),
            lesson: [
                L(
                    "Two codes look alike but say different things. **401**: I do not know who you are (no token, or a bad one). **403 Forbidden**: I know exactly who you are, and you are not allowed.",
                    "Zwei Codes sehen ähnlich aus, sagen aber Verschiedenes. **401**: Ich weiß nicht, wer du bist (kein Token oder ein schlechtes). **403 Forbidden**: Ich weiß genau, wer du bist, und du darfst das nicht.",
                ),
                L(
                    "Logging in again will not fix a 403. You need an account with the right **role**.",
                    "Noch einmal einloggen behebt keine 403. Du brauchst ein Konto mit der richtigen **Rolle**.",
                ),
            ],
            goal: L(
                "As the member grace@example.com (pages-2), try GET /users and see the 403. Then list the users as the admin root@example.com (admin-pass).",
                "Probiere als Mitglied grace@example.com (pages-2) GET /users und sieh die 403. Liste die Nutzer dann als Admin root@example.com (admin-pass) auf.",
            ),
            hints: [
                L("Log in twice, once per account, and use each token in turn.", "Logge dich zweimal ein, einmal pro Konto, und nutze jedes Token der Reihe nach."),
                L("The 403 here is part of the exercise; it costs nothing.", "Die 403 gehört hier zur Aufgabe, sie kostet nichts."),
            ],
            docs: ["login", "users"],
            starter: { method: "GET", url: "/users" },
            expected: [401, 403],
            objectives: [
                objective("denied", L("A member was refused with 403", "Ein Mitglied wurde mit 403 abgewiesen"), c => got(c, "GET", "/users", 403).length > 0),
                objective("admin", L("An admin listed the users (200)", "Ein Admin listete die Nutzer auf (200)"), c => got(c, "GET", "/users", 200).length > 0),
            ],
            solve: api => {
                api.send("GET", "/users", { headers: loginAs(api, "grace@example.com", "pages-2") });
                api.send("GET", "/users", { headers: loginAs(api, "root@example.com", "admin-pass") });
            },
        },
        {
            kind: "challenge",
            id: "api-key",
            title: L("An API key, in the right place", "Ein API-Key, am richtigen Ort"),
            story: L(
                "A reporting script reads /stats. It was written by someone in a hurry.",
                "Ein Report-Skript liest /stats. Es wurde von jemandem in Eile geschrieben.",
            ),
            lesson: [
                L(
                    "Services often use an **API key** instead of a user login: one fixed string that stands for the program. It travels in a header, here `X-API-Key`.",
                    "Dienste benutzen oft einen **API-Key** statt eines Nutzer-Logins: eine feste Zeichenfolge, die für das Programm steht. Sie reist in einem Header, hier `X-API-Key`.",
                ),
                L(
                    "Never in the URL. URLs are written to server logs, browser history and shared links, so a key in the URL leaks. This server even refuses it with a 400.",
                    "Nie in der URL. URLs landen in Server-Logs, im Browserverlauf und in geteilten Links, ein Key in der URL ist also ein Leck. Dieser Server lehnt das sogar mit einer 400 ab.",
                ),
            ],
            goal: L("Fetch /stats with the key key_demo_123, sent the right way.", "Hol /stats mit dem Key key_demo_123, richtig gesendet."),
            hints: [
                L("Remove `?api_key=…` from the URL.", "Entferne `?api_key=…` aus der URL."),
                L("Headers tab: name `X-API-Key`, value `key_demo_123`.", "Reiter Header: Name `X-API-Key`, Wert `key_demo_123`."),
            ],
            docs: ["stats"],
            starter: { method: "GET", url: "/stats?api_key=key_demo_123" },
            expected: [400, 401, 403],
            objectives: [
                objective(
                    "stats",
                    L("/stats answered 200 with the key in the X-API-Key header", "/stats antwortete mit 200, der Key stand im Header X-API-Key"),
                    c => got(c, "GET", "/stats", 200).some(entry => header(entry, "x-api-key") === DEMO_API_KEY && !("api_key" in entry.query)),
                ),
            ],
            solve: api => void api.send("GET", "/stats", { headers: { "X-API-Key": DEMO_API_KEY } }),
        },
        {
            kind: "challenge",
            id: "writes-need-token",
            title: L("Writing needs a login", "Schreiben braucht einen Login"),
            story: L(
                "The library locked its doors: nobody anonymous may add books any more.",
                "Die Bibliothek hat abgeschlossen: Anonyme dürfen keine Bücher mehr anlegen.",
            ),
            lesson: [
                L(
                    "Reading is often public; **writing** almost never is. When the same request that worked before now returns **401**, the API did not break: it changed its rules, and the answer tells you what it wants.",
                    "Lesen ist oft öffentlich, **Schreiben** fast nie. Gibt derselbe Request, der vorher ging, jetzt **401** zurück, ist die API nicht kaputt: Sie hat ihre Regeln geändert, und die Antwort sagt dir, was sie will.",
                ),
                L(
                    "Read the `message` and the `WWW-Authenticate` response header: they name the scheme (`Bearer`).",
                    "Lies die `message` und den Response-Header `WWW-Authenticate`: Sie nennen das Verfahren (`Bearer`).",
                ),
            ],
            goal: L(m`Add the book "${"Hyperion"}" (${"scifi"}, 1989, author 2) as the logged-in ada@example.com (pages-1).`, m`Lege das Buch "${"Hyperion"}" (${"scifi"}, 1989, Autor 2) als eingeloggte ada@example.com (pages-1) an.`),
            hints: [
                L("Send the request once and read the 401.", "Schick den Request einmal ab und lies die 401."),
                L("Log in, then add `Authorization: Bearer <token>` to the POST.", "Logge dich ein und füge dem POST `Authorization: Bearer <token>` hinzu."),
            ],
            docs: ["login", "create-book"],
            server: { writes: "auth" },
            starter: {
                method: "POST",
                url: "/books",
                headers: [["Content-Type", "application/json"]],
                body: '{ "title": "Hyperion", "author_id": 2, "genre": "scifi", "year": 1989 }',
            },
            expected: [401],
            objectives: [
                objective(
                    "created",
                    L("The POST with a token answered 201", "Der POST mit Token antwortete mit 201"),
                    c => got(c, "POST", "/books", 201).some(entry => Boolean(bearerOf(entry))),
                ),
                objective("exists", L(m`"${"Hyperion"}" is in the catalogue`, m`"${"Hyperion"}" steht im Katalog`), c => c.world.books.some(book => book.title === "Hyperion" && book.genre === "scifi" && book.year === 1989 && book.author_id === 2)),
            ],
            solve: api => {
                const auth = loginAs(api, "ada@example.com", "pages-1");
                api.send("POST", "/books", { headers: auth, json: { title: "Hyperion", author_id: 2, genre: "scifi", year: 1989 } });
            },
        },
        {
            kind: "challenge",
            id: "refresh-token",
            title: L("A token that runs out", "Ein Token, das abläuft"),
            story: L(
                "Tokens are short-lived on purpose. Yours will expire while you work.",
                "Tokens sind absichtlich kurzlebig. Deins läuft ab, während du arbeitest.",
            ),
            lesson: [
                L(
                    "A stolen token is only dangerous for as long as it works, so access tokens **expire** (`expires_in` says after how many seconds). An expired token gives `401` again.",
                    "Ein gestohlenes Token ist nur gefährlich, solange es funktioniert, darum **laufen** Access-Tokens **ab** (`expires_in` sagt, nach wie vielen Sekunden). Ein abgelaufenes Token gibt wieder `401`.",
                ),
                L(
                    "To avoid asking for the password again, the OAuth-style endpoint also hands out a **refresh token**. You swap it for a new access token: `grant_type=refresh_token`. Note the body: this endpoint takes a **form** (`application/x-www-form-urlencoded`), not JSON. A refresh token works only once.",
                    "Um nicht erneut nach dem Passwort zu fragen, gibt der OAuth-artige Endpunkt auch ein **Refresh-Token** aus. Du tauschst es gegen ein neues Access-Token: `grant_type=refresh_token`. Achte auf den Body: Dieser Endpunkt nimmt ein **Formular** (`application/x-www-form-urlencoded`), kein JSON. Ein Refresh-Token gilt nur einmal.",
                ),
                L(
                    "A form body is written like a query string, `name=value&name=value`, and `@` becomes `%40`. Here you get the first token with `grant_type=password`. That is only a shortcut for practice: today's OAuth security rules (RFC 9700) forbid it in real apps, which send the user to the provider's login page instead.",
                    "Ein Formular-Body wird wie ein Query-String geschrieben, `name=wert&name=wert`, und aus `@` wird `%40`. Das erste Token holst du hier mit `grant_type=password`. Das ist nur eine Abkürzung zum Üben: Die heutigen OAuth-Sicherheitsregeln (RFC 9700) verbieten sie in echten Apps, dort wird der Nutzer auf die Login-Seite des Anbieters geschickt.",
                ),
            ],
            goal: L(
                "Get a token with grant_type=password (ada@example.com / pages-1), wait until it expires and see /me answer 401. Then refresh it and call /me again.",
                "Hol ein Token mit grant_type=password (ada@example.com / pages-1), warte, bis es abläuft, und sieh /me mit 401 antworten. Erneuere es dann und ruf /me noch einmal auf.",
            ),
            hints: [
                L("Body: `grant_type=password&username=ada%40example.com&password=pages-1`", "Body: `grant_type=password&username=ada%40example.com&password=pages-1`"),
                L("The token lives 120 seconds. Wait at least that long with the clock, for example 1 min twice.", "Das Token lebt 120 Sekunden. Warte mit der Uhr mindestens so lange, zum Beispiel zweimal 1 min."),
                L("Body of the refresh: `grant_type=refresh_token&refresh_token=<the refresh_token>`", "Body der Erneuerung: `grant_type=refresh_token&refresh_token=<das refresh_token>`"),
            ],
            docs: ["oauth-token", "me"],
            server: { tokenTtlSec: 120 },
            clock: true,
            starter: {
                method: "POST",
                url: "/oauth/token",
                headers: [["Content-Type", "application/x-www-form-urlencoded"]],
                body: "grant_type=password&username=ada%40example.com&password=pages-1",
            },
            expected: [401, 400],
            objectives: [
                objective("expired", L("/me answered 401 after the token ran out", "/me antwortete mit 401, nachdem das Token abgelaufen war"), c => got(c, "GET", "/me", 401).some(entry => errorCode(entry) === "token_expired")),
                objective(
                    "refreshed",
                    L("A refresh token was swapped for a new token (200)", "Ein Refresh-Token wurde gegen ein neues Token getauscht (200)"),
                    c => got(c, "POST", "/oauth/token", 200).some(entry => entry.request.body.includes("grant_type=refresh_token")),
                ),
                objective(
                    "works-again",
                    L("/me answered 200 with the new token", "/me antwortete mit 200 mit dem neuen Token"),
                    usedRefreshedToken,
                ),
            ],
            solve: api => {
                const first = api.send("POST", "/oauth/token", { headers: FORM, body: "grant_type=password&username=ada%40example.com&password=pages-1" });
                const token = asRecord(first.json)!;
                api.wait(130);
                api.send("GET", "/me", { headers: { Authorization: `Bearer ${String(token.access_token)}` } });
                const second = api.send("POST", "/oauth/token", { headers: FORM, body: `grant_type=refresh_token&refresh_token=${String(token.refresh_token)}` });
                api.send("GET", "/me", { headers: { Authorization: `Bearer ${String(asRecord(second.json)!.access_token)}` } });
            },
        },
        {
            kind: "challenge",
            id: "oauth-pkce",
            title: L("Log in without the password: PKCE", "Einloggen ohne Passwort: PKCE"),
            story: L(
                "A phone app wants to read Ada's account. It must never see her password.",
                "Eine Handy-App will Adas Konto lesen. Ihr Passwort darf sie nie sehen.",
            ),
            lesson: [
                L(
                    "Real apps use the **authorization code flow**. The app sends your browser to the provider's authorize page, you log in there and agree, and the provider redirects back to the app with a **code**: short-lived and good for one use. The app then swaps the code for tokens at the token endpoint.",
                    "Echte Apps benutzen den **Authorization-Code-Flow**. Die App schickt deinen Browser auf die Autorisierungsseite des Anbieters, du loggst dich dort ein und stimmst zu, und der Anbieter leitet mit einem **Code** zur App zurück: kurzlebig und nur einmal gültig. Dann tauscht die App den Code am Token-Endpunkt gegen Tokens.",
                ),
                L(
                    "The code travels through the address bar, where others may see it. **PKCE** (say \"pixy\") makes a stolen code useless. First the app invents a random secret, the `code_verifier` (43 to 128 characters). The authorize request carries only its hash: `code_challenge = BASE64URL(SHA-256(code_verifier))`, with `code_challenge_method=S256`. The swap then needs the verifier itself, which only your app has.",
                    "Der Code reist durch die Adressleiste, wo andere ihn sehen können. **PKCE** (gesprochen \"Pixie\") macht einen gestohlenen Code wertlos. Zuerst denkt sich die App ein zufälliges Geheimnis aus, den `code_verifier` (43 bis 128 Zeichen). Der Autorisierungs-Request trägt nur dessen Hash: `code_challenge = BASE64URL(SHA-256(code_verifier))`, mit `code_challenge_method=S256`. Für den Tausch braucht es dann den Verifier selbst, und den hat nur deine App.",
                ),
                L(
                    "The app also sends a random `state` and checks that the same value comes back: so the redirect answers a request that the app itself started. In this practice network Ada is already logged in and agrees, so the authorize request answers with the redirect at once. A real app hashes with its own library; here `POST /tools/sha256` does it for you.",
                    "Außerdem schickt die App ein zufälliges `state` mit und prüft, dass derselbe Wert zurückkommt: So gehört die Weiterleitung zu einem Request, den die App selbst gestartet hat. In diesem Übungsnetz ist Ada schon eingeloggt und stimmt zu, darum antwortet der Autorisierungs-Request sofort mit der Weiterleitung. Eine echte App hasht mit ihrer eigenen Bibliothek, hier erledigt das `POST /tools/sha256`.",
                ),
            ],
            goal: L(
                "Get a token with the authorization code flow and PKCE (client_id shelf-app, redirect_uri https://app.shelf.test/callback), then call /me with it.",
                "Hol dir mit dem Authorization-Code-Flow und PKCE ein Token (client_id shelf-app, redirect_uri https://app.shelf.test/callback) und ruf damit /me auf.",
            ),
            hints: [
                L(
                    "Invent a `code_verifier`, for example `shelf-app-practice-verifier-0123456789-abcdef`. Send it as the body of `POST /tools/sha256` and copy `base64url`.",
                    "Denk dir einen `code_verifier` aus, zum Beispiel `shelf-app-practice-verifier-0123456789-abcdef`. Schick ihn als Body von `POST /tools/sha256` und kopiere `base64url`.",
                ),
                L(
                    "Add `code_challenge=…` and `code_challenge_method=S256` to the authorize request. The answer is a 302: the code is in its `Location` header.",
                    "Ergänze im Autorisierungs-Request `code_challenge=…` und `code_challenge_method=S256`. Die Antwort ist eine 302: Der Code steht in ihrem `Location`-Header.",
                ),
                L(
                    "`POST /oauth/token` with a form body: `grant_type=authorization_code&code=…&redirect_uri=https://app.shelf.test/callback&client_id=shelf-app&code_verifier=…`",
                    "`POST /oauth/token` mit einem Formular-Body: `grant_type=authorization_code&code=…&redirect_uri=https://app.shelf.test/callback&client_id=shelf-app&code_verifier=…`",
                ),
                L("Then `GET /me` with `Authorization: Bearer <access_token>`.", "Dann `GET /me` mit `Authorization: Bearer <access_token>`."),
            ],
            docs: ["oauth-authorize", "tools-sha256", "oauth-token", "me"],
            starter: { method: "GET", url: AUTHORIZE },
            objectives: [
                objective(
                    "code",
                    L("An authorize request with an S256 code_challenge and a state brought back a code", "Ein Autorisierungs-Request mit S256-code_challenge und state brachte einen Code zurück"),
                    c => c.exchanges.some(entry => entry.method === "GET" && entry.path === "/oauth/authorize" && entry.status === 302 && redirectsWithCode(entry)),
                ),
                objective(
                    "exchange",
                    L("The code and its code_verifier were swapped for a token (200)", "Der Code und sein code_verifier wurden gegen ein Token getauscht (200)"),
                    c => codeExchanges(c).length > 0,
                ),
                objective(
                    "me",
                    L("/me answered 200 to that token", "/me antwortete mit 200 auf dieses Token"),
                    c => codeExchanges(c).some(swap => got(c, "GET", "/me", 200).some(entry => entry.id > swap.id && bearerOf(entry) === tokenOf(swap))),
                ),
            ],
            solve: api => {
                const verifier = "shelf-app-practice-verifier-0123456789-abcdef";
                const hashed = api.send("POST", "/tools/sha256", { body: verifier });
                const challenge = String(asRecord(hashed.json)!.base64url);
                const redirect = api.send("GET", `${AUTHORIZE}&code_challenge=${challenge}&code_challenge_method=S256`);
                const code = queryValue(parseUrl(responseHeader(redirect, "location")!), "code")!;
                const swap = api.send("POST", "/oauth/token", {
                    headers: FORM,
                    body: `grant_type=authorization_code&code=${code}&redirect_uri=${OAUTH_REDIRECT_URI}&client_id=${OAUTH_CLIENT_ID}&code_verifier=${verifier}`,
                });
                api.send("GET", "/me", { headers: { Authorization: `Bearer ${tokenOf(swap)}` } });
            },
        },
        {
            kind: "challenge",
            id: "page-through",
            title: L("Read every page", "Jede Seite lesen"),
            story: L(
                "An import job needs every book, but one request returns at most 5.",
                "Ein Import braucht jedes Buch, aber ein Request liefert höchstens 5.",
            ),
            lesson: [
                L(
                    "Long lists come in **pages**. The `meta` block says where you are (`page`, `total_pages`). The `Link` header is the standard way to say where to go next: `rel=\"next\"` holds the URL of the following page, and on the last page there is none.",
                    "Lange Listen kommen in **Seiten**. Der Block `meta` sagt, wo du bist (`page`, `total_pages`). Der `Link`-Header ist der übliche Weg zu sagen, wohin es weitergeht: `rel=\"next\"` enthält die URL der folgenden Seite, auf der letzten gibt es keine.",
                ),
                L(
                    "A client follows `next` until it is gone, so it never has to count pages itself. Asking for a huge `per_page` is a trap: servers cap it, and this one answers 400 above its limit.",
                    "Ein Client folgt `next`, bis es fehlt, und muss Seiten nie selbst zählen. Ein riesiges `per_page` ist eine Falle: Server deckeln es, und dieser antwortet über seinem Limit mit 400.",
                ),
            ],
            goal: L("Read all pages of /books (this server allows at most 5 per page) so that you have seen every book.", "Lies alle Seiten von /books (dieser Server erlaubt höchstens 5 pro Seite), sodass du jedes Buch gesehen hast."),
            hints: [
                L("Look at the `Link` response header after each page.", "Schau nach jeder Seite in den Response-Header `Link`."),
                L("Or count: `meta.total_pages` tells you how many requests you need (`?page=2`, `?page=3`).", "Oder zähle: `meta.total_pages` sagt dir, wie viele Requests du brauchst (`?page=2`, `?page=3`)."),
            ],
            docs: ["list-books"],
            server: { maxPerPage: 5 },
            starter: { method: "GET", url: "/books" },
            expected: [],
            objectives: [
                objective(
                    "all",
                    L("Every book appeared in a response", "Jedes Buch kam in einer Response vor"),
                    c => {
                        const seen = seenIds(c, "/books");
                        return c.world.books.every(book => seen.has(book.id));
                    },
                ),
            ],
            solve: api => {
                let page = api.send("GET", "/books");
                for (let guard = 0; guard < 10; guard += 1) {
                    const next = nextLink(page);
                    if (!next) break;
                    page = api.send("GET", next);
                }
            },
        },
        {
            kind: "challenge",
            id: "cursor-feed",
            title: L("Follow the cursor", "Dem Cursor folgen"),
            story: L(
                "The activity feed grows all the time. Page numbers would shift under your feet.",
                "Der Aktivitäts-Feed wächst ständig. Seitenzahlen würden sich unter deinen Füßen verschieben.",
            ),
            lesson: [
                L(
                    "For a list that keeps growing, `page=2` can be a moving target: if the newest items come first, each new one pushes older ones onto the next page. **Cursor pagination** avoids this. Each response includes a `next_cursor`, a bookmark for the last item you got. You send it back as `after`, and the server continues right behind it.",
                    "Bei einer Liste, die ständig wächst, kann `page=2` ein bewegliches Ziel sein: Stehen die neuesten Einträge vorn, schiebt jeder neue ältere auf die nächste Seite. **Cursor-Paginierung** vermeidet das. Jede Response enthält einen `next_cursor`, ein Lesezeichen für den letzten Eintrag, den du bekommen hast. Du schickst ihn als `after` zurück, und der Server macht direkt dahinter weiter.",
                ),
                L("The last page has `next_cursor: null` and `has_more: false`.", "Die letzte Seite hat `next_cursor: null` und `has_more: false`."),
            ],
            goal: L("Read the whole feed, 4 events per request.", "Lies den ganzen Feed, 4 Ereignisse pro Request."),
            hints: [
                L("Start with `/events?limit=4`.", "Starte mit `/events?limit=4`."),
                L("Then `/events?limit=4&after=<next_cursor>`, until `next_cursor` is null.", "Dann `/events?limit=4&after=<next_cursor>`, bis `next_cursor` null ist."),
            ],
            docs: ["events"],
            starter: { method: "GET", url: "/events?limit=4" },
            objectives: [
                objective(
                    "all",
                    L("Every event of the feed was read", "Jedes Ereignis des Feeds wurde gelesen"),
                    c => {
                        const seen = new Set<string>();
                        for (const entry of got(c, "GET", "/events")) {
                            const data = asRecord(entry.json)?.data;
                            if (Array.isArray(data)) for (const item of data) seen.add(String(asRecord(item)?.id));
                        }
                        return c.world.events.every(event => seen.has(event.id));
                    },
                ),
                objective(
                    "small",
                    L("Every event came from a request with limit=4", "Jedes Ereignis kam aus einem Request mit limit=4"),
                    c => {
                        const seen = eventsSeen(c, "4");
                        return c.world.events.every(event => seen.has(event.id));
                    },
                ),
            ],
            solve: api => {
                let page = api.send("GET", "/events?limit=4");
                for (let guard = 0; guard < 10; guard += 1) {
                    const cursor = asRecord(page.json)?.next_cursor;
                    if (typeof cursor !== "string") break;
                    page = api.send("GET", `/events?limit=4&after=${encodeURIComponent(cursor)}`);
                }
            },
        },
        {
            kind: "challenge",
            id: "etag-304",
            title: L("Do not download twice", "Nicht zweimal herunterladen"),
            story: L(
                "A mobile app polls book 1 every minute. Most of the time nothing has changed.",
                "Eine Mobile-App fragt Buch 1 jede Minute ab. Meistens hat sich nichts geändert.",
            ),
            lesson: [
                L(
                    "Every answer for a book carries an **ETag**, a fingerprint of what it contains. Next time you ask, send it back in `If-None-Match`. If the book is unchanged the server answers **304 Not Modified**, with no body at all: it saves time and data, and you use the copy you already have.",
                    "Jede Antwort zu einem Buch trägt ein **ETag**, einen Fingerabdruck ihres Inhalts. Beim nächsten Mal schickst du es in `If-None-Match` zurück. Ist das Buch unverändert, antwortet der Server **304 Not Modified**, ganz ohne Body: Das spart Zeit und Daten, und du benutzt die Kopie, die du schon hast.",
                ),
                L("This is called a **conditional request**.", "Das nennt man einen **bedingten Request**."),
            ],
            goal: L("Read book 1, then ask again so that the server answers 304.", "Lies Buch 1 und frag dann noch einmal, sodass der Server 304 antwortet."),
            hints: [
                L("Copy the `ETag` value, with its quotes, from the first response.", "Kopiere den Wert von `ETag`, mit den Anführungszeichen, aus der ersten Response."),
                L("Second request: header `If-None-Match` with that value.", "Zweiter Request: Header `If-None-Match` mit diesem Wert."),
            ],
            hidden: false,
            docs: ["get-book"],
            starter: { method: "GET", url: "/books/1" },
            objectives: [
                objective("first", L("Book 1 was read (200)", "Buch 1 wurde gelesen (200)"), c => got(c, "GET", "/books/1", 200).length > 0),
                objective(
                    "cached",
                    L("A repeat request with If-None-Match answered 304", "Ein wiederholter Request mit If-None-Match antwortete mit 304"),
                    c => got(c, "GET", "/books/1", 304).some(entry => namesETag(entry, "If-None-Match")),
                ),
            ],
            solve: api => {
                const first = api.send("GET", "/books/1");
                api.send("GET", "/books/1", { headers: { "If-None-Match": responseHeader(first, "etag")! } });
            },
        },
        {
            kind: "challenge",
            id: "cache-control",
            title: L("Fresh or stale?", "Frisch oder veraltet?"),
            story: L(
                "Your app shows book 1, its author and the library's numbers. The user comes back to that screen two minutes later.",
                "Deine App zeigt Buch 1, seinen Autor und die Zahlen der Bibliothek. Zwei Minuten später kommt der Nutzer auf diesen Bildschirm zurück.",
            ),
            lesson: [
                L(
                    "A server can say how long an answer may be reused. `Cache-Control: max-age=60` means: your copy is **fresh** for 60 seconds. While it is fresh a good client does not ask at all, which beats even a 304.",
                    "Ein Server kann sagen, wie lange eine Antwort wiederverwendet werden darf. `Cache-Control: max-age=60` heißt: Deine Kopie ist 60 Sekunden lang **frisch**. Solange sie frisch ist, fragt ein guter Client gar nicht nach, was sogar eine 304 schlägt.",
                ),
                L(
                    "After that the copy is **stale**. Do not throw it away yet: ask with `If-None-Match`. A **304** says it is still right, and it is fresh again.",
                    "Danach ist die Kopie **veraltet**. Wirf sie noch nicht weg: Frag mit `If-None-Match` nach. Eine **304** sagt, dass sie noch stimmt, und damit ist sie wieder frisch.",
                ),
                L(
                    "`no-store` means: keep no copy at all, so you fetch it in full every time. `no-cache` is different: you may keep a copy, but you must check with the server before each use. `private` allows only the user's own cache, not a shared one on the way.",
                    "`no-store` heißt: gar keine Kopie behalten, du holst es also jedes Mal vollständig. `no-cache` ist etwas anderes: Du darfst eine Kopie behalten, musst aber vor jeder Benutzung beim Server nachfragen. `private` erlaubt nur den Cache des Nutzers selbst, keinen geteilten auf dem Weg.",
                ),
            ],
            goal: L(
                "Read /books/1, /authors/1 and /stats (key key_demo_123). Wait 2 minutes. Then bring all three up to date with only the requests that are needed.",
                "Lies /books/1, /authors/1 und /stats (Key key_demo_123). Warte 2 Minuten. Bring dann alle drei auf den neuesten Stand, nur mit den Requests, die nötig sind.",
            ),
            hints: [
                L("Look at the `Cache-Control` header of each of the three responses.", "Schau dir bei jeder der drei Responses den Header `Cache-Control` an."),
                L("After the first three requests, press 1 min twice.", "Drücke nach den ersten drei Requests zweimal auf 1 min."),
                L(
                    "Book 1 (`max-age=60`) is stale: GET it with `If-None-Match`. Author 1 (`max-age=3600`) is still fresh: send nothing. /stats (`no-store`): fetch it again.",
                    "Buch 1 (`max-age=60`) ist veraltet: GET mit `If-None-Match`. Autor 1 (`max-age=3600`) ist noch frisch: Schick nichts. /stats (`no-store`): noch einmal holen.",
                ),
            ],
            docs: ["get-book", "authors", "stats"],
            clock: true,
            starter: { method: "GET", url: "/books/1" },
            hidden: false,
            objectives: [
                objective(
                    "read",
                    L("Book 1, author 1 and /stats were each read (200)", "Buch 1, Autor 1 und /stats wurden je gelesen (200)"),
                    c => ["/books/1", "/authors/1", "/stats"].every(path => got(c, "GET", path, 200).length > 0),
                ),
                objective("revalidated", L("After 2 minutes, book 1 was checked with If-None-Match (304)", "Nach 2 Minuten wurde Buch 1 mit If-None-Match geprüft (304)"), revalidatedBook),
                objective("refetched", L("After 2 minutes, /stats was fetched in full again", "Nach 2 Minuten wurde /stats noch einmal vollständig geholt"), refetchedStats),
                objective(
                    "frugal",
                    L("Nothing was requested while your copy of it was still fresh", "Nichts wurde angefragt, solange deine Kopie davon noch frisch war"),
                    // Only once there was something to decide: before the first request nothing is fresh.
                    c => revalidatedBook(c) && refetchedStats(c) && got(c, "GET", "/authors/1", 200).length > 0 && !askedTooSoon(c),
                    askedTooSoon,
                ),
            ],
            solve: api => {
                const stats = { headers: { "X-API-Key": DEMO_API_KEY } };
                const book = api.send("GET", "/books/1");
                api.send("GET", "/authors/1");
                api.send("GET", "/stats", stats);
                api.wait(120);
                api.send("GET", "/books/1", { headers: { "If-None-Match": responseHeader(book, "etag")! } });
                api.send("GET", "/stats", stats);
            },
        },
        {
            kind: "challenge",
            id: "if-match",
            title: L("Do not overwrite a colleague", "Keine Kollegin überschreiben"),
            story: L(
                "Two librarians edit the same book. Whoever saves last would silently erase the other's change.",
                "Zwei Bibliothekarinnen bearbeiten dasselbe Buch. Wer zuletzt speichert, würde die Änderung der anderen unbemerkt löschen.",
            ),
            lesson: [
                L(
                    "Saving over someone else's change without noticing is called a **lost update**. The cure is `If-Match`: when you change something, you send the ETag of the version you read. If someone changed it in between, the ETag no longer matches and the server answers **412 Precondition Failed**: read it again, then retry.",
                    "Die Änderung von jemand anderem unbemerkt zu überschreiben heißt **Lost Update**. Das Gegenmittel ist `If-Match`: Wenn du etwas änderst, schickst du das ETag der Version mit, die du gelesen hast. Hat inzwischen jemand anderes das Buch geändert, passt das ETag nicht mehr und der Server antwortet **412 Precondition Failed**: neu lesen, dann noch einmal versuchen.",
                ),
                L(
                    "This server insists: a PATCH without `If-Match` gets **428 Precondition Required**.",
                    "Dieser Server besteht darauf: Ein PATCH ohne `If-Match` bekommt **428 Precondition Required**.",
                ),
            ],
            goal: L(
                "Set the rating of book 2 to `4.8` with a correct If-Match. Then repeat the PATCH with the old ETag to see the 412.",
                "Setz die Bewertung von Buch 2 mit einem korrekten If-Match auf `4.8`. Wiederhole den PATCH dann mit dem alten ETag, um die 412 zu sehen.",
            ),
            hints: [
                L("`GET /books/2` first, to get its ETag.", "Erst `GET /books/2`, um das ETag zu holen."),
                L("Then `PATCH /books/2` with `If-Match: <ETag>` and the body `{ \"rating\": 4.8 }`.", "Dann `PATCH /books/2` mit `If-Match: <ETag>` und dem Body `{ \"rating\": 4.8 }`."),
                L("The ETag changes with every edit, so the first one is stale after the PATCH.", "Das ETag ändert sich mit jeder Änderung, das erste ist nach dem PATCH also veraltet."),
            ],
            hidden: false,
            docs: ["get-book", "patch-book"],
            server: { requireIfMatch: true },
            starter: { method: "PATCH", url: "/books/2", headers: [["Content-Type", "application/json"]], body: '{ "rating": 4.8 }' },
            expected: [428, 412],
            objectives: [
                objective("patched", L("The rating is now 4.8", "Die Bewertung ist jetzt 4,8"), c => c.world.books.find(book => book.id === 2)?.rating === 4.8),
                objective(
                    "safe",
                    L("The change was sent with If-Match (200)", "Die Änderung wurde mit If-Match gesendet (200)"),
                    c => got(c, "PATCH", "/books/2", 200).some(entry => namesETag(entry, "If-Match")),
                ),
                objective(
                    "stale",
                    L("A stale ETag was refused with 412", "Ein veraltetes ETag wurde mit 412 abgelehnt"),
                    // The one that worked before: a made-up ETag gets a 412 too, but shows nothing
                    c => {
                        const used = got(c, "PATCH", "/books/2", 200).map(entry => header(entry, "If-Match")?.trim());
                        return got(c, "PATCH", "/books/2", 412).some(entry => used.includes(header(entry, "If-Match")?.trim()));
                    },
                ),
            ],
            solve: api => {
                const read = api.send("GET", "/books/2");
                const etag = responseHeader(read, "etag")!;
                api.send("PATCH", "/books/2", { headers: { "If-Match": etag }, json: { rating: 4.8 } });
                api.send("PATCH", "/books/2", { headers: { "If-Match": etag }, json: { rating: 4.8 } });
            },
        },
        {
            kind: "challenge",
            id: "put-whole",
            title: L("PUT replaces everything", "PUT ersetzt alles"),
            story: L(
                "The year of book 3 is wrong. You decided to use PUT. Careful: it is not a polite PATCH.",
                "Das Jahr von Buch 3 stimmt nicht. Du hast dich für PUT entschieden. Vorsicht: Es ist kein höfliches PATCH.",
            ),
            lesson: [
                L(
                    "`PUT` means: **this is the new, complete state of the resource**. Whatever you leave out is not \"kept\", it is reset to its default. A PUT with only title, author, genre and year silently sets the rating back to 0 and the copies back to 1. The ISBN is an exception on this server: it stays.",
                    "`PUT` heißt: **Das ist der neue, vollständige Zustand der Ressource**. Was du weglässt, bleibt nicht \"erhalten\", es wird auf den Standard zurückgesetzt. Ein PUT nur mit Titel, Autor, Genre und Jahr setzt die Bewertung still auf 0 und die Exemplare auf 1 zurück. Die ISBN ist auf diesem Server eine Ausnahme: Sie bleibt.",
                ),
                L(
                    "So with PUT you first **read** the whole resource, change what you want, and send everything back.",
                    "Mit PUT **liest** du also erst die ganze Ressource, änderst, was du willst, und schickst alles zurück.",
                ),
            ],
            goal: L("Set the year of book 3 to 1970 with a PUT, and keep every other field as it was.", "Setz das Jahr von Buch 3 mit einem PUT auf 1970 und lass jedes andere Feld, wie es war."),
            hints: [
                L("`GET /books/3` and copy its fields.", "`GET /books/3` und kopiere die Felder."),
                L("PUT needs title, author_id, genre and year. Send rating and copies too, or they are reset. You can leave out isbn: it stays.", "PUT braucht title, author_id, genre und year. Schick auch rating und copies mit, sonst werden sie zurückgesetzt. Die isbn kannst du weglassen: Sie bleibt."),
            ],
            hidden: false,
            docs: ["get-book", "put-book"],
            starter: { method: "GET", url: "/books/3" },
            objectives: [
                objective("put", L("A PUT to /books/3 answered 200", "Ein PUT an /books/3 antwortete mit 200"), c => got(c, "PUT", "/books/3", 200).length > 0),
                objective("year", L("The year is 1970", "Das Jahr ist 1970"), c => c.world.books.find(book => book.id === 3)?.year === 1970),
                objective(
                    "rest",
                    L("Every other field is unchanged", "Alle anderen Felder sind unverändert"),
                    c => unchanged(c, 3, ["year"]),
                ),
            ],
            solve: api => {
                const book = asRecord(api.send("GET", "/books/3").json)!;
                api.send("PUT", "/books/3", {
                    json: { title: book.title, author_id: book.author_id, genre: book.genre, year: 1970, rating: book.rating, copies: book.copies, isbn: book.isbn },
                });
            },
        },
        {
            kind: "challenge",
            id: "idempotency",
            title: L("Borrow once, even if you ask twice", "Einmal ausleihen, auch wenn du zweimal fragst"),
            story: L(
                "The train went into a tunnel right after the app sent \"borrow\". Did it arrive? The app asks again.",
                "Der Zug fuhr in einen Tunnel, kurz nachdem die App \"ausleihen\" geschickt hat. Ist es angekommen? Die App fragt noch einmal.",
            ),
            lesson: [
                L(
                    "`GET`, `PUT` and `DELETE` are **idempotent**: doing them twice has the same effect as once. `POST` is not. Two POSTs can create two loans.",
                    "`GET`, `PUT` und `DELETE` sind **idempotent**: Zweimal ausgeführt wirken sie wie einmal. `POST` ist es nicht. Zwei POSTs können zwei Ausleihen anlegen.",
                ),
                L(
                    "The fix is an **`Idempotency-Key`**: a unique string you invent per intended action. The server remembers it. When the same key comes again, it does not repeat the work, it sends the first answer again (and marks it with `Idempotent-Replayed: true`). Now a retry is safe.",
                    "Die Lösung ist ein **`Idempotency-Key`**: eine eindeutige Zeichenfolge, die du dir pro beabsichtigter Aktion ausdenkst. Der Server merkt sie sich. Kommt derselbe Key noch einmal, macht er die Arbeit nicht erneut, sondern schickt die erste Antwort noch einmal (und markiert sie mit `Idempotent-Replayed: true`). Jetzt ist ein Wiederholen sicher.",
                ),
            ],
            goal: L(
                "Log in as ada@example.com (pages-1) and borrow book 5, sending the request twice with the same Idempotency-Key. Ada must end up with exactly one loan of book 5.",
                "Logge dich als ada@example.com (pages-1) ein und leih Buch 5 aus. Sende den Request dabei zweimal mit demselben Idempotency-Key. Ada muss am Ende genau eine Ausleihe von Buch 5 haben.",
            ),
            hints: [
                L("`POST /loans` with the body `{ \"book_id\": 5 }` and the token.", "`POST /loans` mit dem Body `{ \"book_id\": 5 }` und dem Token."),
                L("Add the header `Idempotency-Key: borrow-5-ada`, and send exactly the same request again.", "Füge den Header `Idempotency-Key: borrow-5-ada` hinzu und schick genau denselben Request noch einmal."),
            ],
            docs: ["login", "loans"],
            starter: { method: "POST", url: "/auth/login", headers: [["Content-Type", "application/json"]], body: '{ "email": "ada@example.com", "password": "pages-1" }' },
            objectives: [
                objective(
                    "twice",
                    L("The same POST /loans was sent twice with one Idempotency-Key", "Derselbe POST /loans wurde zweimal mit demselben Idempotency-Key gesendet"),
                    c => {
                        const posts = c.exchanges.filter(entry => entry.method === "POST" && entry.path === "/loans" && Boolean(header(entry, "idempotency-key")));
                        // Some key was used twice; an earlier try with another key does not spoil the run.
                        return new Set(posts.map(entry => header(entry, "idempotency-key"))).size < posts.length;
                    },
                ),
                objective("replayed", L("The server answered the repeat with the first answer", "Der Server beantwortete die Wiederholung mit der ersten Antwort"), c => c.exchanges.some(entry => entry.status === 201 && responseHeader(entry, "idempotent-replayed") === "true")),
                objective(
                    "once",
                    L("Ada has exactly one active loan for book 5", "Ada hat genau eine aktive Ausleihe von Buch 5"),
                    c => c.world.loans.filter(loan => loan.user_id === 1 && loan.book_id === 5 && loan.status === "active").length === 1,
                ),
            ],
            solve: api => {
                const auth = loginAs(api, "ada@example.com", "pages-1");
                const options = { headers: { ...auth, "Idempotency-Key": "borrow-5-ada" }, json: { book_id: 5 } };
                api.send("POST", "/loans", options);
                api.send("POST", "/loans", options);
            },
        },
        {
            kind: "challenge",
            id: "rate-limit",
            title: L("Slow down: 429", "Langsam: 429"),
            story: L(
                "The library allows 5 requests per 10 seconds. A script wants to read books 1 to 8.",
                "Die Bibliothek erlaubt 5 Requests pro 10 Sekunden. Ein Skript will die Bücher 1 bis 8 lesen.",
            ),
            lesson: [
                L(
                    "To protect itself, an API limits how fast you may call it. Over the limit you get **429 Too Many Requests**, and the `Retry-After` header says **how many seconds to wait**. Often `X-RateLimit-Remaining` shows how many calls are left.",
                    "Zum eigenen Schutz begrenzt eine API, wie schnell du sie aufrufen darfst. Über dem Limit bekommst du **429 Too Many Requests**, und der Header `Retry-After` sagt, **wie viele Sekunden du warten sollst**. Oft zeigt `X-RateLimit-Remaining`, wie viele Aufrufe noch übrig sind.",
                ),
                L(
                    "A good client does not hammer on: it waits as long as asked, then continues exactly where it stopped. Use the clock to wait.",
                    "Ein guter Client hämmert nicht weiter: Er wartet so lange, wie verlangt, und macht dann genau dort weiter, wo er aufgehört hat. Nutze die Uhr zum Warten.",
                ),
            ],
            goal: L("Read books 1 to 8, one request each, and give up on none of them.", "Lies die Bücher 1 bis 8, je ein Request, und gib bei keinem auf."),
            hints: [
                L("Send the requests in order. At the 6th you will see a 429.", "Schick die Requests der Reihe nach. Beim 6. siehst du eine 429."),
                L("Read `Retry-After`, wait that many seconds with the clock, then repeat the failed request.", "Lies `Retry-After`, warte mit der Uhr so viele Sekunden und wiederhole dann den gescheiterten Request."),
            ],
            docs: ["get-book"],
            server: { rateLimit: { limit: 5, windowSec: 10 } },
            clock: true,
            starter: { method: "GET", url: "/books/1" },
            expected: [429],
            objectives: [
                objective("all", L("Books 1 to 8 were each read (200)", "Die Bücher 1 bis 8 wurden je gelesen (200)"), c => [1, 2, 3, 4, 5, 6, 7, 8].every(id => got(c, "GET", `/books/${id}`, 200).length > 0)),
                objective(
                    "polite",
                    L("After every 429 you waited at least as long as Retry-After says", "Nach jeder 429 hast du mindestens so lange gewartet, wie Retry-After sagt"),
                    // Ticks once a 429 was met politely, or when all eight were read without ever running into the limit.
                    c => patientAfter(c, 429) || (!c.exchanges.some(entry => entry.status === 429) && [1, 2, 3, 4, 5, 6, 7, 8].every(id => got(c, "GET", `/books/${id}`, 200).length > 0)),
                    c => rushedAfter(c, 429),
                ),
            ],
            solve: api => {
                for (let id = 1; id <= 8; id += 1) {
                    for (let tries = 0; tries < 3; tries += 1) {
                        const answer = api.send("GET", `/books/${id}`);
                        if (answer.status !== 429) break;
                        api.wait(Number(responseHeader(answer, "retry-after") ?? "10"));
                    }
                }
            },
        },
        {
            kind: "challenge",
            id: "retry-503",
            title: L("Retry what is worth retrying", "Wiederholen, wo es sich lohnt"),
            story: L(
                "/flaky is a service that is busy at the moment. It will answer, just not right away.",
                "/flaky ist ein Dienst, der gerade ausgelastet ist. Er antwortet, nur nicht sofort.",
            ),
            lesson: [
                L(
                    "**5xx** is the server's problem, and often a temporary one. **503 Service Unavailable** with a `Retry-After` header means: try again in a moment. A **4xx** you should **not** blindly retry: the same wrong request fails again.",
                    "**5xx** ist das Problem des Servers, und oft ein vorübergehendes. **503 Service Unavailable** mit einem Header `Retry-After` heißt: Versuch es gleich noch einmal. Ein **4xx** solltest du **nicht** blind wiederholen: Derselbe falsche Request scheitert wieder.",
                ),
                L(
                    "Wait as long as `Retry-After` says (a real client adds growing pauses, called **backoff**), and give up after a few tries.",
                    "Warte so lange, wie `Retry-After` sagt (ein echter Client fügt wachsende Pausen hinzu, **Backoff** genannt), und gib nach ein paar Versuchen auf.",
                ),
            ],
            goal: L("Get a 200 from /flaky, waiting between the tries as the server asks.", "Hol eine 200 von /flaky und warte zwischen den Versuchen, wie der Server es verlangt."),
            hints: [
                L("Send it. If you get 503, look at `Retry-After`.", "Schick ihn ab. Bekommst du 503, schau auf `Retry-After`."),
                L("Wait 2 seconds on the clock, then send the same request again.", "Warte 2 Sekunden auf der Uhr und schick denselben Request noch einmal."),
            ],
            docs: ["flaky"],
            server: { flakyFailures: 2 },
            clock: true,
            starter: { method: "GET", url: "/flaky" },
            expected: [503],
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
                for (let tries = 0; tries < 5; tries += 1) {
                    const answer = api.send("GET", "/flaky");
                    if (answer.status === 200) break;
                    api.wait(Number(responseHeader(answer, "retry-after") ?? "2"));
                }
            },
        },
        {
            kind: "quiz",
            id: "auth-quiz",
            title: L("Quiz: trust and reliability", "Quiz: Vertrauen und Zuverlässigkeit"),
            story: L("Eight questions to check the model in your head.", "Acht Fragen, um das Bild in deinem Kopf zu prüfen."),
            lesson: [
                L(
                    "Authentication is who you are, authorization is what you may do. Caching, conditional requests and idempotency are about doing less work and being safe to repeat.",
                    "Authentifizierung ist, wer du bist, Autorisierung ist, was du darfst. Caching, bedingte Requests und Idempotenz bedeuten, weniger zu tun und sicher wiederholen zu können.",
                ),
            ],
            questions: [
                {
                    id: "401-403",
                    prompt: L("You send a valid token of a normal member to an admin-only endpoint. What do you get?", "Du schickst das gültige Token eines normalen Mitglieds an einen Admin-Endpunkt. Was bekommst du?"),
                    options: [
                        { text: L("401: the token is unknown", "401: das Token ist unbekannt") },
                        { text: L("403: known, but not allowed", "403: bekannt, aber nicht erlaubt"), correct: true },
                        { text: L("404: the endpoint is hidden", "404: der Endpunkt ist versteckt") },
                    ],
                    explain: L("401 is about who you are, 403 is about what you may do.", "401 betrifft, wer du bist, 403, was du darfst."),
                },
                {
                    id: "key-where",
                    prompt: L("Where does an API key belong?", "Wohin gehört ein API-Key?"),
                    options: [
                        { text: L("In the URL, so it is easy to share", "In die URL, damit man ihn leicht teilen kann") },
                        { text: L("In a request header", "In einen Request-Header"), correct: true },
                        { text: L("In the page's public source code", "In den öffentlichen Quelltext der Seite") },
                    ],
                    explain: L("URLs are logged and saved in history. Headers usually are not.", "URLs werden protokolliert und im Verlauf gespeichert. Header normalerweise nicht."),
                },
                {
                    id: "304",
                    prompt: L("A request with `If-None-Match` returns `304`. What do you do?", "Ein Request mit `If-None-Match` liefert `304`. Was tust du?"),
                    options: [
                        { text: L("Use the copy you already have: it is current", "Die Kopie benutzen, die du schon hast: sie ist aktuell"), correct: true },
                        { text: L("Treat it as an error and retry", "Es als Fehler behandeln und wiederholen") },
                        { text: L("Read the body of the response", "Den Body der Response lesen") },
                    ],
                    explain: L("304 has no body on purpose: nothing changed.", "304 hat absichtlich keinen Body: Es hat sich nichts geändert."),
                },
                {
                    id: "412",
                    prompt: L("What does `412 Precondition Failed` on a PATCH with `If-Match` tell you?", "Was sagt dir `412 Precondition Failed` bei einem PATCH mit `If-Match`?"),
                    options: [
                        { text: L("The server is overloaded", "Der Server ist überlastet") },
                        { text: L("Someone changed the resource since you read it", "Jemand hat die Ressource geändert, seit du sie gelesen hast"), correct: true },
                        { text: L("Your JSON is invalid", "Dein JSON ist ungültig") },
                    ],
                    explain: L("Read it again, then redo your change on top of the new version.", "Lies sie neu und mach deine Änderung noch einmal auf der neuen Version."),
                },
                {
                    id: "retry-which",
                    prompt: L("Which failure is safe to retry after a short wait?", "Welcher Fehler lässt sich nach kurzer Wartezeit sicher wiederholen?"),
                    options: [
                        { text: L("422: a field is invalid", "422: ein Feld ist ungültig") },
                        { text: L("404: no such book", "404: kein solches Buch") },
                        { text: L("503 with Retry-After", "503 mit Retry-After"), correct: true },
                    ],
                    explain: L("A 4xx will fail the same way again; a 503 may well pass.", "Ein 4xx scheitert wieder genauso, ein 503 geht vielleicht durch."),
                },
                {
                    id: "idempotent",
                    prompt: L("Why send an `Idempotency-Key` with a POST?", "Warum schickt man mit einem POST einen `Idempotency-Key`?"),
                    options: [
                        { text: L("So a retry does not create the thing twice", "Damit ein Wiederholen die Sache nicht doppelt anlegt"), correct: true },
                        { text: L("So the server can sign the answer", "Damit der Server die Antwort signieren kann") },
                        { text: L("To skip the login", "Um den Login zu überspringen") },
                    ],
                    explain: L("The server answers a repeated key with the first answer, without repeating the work.", "Der Server beantwortet einen wiederholten Key mit der ersten Antwort, ohne die Arbeit zu wiederholen."),
                },
                {
                    id: "pkce",
                    prompt: L("What does PKCE protect against?", "Wovor schützt PKCE?"),
                    options: [
                        { text: L("A password that is too easy to guess", "Vor einem zu leicht zu erratenden Passwort") },
                        { text: L("An access token that has expired", "Vor einem abgelaufenen Access-Token") },
                        { text: L("Someone who got hold of the authorization code and wants tokens for it", "Vor jemandem, der den Authorization-Code abgefangen hat und Tokens dafür will"), correct: true },
                    ],
                    explain: L("Without the code_verifier, which never went through the address bar, the code is worth nothing.", "Ohne den code_verifier, der nie durch die Adressleiste ging, ist der Code nichts wert."),
                },
                {
                    id: "max-age",
                    prompt: L(
                        "A minute ago you received an answer with `Cache-Control: max-age=300`. You need the data again. What does a good client do?",
                        "Vor einer Minute hast du eine Antwort mit `Cache-Control: max-age=300` bekommen. Du brauchst die Daten wieder. Was tut ein guter Client?",
                    ),
                    options: [
                        { text: L("Use the stored copy without asking the server", "Die gespeicherte Kopie benutzen, ohne den Server zu fragen"), correct: true },
                        { text: L("Ask the server with `If-None-Match`", "Den Server mit `If-None-Match` fragen") },
                        { text: L("Download the whole answer again", "Die ganze Antwort neu herunterladen") },
                    ],
                    explain: L("For 300 seconds the copy is fresh. Revalidating is for copies that have become stale.", "300 Sekunden lang ist die Kopie frisch. Nachprüfen ist für Kopien, die veraltet sind."),
                },
            ],
        },
    ],
};
