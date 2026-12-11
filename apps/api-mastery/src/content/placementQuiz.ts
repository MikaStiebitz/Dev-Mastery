import type { QuizQuestion } from "@mastery/app/quiz";

/**
 * The one-minute placement quiz (`@mastery/app/quiz`): spot checks across the three courses. The
 * right option comes first here; the quiz shuffles. Answers follow RFC 9110 (HTTP semantics), the
 * Fetch standard (CORS) and the GraphQL spec, as the levels teach them.
 */

const L = (en: string, de: string) => ({ en, de });
const same = (text: string) => ({ en: text, de: text });

export const API_PLACEMENT_QUIZ: readonly QuizQuestion[] = [
    {
        id: "not-found",
        tier: "beginner",
        topic: L("Status codes", "Statuscodes"),
        prompt: L(
            'Which status code means "this resource does not exist"?',
            "Welcher Statuscode bedeutet „diese Ressource gibt es nicht“?",
        ),
        options: [same("404"), same("200"), same("500"), same("301")],
        answer: 0,
    },
    {
        id: "post",
        tier: "beginner",
        topic: L("HTTP methods", "HTTP-Methoden"),
        prompt: L(
            "Which method creates a new resource, e.g. a new book?",
            "Welche Methode legt eine neue Ressource an, z. B. ein neues Buch?",
        ),
        options: [same("POST"), same("GET"), same("DELETE"), same("HEAD")],
        answer: 0,
    },
    {
        id: "query",
        tier: "beginner",
        topic: L("Query parameters", "Query-Parameter"),
        prompt: L("What is limit=5 in this URL?", "Was ist limit=5 in dieser URL?"),
        code: "/books?author=le-guin&limit=5",
        options: [
            L("A query parameter", "Ein Query-Parameter"),
            L("A path segment", "Ein Pfadabschnitt"),
            L("A header", "Ein Header"),
            L("The request body", "Der Request-Body"),
        ],
        answer: 0,
    },
    {
        id: "created",
        tier: "beginner",
        topic: L("Creating", "Anlegen"),
        prompt: L(
            "A POST created the book. Which status code fits best?",
            "Ein POST hat das Buch angelegt. Welcher Statuscode passt am besten?",
        ),
        options: [same("201 Created"), same("204 No Content"), same("304 Not Modified"), same("400 Bad Request")],
        answer: 0,
    },
    {
        id: "accept",
        tier: "beginner",
        topic: L("Formats", "Formate"),
        prompt: L(
            "Which header asks the server to answer in JSON?",
            "Welcher Header bittet den Server, in JSON zu antworten?",
        ),
        options: [
            same("Accept: application/json"),
            same("Content-Type: application/json"),
            same("Host: application/json"),
            same("Allow: application/json"),
        ],
        answer: 0,
    },
    {
        id: "forbidden",
        tier: "advanced",
        topic: L("401 or 403", "401 oder 403"),
        prompt: L(
            "You are logged in, but your account may not delete books. Which status fits?",
            "Du bist eingeloggt, dein Konto darf aber keine Bücher löschen. Welcher Status passt?",
        ),
        options: [same("403 Forbidden"), same("401 Unauthorized"), same("404 Not Found"), same("409 Conflict")],
        answer: 0,
    },
    {
        id: "bearer",
        tier: "advanced",
        topic: L("Tokens", "Tokens"),
        prompt: L("Where does a bearer token usually go?", "Wohin gehört ein Bearer-Token normalerweise?"),
        options: [
            same("Authorization: Bearer <token>"),
            L("Into the URL path", "In den URL-Pfad"),
            same("Accept: Bearer <token>"),
            L("Into the response body", "In den Response-Body"),
        ],
        answer: 0,
    },
    {
        id: "put",
        tier: "advanced",
        topic: L("PUT or PATCH", "PUT oder PATCH"),
        prompt: L(
            "What does this do to a book that also has an author and a year?",
            "Was macht das mit einem Buch, das auch Autor und Jahr hat?",
        ),
        code: 'PUT /books/7\n{"title": "New title"}',
        options: [
            L("Replaces the whole book with what was sent", "Ersetzt das ganze Buch durch das Gesendete"),
            L("Changes only the title, the rest stays", "Ändert nur den Titel, der Rest bleibt"),
            L("Creates a second book", "Legt ein zweites Buch an"),
            L("Same as GET /books/7", "Dasselbe wie GET /books/7"),
        ],
        answer: 0,
    },
    {
        id: "rate-limit",
        tier: "advanced",
        topic: L("Rate limits", "Rate-Limits"),
        prompt: L(
            "The API answers 429 Too Many Requests. What should your client do?",
            "Die API antwortet 429 Too Many Requests. Was sollte dein Client tun?",
        ),
        options: [
            L("Wait (see Retry-After), then try again", "Warten (siehe Retry-After), dann erneut versuchen"),
            L("Retry at once in a tight loop", "Sofort in einer Schleife wiederholen"),
            L("Log in again", "Sich neu einloggen"),
            L("Switch from GET to POST", "Von GET auf POST wechseln"),
        ],
        answer: 0,
    },
    {
        id: "not-modified",
        tier: "advanced",
        topic: L("Caching with ETags", "Caching mit ETags"),
        prompt: L(
            "You send If-None-Match with the ETag you have, and the data has not changed. The answer?",
            "Du schickst If-None-Match mit deinem ETag, die Daten haben sich nicht geändert. Die Antwort?",
        ),
        options: [
            same("304 Not Modified"),
            L("200 with all the data again", "200 mit allen Daten noch einmal"),
            same("412 Precondition Failed"),
            same("204 No Content"),
        ],
        answer: 0,
    },
    {
        id: "cors",
        tier: "pro",
        topic: L("CORS", "CORS"),
        prompt: L("Who enforces CORS?", "Wer setzt CORS durch?"),
        options: [
            L("The browser, based on the server's headers", "Der Browser, anhand der Header des Servers"),
            L("The API server on its own", "Der API-Server allein"),
            L("The DNS server", "Der DNS-Server"),
            L("curl", "curl"),
        ],
        answer: 0,
    },
    {
        id: "preflight",
        tier: "pro",
        topic: L("Preflight", "Preflight"),
        prompt: L(
            "Before a cross-origin DELETE, which request does the browser send first?",
            "Welchen Request schickt der Browser vor einem Cross-Origin-DELETE zuerst?",
        ),
        options: [same("OPTIONS"), same("HEAD"), same("GET"), same("TRACE")],
        answer: 0,
    },
    {
        id: "accepted",
        tier: "pro",
        topic: L("Long-running jobs", "Lange Jobs"),
        prompt: L(
            "A big export answers 202 Accepted. What does that mean?",
            "Ein großer Export antwortet 202 Accepted. Was heißt das?",
        ),
        options: [
            L("Accepted, but not done yet: check back later", "Angenommen, aber noch nicht fertig: später nachsehen"),
            L("Done, the file is in the body", "Fertig, die Datei steckt im Body"),
            L("Rejected", "Abgelehnt"),
            L("Moved to another address", "An eine andere Adresse umgezogen"),
        ],
        answer: 0,
    },
    {
        id: "webhook-signature",
        tier: "pro",
        topic: L("Webhooks", "Webhooks"),
        prompt: L("Why do you check a webhook's signature?", "Warum prüfst du die Signatur eines Webhooks?"),
        options: [
            L(
                "To know it really comes from the sender and was not changed",
                "Damit klar ist, dass er wirklich vom Absender kommt und unverändert ist",
            ),
            L("To make it arrive faster", "Damit er schneller ankommt"),
            L("To decode the JSON", "Um das JSON zu dekodieren"),
            L("Browsers require it", "Browser verlangen das"),
        ],
        answer: 0,
    },
    {
        id: "graphql-endpoint",
        tier: "pro",
        topic: L("GraphQL", "GraphQL"),
        prompt: L(
            "How many endpoints does a typical GraphQL API have?",
            "Wie viele Endpunkte hat eine typische GraphQL-API?",
        ),
        options: [
            L("One, e.g. /graphql", "Einen, z. B. /graphql"),
            L("One per type", "Einen pro Typ"),
            L("One per field", "Einen pro Feld"),
            L("One per HTTP method", "Einen pro HTTP-Methode"),
        ],
        answer: 0,
    },
];
