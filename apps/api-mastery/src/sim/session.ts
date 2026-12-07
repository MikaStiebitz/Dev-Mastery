/**
 * A practice session: one simulated server plus the history of everything sent to it. The level page
 * drives it from the UI, the content tests drive it from code, and the grader replays a history on a
 * fresh server (with the hidden dataset) to see whether an answer is right in general.
 */

import { parseUrl, statusClass, tryParseJson, type HttpRequest, type HttpResponse } from "./http";
import { createServer, type Server, type ServerConfig } from "./server";
import type { SeedName, World } from "./world";

export interface Exchange {
    kind: "request";
    id: number;
    request: HttpRequest;
    response: HttpResponse;
    /** The path of the request, normalised ("/books/3"). */
    path: string;
    /** The first value of each query parameter. */
    query: Readonly<Record<string, string>>;
    method: string;
    /** 0 for a request that never reached a server. */
    status: number;
    /** The response body as JSON, when it is JSON. */
    json: unknown;
    /** The request body as JSON, when it is JSON. */
    bodyJson: unknown;
    /** Seconds on the simulated clock when it was sent. */
    at: number;
    /** A pretend round-trip time. */
    ms: number;
}

export interface Wait {
    kind: "wait";
    seconds: number;
    at: number;
}

export type HistoryEntry = Exchange | Wait;

/** A made-up but stable latency, so the response panel has something to show. */
function latency(request: HttpRequest, response: HttpResponse): number {
    let hash = 7;
    for (const char of `${request.method}${request.url}`) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
    const base = response.status >= 500 ? 240 : response.status === 304 ? 18 : 35;
    return base + (hash % 70);
}

export class Session {
    readonly server: Server;
    readonly history: HistoryEntry[] = [];
    private counter = 0;

    constructor(
        readonly seed: SeedName,
        readonly config: ServerConfig = {},
    ) {
        this.server = createServer(seed, config);
    }

    get world(): World {
        return this.server.world;
    }

    get exchanges(): Exchange[] {
        return this.history.filter((entry): entry is Exchange => entry.kind === "request");
    }

    get elapsed(): number {
        return this.server.elapsed();
    }

    send(request: HttpRequest): Exchange {
        const response = this.server.handle(request);
        const parsed = parseUrl(request.url);
        const query: Record<string, string> = {};
        for (const [key, value] of parsed.query) if (!(key in query)) query[key] = value;
        const exchange: Exchange = {
            kind: "request",
            id: (this.counter += 1),
            request,
            response,
            path: parsed.path,
            query,
            method: request.method,
            status: response.networkError ? 0 : response.status,
            json: response.body ? tryParseJson(response.body) : undefined,
            bodyJson: request.body ? tryParseJson(request.body) : undefined,
            at: this.server.elapsed(),
            ms: response.networkError ? 0 : latency(request, response),
        };
        this.history.push(exchange);
        return exchange;
    }

    wait(seconds: number): void {
        const clamped = Math.max(0, Math.min(3600, Math.round(seconds)));
        if (clamped === 0) return;
        this.server.advance(clamped);
        this.history.push({ kind: "wait", seconds: clamped, at: this.server.elapsed() });
    }

    /** The same requests and waits, on a fresh server with another dataset. */
    replayOn(seed: SeedName): Session {
        const copy = new Session(seed, this.config);
        for (const entry of this.history) {
            if (entry.kind === "wait") copy.wait(entry.seconds);
            else copy.send(entry.request);
        }
        return copy;
    }
}

export { statusClass };
