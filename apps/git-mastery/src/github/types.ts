import type { Tree } from "~/models/GitRepository";

/**
 * The GitHub and Actions course: a simulated GitHub (pull requests, issues, reviews, releases,
 * secrets) and a simulated Actions runner on top of the game's Git engine. Everything here is pure
 * and free of React and translations, so a whole lesson can be played in a unit test.
 */

/** Text shown on the page: a translation key (with `{name}` values), or something the player typed. */
export type Text = { key: string; vars?: Record<string, string> } | { raw: string };

export interface Review {
    author: string;
    state: "approved" | "changes_requested" | "commented";
    body: Text;
}

export interface PullRequest {
    number: number;
    title: Text;
    body: Text;
    /** Branch names on the server. */
    head: string;
    base: string;
    author: string;
    state: "open" | "merged" | "closed";
    reviews: Review[];
    comments: { author: string; body: Text }[];
    /** The head commit, kept after the branch is deleted. */
    headSha: string;
    /** The base commit it was opened against, for the diff of a merged pull request. */
    baseSha: string;
    /** Set when `head` is a branch of somebody's fork: the fork's owner. */
    headOwner?: string;
    mergedBy?: string;
    /** Merged by pushing its commits to the base branch, not with the merge button or `gh`. */
    viaPush?: boolean;
}

export interface Issue {
    number: number;
    title: Text;
    body: Text;
    author: string;
    state: "open" | "closed";
    /** The pull request that closed it. */
    closedBy?: number;
}

export interface Release {
    tag: string;
    title: string;
    notes: Text;
    /** Published by a workflow run rather than from the terminal. */
    byWorkflow: boolean;
    /** Names of the files attached to it. */
    assets: string[];
}

export type Conclusion = "success" | "failure" | "skipped";

export interface StepRun {
    name: string;
    uses?: string;
    command?: string;
    conclusion: Conclusion;
    log: string[];
    /** What a caching step looked for, and what it found. */
    cache?: { key: string; paths: string[]; hit: "exact" | "partial" | null };
}

export interface JobRun {
    /** The job's key in the workflow file. */
    id: string;
    /** The key plus matrix values: "test (24)". */
    name: string;
    needs: string[];
    conclusion: Conclusion;
    steps: StepRun[];
}

export type RunEvent = "push" | "pull_request" | "workflow_dispatch";

export interface WorkflowRun {
    id: number;
    /** File path: ".github/workflows/ci.yml". */
    path: string;
    name: string;
    event: RunEvent;
    /** Branch or tag name. */
    refName: string;
    isTag: boolean;
    sha: string;
    /** The pull request behind a `pull_request` run. */
    pull?: { number: number; base: string; fork?: boolean };
    /** What was filled in for a `workflow_dispatch` run. */
    inputs?: Record<string, string | boolean>;
    title: string;
    conclusion: "success" | "failure";
    jobs: JobRun[];
    /** Why the file could not be run at all. */
    invalid?: string;
}

export interface BranchRules {
    /** Changes must arrive through a pull request (a direct push is declined). */
    requirePullRequest?: boolean;
    /** The checks on the head commit must have passed. */
    requireChecks?: boolean;
    /** How many approving reviews a pull request needs. */
    requiredApprovals?: number;
}

/** What a lesson's project does when its scripts run. */
export interface Project {
    /** `npm test` for these files: the printed lines and whether it passed. */
    test?: (files: Tree) => { ok: boolean; log: string[] };
    /** `npm run lint` for these files. */
    lint?: (files: Tree) => { ok: boolean; log: string[] };
    /** The token `./scripts/deploy.sh` accepts. */
    deployToken?: string;
    /** When the deploy script takes a target as its first argument: the ones it knows. */
    deployTargets?: string[];
}
