import { didCommandFail } from "~/models/commandOutcome";
import { DEFAULT_BRANCH, ME, type GitHubPlatform, type MergeMethod } from "./platform";
import type { PullRequest, Text, WorkflowRun } from "./types";

/**
 * The GitHub CLI, the part the course uses, answering the way `gh` does in a script (no
 * interactive prompts: what it would ask for has to come as a flag).
 */

export interface GhContext {
    platform: GitHubPlatform;
    /** The branch checked out locally, or null (detached). */
    branch: string | null;
    /** Translate text that came from the lesson; what the player typed passes through. */
    text: (value: Text) => string;
    /** Run a local Git command, for `gh pr checkout`. */
    git: (command: string) => string[];
}

const ERRORS = new WeakSet<string[]>();

/** What `gh` prints when it exits with an error. */
function fail(...lines: string[]): string[] {
    ERRORS.add(lines);
    return lines;
}

/** Did this output of `runGh` report an error? */
export const ghFailed = (output: string[]): boolean => ERRORS.has(output);

const HELP = [
    "Work seamlessly with GitHub from the command line.",
    "",
    "CORE COMMANDS",
    "  auth:     status",
    "  issue:    list, view, create, close",
    "  pr:       create, list, view, diff, checks, checkout, review, merge",
    "  repo:     view",
    "",
    "GITHUB ACTIONS COMMANDS",
    "  run:      list, view, watch, rerun",
    "  secret:   list, set",
    "  workflow: list",
    "",
    "RELEASES",
    "  release:  list, view, create",
];

interface Args {
    words: string[];
    flags: Record<string, string>;
}

const VALUE_FLAGS: Record<string, string> = {
    "-t": "title",
    "-b": "body",
    "-B": "base",
    "-H": "head",
    "-n": "notes",
    "--title": "title",
    "--body": "body",
    "--base": "base",
    "--head": "head",
    "--notes": "notes",
    "--branch": "branch",
    "--state": "state",
    "-L": "limit",
    "--limit": "limit",
    "--workflow": "workflow",
    "--reviewer": "reviewer",
    "--assignee": "assignee",
    "--label": "label",
};

/** The short flags that mean something else for one command. */
const SHORT_FLAGS: Record<string, Record<string, string>> = {
    "pr create": { "-r": "--reviewer", "-a": "--assignee", "-l": "--label", "-d": "--draft" },
    "pr merge": { "-r": "--rebase" },
    "pr list": { "-s": "--state" },
    "issue list": { "-s": "--state" },
    "run list": { "-b": "--branch", "-w": "--workflow" },
};

const SWITCHES: Record<string, string> = {
    "-f": "fill",
    "--fill": "fill",
    "-a": "approve",
    "--approve": "approve",
    "-r": "request-changes",
    "--request-changes": "request-changes",
    "-c": "comment",
    "--comment": "comment",
    "--comments": "comments",
    "-m": "merge",
    "--merge": "merge",
    "-s": "squash",
    "--squash": "squash",
    "--rebase": "rebase",
    "-d": "delete-branch",
    "--delete-branch": "delete-branch",
    "--auto": "auto",
    "--log": "log",
    "--log-failed": "log-failed",
    "--generate-notes": "generate-notes",
    "--draft": "draft",
    "--exit-status": "exit-status",
    "--watch": "watch",
    "--failed": "failed",
};

function parse(args: string[], command: string): Args | { error: string } {
    const words: string[] = [];
    const flags: Record<string, string> = {};
    for (let i = 0; i < args.length; i++) {
        const token = args[i]!;
        const [typed, inline] = token.startsWith("--") && token.includes("=") ? splitOnce(token, "=") : [token, null];
        const name = SHORT_FLAGS[command]?.[typed] ?? typed;
        if (name === "-n" && command !== "release create") words.push(token);
        else if (VALUE_FLAGS[name]) {
            const value = inline ?? args[++i];
            if (value === undefined) return { error: `flag needs an argument: ${name}` };
            flags[VALUE_FLAGS[name]] = value;
        } else if (SWITCHES[name]) flags[SWITCHES[name]] = "true";
        else if (token.startsWith("-") && token.length > 1) return { error: `unknown flag: ${token}` };
        else words.push(token);
    }
    return { words, flags };
}

function splitOnce(token: string, separator: string): [string, string] {
    const at = token.indexOf(separator);
    return [token.slice(0, at), token.slice(at + 1)];
}

const mark = (run: Pick<WorkflowRun, "conclusion">) => (run.conclusion === "success" ? "✓" : "X");
const jobMark = (conclusion: string) => (conclusion === "success" ? "✓" : conclusion === "skipped" ? "-" : "X");
const short = (sha: string) => sha.slice(0, 7);

function findPull(ctx: GhContext, word: string | undefined): PullRequest | string {
    const { platform, branch } = ctx;
    if (word !== undefined) {
        const number = Number(word.replace(/^#/, "").replace(/^.*\/pull\//, ""));
        const pr = Number.isInteger(number) ? platform.pull(number) : platform.openPullFor(word);
        return pr ?? `GraphQL: Could not resolve to a PullRequest with the number of ${word}.`;
    }
    const own = [...platform.pulls].reverse().find(p => p.head === branch);
    return own ?? `no pull requests found for branch "${branch ?? "HEAD"}"`;
}

function reviewState(ctx: GhContext, pr: PullRequest): string {
    if (ctx.platform.changesRequested(pr)) return "Changes requested";
    if (ctx.platform.approvals(pr) > 0) return "Approved";
    return "Review required";
}

function checksSummary(ctx: GhContext, pr: PullRequest): string {
    const checks = ctx.platform.checksOf(pr);
    if (checks.length === 0) return "No checks";
    const failing = checks.filter(c => c.conclusion !== "success").length;
    return failing ? `${failing} failing, ${checks.length - failing} successful` : `${checks.length} successful`;
}

function prView(ctx: GhContext, pr: PullRequest): string[] {
    const lines = [
        `${ctx.text(pr.title)} #${pr.number}`,
        `${pr.state === "open" ? "Open" : pr.state === "merged" ? "Merged" : "Closed"} • ${pr.author} wants to merge ${ctx.platform.commitsOf(pr).length} commit(s) into ${pr.base} from ${pr.head}`,
        `Reviews: ${reviewState(ctx, pr)} • Checks: ${checksSummary(ctx, pr)}`,
        "",
        ctx.text(pr.body) || "No description provided.",
    ];
    for (const review of pr.reviews) {
        const verb =
            review.state === "approved"
                ? "approved"
                : review.state === "changes_requested"
                  ? "requested changes"
                  : "commented";
        lines.push("", `── ${review.author} ${verb}`, ctx.text(review.body));
    }
    for (const comment of pr.comments) lines.push("", `── ${comment.author} commented`, ctx.text(comment.body));
    lines.push("", `View this pull request on GitHub: https://github.com/lumo/shop/pull/${pr.number}`);
    return lines;
}

function diffLines(before: string | undefined, after: string | undefined): string[] {
    const a = before === undefined ? [] : before.split("\n");
    const b = after === undefined ? [] : after.split("\n");
    let start = 0;
    while (start < a.length && start < b.length && a[start] === b[start]) start++;
    let end = 0;
    while (end < a.length - start && end < b.length - start && a[a.length - 1 - end] === b[b.length - 1 - end]) end++;
    return [
        `@@ -${start + 1},${a.length - start - end} +${start + 1},${b.length - start - end} @@`,
        ...a.slice(Math.max(0, start - 2), start).map(line => ` ${line}`),
        ...a.slice(start, a.length - end).map(line => `-${line}`),
        ...b.slice(start, b.length - end).map(line => `+${line}`),
        ...a.slice(a.length - end, a.length - end + 2).map(line => ` ${line}`),
    ];
}

function pr(ctx: GhContext, sub: string | undefined, { words, flags }: Args): string[] {
    const { platform } = ctx;
    switch (sub) {
        case "create": {
            const head = flags.head ?? ctx.branch;
            const base = flags.base ?? DEFAULT_BRANCH;
            const branches = platform.branches();
            if (!head) return fail("could not determine the current branch");
            if (head === base)
                return fail(`head branch "${head}" is the same as base branch "${base}", cannot create a pull request`);
            if (!branches[head]) {
                return fail("aborted: you must first push the current branch to a remote, or use the --head flag");
            }
            if (!branches[base]) return fail(`could not find the base branch "${base}"`);
            const existing = platform.openPullFor(head);
            if (existing) {
                return fail(
                    `a pull request for branch "${head}" into branch "${existing.base}" already exists:`,
                    `https://github.com/lumo/shop/pull/${existing.number}`,
                );
            }
            if (platform.repo.revList([branches[head]!], [branches[base]!]).length === 0) {
                return fail(
                    `pull request create failed: GraphQL: No commits between ${base} and ${head} (createPullRequest)`,
                );
            }
            if (flags.title === undefined && !flags.fill) {
                return fail("must provide `--title` and `--body` (or `--fill`) when not running interactively");
            }
            const commit = platform.repo.getCommit(branches[head]!)!;
            const [subject = "", ...rest] = commit.message.split("\n");
            const opened = platform.openPull({
                title: { raw: flags.title ?? subject },
                body: { raw: flags.body ?? (flags.fill ? rest.join("\n").trim() : "") },
                head,
                base,
                author: ME,
            });
            return [
                "",
                `Creating pull request for ${head} into ${base} in lumo/shop`,
                "",
                `https://github.com/lumo/shop/pull/${opened.number}`,
            ];
        }
        case "list": {
            const state = flags.state ?? "open";
            const shown = platform.pulls.filter(p => state === "all" || p.state === state);
            if (shown.length === 0) return [`no ${state} pull requests in lumo/shop`];
            return [
                `Showing ${shown.length} of ${shown.length} ${state} pull requests in lumo/shop`,
                "",
                "ID    TITLE  BRANCH  AUTHOR",
                ...shown.map(p => `#${p.number}    ${ctx.text(p.title)}  ${p.head}  ${p.author}`),
            ];
        }
        case "view": {
            const found = findPull(ctx, words[0]);
            return typeof found === "string" ? fail(found) : prView(ctx, found);
        }
        case "diff": {
            const found = findPull(ctx, words[0]);
            if (typeof found === "string") return fail(found);
            return platform
                .diffOf(found)
                .flatMap(file => [
                    `diff --git a/${file.path} b/${file.path}`,
                    `--- ${file.before === undefined ? "/dev/null" : `a/${file.path}`}`,
                    `+++ ${file.after === undefined ? "/dev/null" : `b/${file.path}`}`,
                    ...diffLines(file.before, file.after),
                ]);
        }
        case "checkout": {
            const found = findPull(ctx, words[0]);
            if (typeof found === "string") return fail(found);
            ctx.git("git fetch");
            const output = ctx.git(`git switch ${found.head}`);
            return didCommandFail(output, "git switch") ? fail(...output) : output;
        }
        case "checks": {
            const found = findPull(ctx, words[0]);
            if (typeof found === "string") return fail(found);
            const checks = platform.checksOf(found);
            if (checks.length === 0) return fail(`no checks reported on the '${found.head}' branch`);
            const failing = checks.filter(c => c.conclusion !== "success").length;
            return [
                failing ? "Some checks were not successful" : "All checks were successful",
                `${failing} failing, ${checks.length - failing} successful`,
                "",
                ...checks.flatMap(run =>
                    run.invalid
                        ? [`X  ${run.name}  ${run.invalid}`]
                        : run.jobs.map(
                              job =>
                                  `${jobMark(job.conclusion)}  ${run.name}/${job.name} (${run.event})  run ${run.id}`,
                          ),
                ),
            ];
        }
        case "review": {
            const found = findPull(ctx, words[0]);
            if (typeof found === "string") return fail(found);
            const kinds = (["approve", "request-changes", "comment"] as const).filter(k => flags[k]);
            if (kinds.length !== 1) {
                return fail("--approve, --request-changes, or --comment required when not running interactively");
            }
            const kind = kinds[0]!;
            if (found.state !== "open") return fail(`pull request #${found.number} is already ${found.state}`);
            if (kind !== "comment" && found.author === ME) {
                return fail(
                    `failed to create review: GraphQL: Can not ${kind === "approve" ? "approve" : "request changes on"} your own pull request`,
                );
            }
            if (kind !== "approve" && !flags.body) return fail(`body required for ${kind} review`);
            found.reviews.push({
                author: ME,
                state: kind === "approve" ? "approved" : kind === "comment" ? "commented" : "changes_requested",
                body: { raw: flags.body ?? "" },
            });
            const done = kind === "approve" ? "Approved" : kind === "comment" ? "Reviewed" : "Requested changes to";
            return [`✓ ${done} pull request lumo/shop#${found.number}`];
        }
        case "merge": {
            const found = findPull(ctx, words[0]);
            if (typeof found === "string") return fail(found);
            const methods = (["merge", "squash", "rebase"] as const).filter(m => flags[m]);
            if (methods.length !== 1) {
                return fail("--merge, --rebase, or --squash required when not running interactively");
            }
            const blocker = platform.mergeBlocker(found);
            if (blocker === "closed") return [`! Pull request lumo/shop#${found.number} was already ${found.state}`];
            if (blocker) {
                const why = {
                    conflicts: "the merge commit cannot be cleanly created",
                    checks: "a required status check has not passed",
                    review: "at least 1 approving review is required",
                }[blocker];
                return fail(
                    `X Pull request lumo/shop#${found.number} is not mergeable: the base branch policy prohibits the merge.`,
                    `  ${why}`,
                );
            }
            const method: MergeMethod = methods[0]!;
            const title = ctx.text(found.title);
            const deleteBranch = Boolean(flags["delete-branch"]);
            platform.merge(found, method, deleteBranch, ME);
            const verb = { merge: "Merged", squash: "Squashed and merged", rebase: "Rebased and merged" }[method];
            return [
                `✓ ${verb} pull request lumo/shop#${found.number} (${title})`,
                ...(deleteBranch ? [`✓ Deleted remote branch ${found.head}`] : []),
            ];
        }
        default:
            return fail("Usage: gh pr <create|list|view|diff|checks|checkout|review|merge>");
    }
}

function issue(ctx: GhContext, sub: string | undefined, { words, flags }: Args): string[] {
    const { platform } = ctx;
    if (sub === "list") {
        const state = flags.state ?? "open";
        const shown = platform.issues.filter(i => state === "all" || i.state === state);
        if (shown.length === 0) return [`no ${state} issues in lumo/shop`];
        return [
            `Showing ${shown.length} of ${shown.length} ${state} issues in lumo/shop`,
            "",
            "ID    TITLE",
            ...shown.map(i => `#${i.number}    ${ctx.text(i.title)}`),
        ];
    }
    if (sub === "create") {
        if (!flags.title) return fail("must provide `--title` and `--body` when not running interactively");
        const created = platform.openIssue({
            title: { raw: flags.title },
            body: { raw: flags.body ?? "" },
            author: ME,
        });
        return [`https://github.com/lumo/shop/issues/${created.number}`];
    }
    if (sub === "view" || sub === "close") {
        const found = platform.issue(Number((words[0] ?? "").replace(/^#/, "")));
        if (!found) return fail(`GraphQL: Could not resolve to an issue with the number of ${words[0] ?? "?"}.`);
        if (sub === "close") {
            found.state = "closed";
            return [`✓ Closed issue lumo/shop#${found.number} (${ctx.text(found.title)})`];
        }
        return [
            `${ctx.text(found.title)} #${found.number}`,
            `${found.state === "open" ? "Open" : "Closed"} • opened by ${found.author}`,
            "",
            ctx.text(found.body),
        ];
    }
    return fail("Usage: gh issue <list|view|create|close>");
}

function findRun(ctx: GhContext, word: string | undefined): WorkflowRun | string {
    if (word === undefined) return ctx.platform.runs.at(-1) ?? "no runs found";
    return ctx.platform.runs.find(r => r.id === Number(word)) ?? `could not find any workflow run with ID ${word}`;
}

function runView(run: WorkflowRun, mode: "summary" | "log" | "log-failed"): string[] {
    const header = [
        `${mark(run)} ${run.refName} ${run.name} · ${run.id}`,
        `Triggered via ${run.event} • commit ${short(run.sha)}`,
    ];
    if (run.invalid) return [...header, "", `X This run could not start: ${run.invalid}`];
    if (mode === "summary") {
        return [
            ...header,
            "",
            "JOBS",
            ...run.jobs.flatMap(job => [
                `${jobMark(job.conclusion)} ${job.name}`,
                ...job.steps.map(step => `    ${jobMark(step.conclusion)} ${step.name}`),
            ]),
            "",
            run.conclusion === "failure"
                ? `To see what failed, try: gh run view ${run.id} --log-failed`
                : `To see the full log, try: gh run view ${run.id} --log`,
        ];
    }
    const lines = run.jobs.flatMap(job =>
        job.steps
            .filter(step => mode === "log" || step.conclusion === "failure")
            .flatMap(step => step.log.map(line => `${job.name}  ${step.name}  ${line}`)),
    );
    return lines.length > 0 ? lines : ["no failed steps"];
}

function actionsRun(ctx: GhContext, sub: string | undefined, { words, flags }: Args): string[] {
    const { platform } = ctx;
    if (sub === "list") {
        const runs = [...platform.runs]
            .reverse()
            .filter(r => !flags.branch || r.refName === flags.branch)
            .filter(r => !flags.workflow || r.name === flags.workflow || r.path.endsWith(`/${flags.workflow}`))
            .slice(0, Number(flags.limit) || 10);
        if (runs.length === 0) return ["no runs found"];
        return [
            "STATUS  TITLE  WORKFLOW  BRANCH  EVENT  ID",
            ...runs.map(r => `${mark(r)}  ${r.title}  ${r.name}  ${r.refName}  ${r.event}  ${r.id}`),
        ];
    }
    if (sub === "rerun") {
        const found = findRun(ctx, words[0]);
        if (typeof found === "string") return fail(found);
        if (!platform.rerun(found)) return fail(`run ${found.id} cannot be rerun; its workflow file may be broken`);
        return [`✓ Requested rerun of run ${found.id}`];
    }
    if (sub === "view" || sub === "watch") {
        const found = findRun(ctx, words[0]);
        if (typeof found === "string") return fail(found);
        return runView(found, flags["log-failed"] ? "log-failed" : flags.log ? "log" : "summary");
    }
    return fail("Usage: gh run <list|view|watch|rerun>");
}

function secret(ctx: GhContext, sub: string | undefined, { words, flags }: Args): string[] {
    const { platform } = ctx;
    if (sub === "set") {
        const name = words[0];
        if (!name) return fail("must pass name argument");
        if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(name) || /^GITHUB_/i.test(name)) {
            return fail(
                `HTTP 422: Secret names can only contain letters, numbers and underscores, and must not start with GITHUB_.`,
            );
        }
        if (!flags.body) return fail('provide the value with --body "..." (this terminal cannot prompt for it)');
        platform.secrets[name.toUpperCase()] = flags.body;
        return [`✓ Set Actions secret ${name.toUpperCase()} for lumo/shop`];
    }
    if (sub === "list") {
        const names = Object.keys(platform.secrets).sort();
        return names.length > 0 ? ["NAME  UPDATED", ...names.map(n => `${n}  now`)] : ["no secrets found"];
    }
    return fail("Usage: gh secret <list|set>");
}

function release(ctx: GhContext, sub: string | undefined, { words, flags }: Args): string[] {
    const { platform } = ctx;
    if (sub === "list") {
        if (platform.releases.length === 0) return ["no releases found"];
        return ["TITLE  TAG NAME", ...platform.releases.map(r => `${r.title}  ${r.tag}`)];
    }
    if (sub === "view") {
        const found = words[0] ? platform.releases.find(r => r.tag === words[0]) : platform.releases[0];
        return found ? [found.title, found.tag, "", ctx.text(found.notes)] : fail("release not found");
    }
    if (sub === "create") {
        const tag = words[0];
        if (!tag) return fail("tag required when not running interactively");
        const failure = platform.createRelease({
            tag,
            title: flags.title ?? tag,
            notes: flags["generate-notes"]
                ? { key: "gh.release.generated", vars: { tag } }
                : { raw: flags.notes ?? "" },
            byWorkflow: false,
        });
        return failure ? fail(failure) : [`https://github.com/lumo/shop/releases/tag/${tag}`];
    }
    return fail("Usage: gh release <list|view|create>");
}

/** Run `gh …`; `args` are the words after "gh", quotes already removed. */
export function runGh(ctx: GhContext, args: string[]): string[] {
    const [group, sub, ...rest] = args;
    if (!group || group === "help" || args.includes("--help")) return HELP;
    if (group === "--version" || group === "version") return ["gh version 2.x (simulated)"];
    if (group === "auth") {
        return ["github.com", `  ✓ Logged in to github.com account ${ME}`, "  - Git operations protocol: https"];
    }
    const parsed = parse(rest, `${group} ${sub ?? ""}`);
    if ("error" in parsed) return fail(parsed.error);
    if (group === "pr") return pr(ctx, sub, parsed);
    if (group === "issue") return issue(ctx, sub, parsed);
    if (group === "run") return actionsRun(ctx, sub, parsed);
    if (group === "secret") return secret(ctx, sub, parsed);
    if (group === "release") return release(ctx, sub, parsed);
    if (group === "repo" && sub === "view") {
        return ["lumo/shop", "The Lumo online shop.", "", `Default branch: ${DEFAULT_BRANCH}`];
    }
    if (group === "workflow" && sub === "list") {
        const files = ctx.platform.workflowsAt(ctx.platform.branches()[DEFAULT_BRANCH]);
        if (files.length === 0) return ["no workflows found"];
        return ["NAME  STATE  FILE", ...files.map(f => `${f.workflow?.name ?? f.path}  active  ${f.path}`)];
    }
    return fail(
        `unknown command "${[group, sub].filter(Boolean).join(" ")}" for "gh"`,
        "",
        "Run `gh help` for the list.",
    );
}
