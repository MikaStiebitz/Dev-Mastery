/** What the account Worker's daily link check knows about the directory (worker/src/directory/). */

export interface LinkStatus {
    checkedAt: string;
    /** False: the page was gone (404 or 410) at that check. */
    ok: boolean;
    /** The latest release tag of a repository, or "". */
    version: string;
}

function isStatus(value: unknown): value is LinkStatus {
    const status = value as Partial<LinkStatus> | null;
    return (
        typeof status?.checkedAt === "string" &&
        Number.isFinite(Date.parse(status.checkedAt)) &&
        typeof status.ok === "boolean" &&
        typeof status.version === "string"
    );
}

export function parseDirectoryStatus(body: unknown): Record<string, LinkStatus> {
    const entries = (body as { entries?: unknown } | null)?.entries;
    if (typeof entries !== "object" || entries === null) return {};
    return Object.fromEntries(
        Object.entries(entries).filter((entry): entry is [string, LinkStatus] => isStatus(entry[1])),
    );
}

/** Empty when there is no account API or it cannot be reached: the page works without it. */
export async function fetchDirectoryStatus(apiUrl: string): Promise<Record<string, LinkStatus>> {
    if (!apiUrl) return {};
    try {
        const response = await fetch(`${apiUrl}/v1/directory`);
        return response.ok ? parseDirectoryStatus(await response.json()) : {};
    } catch {
        return {};
    }
}
