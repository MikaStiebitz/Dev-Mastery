import { latinDigits } from "@mastery/i18n/numbers";

import type { Draft } from "~/content/types";
import { parseRawRequest, parseUrl, request, toRawRequest, withQuery, type HttpRequest } from "~/sim/http";

/** The request editor's state: what the learner typed, before it becomes a request. */
export interface EditorDraft {
    method: string;
    url: string;
    headers: [name: string, value: string][];
    body: string;
}

export function draftFrom(starter?: Draft): EditorDraft {
    return {
        method: starter?.method ?? "GET",
        url: starter?.url ?? "/books",
        headers: (starter?.headers ?? []).map(([name, value]) => [name, value]),
        body: starter?.body ?? "",
    };
}

/** Text in double quotes stays as typed: a title may well hold Persian digits. */
const digitsOutsideQuotes = (text: string) =>
    text.replace(/"(?:[^"\\]|\\.)*"|[^"]+/g, part => (part.startsWith('"') ? part : latinDigits(part)));

/**
 * What goes on the wire: blank header names are dropped, the rest is normalised by `request()`. A
 * Persian or Hindi keyboard writes ۳ or ३, which no address, header or JSON number knows: they become 0-9.
 */
export function requestFrom(draft: EditorDraft): HttpRequest {
    const headers: Record<string, string> = {};
    for (const [name, value] of draft.headers) if (name.trim()) headers[name.trim()] = latinDigits(value);
    return request(draft.method, latinDigits(draft.url), headers, digitsOutsideQuotes(draft.body));
}

/** The query of the typed URL as editable pairs. */
export function queryPairs(draft: EditorDraft): [string, string][] {
    return parseUrl(draft.url).query.map(([key, value]) => [key, value]);
}

export function withPairs(draft: EditorDraft, pairs: readonly (readonly [string, string])[]): EditorDraft {
    const typed = pairs.map(([name, value]) => [name, latinDigits(value)] as const);
    return { ...draft, url: withQuery(draft.url, typed) };
}

export function rawOf(draft: EditorDraft): string {
    return toRawRequest(requestFrom(draft));
}

/** Reads the raw text back into a draft; `ok` is false while there is no usable request line. */
export function fromRaw(text: string): { ok: boolean; draft: EditorDraft } {
    const parsed = parseRawRequest(text);
    return {
        ok: parsed.ok,
        draft: {
            method: parsed.request.method,
            url: parsed.request.url,
            headers: Object.entries(parsed.request.headers).map(([name, value]) => [name, value] as [string, string]),
            body: parsed.request.body,
        },
    };
}

/** Pretty-prints JSON text, or returns it unchanged when it is not JSON. */
export function prettyJson(text: string): string {
    try {
        return JSON.stringify(JSON.parse(text), null, 2);
    } catch {
        return text;
    }
}
