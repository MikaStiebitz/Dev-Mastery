/**
 * The Terminal Mastery levels this Worker stores progress for.
 *
 * A copy of the ids in `apps/terminal-mastery/src/content`, not an import: the Worker is deployed on its
 * own and bundles nothing from the apps. A parity test in the app
 * (`apps/terminal-mastery/src/test/worker-catalog.test.ts`) fails the moment the two disagree, so a new
 * level is added here in the same change that adds it to the course.
 *
 * A level the app has and this list lacks is answered in `rejected` and not stored. The client keeps
 * it locally and sends it again, so deploying the Worker after the site loses nothing.
 */
export const TERMINAL_COURSES: Readonly<Record<string, readonly string[]>> = {
    beginner: [
        "where-am-i",
        "list-files",
        "change-dir",
        "up-and-around",
        "absolute-paths",
        "go-home",
        "hidden-files",
        "long-listing",
        "read-a-file",
        "make-dir",
        "nested-dirs",
        "make-file",
        "copy-file",
        "move-rename",
        "move-into-folder",
        "remove-file",
        "remove-dir",
        "echo-redirect",
        "append",
        "head-tail",
        "count-lines",
        "wildcards",
        "shortcuts-quiz",
        "beginner-quiz",
    ],
    advanced: [
        "pipe-intro",
        "sort-lines",
        "uniq-count",
        "grep-basic",
        "grep-count",
        "grep-invert",
        "grep-recursive",
        "grep-regex",
        "cut-columns",
        "sort-numeric",
        "find-name",
        "find-filters",
        "find-delete",
        "xargs-pipeline",
        "redirect-errors",
        "tee-save",
        "sed-replace",
        "awk-print",
        "awk-sum",
        "tr-case",
        "diff-files",
        "permissions-read",
        "chmod-numeric",
        "chmod-symbolic",
        "permission-denied",
        "advanced-quiz",
    ],
    pro: [
        "ps-find-pid",
        "ps-busiest",
        "kill-pid",
        "kill-by-name",
        "signals-quiz",
        "background-job",
        "jobs-stop",
        "env-export",
        "env-path",
        "command-substitution",
        "script-hello",
        "script-args",
        "script-if",
        "script-for",
        "script-while-read",
        "script-function",
        "script-exit-status",
        "script-case",
        "script-fizzbuzz",
        "script-backup",
        "pro-quiz",
    ],
};

/** Every level id, in teaching order (beginner, advanced, pro): the order a class shows them in. */
export const TERMINAL_LEVEL_IDS: readonly string[] = Object.values(TERMINAL_COURSES).flat();
