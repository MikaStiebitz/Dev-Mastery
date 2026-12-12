/**
 * The HTTP vocabulary of the simulated network: requests, responses, and the plain text they are
 * written as. Nothing here touches the real network; "sending" a request means handing it to the
 * simulated server in `server.ts`.
 *
 * Header names are lower-case inside a request or response (HTTP says they are case-insensitive) and
 * are drawn in their usual spelling (`Content-Type`) wherever a person reads them.
 */

export const METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS"] as const;
export type Method = (typeof METHODS)[number];

/** The name of the host the simulated API answers to. */
export const API_HOST = "api.shelf.test";
export const API_ORIGIN = `https://${API_HOST}`;

export type Headers = Record<string, string>;

export interface HttpRequest {
    /** Upper-case method. Anything may be sent; the server answers 405 or 501 for what it does not know. */
    method: string;
    /** What was typed: a path with a query ("/books?genre=scifi") or a full URL. */
    url: string;
    /** Lower-case names. */
    headers: Headers;
    body: string;
}

export interface HttpResponse {
    status: number;
    statusText: string;
    /** Lower-case names, in the order the server wrote them. */
    headers: Headers;
    body: string;
    /** The request never reached a server (unknown host): there is no status line. */
    networkError?: string;
}

export const STATUS_TEXT: Readonly<Record<number, string>> = {
    200: "OK",
    201: "Created",
    202: "Accepted",
    204: "No Content",
    301: "Moved Permanently",
    302: "Found",
    303: "See Other",
    304: "Not Modified",
    307: "Temporary Redirect",
    308: "Permanent Redirect",
    400: "Bad Request",
    401: "Unauthorized",
    403: "Forbidden",
    404: "Not Found",
    405: "Method Not Allowed",
    406: "Not Acceptable",
    409: "Conflict",
    410: "Gone",
    412: "Precondition Failed",
    415: "Unsupported Media Type",
    422: "Unprocessable Content",
    428: "Precondition Required",
    429: "Too Many Requests",
    500: "Internal Server Error",
    501: "Not Implemented",
    502: "Bad Gateway",
    503: "Service Unavailable",
    504: "Gateway Timeout",
};

export function statusText(status: number): string {
    return STATUS_TEXT[status] ?? "";
}

/** The class of a status code: "2xx", "3xx", … or "error" for a request that never got an answer. */
export type StatusClass = "info" | "success" | "redirect" | "client" | "server" | "network";

export function statusClass(status: number, networkError?: string): StatusClass {
    if (networkError) return "network";
    if (status >= 500) return "server";
    if (status >= 400) return "client";
    if (status >= 300) return "redirect";
    if (status >= 200) return "success";
    return "info";
}

/** `content-type` → `Content-Type`; `x-api-key` → `X-API-Key` for the few names that are usually shouted. */
export function canonicalHeader(name: string): string {
    const shouted: Record<string, string> = {
        "x-api-key": "X-API-Key",
        etag: "ETag",
        www: "WWW",
        "x-ratelimit-limit": "X-RateLimit-Limit",
        "x-ratelimit-remaining": "X-RateLimit-Remaining",
    };
    const lower = name.toLowerCase();
    if (shouted[lower]) return shouted[lower]!;
    return lower
        .split("-")
        .map(part => (part === "www" ? "WWW" : part.charAt(0).toUpperCase() + part.slice(1)))
        .join("-");
}

/** Lower-case the names and trim the values; later duplicates win, like a plain object would. */
export function normalizeHeaders(input: Readonly<Record<string, string>>): Headers {
    const headers: Headers = {};
    for (const [name, value] of Object.entries(input)) {
        const key = name.trim().toLowerCase();
        if (key) headers[key] = String(value).trim();
    }
    return headers;
}

export function request(method: string, url: string, headers: Record<string, string> = {}, body = ""): HttpRequest {
    return { method: method.trim().toUpperCase(), url: url.trim(), headers: normalizeHeaders(headers), body };
}

// ── URLs ─────────────────────────────────────────────────────────────────────

export interface ParsedUrl {
    /** "https" / "http", or "" for a bare path. */
    scheme: string;
    /** "" for a bare path. */
    host: string;
    /** Always starts with "/", never ends with one unless it is the root. */
    path: string;
    /** Decoded, in order; a repeated name appears repeatedly. */
    query: readonly (readonly [string, string])[];
    /** The raw text after "?", without a fragment. */
    rawQuery: string;
}

/** Splits what a person typed into the address bar. Never throws. */
export function parseUrl(input: string): ParsedUrl {
    let text = input.trim();
    const hash = text.indexOf("#");
    if (hash >= 0) text = text.slice(0, hash);

    let scheme = "";
    let host = "";
    const absolute = /^([a-z][a-z0-9+.-]*):\/\/([^/?#]*)(.*)$/i.exec(text);
    if (absolute) {
        scheme = absolute[1]!.toLowerCase();
        host = absolute[2]!.toLowerCase();
        text = absolute[3] ?? "";
    }

    const question = text.indexOf("?");
    const rawPath = question >= 0 ? text.slice(0, question) : text;
    const rawQuery = question >= 0 ? text.slice(question + 1) : "";

    let path = rawPath.startsWith("/") ? rawPath : `/${rawPath}`;
    if (path.length > 1) path = path.replace(/\/+$/, "") || "/";
    path = path.replace(/\/{2,}/g, "/");

    const query: [string, string][] = [];
    if (rawQuery) {
        for (const pair of rawQuery.split("&")) {
            if (!pair) continue;
            const eq = pair.indexOf("=");
            const key = decode(eq >= 0 ? pair.slice(0, eq) : pair);
            const value = decode(eq >= 0 ? pair.slice(eq + 1) : "");
            query.push([key, value]);
        }
    }
    return { scheme, host, path, query, rawQuery };
}

function decode(part: string): string {
    const spaced = part.replace(/\+/g, " ");
    try {
        return decodeURIComponent(spaced);
    } catch {
        return spaced;
    }
}

/** Builds "a=1&b=x%20y" from pairs; empty names are dropped. */
export function buildQuery(pairs: readonly (readonly [string, string])[]): string {
    return pairs
        .filter(([key]) => key !== "")
        .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`)
        .join("&");
}

/** The first value of a query parameter, or undefined. */
export function queryValue(url: ParsedUrl, name: string): string | undefined {
    return url.query.find(([key]) => key === name)?.[1];
}

/** Replace the query of a URL typed by a person, keeping everything before the "?". */
export function withQuery(url: string, pairs: readonly (readonly [string, string])[]): string {
    const hash = url.indexOf("#");
    const base = hash >= 0 ? url.slice(0, hash) : url;
    const question = base.indexOf("?");
    const head = question >= 0 ? base.slice(0, question) : base;
    const query = buildQuery(pairs);
    return query ? `${head}?${query}` : head;
}

// ── Text ─────────────────────────────────────────────────────────────────────

/** The bytes a body takes on the wire. */
export function byteLength(text: string): number {
    return new TextEncoder().encode(text).length;
}

/** The path and query of a typed URL, as they go on the request line: "/books?genre=scifi". */
export function requestTarget(url: string): string {
    const parsed = parseUrl(url);
    return parsed.rawQuery ? `${parsed.path}?${parsed.rawQuery}` : parsed.path;
}

/** The request as HTTP/1.1 text: request line, Host, headers, blank line, body. */
export function toRawRequest(req: HttpRequest): string {
    const parsed = parseUrl(req.url);
    const lines = [`${req.method} ${requestTarget(req.url)} HTTP/1.1`];
    const headers: Headers = { ...req.headers };
    const hostHeader = Object.keys(headers).includes("host") ? headers["host"]! : parsed.host || API_HOST;
    lines.push(`Host: ${hostHeader}`);
    for (const [name, value] of Object.entries(headers)) {
        if (name === "host") continue;
        lines.push(`${canonicalHeader(name)}: ${value}`);
    }
    if (req.body && !("content-length" in headers)) lines.push(`Content-Length: ${byteLength(req.body)}`);
    return `${lines.join("\n")}\n\n${req.body}`;
}

/** The response as HTTP/1.1 text. */
export function toRawResponse(res: HttpResponse): string {
    if (res.networkError) return res.networkError;
    const lines = [`HTTP/1.1 ${res.status} ${res.statusText}`];
    for (const [name, value] of Object.entries(res.headers)) lines.push(`${canonicalHeader(name)}: ${value}`);
    return `${lines.join("\n")}\n\n${res.body}`;
}

export interface RawParse {
    ok: boolean;
    request: HttpRequest;
}

/**
 * Reads HTTP text back into a request. Forgiving: a missing version, LF or CRLF line ends, a missing
 * blank line. `ok` is false when there is no usable request line.
 */
export function parseRawRequest(text: string): RawParse {
    const normalized = text.replace(/\r\n/g, "\n");
    const split = normalized.indexOf("\n\n");
    const head = split >= 0 ? normalized.slice(0, split) : normalized;
    const body = split >= 0 ? normalized.slice(split + 2) : "";
    const [first = "", ...headerLines] = head.split("\n");
    const match = /^\s*([A-Za-z]+)\s+(\S+)(?:\s+HTTP\/[\d.]+)?\s*$/.exec(first);
    const headers: Headers = {};
    for (const line of headerLines) {
        const colon = line.indexOf(":");
        if (colon <= 0) continue;
        headers[line.slice(0, colon).trim().toLowerCase()] = line.slice(colon + 1).trim();
    }
    let url = match?.[2] ?? "/";
    const host = headers["host"];
    if (host && url.startsWith("/") && host.toLowerCase() !== API_HOST) url = `https://${host}${url}`;
    // The Host line and the length are written by the client, not typed as headers of their own.
    delete headers["host"];
    delete headers["content-length"];
    return { ok: Boolean(match), request: { method: (match?.[1] ?? "GET").toUpperCase(), url, headers, body } };
}

// ── JSON ─────────────────────────────────────────────────────────────────────

/** Parses JSON without throwing: undefined when it is not valid. */
export function tryParseJson(text: string): unknown {
    try {
        return JSON.parse(text) as unknown;
    } catch {
        return undefined;
    }
}

export function isJsonContentType(contentType: string | undefined): boolean {
    if (!contentType) return false;
    const type = contentType.split(";")[0]!.trim().toLowerCase();
    return type === "application/json" || type.endsWith("+json");
}

/** `application/x-www-form-urlencoded` text → pairs. */
export function parseForm(text: string): Record<string, string> {
    const form: Record<string, string> = {};
    for (const [key, value] of parseUrl(`/?${text}`).query) form[key] = value;
    return form;
}

export function mediaType(contentType: string | undefined): string {
    return (contentType ?? "").split(";")[0]!.trim().toLowerCase();
}
