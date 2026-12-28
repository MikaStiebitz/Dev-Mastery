/**
 * The simulated "Shelf" API: a library's REST API that answers in the learner's browser. There is no
 * network. A request goes in as data, a response comes out as data, and the server keeps its state
 * (books, loans, tokens, webhooks, a clock) in memory, so a task can be checked by looking at what
 * was sent, what came back and what the data looks like afterwards.
 *
 * It is deterministic on purpose: ids, tokens, ETags and the clock depend only on what was sent and
 * on `advance()`, never on real time or randomness. That is what lets the content tests solve every
 * task and lets a solved task be replayed against the hidden dataset.
 */

import { executeGraphQL, SCHEMA_SDL } from "./graphql";
import { hmacSha256, sha256, sha256Base64Url, shortHash } from "./hash";
import {
    API_HOST,
    API_ORIGIN,
    buildQuery,
    isJsonContentType,
    mediaType,
    normalizeHeaders,
    parseForm,
    parseUrl,
    queryValue,
    statusText,
    tryParseJson,
    byteLength,
    type Headers,
    type HttpRequest,
    type HttpResponse,
    type ParsedUrl,
} from "./http";
import {
    CLOCK_START,
    GENRES,
    createWorld,
    type Book,
    type Delivery,
    type Genre,
    type Incoming,
    type Loan,
    type SeedName,
    type User,
    type Webhook,
    type World,
} from "./world";

export interface ServerConfig {
    /**
     * Whether writes (creating, changing and deleting books, webhooks and exports) need a token. The
     * first lessons leave them open so a POST is only a POST; later ones turn the lock on.
     */
    writes?: "open" | "auth";
    /** At most `limit` requests per `windowSec` seconds; more are answered 429. */
    rateLimit?: { limit: number; windowSec: number };
    /** How long a token lives. */
    tokenTtlSec?: number;
    /** How many times `/flaky` fails before it works. */
    flakyFailures?: number;
    /** PUT and PATCH must carry If-Match (428 without). */
    requireIfMatch?: boolean;
    /** The largest per_page the book list accepts (default 20). */
    maxPerPage?: number;
}

export interface Server {
    handle(req: HttpRequest): HttpResponse;
    /** Seconds on the simulated clock since the start. */
    elapsed(): number;
    /** Let `seconds` pass. */
    advance(seconds: number): void;
    readonly world: World;
    readonly config: Readonly<ServerConfig>;
}

export const DEMO_API_KEY = "key_demo_123";
export const ALLOWED_ORIGINS = ["https://shop.example", "https://app.shelf.test"] as const;
export const WEBHOOK_EVENTS = ["book.created", "loan.created", "loan.returned"] as const;
export const WEBHOOK_HOST = "hooks.example.com";
/** The one app registered with the authorization server: a public client, so it has no secret. */
export const OAUTH_CLIENT_ID = "shelf-app";
export const OAUTH_REDIRECT_URI = "https://app.shelf.test/callback";
export const REJECT_REASONS = ["bad_signature", "too_old", "duplicate"] as const;
const CORS_METHODS = "GET, POST, PATCH, OPTIONS";
const CORS_HEADERS = "Content-Type, Authorization, Idempotency-Key";

interface FieldIssue {
    field: string;
    issue: string;
}

/**
 * Picks the type to answer with from an Accept header, or null when none of the offered types is
 * acceptable. Follows RFC 9110, 12.5.1: for each offered type the most specific matching range
 * ("text/csv" before "text/*" before "*\/*") gives its weight `q`; a weight of 0 means "not this one".
 * The highest weight wins and the server's own order breaks a tie. No header means anything goes.
 */
export function negotiate(accept: string | undefined, offered: readonly string[]): string | null {
    if (!accept || !accept.trim()) return offered[0] ?? null;
    const ranges = accept
        .split(",")
        .map(part => {
            const [range = "", ...params] = part.split(";").map(piece => piece.trim().toLowerCase());
            const weight = params.find(param => /^q\s*=/.test(param));
            const q = weight ? Number(weight.split("=")[1]) : 1;
            return { range, q: Number.isFinite(q) ? Math.min(1, Math.max(0, q)) : 1 };
        })
        .filter(entry => entry.range !== "");
    let best: { type: string; q: number } | null = null;
    for (const type of offered) {
        const [main] = type.split("/");
        const match =
            ranges.find(entry => entry.range === type) ?? ranges.find(entry => entry.range === `${main}/*`) ?? ranges.find(entry => entry.range === "*/*");
        if (!match || match.q <= 0) continue;
        if (!best || match.q > best.q) best = { type, q: match.q };
    }
    return best?.type ?? null;
}

export function createServer(seed: SeedName, config: ServerConfig = {}): Server {
    const world = createWorld(seed);
    let clock = CLOCK_START;
    let requestCounter = 0;
    const recent: Record<string, number[]> = {};

    const isoNow = () => new Date(clock * 1000).toISOString();
    const httpDate = () => new Date(clock * 1000).toUTCString();

    // ── Building responses ──────────────────────────────────────────────────

    interface Reply {
        status: number;
        headers: Headers;
        body: string;
    }

    const reply = (status: number, body: string, headers: Headers = {}): Reply => ({ status, headers, body });
    const json = (status: number, value: unknown, headers: Headers = {}): Reply =>
        reply(status, JSON.stringify(value), { "content-type": "application/json; charset=utf-8", ...headers });
    const fail = (status: number, code: string, message: string, details?: FieldIssue[], headers: Headers = {}): Reply =>
        json(status, { error: { code, message, ...(details ? { details } : {}) } }, headers);
    const noContent = (headers: Headers = {}): Reply => reply(204, "", headers);

    // ── Reading requests ────────────────────────────────────────────────────

    const bearer = (req: HttpRequest): string | null => {
        const header = req.headers["authorization"];
        if (!header) return null;
        const match = /^Bearer\s+(\S+)$/i.exec(header);
        return match ? match[1]! : null;
    };

    type Auth = { user: User; reply?: undefined } | { user?: undefined; reply: Reply };

    const authenticate = (req: HttpRequest, role?: "admin"): Auth => {
        const header = req.headers["authorization"];
        if (!header) {
            return {
                reply: fail(401, "unauthenticated", "This endpoint needs an access token. Log in and send it as 'Authorization: Bearer <token>'.", undefined, {
                    "www-authenticate": 'Bearer realm="shelf"',
                }),
            };
        }
        const value = bearer(req);
        if (!value) {
            return {
                reply: fail(401, "invalid_scheme", "The Authorization header must use the Bearer scheme: 'Authorization: Bearer <token>'.", undefined, {
                    "www-authenticate": 'Bearer realm="shelf"',
                }),
            };
        }
        const token = world.tokens.find(entry => entry.value === value);
        if (!token) {
            return {
                reply: fail(401, "invalid_token", "The access token is not valid.", undefined, {
                    "www-authenticate": 'Bearer realm="shelf", error="invalid_token"',
                }),
            };
        }
        if (token.expiresAt <= clock) {
            return {
                reply: fail(401, "token_expired", "The access token has expired. Get a new one with your refresh token.", undefined, {
                    "www-authenticate": 'Bearer realm="shelf", error="invalid_token", error_description="The access token expired"',
                }),
            };
        }
        const user = world.users.find(entry => entry.id === token.userId)!;
        if (role === "admin" && user.role !== "admin") {
            return { reply: fail(403, "forbidden", "Your token is valid, but this action needs the admin role.") };
        }
        return { user };
    };

    const writeAuth = (req: HttpRequest): Reply | null => {
        if (config.writes !== "auth") return null;
        return authenticate(req).reply ?? null;
    };

    interface JsonBody {
        ok: true;
        value: Record<string, unknown>;
    }

    const readJson = (req: HttpRequest): JsonBody | { ok: false; reply: Reply } => {
        if (!req.body.trim()) {
            return { ok: false, reply: fail(400, "empty_body", "This endpoint needs a JSON body, but the request has none.") };
        }
        if (!isJsonContentType(req.headers["content-type"])) {
            return {
                ok: false,
                reply: fail(
                    415,
                    "unsupported_media_type",
                    `The body must be JSON: send the header 'Content-Type: application/json'${req.headers["content-type"] ? ` (you sent '${req.headers["content-type"]}')` : ""}.`,
                    undefined,
                    { accept: "application/json" },
                ),
            };
        }
        const value = tryParseJson(req.body);
        if (value === undefined) {
            return { ok: false, reply: fail(400, "invalid_json", "The request body is not valid JSON. Check quotes, commas and brackets.") };
        }
        if (typeof value !== "object" || value === null || Array.isArray(value)) {
            return { ok: false, reply: fail(400, "invalid_body", "The request body must be a JSON object.") };
        }
        return { ok: true, value: value as Record<string, unknown> };
    };

    const allow = (...methods: string[]): Reply =>
        fail(405, "method_not_allowed", `This URL does not accept this method. Allowed: ${methods.join(", ")}.`, undefined, {
            allow: methods.join(", "),
        });

    const notFound = (what = "route"): Reply =>
        fail(404, "not_found", what === "route" ? "There is no endpoint at this URL." : `No ${what} with this id.`);

    // ── Books ───────────────────────────────────────────────────────────────

    const bookView = (book: Book) => ({ ...book });
    const authorOf = (book: Book) => world.authors.find(author => author.id === book.author_id);

    const isInt = (value: unknown): value is number => typeof value === "number" && Number.isInteger(value);

    function validateBook(input: Record<string, unknown>, mode: "create" | "replace" | "patch", current?: Book) {
        const issues: FieldIssue[] = [];
        const out: Partial<Book> = {};
        const need = mode !== "patch";
        const has = (key: string) => key in input;

        if (has("title") || need) {
            if (typeof input.title !== "string" || input.title.trim() === "") {
                issues.push({ field: "title", issue: has("title") ? "must be a non-empty string" : "is required" });
            } else out.title = input.title.trim();
        }
        if (has("author_id") || need) {
            if (!has("author_id")) issues.push({ field: "author_id", issue: "is required" });
            else if (!isInt(input.author_id)) issues.push({ field: "author_id", issue: "must be an integer" });
            else if (!world.authors.some(author => author.id === input.author_id)) {
                issues.push({ field: "author_id", issue: `no author with id ${input.author_id}` });
            } else out.author_id = input.author_id;
        }
        if (has("genre") || need) {
            if (!has("genre")) issues.push({ field: "genre", issue: "is required" });
            else if (typeof input.genre !== "string" || !(GENRES as readonly string[]).includes(input.genre)) {
                issues.push({ field: "genre", issue: `must be one of: ${GENRES.join(", ")}` });
            } else out.genre = input.genre as Genre;
        }
        if (has("year") || need) {
            if (!has("year")) issues.push({ field: "year", issue: "is required" });
            else if (!isInt(input.year)) issues.push({ field: "year", issue: "must be an integer" });
            else if (input.year < 1400 || input.year > 2100) issues.push({ field: "year", issue: "must be between 1400 and 2100" });
            else out.year = input.year;
        }
        if (has("rating")) {
            if (typeof input.rating !== "number" || input.rating < 0 || input.rating > 5) {
                issues.push({ field: "rating", issue: "must be a number between 0 and 5" });
            } else out.rating = Math.round(input.rating * 10) / 10;
        }
        if (has("copies")) {
            if (!isInt(input.copies) || input.copies < 1 || input.copies > 99) {
                issues.push({ field: "copies", issue: "must be an integer between 1 and 99" });
            } else out.copies = input.copies;
        }
        if (has("isbn")) {
            if (typeof input.isbn !== "string" || input.isbn.trim() === "") issues.push({ field: "isbn", issue: "must be a non-empty string" });
            else out.isbn = input.isbn.trim();
        }
        if (issues.length > 0) return { issues } as const;

        if (out.isbn && world.books.some(book => book.isbn === out.isbn && book.id !== current?.id)) {
            return { conflict: out.isbn } as const;
        }
        return { value: out } as const;
    }

    function createBook(value: Partial<Book>): Book {
        const id = world.nextIds.book++;
        const copies = value.copies ?? 1;
        const book: Book = {
            id,
            title: value.title!,
            author_id: value.author_id!,
            genre: value.genre!,
            year: value.year!,
            rating: value.rating ?? 0,
            isbn: value.isbn ?? `978-0-${String(9000 + id).padStart(4, "0")}-000-0`,
            copies,
            available: copies,
        };
        world.books.push(book);
        emit("book.created", { book_id: book.id, title: book.title });
        return book;
    }

    const etagOf = (book: Book) => `"${shortHash(JSON.stringify(book))}"`;

    function listBooks(req: HttpRequest, url: ParsedUrl): Reply {
        // Content negotiation (RFC 9110, 12.5.1): the most specific range that matches a type sets its
        // weight, the type with the highest weight wins, and JSON wins a tie.
        const chosen = negotiate(req.headers["accept"], ["application/json", "text/csv"]);
        if (!chosen) {
            return fail(406, "not_acceptable", "This endpoint can answer in application/json or text/csv.", undefined, {
                "x-supported-types": "application/json, text/csv",
            });
        }
        const format: "json" | "csv" = chosen === "text/csv" ? "csv" : "json";

        const known = new Set(["page", "per_page", "genre", "author_id", "year", "min_year", "max_year", "q", "available", "min_rating", "sort"]);
        const params = new Map<string, string>();
        const ignored: string[] = [];
        for (const [key, value] of url.query) {
            if (known.has(key)) params.set(key, value);
            else if (!ignored.includes(key)) ignored.push(key);
        }
        const issues: FieldIssue[] = [];
        const intParam = (name: string, min: number, max: number): number | undefined => {
            const raw = params.get(name);
            if (raw === undefined) return undefined;
            if (!/^-?\d+$/.test(raw)) {
                issues.push({ field: name, issue: "must be an integer" });
                return undefined;
            }
            const value = Number(raw);
            if (value < min || value > max) {
                issues.push({ field: name, issue: `must be between ${min} and ${max}` });
                return undefined;
            }
            return value;
        };
        const page = intParam("page", 1, 10_000) ?? 1;
        const perPage = intParam("per_page", 1, config.maxPerPage ?? 20) ?? Math.min(5, config.maxPerPage ?? 5);
        const authorId = intParam("author_id", 1, 1_000_000);
        const year = intParam("year", 1, 3000);
        const minYear = intParam("min_year", 1, 3000);
        const maxYear = intParam("max_year", 1, 3000);
        const genre = params.get("genre");
        if (genre !== undefined && !(GENRES as readonly string[]).includes(genre)) {
            issues.push({ field: "genre", issue: `must be one of: ${GENRES.join(", ")}` });
        }
        const minRatingRaw = params.get("min_rating");
        let minRating: number | undefined;
        if (minRatingRaw !== undefined) {
            minRating = Number(minRatingRaw);
            if (!Number.isFinite(minRating)) {
                issues.push({ field: "min_rating", issue: "must be a number" });
                minRating = undefined;
            }
        }
        const sortFields = ["title", "year", "rating", "id"];
        const sorts: { key: keyof Book; dir: 1 | -1 }[] = [];
        for (const part of (params.get("sort") ?? "").split(",").filter(Boolean)) {
            const desc = part.startsWith("-");
            const key = desc ? part.slice(1) : part;
            if (!sortFields.includes(key)) {
                issues.push({ field: "sort", issue: `can only sort by: ${sortFields.join(", ")}` });
                break;
            }
            sorts.push({ key: key as keyof Book, dir: desc ? -1 : 1 });
        }
        const available = params.get("available");
        if (available !== undefined && available !== "true" && available !== "false") {
            issues.push({ field: "available", issue: "must be true or false" });
        }
        if (issues.length > 0) return fail(400, "invalid_parameter", "One or more query parameters are not valid.", issues);

        let rows = world.books.filter(book => {
            if (genre && book.genre !== genre) return false;
            if (authorId !== undefined && book.author_id !== authorId) return false;
            if (year !== undefined && book.year !== year) return false;
            if (minYear !== undefined && book.year < minYear) return false;
            if (maxYear !== undefined && book.year > maxYear) return false;
            if (minRating !== undefined && book.rating < minRating) return false;
            if (available === "true" && book.available < 1) return false;
            if (available === "false" && book.available > 0) return false;
            const q = params.get("q");
            if (q && !book.title.toLowerCase().includes(q.toLowerCase())) return false;
            return true;
        });
        if (sorts.length > 0) {
            rows = [...rows].sort((a, b) => {
                for (const { key, dir } of sorts) {
                    const left = a[key];
                    const right = b[key];
                    if (left === right) continue;
                    const order = typeof left === "string" ? left.localeCompare(String(right), "en") : Number(left) - Number(right);
                    if (order !== 0) return order * dir;
                }
                return a.id - b.id;
            });
        }

        const extra: Headers = ignored.length > 0 ? { "x-ignored-params": ignored.join(", ") } : {};
        if (format === "csv") {
            const lines = ["id,title,author,genre,year,rating"];
            for (const book of rows) {
                const title = book.title.includes(",") ? `"${book.title.replace(/"/g, '""')}"` : book.title;
                lines.push(`${book.id},${title},${authorOf(book)?.name ?? ""},${book.genre},${book.year},${book.rating}`);
            }
            return reply(200, `${lines.join("\n")}\n`, { "content-type": "text/csv; charset=utf-8", "x-total-count": String(rows.length), vary: "Accept", ...extra });
        }

        const total = rows.length;
        const totalPages = Math.max(1, Math.ceil(total / perPage));
        const slice = rows.slice((page - 1) * perPage, page * perPage);
        const link = (target: number, rel: string) => {
            const pairs = url.query.filter(([key]) => key !== "page");
            const query = [...pairs, ["page", String(target)] as const].map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`).join("&");
            return `<${url.path}?${query}>; rel="${rel}"`;
        };
        const links: string[] = [];
        if (page > 1) links.push(link(page - 1, "prev"));
        if (page < totalPages) links.push(link(page + 1, "next"));
        links.push(link(totalPages, "last"));
        return json(
            200,
            { data: slice.map(bookView), meta: { page, per_page: perPage, total, total_pages: totalPages } },
            { link: links.join(", "), "x-total-count": String(total), vary: "Accept", ...extra },
        );
    }

    function bookRoutes(req: HttpRequest, url: ParsedUrl, rest: string[]): Reply {
        const method = req.method;
        if (rest.length === 0) {
            if (method === "GET") return listBooks(req, url);
            if (method !== "POST") return allow("GET", "HEAD", "POST", "OPTIONS");
            const locked = writeAuth(req);
            if (locked) return locked;
            const body = readJson(req);
            if (!body.ok) return body.reply;
            const checked = validateBook(body.value, "create");
            if ("issues" in checked) return fail(422, "validation_failed", "The book could not be created.", checked.issues);
            if ("conflict" in checked) return fail(409, "isbn_taken", `A book with ISBN ${checked.conflict} already exists.`);
            const book = createBook(checked.value);
            return json(201, bookView(book), { location: `/books/${book.id}`, etag: etagOf(book) });
        }

        const idText = rest[0]!;
        if (rest.length > 1) return notFound();
        const id = /^\d+$/.test(idText) ? Number(idText) : NaN;
        const book = Number.isNaN(id) ? undefined : world.books.find(entry => entry.id === id);

        if (method === "GET") {
            if (Number.isNaN(id)) return fail(400, "invalid_id", "Book ids are whole numbers, like /books/3.");
            if (!book) return notFound("book");
            const etag = etagOf(book);
            const none = req.headers["if-none-match"];
            const cache = { etag, "cache-control": "max-age=60" };
            if (none && (none === "*" || none.split(",").map(part => part.trim().replace(/^W\//, "")).includes(etag))) {
                return reply(304, "", cache);
            }
            const expand = url.query.find(([key]) => key === "expand")?.[1];
            const view: Record<string, unknown> = bookView(book);
            if (expand === "author") view.author = authorOf(book);
            return json(200, view, cache);
        }
        if (method !== "PUT" && method !== "PATCH" && method !== "DELETE") return allow("GET", "HEAD", "PUT", "PATCH", "DELETE", "OPTIONS");

        const locked = writeAuth(req);
        if (locked) return locked;
        if (Number.isNaN(id)) return fail(400, "invalid_id", "Book ids are whole numbers, like /books/3.");
        if (!book) return notFound("book");

        if (method === "DELETE") {
            world.books.splice(world.books.indexOf(book), 1);
            return noContent();
        }

        const ifMatch = req.headers["if-match"];
        if (ifMatch === undefined && config.requireIfMatch) {
            return fail(428, "precondition_required", "Send an If-Match header with the ETag you last read, so you do not overwrite someone else's change.");
        }
        if (ifMatch !== undefined && ifMatch !== "*" && !ifMatch.split(",").map(part => part.trim()).includes(etagOf(book))) {
            return fail(412, "precondition_failed", "The book changed since you read it (your If-Match ETag is out of date). Read it again and retry.", undefined, {
                etag: etagOf(book),
            });
        }
        const body = readJson(req);
        if (!body.ok) return body.reply;
        const checked = validateBook(body.value, method === "PUT" ? "replace" : "patch", book);
        if ("issues" in checked) return fail(422, "validation_failed", "The book could not be updated.", checked.issues);
        if ("conflict" in checked) return fail(409, "isbn_taken", `A book with ISBN ${checked.conflict} already exists.`);
        const next = checked.value;
        if (method === "PUT") {
            // PUT replaces the whole resource: what the body leaves out goes back to its default.
            const onLoan = book.copies - book.available;
            book.title = next.title!;
            book.author_id = next.author_id!;
            book.genre = next.genre!;
            book.year = next.year!;
            book.rating = next.rating ?? 0;
            book.copies = next.copies ?? 1;
            book.isbn = next.isbn ?? book.isbn;
            book.available = Math.max(0, book.copies - onLoan);
        } else {
            const onLoan = book.copies - book.available;
            Object.assign(book, next);
            if (next.copies !== undefined) book.available = Math.max(0, book.copies - onLoan);
        }
        return json(200, bookView(book), { etag: etagOf(book) });
    }

    // ── Authors ─────────────────────────────────────────────────────────────

    function authorRoutes(req: HttpRequest, url: ParsedUrl, rest: string[]): Reply {
        if (req.method !== "GET") return allow("GET", "HEAD", "OPTIONS");
        if (rest.length === 0) return json(200, { data: world.authors });
        const id = /^\d+$/.test(rest[0]!) ? Number(rest[0]) : NaN;
        const author = world.authors.find(entry => entry.id === id);
        if (!author) return notFound("author");
        if (rest.length === 1) {
            const expand = url.query.find(([key]) => key === "expand")?.[1];
            const view = expand === "books" ? { ...author, books: world.books.filter(book => book.author_id === id).map(bookView) } : author;
            return json(200, view, { "cache-control": "max-age=3600" });
        }
        if (rest.length === 2 && rest[1] === "books") {
            return json(200, { data: world.books.filter(book => book.author_id === id).map(bookView) });
        }
        return notFound();
    }

    // ── Accounts and tokens ─────────────────────────────────────────────────

    const issueToken = (user: User, code?: string) => {
        const n = world.nextIds.token++;
        const token = {
            value: `tok_u${user.id}_${n}`,
            refresh: `ref_u${user.id}_${n}`,
            userId: user.id,
            expiresAt: clock + (config.tokenTtlSec ?? 3600),
            ...(code ? { code } : {}),
        };
        world.tokens.push(token);
        return token;
    };

    const userView = (user: User) => ({ id: user.id, name: user.name, email: user.email, role: user.role });

    function login(req: HttpRequest): Reply {
        if (req.method !== "POST") return allow("POST", "OPTIONS");
        const body = readJson(req);
        if (!body.ok) return body.reply;
        const { email, password } = body.value;
        if (typeof email !== "string" || typeof password !== "string") {
            return fail(422, "validation_failed", "Send both 'email' and 'password' as strings.", [
                ...(typeof email === "string" ? [] : [{ field: "email", issue: "is required" }]),
                ...(typeof password === "string" ? [] : [{ field: "password", issue: "is required" }]),
            ]);
        }
        const user = world.users.find(entry => entry.email === email.trim().toLowerCase() && entry.password === password);
        if (!user) return fail(401, "invalid_credentials", "Email or password is wrong.");
        const token = issueToken(user);
        return json(200, {
            token_type: "Bearer",
            access_token: token.value,
            expires_in: config.tokenTtlSec ?? 3600,
            user: userView(user),
        });
    }

    function oauthToken(req: HttpRequest): Reply {
        if (req.method !== "POST") return allow("POST", "OPTIONS");
        const oauthError = (status: number, error: string, description: string) =>
            json(status, { error, error_description: description }, { "cache-control": "no-store" });
        if (mediaType(req.headers["content-type"]) !== "application/x-www-form-urlencoded") {
            return oauthError(400, "invalid_request", "The token endpoint expects a form body: Content-Type: application/x-www-form-urlencoded.");
        }
        const form = parseForm(req.body);
        const respond = (user: User, code?: string) => {
            const token = issueToken(user, code);
            return json(
                200,
                {
                    token_type: "Bearer",
                    access_token: token.value,
                    expires_in: config.tokenTtlSec ?? 3600,
                    refresh_token: token.refresh,
                },
                { "cache-control": "no-store" },
            );
        };
        if (form.grant_type === "password") {
            const user = world.users.find(entry => entry.email === form.username && entry.password === form.password);
            if (!user) return oauthError(400, "invalid_grant", "The username or password is wrong.");
            return respond(user);
        }
        if (form.grant_type === "refresh_token") {
            const old = world.tokens.find(entry => entry.refresh === form.refresh_token);
            if (!old) return oauthError(400, "invalid_grant", "The refresh token is not valid.");
            // A refresh token works once: the old pair is retired.
            world.tokens.splice(world.tokens.indexOf(old), 1);
            return respond(world.users.find(entry => entry.id === old.userId)!, old.code);
        }
        if (form.grant_type === "authorization_code") {
            // RFC 6749, 4.1.3, and the PKCE check of RFC 7636, 4.6.
            const missing = ["code", "redirect_uri", "client_id", "code_verifier"].filter(name => !form[name]);
            if (missing.length > 0) return oauthError(400, "invalid_request", `Missing: ${missing.join(", ")}.`);
            if (form.client_id !== OAUTH_CLIENT_ID) return oauthError(400, "invalid_client", "There is no app with this client_id.");
            const grant = world.codes.find(entry => entry.value === form.code);
            if (!grant || grant.expiresAt <= clock) return oauthError(400, "invalid_grant", "The authorization code is not valid or has expired.");
            if (grant.used) {
                // A code presented twice may have been stolen: what it gave out stops working.
                world.tokens = world.tokens.filter(token => token.code !== grant.value);
                return oauthError(400, "invalid_grant", "This authorization code was already used. Start again at /oauth/authorize.");
            }
            if (form.redirect_uri !== grant.redirectUri) return oauthError(400, "invalid_grant", "redirect_uri is not the one the code was issued for.");
            if (!/^[A-Za-z0-9._~-]{43,128}$/.test(form.code_verifier!)) {
                return oauthError(400, "invalid_request", "code_verifier must be 43 to 128 characters of A-Z a-z 0-9 - . _ ~");
            }
            if (sha256Base64Url(form.code_verifier!) !== grant.challenge) {
                return oauthError(400, "invalid_grant", "code_verifier does not match the code_challenge of this code.");
            }
            grant.used = true;
            return respond(world.users.find(entry => entry.id === grant.userId)!, grant.value);
        }
        return oauthError(400, "unsupported_grant_type", "grant_type must be 'authorization_code', 'refresh_token' or 'password'.");
    }

    /**
     * The authorization endpoint (RFC 6749, 4.1.1) with PKCE required (RFC 7636). In a browser this
     * is the provider's login and consent page; here Ada is signed in already and approves at once.
     */
    function authorize(req: HttpRequest, url: ParsedUrl): Reply {
        if (req.method !== "GET") return allow("GET", "HEAD", "OPTIONS");
        // An unknown app or address gets no redirect: the answer must never go to an unchecked URL.
        const refuse = (description: string) => json(400, { error: "invalid_request", error_description: description });
        if (queryValue(url, "client_id") !== OAUTH_CLIENT_ID) return refuse(`Unknown client_id. The registered app is '${OAUTH_CLIENT_ID}'.`);
        if (queryValue(url, "redirect_uri") !== OAUTH_REDIRECT_URI) return refuse(`redirect_uri must be exactly '${OAUTH_REDIRECT_URI}'.`);

        const state = queryValue(url, "state");
        const back = (params: [string, string][]) => {
            const pairs: [string, string][] = state === undefined ? params : [...params, ["state", state]];
            return reply(302, "", { location: `${OAUTH_REDIRECT_URI}?${buildQuery(pairs)}`, "cache-control": "no-store" });
        };
        const error = (code: string, description: string) =>
            back([
                ["error", code],
                ["error_description", description],
            ]);

        const responseType = queryValue(url, "response_type");
        if (!responseType) return error("invalid_request", "response_type=code is required.");
        if (responseType !== "code") return error("unsupported_response_type", "Only response_type=code is supported.");
        const challenge = queryValue(url, "code_challenge");
        if (!challenge) return error("invalid_request", "code_challenge is required (PKCE).");
        if (queryValue(url, "code_challenge_method") !== "S256") return error("invalid_request", "code_challenge_method must be S256.");
        if (!/^[A-Za-z0-9_-]{43}$/.test(challenge)) {
            return error("invalid_request", "code_challenge must be the base64url SHA-256 of the code_verifier.");
        }

        const user = world.users.find(entry => entry.id === 1) ?? world.users[0]!;
        const code = {
            value: `code_${shortHash(`code-${world.nextIds.code++}`)}`,
            userId: user.id,
            redirectUri: OAUTH_REDIRECT_URI,
            challenge,
            expiresAt: clock + 600,
            used: false,
        };
        world.codes.push(code);
        return back([["code", code.value]]);
    }

    // ── Hashing (what a client's or a receiver's own library would do) ──────

    function tools(req: HttpRequest, rest: string[]): Reply {
        const [tool] = rest;
        if (rest.length !== 1 || (tool !== "sha256" && tool !== "hmac")) return notFound();
        if (req.method !== "POST") return allow("POST", "OPTIONS");
        // A line break left at the end when pasting is not part of the text.
        const message = req.body.replace(/[\r\n]+$/, "");
        if (!message) return fail(400, "empty_body", "Put the text to hash into the body.");
        if (tool === "sha256") return json(200, { hex: sha256(message), base64url: sha256Base64Url(message) });
        const secret = req.headers["x-secret"];
        if (!secret) return fail(400, "missing_secret", "Send the secret key in the X-Secret header.");
        return json(200, { signature: `sha256=${hmacSha256(secret, message)}` });
    }

    // ── The learner's own webhook receiver ──────────────────────────────────

    const logged = (entry: Incoming) =>
        [
            `# request ${entry.id}, received at ${entry.receivedAt}`,
            "POST /ok HTTP/1.1",
            `Host: ${WEBHOOK_HOST}`,
            "Content-Type: application/json",
            `X-Shelf-Timestamp: ${entry.timestamp}`,
            `X-Shelf-Signature: ${entry.signature}`,
            "",
            entry.body,
            "",
        ].join("\n");

    function receiver(req: HttpRequest, rest: string[]): Reply {
        const [box, idText, action] = rest;
        if (box !== "inbox" || rest.length > 3) return notFound();
        const asText = (entries: readonly Incoming[]) => reply(200, entries.map(logged).join("\n"), { "content-type": "text/plain; charset=utf-8" });
        if (idText === undefined) return req.method === "GET" ? asText(world.inbox) : allow("GET", "HEAD", "OPTIONS");
        const entry = world.inbox.find(item => String(item.id) === idText);
        if (!entry) return notFound("request");
        if (action === undefined) return req.method === "GET" ? asText([entry]) : allow("GET", "HEAD", "OPTIONS");
        if (action !== "accept" && action !== "reject") return notFound();
        if (req.method !== "POST") return allow("POST", "OPTIONS");
        if (entry.verdict === "accepted") {
            return fail(409, "already_processed", "You accepted this request and processed its event. That cannot be taken back.");
        }
        if (action === "accept") {
            entry.verdict = "accepted";
            delete entry.reason;
            return json(200, { id: entry.id, verdict: entry.verdict });
        }
        const body = readJson(req);
        if (!body.ok) return body.reply;
        const { reason } = body.value;
        if (typeof reason !== "string" || !(REJECT_REASONS as readonly string[]).includes(reason)) {
            const issue = `must be one of: ${REJECT_REASONS.join(", ")}`;
            return fail(422, "validation_failed", "A rejection needs a reason.", [{ field: "reason", issue }]);
        }
        entry.verdict = "rejected";
        entry.reason = reason;
        return json(200, { id: entry.id, verdict: entry.verdict, reason });
    }

    function me(req: HttpRequest): Reply {
        if (req.method !== "GET") return allow("GET", "HEAD", "OPTIONS");
        const auth = authenticate(req);
        if (auth.reply) return auth.reply;
        return json(200, userView(auth.user));
    }

    function userRoutes(req: HttpRequest, rest: string[]): Reply {
        const auth = authenticate(req, "admin");
        if (auth.reply) return auth.reply;
        if (rest.length === 0) {
            if (req.method === "GET") return json(200, { data: world.users.map(userView) });
            if (req.method !== "POST") return allow("GET", "POST", "OPTIONS");
            const body = readJson(req);
            if (!body.ok) return body.reply;
            const { name, email, role } = body.value;
            const issues: FieldIssue[] = [];
            if (typeof name !== "string" || !name.trim()) issues.push({ field: "name", issue: "is required" });
            if (typeof email !== "string" || !/^\S+@\S+\.\S+$/.test(email)) issues.push({ field: "email", issue: "must be an email address" });
            if (role !== undefined && role !== "member" && role !== "admin") issues.push({ field: "role", issue: "must be member or admin" });
            if (issues.length > 0) return fail(422, "validation_failed", "The user could not be created.", issues);
            if (world.users.some(entry => entry.email === (email as string).toLowerCase())) {
                return fail(409, "email_taken", "A user with this email already exists.");
            }
            const user: User = {
                id: world.nextIds.user++,
                name: (name as string).trim(),
                email: (email as string).toLowerCase(),
                role: (role as User["role"] | undefined) ?? "member",
                password: "welcome-1",
            };
            world.users.push(user);
            return json(201, userView(user), { location: `/users/${user.id}` });
        }
        const id = /^\d+$/.test(rest[0]!) ? Number(rest[0]) : NaN;
        const user = world.users.find(entry => entry.id === id);
        if (rest.length > 1) return notFound();
        if (req.method === "GET") return user ? json(200, userView(user)) : notFound("user");
        if (req.method !== "DELETE") return allow("GET", "DELETE", "OPTIONS");
        if (!user) return notFound("user");
        if (user.id === auth.user.id) return fail(409, "cannot_delete_self", "You cannot delete the account you are logged in with.");
        world.users.splice(world.users.indexOf(user), 1);
        world.tokens = world.tokens.filter(token => token.userId !== user.id);
        return noContent();
    }

    // ── Loans ───────────────────────────────────────────────────────────────

    const loanView = (loan: Loan) => ({ ...loan });

    function loanRoutes(req: HttpRequest, rest: string[]): Reply {
        const auth = authenticate(req);
        if (auth.reply) return auth.reply;
        const user = auth.user;
        if (rest.length === 0) {
            if (req.method === "GET") {
                const status = parseUrl(req.url).query.find(([key]) => key === "status")?.[1];
                const rows = world.loans.filter(loan => (user.role === "admin" || loan.user_id === user.id) && (!status || loan.status === status));
                return json(200, { data: rows.map(loanView) });
            }
            if (req.method !== "POST") return allow("GET", "POST", "OPTIONS");
            const key = req.headers["idempotency-key"];
            // The same JSON with other spacing is the same request.
            const parsedBody = tryParseJson(req.body);
            const fingerprint = `${user.id}:${parsedBody === undefined ? req.body : JSON.stringify(parsedBody)}`;
            // What the first request with a key answered is what every repeat gets, a refusal included.
            const remember = (result: Reply): Reply => {
                if (key) world.idempotency[key] = { fingerprint, status: result.status, body: result.body, headers: result.headers };
                return result;
            };
            if (key) {
                const seen = world.idempotency[key];
                if (seen) {
                    if (seen.fingerprint !== fingerprint) {
                        return fail(422, "idempotency_key_reused", "This Idempotency-Key was already used with a different request body.");
                    }
                    return reply(seen.status, seen.body, { ...seen.headers, "idempotent-replayed": "true" });
                }
            }
            const body = readJson(req);
            if (!body.ok) return body.reply;
            const bookId = body.value.book_id;
            if (!isInt(bookId)) return fail(422, "validation_failed", "A loan needs a book_id.", [{ field: "book_id", issue: isInt(bookId) ? "" : "must be an integer" }]);
            const book = world.books.find(entry => entry.id === bookId);
            if (!book) return fail(422, "validation_failed", "A loan needs an existing book.", [{ field: "book_id", issue: `no book with id ${bookId}` }]);
            if (world.loans.some(loan => loan.user_id === user.id && loan.book_id === book.id && loan.status === "active")) {
                return remember(fail(409, "already_borrowed", "You already have this book on loan."));
            }
            if (book.available < 1) return remember(fail(409, "no_copies_available", "All copies of this book are on loan right now."));
            const loan: Loan = { id: world.nextIds.loan++, user_id: user.id, book_id: book.id, status: "active", created_at: isoNow() };
            world.loans.push(loan);
            book.available -= 1;
            emit("loan.created", { loan_id: loan.id, book_id: book.id, user_id: user.id });
            return remember(json(201, loanView(loan), { location: `/loans/${loan.id}` }));
        }
        const id = /^\d+$/.test(rest[0]!) ? Number(rest[0]) : NaN;
        const loan = world.loans.find(entry => entry.id === id);
        if (rest.length > 1) return notFound();
        if (req.method !== "GET" && req.method !== "PATCH") return allow("GET", "PATCH", "OPTIONS");
        if (!loan || (user.role !== "admin" && loan.user_id !== user.id)) return notFound("loan");
        if (req.method === "GET") return json(200, loanView(loan));
        const body = readJson(req);
        if (!body.ok) return body.reply;
        if (body.value.status !== "returned") {
            return fail(422, "validation_failed", "A loan can only be changed to 'returned'.", [{ field: "status", issue: "must be 'returned'" }]);
        }
        if (loan.status === "returned") return fail(409, "already_returned", "This loan was already returned.");
        loan.status = "returned";
        const book = world.books.find(entry => entry.id === loan.book_id);
        if (book) book.available = Math.min(book.copies, book.available + 1);
        emit("loan.returned", { loan_id: loan.id, book_id: loan.book_id, user_id: loan.user_id });
        return json(200, loanView(loan));
    }

    // ── Stats (API key), events (cursor), exports (async) ───────────────────

    function stats(req: HttpRequest, url: ParsedUrl): Reply {
        if (req.method !== "GET") return allow("GET", "HEAD", "OPTIONS");
        if (url.query.some(([key]) => key === "api_key" || key === "apikey")) {
            return fail(400, "key_in_url", "Do not put API keys in the URL: URLs end up in logs and browser history. Send it in the X-API-Key header.");
        }
        const key = req.headers["x-api-key"];
        if (!key) return fail(401, "missing_api_key", "Send your API key in the X-API-Key header.", undefined, { "www-authenticate": "ApiKey" });
        // A key the server does not know is a failed authentication (401), not a lack of rights (403).
        if (key !== DEMO_API_KEY) return fail(401, "invalid_api_key", "This API key is not valid.", undefined, { "www-authenticate": "ApiKey" });
        const counts = {
            books: world.books.length,
            authors: world.authors.length,
            members: world.users.filter(user => user.role === "member").length,
            active_loans: world.loans.filter(loan => loan.status === "active").length,
        };
        return json(200, counts, { "cache-control": "no-store" });
    }

    function emit(type: string, data: Record<string, unknown>) {
        const id = `evt_${String(world.events.length + 1).padStart(3, "0")}`;
        world.events.push({ id, type, at: isoNow(), book_id: Number(data.book_id ?? 0) });
        for (const hook of world.webhooks) {
            if (!hook.active || !(hook.events.includes(type) || hook.events.includes("*"))) continue;
            deliver(hook, type, data);
        }
    }

    function deliver(hook: Webhook, type: string, data: Record<string, unknown>, existing?: Delivery): Delivery {
        // A redelivery is the same event again, so a receiver can recognise it by its id.
        const payload = existing?.payload ?? JSON.stringify({ id: `evt_${world.deliveries.length + 1}`, type, created_at: isoNow(), data });
        // Every attempt is stamped and signed anew, so a receiver can turn away old requests.
        const timestamp = clock;
        const signature = `sha256=${hmacSha256(hook.secret, `${timestamp}.${payload}`)}`;
        const target = parseUrl(hook.url);
        let status = 0;
        if (target.host === WEBHOOK_HOST) status = target.path === "/ok" ? 200 : target.path === "/broken" ? 500 : 404;
        const delivered = status >= 200 && status < 300;
        const record: Delivery = {
            id: existing?.id ?? world.nextIds.delivery++,
            webhook_id: hook.id,
            event: type,
            status: delivered ? "delivered" : "failed",
            attempts: (existing?.attempts ?? 0) + (delivered ? 1 : 3),
            response_status: status,
            timestamp,
            signature,
            payload,
            at: isoNow(),
        };
        if (existing) Object.assign(existing, record);
        else world.deliveries.push(record);
        return record;
    }

    function events(req: HttpRequest, url: ParsedUrl): Reply {
        if (req.method !== "GET") return allow("GET", "HEAD", "OPTIONS");
        const after = url.query.find(([key]) => key === "after")?.[1];
        const limitText = url.query.find(([key]) => key === "limit")?.[1];
        const limit = limitText === undefined ? 3 : /^\d+$/.test(limitText) ? Number(limitText) : NaN;
        if (Number.isNaN(limit) || limit < 1 || limit > 10) {
            return fail(400, "invalid_parameter", "limit must be between 1 and 10.", [{ field: "limit", issue: "must be between 1 and 10" }]);
        }
        let start = 0;
        if (after) {
            const index = world.events.findIndex(event => event.id === after);
            if (index < 0) return fail(400, "invalid_cursor", "This cursor is not valid. Use the next_cursor value from the previous page.");
            start = index + 1;
        }
        const slice = world.events.slice(start, start + limit);
        const hasMore = start + limit < world.events.length;
        return json(200, { data: slice, next_cursor: hasMore ? slice[slice.length - 1]!.id : null, has_more: hasMore });
    }

    function exportRoutes(req: HttpRequest, rest: string[]): Reply {
        if (rest.length === 0) {
            if (req.method !== "POST") return allow("POST", "OPTIONS");
            const locked = writeAuth(req);
            if (locked) return locked;
            const body = readJson(req);
            if (!body.ok) return body.reply;
            const format = body.value.format ?? "csv";
            if (format !== "csv") return fail(422, "validation_failed", "Only csv exports exist.", [{ field: "format", issue: "must be csv" }]);
            const job = { id: world.nextIds.export++, format: "csv", createdAt: clock, readyAt: clock + 6 };
            world.exports.push(job);
            return json(202, { id: job.id, status: "queued", status_url: `/exports/${job.id}` }, { location: `/exports/${job.id}`, "retry-after": "3" });
        }
        const job = world.exports.find(entry => entry.id === Number(rest[0]));
        if (!job) return notFound("export");
        if (req.method !== "GET") return allow("GET", "HEAD", "OPTIONS");
        if (rest.length === 2 && rest[1] === "file") {
            if (clock < job.readyAt) return fail(409, "not_ready", "The export is not ready yet.");
            const lines = ["id,title,genre,year"].concat(world.books.map(book => `${book.id},${book.title.replace(/,/g, "")},${book.genre},${book.year}`));
            return reply(200, `${lines.join("\n")}\n`, { "content-type": "text/csv; charset=utf-8" });
        }
        if (rest.length > 1) return notFound();
        if (clock >= job.readyAt) return reply(303, "", { location: `/exports/${job.id}/file` });
        const progress = Math.round(((clock - job.createdAt) / (job.readyAt - job.createdAt)) * 100);
        return json(200, { id: job.id, status: "processing", progress }, { "retry-after": String(Math.max(1, Math.ceil(job.readyAt - clock))) });
    }

    function webhookRoutes(req: HttpRequest, rest: string[]): Reply {
        const locked = writeAuth(req);
        if (locked) return locked;
        if (rest[0] === "deliveries") {
            if (rest.length === 1) {
                if (req.method !== "GET") return allow("GET", "OPTIONS");
                return json(200, { data: world.deliveries });
            }
            const delivery = world.deliveries.find(entry => entry.id === Number(rest[1]));
            if (!delivery) return notFound("delivery");
            if (rest.length === 3 && rest[2] === "redeliver") {
                if (req.method !== "POST") return allow("POST", "OPTIONS");
                const hook = world.webhooks.find(entry => entry.id === delivery.webhook_id);
                if (!hook) return fail(409, "webhook_deleted", "The webhook this delivery belonged to no longer exists.");
                const parsed = tryParseJson(delivery.payload) as { type: string; data: Record<string, unknown> };
                return json(200, deliver(hook, parsed.type, parsed.data, delivery));
            }
            if (rest.length === 2 && req.method === "GET") return json(200, delivery);
            return notFound();
        }
        if (rest.length === 0) {
            if (req.method === "GET") return json(200, { data: world.webhooks.map(hook => ({ ...hook, secret: undefined })) });
            if (req.method !== "POST") return allow("GET", "POST", "OPTIONS");
            const body = readJson(req);
            if (!body.ok) return body.reply;
            const issues = validateWebhook(body.value, true);
            if (issues.length > 0) return fail(422, "validation_failed", "The webhook could not be created.", issues);
            const id = world.nextIds.webhook++;
            const hook: Webhook = {
                id,
                url: body.value.url as string,
                events: body.value.events as string[],
                secret: `whsec_${shortHash(`hook-${id}`)}`,
                active: true,
            };
            world.webhooks.push(hook);
            return json(201, hook, { location: `/webhooks/${id}` });
        }
        const hook = world.webhooks.find(entry => entry.id === Number(rest[0]));
        if (!hook || rest.length > 1) return notFound(rest.length > 1 ? "route" : "webhook");
        if (req.method === "GET") return json(200, { ...hook, secret: undefined });
        if (req.method === "DELETE") {
            world.webhooks.splice(world.webhooks.indexOf(hook), 1);
            return noContent();
        }
        if (req.method !== "PATCH") return allow("GET", "PATCH", "DELETE", "OPTIONS");
        const body = readJson(req);
        if (!body.ok) return body.reply;
        const issues = validateWebhook(body.value, false);
        if (issues.length > 0) return fail(422, "validation_failed", "The webhook could not be updated.", issues);
        if (typeof body.value.url === "string") hook.url = body.value.url;
        if (Array.isArray(body.value.events)) hook.events = body.value.events as string[];
        if (typeof body.value.active === "boolean") hook.active = body.value.active;
        return json(200, { ...hook, secret: undefined });
    }

    function validateWebhook(input: Record<string, unknown>, required: boolean): FieldIssue[] {
        const issues: FieldIssue[] = [];
        if (input.url !== undefined || required) {
            if (typeof input.url !== "string" || !/^https:\/\/[^\s/]+(\/\S*)?$/.test(input.url)) {
                issues.push({ field: "url", issue: "must be an https:// URL" });
            }
        }
        if (input.events !== undefined || required) {
            const list = input.events;
            if (!Array.isArray(list) || list.length === 0 || !list.every(entry => typeof entry === "string" && (entry === "*" || (WEBHOOK_EVENTS as readonly string[]).includes(entry)))) {
                issues.push({ field: "events", issue: `must be a non-empty list of: ${WEBHOOK_EVENTS.join(", ")}` });
            }
        }
        return issues;
    }

    function graphql(req: HttpRequest, rest: string[]): Reply {
        if (rest[0] === "schema") return req.method === "GET" ? reply(200, SCHEMA_SDL, { "content-type": "text/plain; charset=utf-8" }) : allow("GET", "OPTIONS");
        if (rest.length > 0) return notFound();
        if (req.method !== "POST") return allow("POST", "OPTIONS");
        const body = readJson(req);
        if (!body.ok) return body.reply;
        const mutationLocked = config.writes === "auth" ? authenticate(req) : null;
        const result = executeGraphQL(world, body.value, input => {
            if (mutationLocked?.reply) return "Authentication required: send 'Authorization: Bearer <token>' to run a mutation.";
            if (!input.title.trim()) return "title must not be empty.";
            if (!world.authors.some(author => author.id === input.authorId)) return `No author with id ${input.authorId}.`;
            if (input.year < 1400 || input.year > 2100) return "year must be between 1400 and 2100.";
            return createBook({ title: input.title.trim(), author_id: input.authorId, genre: input.genre, year: input.year });
        });
        // GraphQL answers 200 even when the query is wrong; the errors are in the body.
        return json(200, result);
    }

    // ── Routing ─────────────────────────────────────────────────────────────

    function route(req: HttpRequest, url: ParsedUrl): Reply {
        const segments = url.path.split("/").filter(Boolean);
        const [head, ...rest] = segments;
        switch (head) {
            case undefined:
                return req.method === "GET"
                    ? json(200, { name: "Shelf API", version: "2026-12", docs: `${API_ORIGIN}/docs`, resources: ["books", "authors", "loans", "users", "events", "webhooks", "graphql"] })
                    : allow("GET", "HEAD", "OPTIONS");
            case "health":
                return req.method === "GET" ? json(200, { status: "ok" }) : allow("GET", "HEAD", "OPTIONS");
            case "books":
                return bookRoutes(req, url, rest);
            case "authors":
                return authorRoutes(req, url, rest);
            case "v1":
                // The old address of the API: everything moved to the root.
                return reply(301, "", { location: `/${rest.join("/")}${url.rawQuery ? `?${url.rawQuery}` : ""}`, "cache-control": "max-age=86400" });
            case "catalog":
                return reply(302, "", { location: "/books" });
            case "auth":
                return rest[0] === "login" && rest.length === 1 ? login(req) : notFound();
            case "oauth":
                if (rest.length !== 1) return notFound();
                return rest[0] === "token" ? oauthToken(req) : rest[0] === "authorize" ? authorize(req, url) : notFound();
            case "tools":
                return tools(req, rest);
            case "receiver":
                return receiver(req, rest);
            case "me":
                return me(req);
            case "users":
                return userRoutes(req, rest);
            case "loans":
                return loanRoutes(req, rest);
            case "stats":
                return stats(req, url);
            case "events":
                return events(req, url);
            case "exports":
                return exportRoutes(req, rest);
            case "webhooks":
                return webhookRoutes(req, rest);
            case "graphql":
                return graphql(req, rest);
            case "flaky": {
                if (req.method !== "GET") return allow("GET", "HEAD", "OPTIONS");
                world.flakyCalls += 1;
                if (world.flakyCalls <= (config.flakyFailures ?? 2)) {
                    return fail(503, "unavailable", "The service is busy right now. Try again in a moment.", undefined, { "retry-after": "2" });
                }
                return json(200, { ok: true, attempts: world.flakyCalls });
            }
            case "boom":
                return fail(500, "internal_error", "Something went wrong on our side. It is not your request's fault.");
            default:
                return notFound();
        }
    }

    /** The `Allow` list for an OPTIONS request without CORS headers: the same lists the 405 answers name. */
    function methodsFor(url: ParsedUrl): string {
        const [head, id] = url.path.split("/").filter(Boolean);
        switch (head) {
            case "books":
                return id ? "GET, HEAD, PUT, PATCH, DELETE, OPTIONS" : "GET, HEAD, POST, OPTIONS";
            case "loans":
                return id ? "GET, PATCH, OPTIONS" : "GET, POST, OPTIONS";
            case "users":
                return id ? "GET, DELETE, OPTIONS" : "GET, POST, OPTIONS";
            case "auth":
            case "tools":
                return "POST, OPTIONS";
            case "oauth":
                return id === "authorize" ? "GET, HEAD, OPTIONS" : "POST, OPTIONS";
            case "receiver":
                return url.path.endsWith("/accept") || url.path.endsWith("/reject") ? "POST, OPTIONS" : "GET, HEAD, OPTIONS";
            case "graphql":
                return id === "schema" ? "GET, OPTIONS" : "POST, OPTIONS";
            case "exports":
                return id ? "GET, HEAD, OPTIONS" : "POST, OPTIONS";
            case "webhooks":
                if (id === "deliveries") return url.path.endsWith("/redeliver") ? "POST, OPTIONS" : "GET, OPTIONS";
                return id ? "GET, PATCH, DELETE, OPTIONS" : "GET, POST, OPTIONS";
            default:
                return "GET, HEAD, OPTIONS";
        }
    }

    // ── The front door ──────────────────────────────────────────────────────

    function handle(input: HttpRequest): HttpResponse {
        const req: HttpRequest = { ...input, method: input.method.trim().toUpperCase(), headers: normalizeHeaders(input.headers) };
        const url = parseUrl(req.url);
        requestCounter += 1;
        const base: Headers = {
            date: httpDate(),
            server: "shelf/1.0",
            "x-request-id": `req_${String(requestCounter).padStart(4, "0")}`,
        };

        // Where the authorization server sends the browser back to: the practice app's own page.
        if (url.scheme === "https" && url.host === parseUrl(OAUTH_REDIRECT_URI).host && url.path === parseUrl(OAUTH_REDIRECT_URI).path) {
            const text = "Your app's callback page. Read code (or error) and state from its address.";
            const headers = { ...base, "content-type": "text/plain; charset=utf-8", "content-length": String(byteLength(text)) };
            return { status: 200, statusText: statusText(200), headers, body: text };
        }

        if (url.host && url.host !== API_HOST) {
            return {
                status: 0,
                statusText: "",
                headers: {},
                body: "",
                networkError: `Could not resolve host: ${url.host}`,
            };
        }

        let result: Reply;
        const origin = req.headers["origin"];
        const allowedOrigin = origin && (ALLOWED_ORIGINS as readonly string[]).includes(origin) ? origin : null;

        if (url.scheme === "http") {
            result = reply(301, "", { location: `${API_ORIGIN}${url.path}${url.rawQuery ? `?${url.rawQuery}` : ""}` });
        } else if (req.method === "OPTIONS") {
            const wantsMethod = req.headers["access-control-request-method"];
            if (origin && wantsMethod) {
                result = allowedOrigin
                    ? noContent({
                          "access-control-allow-origin": allowedOrigin,
                          "access-control-allow-methods": CORS_METHODS,
                          "access-control-allow-headers": CORS_HEADERS,
                          "access-control-max-age": "600",
                          vary: "Origin",
                      })
                    : noContent();
            } else {
                result = noContent({ allow: methodsFor(url) });
            }
        } else {
            // The limiter counts requests in a sliding window on the simulated clock.
            let limited: Reply | null = null;
            const limit = config.rateLimit;
            if (limit && url.path !== "/health") {
                const key = bearer(req) ?? "anonymous";
                const times = (recent[key] ??= []).filter(time => time > clock - limit.windowSec);
                if (times.length >= limit.limit) {
                    const retry = Math.max(1, Math.ceil(times[0]! + limit.windowSec - clock));
                    limited = fail(429, "rate_limited", `Too many requests. You may send ${limit.limit} requests every ${limit.windowSec} seconds. Try again in ${retry} seconds.`, undefined, {
                        "retry-after": String(retry),
                    });
                } else times.push(clock);
                recent[key] = times;
                const remaining = Math.max(0, limit.limit - times.length);
                base["x-ratelimit-limit"] = String(limit.limit);
                base["x-ratelimit-remaining"] = String(remaining);
            }
            const head = req.method === "HEAD";
            const effective = head ? { ...req, method: "GET" } : req;
            result = limited ?? route(effective, url);
            if (head && result.body) {
                result = { ...result, headers: { ...result.headers, "content-length": String(byteLength(result.body)) }, body: "" };
            }
        }

        const headers: Headers = { ...base, ...result.headers };
        if (allowedOrigin && req.method !== "OPTIONS") {
            headers["access-control-allow-origin"] = allowedOrigin;
            headers["vary"] = headers["vary"] ? `${headers["vary"]}, Origin` : "Origin";
        }
        if (result.body && !("content-length" in headers)) headers["content-length"] = String(byteLength(result.body));
        return { status: result.status, statusText: statusText(result.status), headers, body: result.body };
    }

    return {
        handle,
        elapsed: () => clock - CLOCK_START,
        advance(seconds: number) {
            clock += Math.max(0, seconds);
        },
        world,
        config,
    };
}
