import { L as makeText, m as makeMessage, same } from "@mastery/i18n/text";
import { parseUrl } from "~/sim/http";
import type { Exchange } from "~/sim/session";
import type { Ctx, Localized, Objective, SolverApi } from "./types";

export function objective(id: string, label: Localized, test: Objective["test"], lost?: Objective["lost"]): Objective {
    return lost ? { id, label, test, lost } : { id, label, test };
}

type Matcher = string | RegExp;

const matches = (pattern: Matcher, value: string) => (typeof pattern === "string" ? value === pattern : pattern.test(value));

/** Requests with this method to this path (a string is exact, a RegExp is tested). */
export function sent(ctx: Ctx, method: string, path: Matcher): Exchange[] {
    return ctx.exchanges.filter(entry => entry.method === method && matches(path, entry.path));
}

/** Requests with this method to this path that came back with this status (or any 2xx when omitted). */
export function got(ctx: Ctx, method: string, path: Matcher, status?: number): Exchange[] {
    return sent(ctx, method, path).filter(entry => (status === undefined ? entry.status >= 200 && entry.status < 300 : entry.status === status));
}

export function header(entry: Exchange, name: string): string | undefined {
    return entry.request.headers[name.toLowerCase()];
}

export function responseHeader(entry: Exchange, name: string): string | undefined {
    return entry.response.headers[name.toLowerCase()];
}

export function asRecord(value: unknown): Record<string, unknown> | undefined {
    return typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : undefined;
}

/** The ids of a `{ data: [...] }` list response. */
export function listIds(entry: Exchange): number[] {
    const data = asRecord(entry.json)?.data;
    return Array.isArray(data) ? data.map(item => Number(asRecord(item)?.id)) : [];
}

export function sameSet(a: readonly number[], b: readonly number[]): boolean {
    return a.length === b.length && [...a].sort((x, y) => x - y).join() === [...b].sort((x, y) => x - y).join();
}

export function sameList(a: readonly number[], b: readonly number[]): boolean {
    return a.length === b.length && a.every((value, index) => value === b[index]);
}

/** The ids of the books that match, from the dataset itself. */
export function truth(ctx: Ctx, keep: (book: Ctx["world"]["books"][number]) => boolean): number[] {
    return ctx.world.books.filter(keep).map(book => book.id);
}

/** The `access_token` a login or token response carries, if it has one. */
export function tokenOf(entry: Exchange): string | undefined {
    const value = asRecord(entry.json)?.access_token;
    return typeof value === "string" ? value : undefined;
}

/** The target of `rel="next"` in a Link header, if there is one. */
export function nextLink(entry: Exchange): string | undefined {
    const link = entry.response.headers["link"];
    return link ? /<([^>]+)>;\s*rel="next"/.exec(link)?.[1] : undefined;
}

/** Logs in over `/auth/login` and returns the headers that carry the token. */
export function loginAs(api: SolverApi, email: string, password: string): { Authorization: string } {
    const reply = api.send("POST", "/auth/login", { json: { email, password } });
    return { Authorization: `Bearer ${tokenOf(reply) ?? "missing"}` };
}

/** The ids a list response carries, over every successful exchange to the same path. */
export function seenIds(ctx: Ctx, path: string): Set<number> {
    const ids = new Set<number>();
    for (const entry of got(ctx, "GET", path)) for (const id of listIds(entry)) ids.add(id);
    return ids;
}

/** The token of an `Authorization: Bearer <token>` header. The scheme name is not case-sensitive. */
export function bearerOf(entry: Exchange): string | undefined {
    return /^Bearer\s+(\S+)$/i.exec((header(entry, "authorization") ?? "").trim())?.[1];
}

/** True when the request carried this conditional header with a real ETag: `*` matches any version. */
export function namesETag(entry: Exchange, name: "If-Match" | "If-None-Match"): boolean {
    const value = header(entry, name)?.trim();
    return Boolean(value) && value !== "*";
}

/** True when /me answered 200 to a token that a refresh_token grant had issued before. */
export function usedRefreshedToken(ctx: Ctx): boolean {
    return got(ctx, "POST", "/oauth/token", 200)
        .filter(entry => entry.request.body.includes("grant_type=refresh_token"))
        .some(refresh => {
            const token = tokenOf(refresh);
            return Boolean(token) && got(ctx, "GET", "/me", 200).some(entry => entry.id > refresh.id && bearerOf(entry) === token);
        });
}

/** The `error.code` of an error response. */
export function errorCode(entry: Exchange): string | undefined {
    const code = asRecord(asRecord(entry.json)?.error)?.code;
    return typeof code === "string" ? code : undefined;
}

/**
 * True when a GET asked for this address while the copy of an earlier answer was still fresh
 * (RFC 9111, 4.2: younger than its `max-age`). A 200 or a 304 gives a new or renewed copy.
 */
export function askedWhileFresh(ctx: Ctx, path: string): boolean {
    let freshUntil = 0;
    for (const entry of sent(ctx, "GET", path)) {
        // With a query it is another address, so another copy.
        if (Object.keys(entry.query).length > 0) continue;
        if (entry.at < freshUntil) return true;
        if (entry.status !== 200 && entry.status !== 304) continue;
        freshUntil = entry.at + Number(/max-age=(\d+)/.exec(responseHeader(entry, "cache-control") ?? "")?.[1] ?? 0);
    }
    return false;
}

/** True when a later GET went to where this redirect points and was answered 200. */
export function followed(ctx: Ctx, move: Exchange | undefined): boolean {
    const target = move ? responseHeader(move, "location") : undefined;
    if (!move || !target) return false;
    const path = parseUrl(target).path;
    return ctx.exchanges.some(entry => entry.id > move.id && entry.method === "GET" && entry.status === 200 && entry.path === path);
}

/**
 * For every answer with this status: how many seconds its `Retry-After` header asked for, how long
 * the learner did wait, and whether a request followed.
 */
function pauses(ctx: Ctx, status: number): { needed: number; waited: number; moved: boolean }[] {
    const found: { needed: number; waited: number; moved: boolean }[] = [];
    ctx.history.forEach((entry, index) => {
        if (entry.kind !== "request" || entry.status !== status) return;
        const needed = Math.max(1, Number(responseHeader(entry, "retry-after")) || 0);
        let waited = 0;
        let moved = false;
        for (let next = index + 1; next < ctx.history.length && !moved; next += 1) {
            const later = ctx.history[next]!;
            if (later.kind === "wait") waited += later.seconds;
            else moved = true;
        }
        found.push({ needed, waited, moved });
    });
    return found;
}

/** True when a request followed an answer with this status before the learner had waited long enough. */
export function rushedAfter(ctx: Ctx, status: number): boolean {
    return pauses(ctx, status).some(pause => pause.moved && pause.waited < pause.needed);
}

/** True when this status came back at least once and every time the learner waited long enough. */
export function patientAfter(ctx: Ctx, status: number): boolean {
    const all = pauses(ctx, status);
    return all.length > 0 && all.every(pause => pause.waited >= pause.needed);
}

/** The ids of the events that list responses to `/events` with this `limit` carried. */
export function eventsSeen(ctx: Ctx, limit: string): Set<string> {
    const seen = new Set<string>();
    for (const entry of got(ctx, "GET", "/events")) {
        if (entry.query.limit !== limit) continue;
        const data = asRecord(entry.json)?.data;
        if (Array.isArray(data)) for (const item of data) seen.add(String(asRecord(item)?.id));
    }
    return seen;
}

/** True when book `id` still has every field it started with, apart from the ones the task changes. */
export function unchanged(ctx: Ctx, id: number, except: readonly string[]): boolean {
    const now = ctx.world.books.find(book => book.id === id) as Record<string, unknown> | undefined;
    const before = ctx.baseline.books.find(book => book.id === id) as Record<string, unknown> | undefined;
    if (!now || !before) return false;
    return Object.keys(before).every(key => except.includes(key) || now[key] === before[key]);
}

/**
 * `L` writes a text. What a learner has to type letter for letter and a translator might be tempted to
 * translate (a book title, a genre) goes in as a value of `m`; what is only code is `same`.
 * `L` and `m` are names of this module's own, not a re-export: bundled with the content, a call is then
 * a short `n(…)` and not `(0, module.L)(…)`, a thousand times over.
 */
export const L = makeText;
export const m = makeMessage;
export { same };
