"use client";

import { useState } from "react";
import {
    CircleCheck,
    CircleDot,
    CircleSlash,
    CircleX,
    GitMerge,
    GitPullRequest,
    KeyRound,
    PlayCircle,
    Tag,
    type LucideIcon,
} from "lucide-react";
import { ChatText } from "~/components/simulation/ChatText";
import type { LessonSession } from "~/github/session";
import type { Conclusion, PullRequest, WorkflowRun } from "~/github/types";
import { cn } from "~/lib/utils";
import { useGhT } from "./useGhT";
import { ME } from "~/github/platform";

/**
 * The GitHub side of the lesson: pull requests with their conversation, diff and checks, workflow
 * runs with their logs, issues, releases and secrets. It only shows; everything is done with `gh`
 * and `git` in the terminal.
 */

type Section = "pulls" | "actions" | "issues" | "releases" | "secrets";

const SECTIONS: { id: Section; icon: LucideIcon }[] = [
    { id: "pulls", icon: GitPullRequest },
    { id: "actions", icon: PlayCircle },
    { id: "issues", icon: CircleDot },
    { id: "releases", icon: Tag },
    { id: "secrets", icon: KeyRound },
];

const CONCLUSION: Record<Conclusion, { icon: LucideIcon; tone: string; key: string }> = {
    success: { icon: CircleCheck, tone: "text-gm-lime", key: "gh.ui.success" },
    failure: { icon: CircleX, tone: "text-gm-coral", key: "gh.ui.failure" },
    skipped: { icon: CircleSlash, tone: "text-gm-ink-dim", key: "gh.ui.skipped" },
};

function Status({ conclusion }: { conclusion: Conclusion }) {
    const { tg } = useGhT();
    const { icon: Icon, tone, key } = CONCLUSION[conclusion];
    return (
        <>
            <Icon className={cn("h-4 w-4 shrink-0", tone)} aria-hidden="true" />
            <span className="sr-only">{tg(key)}</span>
        </>
    );
}

function StatePill({ state }: { state: "open" | "merged" | "closed" }) {
    const { tg } = useGhT();
    const tone =
        state === "open"
            ? "border-gm-lime-edge text-gm-lime"
            : state === "merged"
              ? "border-gm-grape-hi text-gm-grape-hi"
              : "border-gm-line text-gm-ink-dim";
    return <span className={cn("gm-chip shrink-0", tone)}>{tg(`gh.ui.${state}`)}</span>;
}

const Empty = ({ text }: { text: string }) => (
    <p className="text-gm-ink-dim p-2 text-sm leading-relaxed">
        <ChatText text={text} />
    </p>
);

function Diff({ before, after }: { before?: string; after?: string }) {
    const a = before?.split("\n") ?? [];
    const b = after?.split("\n") ?? [];
    let start = 0;
    while (start < a.length && start < b.length && a[start] === b[start]) start++;
    let end = 0;
    while (end < a.length - start && end < b.length - start && a[a.length - 1 - end] === b[b.length - 1 - end]) end++;
    const rows = [
        ...a.slice(Math.max(0, start - 2), start).map(line => ({ sign: " ", line })),
        ...a.slice(start, a.length - end).map(line => ({ sign: "-", line })),
        ...b.slice(start, b.length - end).map(line => ({ sign: "+", line })),
        ...a.slice(a.length - end, a.length - end + 2).map(line => ({ sign: " ", line })),
    ];
    return (
        <pre dir="ltr" className="overflow-x-auto p-2 [font-family:var(--font-code)] text-xs leading-relaxed">
            {rows.map((row, i) => (
                <div
                    key={i}
                    className={
                        row.sign === "+"
                            ? "bg-gm-lime/10 text-gm-lime"
                            : row.sign === "-"
                              ? "bg-gm-coral/10 text-gm-coral"
                              : "text-gm-ink-dim"
                    }>
                    {row.sign} {row.line}
                </div>
            ))}
        </pre>
    );
}

function Pull({ session, pr }: { session: LessonSession; pr: PullRequest }) {
    const { tg, text } = useGhT();
    const { github } = session;
    const checks = github.checksOf(pr);
    const blocker = github.mergeBlocker(pr);
    return (
        <article className="gm-inset space-y-2 p-3">
            <header className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                    <StatePill state={pr.state} />
                    <h4 className="text-gm-ink min-w-0 text-sm font-semibold [overflow-wrap:anywhere]">
                        {text(pr.title)} <span className="text-gm-ink-dim">#{pr.number}</span>
                    </h4>
                </div>
                <p className="text-gm-ink-dim text-xs">
                    {tg(pr.author === ME ? "gh.ui.wantsToMergeYou" : "gh.ui.wantsToMerge", {
                        author: pr.author,
                        head: pr.headOwner ? `${pr.headOwner}:${pr.head}` : pr.head,
                        base: pr.base,
                    })}
                </p>
            </header>
            {text(pr.body) && (
                <p className="text-gm-ink-soft text-sm leading-relaxed">
                    <ChatText text={text(pr.body)} />
                </p>
            )}
            {[
                ...pr.reviews.map(r => ({
                    author: r.author,
                    body: r.body,
                    verb:
                        r.state === "approved"
                            ? "gh.ui.approved"
                            : r.state === "changes_requested"
                              ? "gh.ui.requestedChanges"
                              : "gh.ui.commented",
                })),
                ...pr.comments.map(c => ({ author: c.author, body: c.body, verb: "gh.ui.commented" })),
            ].map((entry, i) => (
                <div key={i} className="border-gm-line border-s-2 ps-2 text-sm">
                    <p className="text-gm-ink-dim text-xs">
                        {/* "You approved" is a different sentence from "Lena approved" in most languages. */}
                        {entry.author === ME ? (
                            <span className="text-gm-ink font-semibold">{tg(`${entry.verb}You`)}</span>
                        ) : (
                            <>
                                <span className="text-gm-ink font-semibold">{entry.author}</span> {tg(entry.verb)}
                            </>
                        )}
                    </p>
                    {text(entry.body) && (
                        <p className="text-gm-ink-soft leading-relaxed">
                            <ChatText text={text(entry.body)} />
                        </p>
                    )}
                </div>
            ))}
            <details className="group">
                <summary className="text-gm-ink-soft hover:text-gm-ink cursor-pointer text-sm font-semibold">
                    {tg("gh.ui.changes")} ({github.diffOf(pr).length})
                </summary>
                {github.diffOf(pr).map(file => (
                    <div key={file.path} className="border-gm-line mt-2 overflow-hidden rounded-lg border-2">
                        <p
                            dir="ltr"
                            className="bg-gm-deep text-gm-ink px-2 py-1 [font-family:var(--font-code)] text-xs">
                            {file.path}
                        </p>
                        <Diff before={file.before} after={file.after} />
                    </div>
                ))}
            </details>
            <ul className="space-y-1 text-sm">
                {checks.length === 0 && <li className="text-gm-ink-dim">{tg("gh.ui.checksNone")}</li>}
                {checks.flatMap(run =>
                    run.jobs.map(job => (
                        <li key={`${run.id}-${job.name}`} className="text-gm-ink-soft flex items-center gap-2">
                            <Status conclusion={job.conclusion} />
                            <span className="truncate">
                                {run.name} / {job.name} ({run.event})
                            </span>
                        </li>
                    )),
                )}
            </ul>
            {pr.state === "open" && (
                <p
                    className={cn(
                        "flex items-center gap-2 text-sm font-semibold",
                        blocker ? "text-gm-gold" : "text-gm-lime",
                    )}>
                    <GitMerge className="h-4 w-4 shrink-0" aria-hidden="true" />
                    {blocker && blocker !== "closed" ? tg(`gh.ui.blocked.${blocker}`) : tg("gh.ui.readyToMerge")}
                </p>
            )}
        </article>
    );
}

function Run({ run, open }: { run: WorkflowRun; open: boolean }) {
    return (
        <details className="gm-inset" open={open}>
            <summary className="flex cursor-pointer items-start gap-2 p-3 text-sm">
                <Status conclusion={run.conclusion} />
                <span className="min-w-0 flex-1">
                    <span className="text-gm-ink block truncate font-semibold">{run.title}</span>
                    <span className="text-gm-ink-dim block truncate text-xs">
                        {run.name} · {run.event} · {run.refName} · #{run.id}
                    </span>
                </span>
            </summary>
            <div className="border-gm-line space-y-2 border-t-2 p-3">
                {run.invalid && <p className="text-gm-coral text-sm">{run.invalid}</p>}
                {run.jobs.map(job => (
                    <details key={job.name} open={job.conclusion === "failure"}>
                        <summary className="text-gm-ink flex cursor-pointer items-center gap-2 text-sm font-semibold">
                            <Status conclusion={job.conclusion} />
                            {job.name}
                            {job.needs.length > 0 && (
                                <span className="text-gm-ink-dim text-xs font-normal">
                                    needs: {job.needs.join(", ")}
                                </span>
                            )}
                        </summary>
                        <ul className="mt-1 space-y-1 ps-6">
                            {job.steps.map((step, i) => (
                                <li key={i}>
                                    <details open={step.conclusion === "failure"}>
                                        <summary className="text-gm-ink-soft flex cursor-pointer items-center gap-2 text-sm">
                                            <Status conclusion={step.conclusion} />
                                            <span className="truncate">{step.name}</span>
                                        </summary>
                                        {step.log.length > 0 && (
                                            <pre
                                                dir="ltr"
                                                className="bg-gm-void text-gm-ink-soft mt-1 overflow-x-auto rounded-lg p-2 [font-family:var(--font-code)] text-xs leading-relaxed">
                                                {step.log.join("\n")}
                                            </pre>
                                        )}
                                    </details>
                                </li>
                            ))}
                        </ul>
                    </details>
                ))}
            </div>
        </details>
    );
}

export function RepoPanel({ session, initial }: { session: LessonSession; initial: Section }) {
    const { tg, text } = useGhT();
    const [section, setSection] = useState<Section>(initial);
    const { github } = session;
    const runs = [...github.runs].reverse();
    const counts: Record<Section, number> = {
        pulls: github.pulls.filter(p => p.state === "open").length,
        actions: runs.length,
        issues: github.issues.filter(i => i.state === "open").length,
        releases: github.releases.length,
        secrets: Object.keys(github.secrets).length,
    };

    return (
        <div className="space-y-2">
            <p dir="ltr" className="text-gm-ink-dim [font-family:var(--font-code)] text-xs">
                github.com/lumo/shop
            </p>
            {github.forked && (
                <p className="text-gm-ink-dim text-xs">
                    {tg("gh.ui.yourFork")}:{" "}
                    <span dir="ltr" className="[font-family:var(--font-code)]">
                        github.com/{ME}/shop
                    </span>
                </p>
            )}
            <div className="flex flex-wrap gap-1">
                {SECTIONS.map(({ id, icon: Icon }) => (
                    <button
                        key={id}
                        type="button"
                        aria-pressed={section === id}
                        onClick={() => setSection(id)}
                        className={cn(
                            "focus-visible:outline-gm-cyan inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg border-2 px-2.5 text-xs font-semibold focus-visible:outline-3 focus-visible:outline-offset-2",
                            section === id
                                ? "border-gm-grape-hi bg-gm-deep text-gm-ink"
                                : "border-gm-line text-gm-ink-dim hover:text-gm-ink",
                        )}>
                        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                        {tg(`gh.ui.${id}`)}
                        {counts[id] > 0 && <span className="tabular-nums">{counts[id]}</span>}
                    </button>
                ))}
            </div>

            {section === "pulls" &&
                (github.pulls.length === 0 ? (
                    <Empty text={tg("gh.ui.noPulls")} />
                ) : (
                    [...github.pulls].reverse().map(pr => <Pull key={pr.number} session={session} pr={pr} />)
                ))}
            {section === "actions" &&
                (runs.length === 0 ? (
                    <Empty text={tg("gh.ui.noRuns")} />
                ) : (
                    runs.map((run, i) => <Run key={run.id} run={run} open={i === 0} />)
                ))}
            {section === "issues" &&
                (github.issues.length === 0 ? (
                    <Empty text={tg("gh.ui.noIssues")} />
                ) : (
                    github.issues.map(issue => (
                        <article key={issue.number} className="gm-inset space-y-1 p-3">
                            <div className="flex flex-wrap items-center gap-2">
                                <StatePill state={issue.state} />
                                <h4 className="text-gm-ink text-sm font-semibold">
                                    {text(issue.title)} <span className="text-gm-ink-dim">#{issue.number}</span>
                                </h4>
                            </div>
                            <p className="text-gm-ink-soft text-sm leading-relaxed">
                                <ChatText text={text(issue.body)} />
                            </p>
                        </article>
                    ))
                ))}
            {section === "releases" &&
                (github.releases.length === 0 ? (
                    <Empty text={tg("gh.ui.noReleases")} />
                ) : (
                    github.releases.map(release => (
                        <article key={release.tag} className="gm-inset space-y-1 p-3">
                            <h4 className="text-gm-ink text-sm font-semibold">
                                {release.title}{" "}
                                <span className="gm-chip border-gm-lime-edge text-gm-lime">{release.tag}</span>
                            </h4>
                            <p className="text-gm-ink-soft text-sm">{text(release.notes)}</p>
                            {release.assets.length > 0 && (
                                <div className="text-gm-ink-dim text-xs">
                                    <p>{tg("gh.ui.assets")}</p>
                                    <ul dir="ltr" className="[font-family:var(--font-code)]">
                                        {release.assets.map(name => (
                                            <li key={name}>{name}</li>
                                        ))}
                                    </ul>
                                </div>
                            )}
                        </article>
                    ))
                ))}
            {section === "secrets" &&
                (Object.keys(github.secrets).length === 0 ? (
                    <Empty text={tg("gh.ui.noSecrets")} />
                ) : (
                    <ul className="gm-inset divide-gm-line divide-y-2">
                        {Object.keys(github.secrets).map(name => (
                            <li
                                key={name}
                                dir="ltr"
                                className="text-gm-ink flex justify-between p-3 [font-family:var(--font-code)] text-sm">
                                {name}
                                <span className="text-gm-ink-dim">***</span>
                            </li>
                        ))}
                    </ul>
                ))}
        </div>
    );
}
