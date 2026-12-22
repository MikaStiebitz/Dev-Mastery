import type { GitRepository, Tree } from "~/models/GitRepository";
import { runWorkflow } from "./runner";
import type { BranchRules, Issue, Project, PullRequest, Release, Review, RunEvent, Text, WorkflowRun } from "./types";
import { isWorkflowPath, parseWorkflow, triggeredByPullRequest, triggeredByPush, type Workflow } from "./workflow";

export const DEFAULT_BRANCH = "main";
/** The player's login, as GitHub shows it. */
export const ME = "you";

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

    openPullFor(head: string): PullRequest | undefined {
        return this.pulls.find(p => p.head === head && p.state === "open");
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
            if (run.sha === pr.headSha && !run.isTag) latest.set(`${run.path}:${run.event}`, run);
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

    hasConflicts(pr: PullRequest): boolean {
        const base = this.branches()[pr.base];
        if (!base) return false;
        const from = this.repo.mergeBase(base, pr.headSha) ?? undefined;
        const ancestor = this.files(from);
        const ours = this.files(base);
        const theirs = this.files(pr.headSha);
        return changedPaths(ancestor, theirs).some(
            path => ours[path] !== ancestor[path] && ours[path] !== theirs[path],
        );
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

    openPull(params: { title: Text; body: Text; head: string; base: string; author: string }): PullRequest {
        const branches = this.branches();
        const pr: PullRequest = {
            ...params,
            number: this.nextNumber++,
            state: "open",
            reviews: [],
            comments: [],
            headSha: branches[params.head]!,
            baseSha: branches[params.base]!,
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

    /** Merge on the server, as the green button does. The local repository only sees it after a fetch. */
    merge(pr: PullRequest, method: MergeMethod, deleteBranch: boolean, by: string): void {
        const base = this.branches()[pr.base]!;
        const head = pr.headSha;
        const message = `${raw(pr.title) || `Pull request #${pr.number}`}`;
        const from = this.repo.mergeBase(base, head) ?? undefined;
        const apply = (tree: Tree, before: Tree, after: Tree): Tree => {
            const next = { ...tree };
            for (const path of changedPaths(before, after)) {
                if (after[path] === undefined) delete next[path];
                else next[path] = after[path]!;
            }
            return next;
        };
        const author = { name: by === ME ? "you" : by, email: `${by}@lumo.dev` };
        let tip: string;
        if (method === "rebase") {
            tip = base;
            for (const id of this.repo.revList([head], [base]).reverse()) {
                const commit = this.repo.getCommit(id)!;
                const tree = apply(this.files(tip), this.files(commit.parents[0]), commit.tree);
                tip = this.repo.writeCommit({ tree, parents: [tip], message: commit.message, author });
            }
        } else {
            const tree = apply(this.files(base), this.files(from), this.files(head));
            tip = this.repo.writeCommit({
                tree,
                parents: method === "merge" ? [base, head] : [base],
                message:
                    method === "merge"
                        ? `Merge pull request #${pr.number} from lumo/${pr.head}\n\n${message}`
                        : `${message} (#${pr.number})`,
                author,
            });
        }
        this.repo.setServerBranch(this.url, pr.base, tip);
        pr.state = "merged";
        pr.mergedBy = by;
        this.closeLinkedIssues(pr);
        if (deleteBranch && pr.head !== DEFAULT_BRANCH) this.repo.setServerBranch(this.url, pr.head, null);
        this.sync();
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

    createRelease(release: Release): string | null {
        if (this.releases.some(r => r.tag === release.tag)) return `HTTP 422: Release ${release.tag} already exists`;
        if (!this.tags()[release.tag]) {
            const head = this.branches()[DEFAULT_BRANCH];
            if (!head || !this.repo.setServerTag(this.url, release.tag, head)) return "HTTP 422: Validation Failed";
            this.seen[`tags/${release.tag}`] = head;
        }
        this.releases.unshift(release);
        return null;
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
            const base = this.branches()[pr.base];
            if (base && this.repo.isAncestor(pr.headSha, base)) {
                pr.state = "merged";
                pr.mergedBy = ME;
                pr.viaPush = true;
                this.closeLinkedIssues(pr);
            } else if (!this.branches()[pr.head]) {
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
            this.execute(file, "push", ref.name, ref.isTag, sha, title);
        }
    }

    private triggerPullRequest(pr: PullRequest): void {
        const changed = this.diffOf(pr).map(file => file.path);
        for (const file of this.workflowsAt(pr.headSha)) {
            if (file.workflow && !triggeredByPullRequest(file.workflow, pr.base, changed)) continue;
            // A file GitHub cannot read is reported once, by the push that brought it.
            if (!file.workflow) continue;
            const title = raw(pr.title) || `#${pr.number}`;
            this.execute(file, "pull_request", pr.head, false, pr.headSha, title, {
                number: pr.number,
                base: pr.base,
            });
        }
    }

    private execute(
        file: WorkflowFile,
        event: RunEvent,
        refName: string,
        isTag: boolean,
        sha: string,
        title: string,
        pull?: { number: number; base: string },
    ): void {
        const run: WorkflowRun = {
            id: this.nextRun++,
            path: file.path,
            name: file.workflow?.name ?? file.path,
            event,
            refName,
            isTag,
            sha,
            pull,
            title,
            conclusion: "failure",
            jobs: [],
            invalid: file.error,
        };
        this.runs.push(run);
        if (file.workflow) this.perform(run, file.workflow);
    }

    /** Run the same file on the same commit again, with the secrets as they are now. */
    rerun(run: WorkflowRun): boolean {
        const workflow = this.workflowsAt(run.sha).find(f => f.path === run.path)?.workflow;
        if (workflow) this.perform(run, workflow);
        return workflow !== undefined;
    }

    private perform(run: WorkflowRun, workflow: Workflow): void {
        const { event, refName, isTag, sha, pull } = run;
        run.jobs = runWorkflow(workflow, {
            files: this.files(sha),
            event,
            refName,
            isTag,
            sha,
            pull,
            secrets: this.secrets,
            project: this.project,
            createRelease: (tag, generate) =>
                this.createRelease({
                    tag,
                    title: tag,
                    notes: generate ? { key: "gh.release.generated", vars: { tag } } : { raw: "" },
                    byWorkflow: true,
                }),
        });
        run.conclusion = run.jobs.some(job => job.conclusion === "failure") ? "failure" : "success";
    }
}
