import { searchKey, searchText } from "@mastery/i18n/text";

import {
    DIRECTORY,
    DIRECTORY_KINDS,
    DIRECTORY_TOPICS,
    type DirectoryEntry,
    type DirectoryKind,
    type DirectoryTopic,
} from "~/content/directory";

/** What the directory page filters by. `null` means "all". */
export interface DirectoryFilter {
    kind: DirectoryKind | null;
    topic: DirectoryTopic | null;
    query: string;
    /** Only the most used ones. */
    topOnly: boolean;
}

export const EMPTY_FILTER: DirectoryFilter = { kind: null, topic: null, query: "", topOnly: false };

/** What the search reads of an entry: its names, and its texts in the learner's language and in English. */
const haystack = (entry: DirectoryEntry, language: string): string =>
    searchKey(
        [
            entry.name,
            entry.id,
            entry.publisher,
            searchText(entry.what, language),
            searchText(entry.useFor, language),
            entry.install ?? "",
        ].join(" "),
    );

/** The entries a filter shows, in directory order (popularity within a kind). Every word must match. */
export function filterDirectory(
    filter: DirectoryFilter,
    language: string,
    entries: readonly DirectoryEntry[] = DIRECTORY,
) {
    const words = searchKey(filter.query).split(/\s+/).filter(Boolean);
    return entries.filter(
        entry =>
            (filter.kind === null || entry.kind === filter.kind) &&
            (filter.topic === null || entry.topics.includes(filter.topic)) &&
            (!filter.topOnly || entry.top === true) &&
            words.every(word => haystack(entry, language).includes(word)),
    );
}

/** How many entries each kind has under the other parts of the filter: the numbers on the tabs. */
export function kindCounts(filter: DirectoryFilter, language: string): Record<DirectoryKind | "all", number> {
    const shown = filterDirectory({ ...filter, kind: null }, language);
    const counts = { all: shown.length } as Record<DirectoryKind | "all", number>;
    for (const kind of DIRECTORY_KINDS) counts[kind] = shown.filter(entry => entry.kind === kind).length;
    return counts;
}

/** Reads `?kind=mcp&topic=browser` so a lesson can link straight to a filtered view. */
export function filterFromSearch(search: string): DirectoryFilter {
    const params = new URLSearchParams(search);
    const kind = params.get("kind");
    const topic = params.get("topic");
    return {
        ...EMPTY_FILTER,
        kind: DIRECTORY_KINDS.includes(kind as DirectoryKind) ? (kind as DirectoryKind) : null,
        topic: DIRECTORY_TOPICS.includes(topic as DirectoryTopic) ? (topic as DirectoryTopic) : null,
        query: params.get("q") ?? "",
    };
}

export function searchFromFilter(filter: DirectoryFilter): string {
    const params = new URLSearchParams();
    if (filter.kind) params.set("kind", filter.kind);
    if (filter.topic) params.set("topic", filter.topic);
    if (filter.query.trim()) params.set("q", filter.query.trim());
    const text = params.toString();
    return text ? `?${text}` : "";
}

/** The host shown under a link, without `www.`. */
export function hostOf(url: string): string {
    try {
        return new URL(url).hostname.replace(/^www\./, "");
    } catch {
        return url;
    }
}
