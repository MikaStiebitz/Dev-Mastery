import { serverKey, type GitRepository, type Tree } from "~/models/GitRepository";
import { mergeFile } from "~/models/git/diff";
import { refOf, runWorkflow, type CacheStore } from "./runner";
import type { BranchRules, Issue, Project, PullRequest, Release, Review, Text, WorkflowRun } from "./types";
import { isWorkflowPath, parseWorkflow, triggeredByPullRequest, triggeredByPush, type Workflow } from "./workflow";

export const DEFAULT_BRANCH = "main";
/** The player's login, as GitHub shows it. */
export const ME = "you";
/** Where the player's fork of the team repository lives. */
export const FORK_URL = `https://github.com/${ME}/shop.git`;

export type MergeMethod = "merge" | "squash" | "rebase";

export interface WorkflowFile {
    path: string;
    source: string;
    workflow?: Workflow;
    error?: string;
}

const CLOSING = /\b(?:close[sd]?|fix(?:es|ed)?|resolve[sd]?)\s*:?\s+#(\d+)/gi;

/** `Closes #4`, `fixes #7`, …: the issues a text will close once it reaches the default branch. */
export function closingReferences(text: string): number[] {
    return [...text.matchAll(CLOSING)].map(match => Number(match[1]));
}

export function changedPaths(before: Tree, after: Tree): string[] {
    const paths = new Set([...Object.keys(before), ...Object.keys(after)]);
    return [...paths].filter(path => before[path] !== after[path]).sort();
}

const raw = (value: Text) => ("raw" in value ? value.raw : "");

/**
 * The hosted side of the team's repository: what GitHub knows that Git does not. It watches the
 * server the Git engine pushes to, and turns new commits and tags into pull request updates and
 * workflow runs, the way GitHub's webhooks do.
 */
export class GitHubPlatform {
    readonly pulls: PullRequest[] = [];
    readonly issues: Issue[] = [];
    readonly releases: Release[] = [];
    readonly runs: WorkflowRun[] = [];
    readonly secrets: Record<string, string> = {};
    rules: BranchRules = {};
    project: Project = {};
    /** The player is not on the team: they may read the repository, not write to it. */
    outsider = false;
    /** The player has a fork. */
    forked = false;
    /** The Actions cache: what was saved, and from which ref. */
    private readonly caches: { key: string; version: string; ref: string }[] = [];

    private nextNumber = 1;
    private nextRun = 101;
    /** The refs as last seen: "heads/main" or "tags/v1.0.0" to commit id. */
    private seen: Record<string, string> = {};

    constructor(
        readonly repo: GitRepository,
        readonly url: string,
    ) {}

    branches(): Record<string, string> {
        return this.repo.getServerBranches(this.url);
    }

    tags(): Record<string, string> {
        return this.repo.getServerTags(this.url);
    }

    forkBranches(): Record<string, string> {
        return this.forked ? this.repo.getServerBranches(FORK_URL) : {};
    }

    /** `gh repo fork`: a copy of the repository under the player's name. False when it exists. */
    fork(): boolean {
        if (this.forked) return false;
        // The engine creates a server the first time a remote names it.
        this.repo.addRemote("gh-repo-fork", FORK_URL);
        this.repo.removeRemote("gh-repo-fork");
        for (const [name, sha] of Object.entries(this.branches())) this.repo.setServerBranch(FORK_URL, name, sha);
        for (const [name, sha] of Object.entries(this.tags())) this.repo.setServerTag(FORK_URL, name, sha);
        this.forked = true;
        return true;
    }

    /** What the server at `url` answers instead of taking a push, or null when it takes it. */
    pushRefusal(url: string): string[] | null {
        if (this.outsider && serverKey(url) === serverKey(this.url)) {
            return [
                `remote: Permission to lumo/shop.git denied to ${ME}.`,
                `fatal: unable to access '${this.url}/': The requested URL returned error: 403`,
            ];
        }
        if (!this.forked && serverKey(url) === serverKey(FORK_URL)) {
            return ["remote: Repository not found.", `fatal: repository '${FORK_URL}/' not found`];
        }
        return null;
    }

    files(sha: string | undefined): Tree {
        return sha ? this.repo.treeOf(sha) : {};
    }

    /** A file as it is on a branch on GitHub. */
    fileOn(branch: string, path: string): string | undefined {
        return this.files(this.branches()[branch])[path];
    }

    workflowsAt(sha: string | undefined): WorkflowFile[] {
        return Object.entries(this.files(sha))
            .filter(([path]) => isWorkflowPath(path))
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([path, source]) => {
                const parsed = parseWorkflow(source);
                return parsed.ok ? { path, source, workflow: parsed.workflow } : { path, source, error: parsed.error };
            });
    }

    pull(number: number): PullRequest | undefined {
        return this.pulls.find(p => p.number === number);
    }

    openPullFor(head: string, headOwner?: string): PullRequest | undefined {
        return this.pulls.find(p => p.head === head && p.headOwner === headOwner && p.state === "open");
    }

    issue(number: number): Issue | undefined {
        return this.issues.find(i => i.number === number);
    }

    /** Commits the pull request would add, newest first. */
    commitsOf(pr: PullRequest): string[] {
        return this.repo.revList([pr.headSha], [pr.baseSha]);
    }

    /** The files the pull request changes, with both sides. */
    diffOf(pr: PullRequest): { path: string; before?: string; after?: string }[] {
        const from = this.repo.mergeBase(pr.baseSha, pr.headSha);
        const before = this.files(from ?? undefined);
        const after = this.files(pr.headSha);
        return changedPaths(before, after).map(path => ({ path, before: before[path], after: after[path] }));
    }

    /** The latest run of each workflow and event on the head commit: the "checks" of a pull request. */
    checksOf(pr: PullRequest): WorkflowRun[] {
        const latest = new Map<string, WorkflowRun>();
        for (const run of this.runs) {
            if (run.sha === pr.headSha && !run.isTag && run.event !== "workflow_dispatch") {
                latest.set(`${run.path}:${run.event}`, run);
            }
        }
        return [...latest.values()];
    }

    approvals(pr: PullRequest): number {
        const latest = new Map<string, Review["state"]>();
        for (const review of pr.reviews) if (review.state !== "commented") latest.set(review.author, review.state);
        return [...latest.values()].filter(state => state === "approved").length;
    }

    changesRequested(pr: PullRequest): boolean {
        const latest = new Map<string, Review["state"]>();
        for (const review of pr.reviews) if (review.state !== "commented") latest.set(review.author, review.state);
        return [...latest.values()].includes("changes_requested");
    }

    /** Git's three-way merge of whole trees: the result, and the files that cannot be merged. */
    private mergeTrees(base: Tree, ours: Tree, theirs: Tree): { tree: Tree; conflicts: string[] } {
        const tree: Tree = { ...ours };
        const conflicts: string[] = [];
        for (const path of changedPaths(base, theirs)) {
            const [before, our, their] = [base[path], ours[path], theirs[path]];
            if (our === their) continue;
            if (our === before) {
                if (their === undefined) delete tree[path];
                else tree[path] = their;
                continue;
            }
            // Changed on both sides: line by line, as long as nobody deleted the file.
            if (our !== undefined && their !== undefined) {
                const merged = mergeFile(before ?? "", our, their, { ours: "ours", theirs: "theirs" });
                if (merged.conflicts === 0) {
                    tree[path] = merged.content;
                    continue;
                }
            }
            conflicts.push(path);
        }
        return { tree, conflicts };
    }

    hasConflicts(pr: PullRequest): boolean {
        const base = this.branches()[pr.base];
        if (!base) return false;
        const from = this.repo.mergeBase(base, pr.headSha) ?? undefined;
        return this.mergeTrees(this.files(from), this.files(base), this.files(pr.headSha)).conflicts.length > 0;
    }

    /** Why the merge button is grey, or null when it is not. */
    mergeBlocker(pr: PullRequest): "closed" | "conflicts" | "checks" | "review" | null {
        if (pr.state !== "open") return "closed";
        if (this.hasConflicts(pr)) return "conflicts";
        if (pr.base === DEFAULT_BRANCH) {
            const checks = this.checksOf(pr);
            if (this.rules.requireChecks && (checks.length === 0 || checks.some(c => c.conclusion !== "success"))) {
                return "checks";
            }
            if (this.approvals(pr) < (this.rules.requiredApprovals ?? 0) || this.changesRequested(pr)) return "review";
        }
        return null;
    }

    openPull(params: {
        title: Text;
        body: Text;
        head: string;
        base: string;
        author: string;
        headOwner?: string;
    }): PullRequest {
        const pr: PullRequest = {
            ...params,
            number: this.nextNumber++,
            state: "open",
            reviews: [],
            comments: [],
            headSha: (params.headOwner ? this.forkBranches() : this.branches())[params.head]!,
            baseSha: this.branches()[params.base]!,
        };
        this.pulls.push(pr);
        this.triggerPullRequest(pr);
        return pr;
    }

    openIssue(params: { title: Text; body: Text; author: string }): Issue {
        const issue: Issue = { ...params, number: this.nextNumber++, state: "open" };
        this.issues.push(issue);
        return issue;
    }

    /** Numbers already taken before the lesson starts, so the team's history looks lived in. */
    skipNumbers(next: number): void {
        this.nextNumber = Math.max(this.nextNumber, next);
    }

    /**
     * Merge on the server, as the green button does. The local repository only sees it after a fetch.
     * Returns why GitHub refused, or null.
     */
    merge(pr: PullRequest, method: MergeMethod, deleteBranch: boolean, by: string): string | null {
        const base = this.branches()[pr.base]!;
        const head = pr.headSha;
        const message = `${raw(pr.title) || `Pull request #${pr.number}`}`;
        const from = this.repo.mergeBase(base, head) ?? undefined;
        const author = { name: by === ME ? "you" : by, email: `${by}@lumo.dev` };
        let tip: string;
        if (method === "rebase") {
            tip = base;
            for (const id of this.repo.revList([head], [base]).reverse()) {
                const commit = this.repo.getCommit(id)!;
                // Merges of the base into the branch carry nothing of their own to replay.
                if (commit.parents.length > 1) continue;
                const { tree, conflicts } = this.mergeTrees(
                    this.files(commit.parents[0]),
                    this.files(tip),
                    commit.tree,
                );
                // A conflict settled in a merge commit is still there when the commits are replayed.
                if (conflicts.length > 0) return "This branch can't be rebased";
                tip = this.repo.writeCommit({ tree, parents: [tip], message: commit.message, author });
            }
        } else {
            const { tree } = this.mergeTrees(this.files(from), this.files(base), this.files(head));
            tip = this.repo.writeCommit({
                tree,
                parents: method === "merge" ? [base, head] : [base],
                message:
                    method === "merge"
                        ? `Merge pull request #${pr.number} from ${pr.headOwner ?? "lumo"}/${pr.head}\n\n${message}`
                        : `${message} (#${pr.number})`,
                author,
            });
        }
        this.repo.setServerBranch(this.url, pr.base, tip);
        pr.state = "merged";
        pr.mergedBy = by;
        this.closeLinkedIssues(pr);
        if (deleteBranch && pr.head !== DEFAULT_BRANCH) {
            this.repo.setServerBranch(pr.headOwner ? FORK_URL : this.url, pr.head, null);
        }
        this.sync();
        return null;
    }

    private closeLinkedIssues(pr: PullRequest): void {
        if (pr.base !== DEFAULT_BRANCH) return;
        const messages = this.commitsOf(pr).map(id => this.repo.getCommit(id)?.message ?? "");
        for (const number of [raw(pr.body), ...messages].flatMap(closingReferences)) {
            const issue = this.issue(number);
            if (issue && issue.state === "open") {
                issue.state = "closed";
                issue.closedBy = pr.number;
            }
        }
    }

    /**
     * Publish a release. A missing tag is created on `target` (main unless told). With `update`, a
     * release that is already there gets the new files instead of being refused.
     */
    createRelease(release: Release, options: { update?: boolean; target?: string } = {}): string | null {
        const existing = this.releases.find(r => r.tag === release.tag);
        if (existing) {
            if (!options.update) return `HTTP 422: Release ${release.tag} already exists`;
            existing.assets = [...new Set([...existing.assets, ...release.assets])];
            if ("key" in release.notes || release.notes.raw) existing.notes = release.notes;
            return null;
        }
        if (!this.tags()[release.tag]) {
            const head = options.target ?? this.branches()[DEFAULT_BRANCH];
            if (!head || !this.repo.setServerTag(this.url, release.tag, head)) return "HTTP 422: Validation Failed";
            this.seen[`tags/${release.tag}`] = head;
        }
        this.releases.unshift(release);
        return null;
    }

    /**
     * Start a workflow by hand, as `gh workflow run` does. Returns the run, or what the API says is
     * wrong: a missing trigger, ref or input, or a value the input does not allow.
     */
    dispatch(path: string, ref: string, fields: Record<string, string>): WorkflowRun | string {
        if (this.outsider) return "HTTP 403: Must have admin rights to Repository.";
        const noTrigger = "HTTP 422: Workflow does not have 'workflow_dispatch' trigger";
        const isTag = !this.branches()[ref] && ref in this.tags();
        const sha = this.branches()[ref] ?? this.tags()[ref];
        if (!sha) return `HTTP 422: No ref found for: ${ref}`;
        const file = this.workflowsAt(sha).find(f => f.path === path);
        const declared = file?.workflow?.on.workflow_dispatch;
        if (!file || !declared) return noTrigger;
        const unknown = Object.keys(fields).filter(name => !(name in declared.inputs));
        if (unknown.length > 0) return `HTTP 422: Unexpected inputs provided: ${JSON.stringify(unknown)}`;
        const inputs: Record<string, string | boolean> = {};
        for (const [name, input] of Object.entries(declared.inputs)) {
            const given = fields[name];
            if (given === undefined && input.required && input.default === undefined) {
                return `HTTP 422: Required input '${name}' not provided`;
            }
            const value = given ?? input.default ?? (input.type === "boolean" ? "false" : "");
            const allowed =
                input.type === "choice" ? input.options : input.type === "boolean" ? ["true", "false"] : undefined;
            if (given !== undefined && allowed && !allowed.includes(given)) {
                return `HTTP 422: Provided value '${given}' for input '${name}' not in the list of allowed values`;
            }
            inputs[name] = input.type === "boolean" ? value === "true" : value;
        }
        const title = file.workflow!.name ?? file.path;
        return this.execute(file, { event: "workflow_dispatch", refName: ref, isTag, sha, title, inputs });
    }

    /** Remember the refs as they are, without reacting: what was there before the lesson began. */
    settle(): void {
        this.seen = this.refs();
    }

    private refs(): Record<string, string> {
        return Object.fromEntries([
            ...Object.entries(this.branches()).map(([name, sha]) => [`heads/${name}`, sha]),
            ...Object.entries(this.tags()).map(([name, sha]) => [`tags/${name}`, sha]),
        ]) as Record<string, string>;
    }

    /** Notice what changed on the server since the last look, and react to it as GitHub would. */
    sync(): void {
        const before = this.seen;
        const now = this.refs();
        this.seen = now;

        for (const [ref, sha] of Object.entries(now)) {
            if (before[ref] === sha) continue;
            const isTag = ref.startsWith("tags/");
            const name = ref.slice(ref.indexOf("/") + 1);
            const previous = before[ref] ?? (isTag ? undefined : before[`heads/${DEFAULT_BRANCH}`]);
            const changed = changedPaths(
                this.files(previous ? (this.repo.mergeBase(previous, sha) ?? undefined) : undefined),
                this.files(sha),
            );
            this.triggerPush({ name, isTag }, sha, changed);
            if (isTag) continue;
            const open = this.openPullFor(name);
            if (open) {
                open.headSha = sha;
                this.triggerPullRequest(open);
            }
        }

        for (const pr of this.pulls) {
            if (pr.state !== "open") continue;
            const heads = pr.headOwner ? this.forkBranches() : this.branches();
            const tip = heads[pr.head];
            if (pr.headOwner && tip && tip !== pr.headSha) {
                pr.headSha = tip;
                this.triggerPullRequest(pr);
            }
            const base = this.branches()[pr.base];
            if (base && this.repo.isAncestor(pr.headSha, base)) {
                pr.state = "merged";
                pr.mergedBy = ME;
                pr.viaPush = true;
                this.closeLinkedIssues(pr);
            } else if (!tip) {
                pr.state = "closed";
            } else if (base) {
                pr.baseSha = base;
            }
        }
    }

    private triggerPush(ref: { name: string; isTag: boolean }, sha: string, changed: string[]): void {
        const title = this.repo.getCommit(sha)?.message.split("\n")[0] ?? "";
        for (const file of this.workflowsAt(sha)) {
            if (file.workflow && !triggeredByPush(file.workflow, ref, changed)) continue;
            this.execute(file, { event: "push", refName: ref.name, isTag: ref.isTag, sha, title });
        }
    }

    private triggerPullRequest(pr: PullRequest): void {
        // GitHub runs no `pull_request` workflow while the pull request has a merge conflict.
        if (this.hasConflicts(pr)) return;
        const changed = this.diffOf(pr).map(file => file.path);
        for (const file of this.workflowsAt(pr.headSha)) {
            if (file.workflow && !triggeredByPullRequest(file.workflow, pr.base, changed)) continue;
            // A file GitHub cannot read is reported once, by the push that brought it.
            if (!file.workflow) continue;
            this.execute(file, {
                event: "pull_request",
                refName: pr.head,
                isTag: false,
                sha: pr.headSha,
                title: raw(pr.title) || `#${pr.number}`,
                pull: { number: pr.number, base: pr.base, fork: pr.headOwner !== undefined },
            });
        }
    }

    private execute(
        file: WorkflowFile,
        trigger: Pick<WorkflowRun, "event" | "refName" | "isTag" | "sha" | "title" | "pull" | "inputs">,
    ): WorkflowRun {
        const run: WorkflowRun = {
            id: this.nextRun++,
            path: file.path,
            name: file.workflow?.name ?? file.path,
            ...trigger,
            conclusion: "failure",
            jobs: [],
            invalid: file.error,
        };
        this.runs.push(run);
        if (file.workflow) this.perform(run, file.workflow);
        return run;
    }

    /** Run the same file on the same commit again, with the secrets as they are now. */
    rerun(run: WorkflowRun): boolean {
        const workflow = this.workflowsAt(run.sha).find(f => f.path === run.path)?.workflow;
        if (workflow) this.perform(run, workflow);
        return workflow !== undefined;
    }

    /** A run reads caches of its own ref, of main and, for a pull request, of the base branch. */
    private cacheFor(run: WorkflowRun): CacheStore {
        const own = refOf(run);
        const readable = [own, `refs/heads/${DEFAULT_BRANCH}`, `refs/heads/${run.pull?.base ?? DEFAULT_BRANCH}`];
        const versionOf = (paths: string[]) => [...paths].sort().join("\n");
        return {
            restore: (keys, paths) => {
                const usable = this.caches.filter(c => c.version === versionOf(paths) && readable.includes(c.ref));
                if (usable.some(c => c.key === keys[0])) return { key: keys[0]!, exact: true };
                for (const key of keys) {
                    const match = [...usable].reverse().find(c => c.key.startsWith(key));
                    if (match) return { key: match.key, exact: false };
                }
                return null;
            },
            save: (key, paths) => {
                const version = versionOf(paths);
                // What is cached under a key never changes.
                if (this.caches.some(c => c.key === key && c.version === version && c.ref === own)) return;
                this.caches.push({ key, version, ref: own });
            },
        };
    }

    private perform(run: WorkflowRun, workflow: Workflow): void {
        const { event, refName, isTag, sha, pull, inputs } = run;
        run.jobs = runWorkflow(workflow, {
            files: this.files(sha),
            event,
            refName,
            isTag,
            sha,
            pull,
            inputs,
            // A workflow run for a fork's pull request gets no secrets.
            secrets: pull?.fork ? {} : this.secrets,
            project: this.project,
            cache: this.cacheFor(run),
            createRelease: request =>
                this.createRelease(
                    {
                        tag: request.tag,
                        title: request.title ?? request.tag,
                        notes: request.generateNotes
                            ? { key: "gh.release.generated", vars: { tag: request.tag } }
                            : { raw: request.notes ?? "" },
                        byWorkflow: true,
                        assets: request.assets,
                    },
                    { update: request.update, target: sha },
                ),
        });
        run.conclusion = run.jobs.some(job => job.conclusion === "failure") ? "failure" : "success";
    }
}
