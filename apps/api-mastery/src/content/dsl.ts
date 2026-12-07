import type { Exchange } from "~/sim/session";
import type { Ctx, Localized, Objective, SolverApi } from "./types";

/** `L("English", "Deutsch")` */
export const L = (en: string, de: string): Localized => ({ en, de });

export function objective(id: string, label: Localized, test: Objective["test"]): Objective {
    return { id, label, test };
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
