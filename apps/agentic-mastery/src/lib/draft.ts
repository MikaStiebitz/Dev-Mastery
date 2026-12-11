/**
 * The text a learner has typed into a rewrite exercise, kept on the device so a reload, a closed tab or
 * a trip to the cheat sheet does not throw it away. One entry per level; solving the level removes it.
 * Not part of the progress save: a draft never syncs and never earns anything.
 */

const PREFIX = "agentic-mastery-draft:";

/** Longer text is not kept: it would only be a pasted document, and storage is small. */
export const DRAFT_MAX_LENGTH = 20_000;

type DraftStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export function draftKey(levelId: string): string {
    return `${PREFIX}${levelId}`;
}

function deviceStorage(): DraftStorage | null {
    try {
        return typeof window === "undefined" ? null : window.localStorage;
    } catch {
        return null;
    }
}

export function readDraft(levelId: string, storage: DraftStorage | null = deviceStorage()): string {
    try {
        const text = storage?.getItem(draftKey(levelId)) ?? "";
        return text.length <= DRAFT_MAX_LENGTH ? text : "";
    } catch {
        return "";
    }
}

/** Saves the draft; an empty one (or one too long to keep) removes the entry. */
export function writeDraft(levelId: string, text: string, storage: DraftStorage | null = deviceStorage()): void {
    try {
        if (text.trim().length === 0 || text.length > DRAFT_MAX_LENGTH) storage?.removeItem(draftKey(levelId));
        else storage?.setItem(draftKey(levelId), text);
    } catch {
        // Private mode or a full disk: the exercise still works, it just forgets on reload.
    }
}

export function clearDraft(levelId: string, storage: DraftStorage | null = deviceStorage()): void {
    writeDraft(levelId, "", storage);
}
