/**
 * The data the simulated "Shelf" API serves: a small library with authors, books, members and loans.
 *
 * There are two datasets with the same shape. Dataset `A` is what the learner sees. Dataset `B` is
 * hidden: when a task looks solved, the learner's requests are replayed against it, so an answer that
 * only works because of what is in `A` (a hard-coded id, a title typed from the screen) is caught.
 * The ids line up on purpose (14 books, 6 authors, 4 users in both), so a request that is right in
 * general is right on both.
 */

import { hmacSha256 } from "./hash";

export const GENRES = ["scifi", "fantasy", "mystery", "classic", "history"] as const;
export type Genre = (typeof GENRES)[number];

export interface Author {
    id: number;
    name: string;
    born: number;
}

export interface Book {
    id: number;
    title: string;
    author_id: number;
    genre: Genre;
    year: number;
    rating: number;
    isbn: string;
    copies: number;
    available: number;
}

export type Role = "member" | "admin";

export interface User {
    id: number;
    name: string;
    email: string;
    role: Role;
    password: string;
}

export interface Loan {
    id: number;
    user_id: number;
    book_id: number;
    status: "active" | "returned";
    created_at: string;
}

export interface Webhook {
    id: number;
    url: string;
    events: string[];
    secret: string;
    active: boolean;
}

export interface Delivery {
    id: number;
    webhook_id: number;
    event: string;
    status: "delivered" | "failed";
    attempts: number;
    response_status: number;
    /** When this attempt was sent, in seconds since 1970. It is part of what is signed. */
    timestamp: number;
    signature: string;
    payload: string;
    at: string;
}

export interface FeedEvent {
    id: string;
    type: string;
    at: string;
    book_id: number;
}

export interface ExportJob {
    id: number;
    format: string;
    createdAt: number;
    readyAt: number;
}

export interface Token {
    value: string;
    refresh: string;
    userId: number;
    expiresAt: number;
    /** The authorization code this token (or the one it was refreshed from) was issued for. */
    code?: string;
}

/** An OAuth authorization code: short-lived, for one exchange, bound to the PKCE challenge. */
export interface AuthCode {
    value: string;
    userId: number;
    redirectUri: string;
    challenge: string;
    expiresAt: number;
    used: boolean;
}

/** A request that reached the learner's own webhook receiver, and what the receiver decided. */
export interface Incoming {
    id: number;
    receivedAt: number;
    timestamp: number;
    signature: string;
    body: string;
    verdict?: "accepted" | "rejected";
    reason?: string;
}

export interface World {
    authors: Author[];
    books: Book[];
    users: User[];
    loans: Loan[];
    webhooks: Webhook[];
    deliveries: Delivery[];
    events: FeedEvent[];
    exports: ExportJob[];
    tokens: Token[];
    codes: AuthCode[];
    inbox: Incoming[];
    /** Idempotency-Key → what the first request with it answered. */
    idempotency: Record<string, { fingerprint: string; status: number; body: string; headers: Record<string, string> }>;
    /** How many calls /flaky has seen. */
    flakyCalls: number;
    nextIds: { book: number; loan: number; user: number; webhook: number; delivery: number; export: number; token: number; code: number };
}

export type SeedName = "A" | "B";

type BookRow = [title: string, author: number, genre: Genre, year: number, rating: number, copies: number];

function books(rows: readonly BookRow[]): Book[] {
    return rows.map(([title, author_id, genre, year, rating, copies], index) => ({
        id: index + 1,
        title,
        author_id,
        genre,
        year,
        rating,
        isbn: `978-0-${String(1000 + index * 37).padStart(4, "0")}-${String(index + 11).padStart(3, "0")}-${(index * 7) % 10}`,
        copies,
        available: copies,
    }));
}

const USERS: User[] = [
    { id: 1, name: "Ada Byron", email: "ada@example.com", role: "member", password: "pages-1" },
    { id: 2, name: "Grace Lovelace", email: "grace@example.com", role: "member", password: "pages-2" },
    { id: 3, name: "Root Librarian", email: "root@example.com", role: "admin", password: "admin-pass" },
    { id: 4, name: "Linus Turing", email: "linus@example.com", role: "member", password: "pages-4" },
];

const AUTHORS_A: Author[] = [
    { id: 1, name: "Frank Herbert", born: 1920 },
    { id: 2, name: "Ursula Le Guin", born: 1929 },
    { id: 3, name: "Agatha Christie", born: 1890 },
    { id: 4, name: "Jane Austen", born: 1775 },
    { id: 5, name: "Terry Pratchett", born: 1948 },
    { id: 6, name: "Hilary Mantel", born: 1952 },
];

const AUTHORS_B: Author[] = [
    { id: 1, name: "Octavia Butler", born: 1947 },
    { id: 2, name: "Isaac Asimov", born: 1920 },
    { id: 3, name: "Arthur Conan Doyle", born: 1859 },
    { id: 4, name: "Mary Shelley", born: 1797 },
    { id: 5, name: "Neil Gaiman", born: 1960 },
    { id: 6, name: "Simon Sebag Montefiore", born: 1965 },
];

const BOOKS_A = books([
    ["Dune", 1, "scifi", 1965, 4.6, 3],
    ["The Left Hand of Darkness", 2, "scifi", 1969, 4.3, 2],
    ["A Wizard of Earthsea", 2, "fantasy", 1968, 4.2, 2],
    ["Murder on the Orient Express", 3, "mystery", 1934, 4.4, 4],
    ["And Then There Were None", 3, "mystery", 1939, 4.5, 3],
    ["Pride and Prejudice", 4, "classic", 1813, 4.4, 5],
    ["Emma", 4, "classic", 1815, 3.9, 2],
    ["The Colour of Magic", 5, "fantasy", 1983, 4.0, 3],
    ["Guards! Guards!", 5, "fantasy", 1989, 4.5, 2],
    ["Good Omens", 5, "fantasy", 2006, 4.4, 3],
    ["Wolf Hall", 6, "history", 2009, 4.1, 2],
    ["Bring Up the Bodies", 6, "history", 2012, 4.3, 1],
    ["The Dispossessed", 2, "scifi", 1974, 4.2, 2],
    ["Children of Dune", 1, "scifi", 1976, 3.9, 2],
]);

const BOOKS_B = books([
    ["Kindred", 1, "scifi", 1979, 4.4, 2],
    ["Foundation", 2, "scifi", 1951, 4.3, 3],
    ["The Hobbit's Neighbour", 5, "fantasy", 2001, 3.8, 2],
    ["The Hound of the Baskervilles", 3, "mystery", 1902, 4.5, 3],
    ["A Study in Scarlet", 3, "mystery", 1887, 4.1, 2],
    ["The Last Man", 4, "classic", 1826, 3.5, 1],
    ["Frankenstein", 4, "classic", 1818, 4.0, 4],
    ["Neverwhere", 5, "fantasy", 1996, 4.4, 3],
    ["American Gods", 5, "fantasy", 2001, 4.1, 2],
    ["Stardust", 5, "fantasy", 1999, 4.6, 2],
    ["The Romanovs", 6, "history", 2016, 4.6, 2],
    ["Stalin: The Court of the Red Tsar", 6, "history", 2003, 4.0, 1],
    ["I, Robot", 2, "scifi", 1950, 4.5, 3],
    ["Parable of the Sower", 1, "scifi", 1993, 4.7, 2],
]);

const EVENT_TYPES = ["book.created", "loan.created", "loan.returned"] as const;

function feed(count: number): FeedEvent[] {
    const events: FeedEvent[] = [];
    for (let index = 0; index < count; index += 1) {
        events.push({
            id: `evt_${String(index + 1).padStart(3, "0")}`,
            type: EVENT_TYPES[index % EVENT_TYPES.length]!,
            at: new Date(Date.UTC(2026, 10, 1 + index, 9, 0, 0)).toISOString(),
            book_id: (index % 14) + 1,
        });
    }
    return events;
}

/** The simulated clock starts here: Monday 7 December 2026, 09:00 UTC. */
export const CLOCK_START = Date.UTC(2026, 11, 7, 9, 0, 0) / 1000;

/** The signing secret of the learner's receiver: the four requests in its inbox are checked with it. */
export const RECEIVER_SECRET = "whsec_library_demo";

/**
 * What arrived at the receiver shortly before the session: a genuine event (1), a genuine one that was
 * recorded and sent again an hour later (2), one whose body was changed on the way (3), and a copy of
 * the first, still inside the five minutes (4). The same in both datasets.
 */
function inbox(): Incoming[] {
    const event = (id: string, type: string, at: number, loan: number, book: number) =>
        JSON.stringify({ id, type, created_at: new Date(at * 1000).toISOString(), data: { loan_id: loan, book_id: book } });
    const arrive = (id: number, receivedAt: number, timestamp: number, body: string, signed = body): Incoming => ({
        id,
        receivedAt,
        timestamp,
        signature: `sha256=${hmacSha256(RECEIVER_SECRET, `${timestamp}.${signed}`)}`,
        body,
    });
    const first = CLOCK_START - 240;
    const old = CLOCK_START - 180;
    const changed = CLOCK_START - 120;
    const genuine = event("evt_501", "loan.created", first - 2, 41, 5);
    return [
        arrive(1, first, first - 2, genuine),
        arrive(2, old, old - 3600, event("evt_377", "loan.created", old - 3600, 29, 8)),
        arrive(3, changed, changed - 1, event("evt_502", "loan.returned", changed - 1, 41, 12), event("evt_502", "loan.returned", changed - 1, 41, 5)),
        arrive(4, CLOCK_START - 60, first - 2, genuine),
    ];
}

export function createWorld(seed: SeedName): World {
    const bookRows = seed === "A" ? BOOKS_A : BOOKS_B;
    const loans: Loan[] = [
        { id: 1, user_id: 1, book_id: 1, status: "active", created_at: "2026-12-01T10:00:00.000Z" },
        { id: 2, user_id: 2, book_id: 4, status: "active", created_at: "2026-12-02T14:30:00.000Z" },
        { id: 3, user_id: 1, book_id: 6, status: "returned", created_at: "2026-11-20T09:15:00.000Z" },
    ];
    const world: World = {
        authors: (seed === "A" ? AUTHORS_A : AUTHORS_B).map(author => ({ ...author })),
        books: bookRows.map(book => ({ ...book })),
        users: USERS.map(user => ({ ...user })),
        loans,
        webhooks: [],
        deliveries: [],
        events: feed(seed === "A" ? 11 : 11),
        exports: [],
        tokens: [],
        codes: [],
        inbox: inbox(),
        idempotency: {},
        flakyCalls: 0,
        nextIds: { book: bookRows.length + 1, loan: loans.length + 1, user: USERS.length + 1, webhook: 1, delivery: 1, export: 1, token: 1, code: 1 },
    };
    // The books on loan are not on the shelf.
    for (const loan of loans) {
        if (loan.status !== "active") continue;
        const book = world.books.find(entry => entry.id === loan.book_id);
        if (book) book.available = Math.max(0, book.available - 1);
    }
    return world;
}

export function cloneWorld(world: World): World {
    return structuredClone(world);
}
