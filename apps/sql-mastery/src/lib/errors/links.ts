import { levelPath } from "~/content";

/** The error finder's index and its entry pages. Trailing slashes, like every route of the export. */
export const ERRORS_PATH = "/errors/";
export const errorPath = (slug: string) => `${ERRORS_PATH}${slug}/`;

/** The index with a search filled in: what the console's "Explain this error" link opens. */
export const errorSearchPath = (query: string) => `${ERRORS_PATH}?q=${encodeURIComponent(query)}`;

/** Where "Practise it" leads: a level page, or the playground. */
export const practicePath = (practice: string) => (practice === "playground" ? "/playground/" : levelPath(practice));

/** The playground's draft and dataset keys (components/Playground.tsx, console/useSqlConsole.ts). */
export const PLAYGROUND_DRAFT_KEY = "sql-mastery-draft:playground";
export const PLAYGROUND_DATASET_KEY = "sql-mastery-playground-dataset";

/**
 * Puts a script into the playground's editor and the matching database behind it, so that the
 * page that opens next shows it ready to run. Storage that is blocked just means an empty editor.
 */
export function stagePlayground(sql: string, datasetId: string): void {
    try {
        localStorage.setItem(PLAYGROUND_DRAFT_KEY, sql);
        localStorage.setItem(PLAYGROUND_DATASET_KEY, datasetId);
    } catch {
        // Nothing to do: the playground opens with whatever it had.
    }
}
