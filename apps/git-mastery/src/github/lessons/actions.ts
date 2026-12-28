import { ME } from "../platform";
import { splitChainedCommands } from "~/commands/base/CommandParser";
import { evaluateCondition, hashFiles, runWorkflow, type ReleaseRequest } from "../runner";
import type { JobRun, WorkflowRun } from "../types";
import { triggeredByPullRequest, triggeredByPush, type Job, type Workflow } from "../workflow";
import type { Lesson, LessonState } from "../session";
import { taxOn100 } from "./checks";
import { CI_BASIC, CI_PATH, pushedBranch, team } from "./project";

/** Part two: GitHub Actions. From the first workflow to deployments, secrets and releases. */

const main = (s: LessonState, path: string) => s.github.fileOn("main", path) ?? "";
const ran = (s: LessonState, pattern: RegExp) => s.history.some(c => !c.failed && pattern.test(c.command));

/** The workflow in `path` as it is on main now. */
const onMain = (s: LessonState, path = CI_PATH): Workflow | undefined =>
    s.github.workflowsAt(s.github.branches().main).find(f => f.path === path)?.workflow;

/** The newest run of pushes to main. */
const lastMainRun = (s: LessonState): WorkflowRun | undefined =>
    [...s.github.runs].reverse().find(r => r.event === "push" && r.refName === "main" && !r.isTag);

/** Did a step run this command and pass? The log has every command as it was run, after "$ ". */
const succeeded = (job: JobRun, command: RegExp) =>
    job.steps.some(
        step => step.conclusion === "success" && step.log.some(l => l.startsWith("$ ") && command.test(l.slice(2))),
    );

const TEST = /^npm (test|t|run test)(\s|$)/;
const BUILD = /^npm run build(\s|$)/;
const DEPLOY = /^((bash|sh) )?(\.\/)?scripts\/deploy\.sh(\s|$)/;

const testedOk = (run: WorkflowRun | undefined) =>
    run?.conclusion === "success" && run.jobs.some(job => succeeded(job, TEST));

const firstWorkflow: Lesson = {
    id: "first-workflow",
    part: "actions",
    free: true,
    setup: b => {
        team(b);
        b.fs.mkdir("/.github");
        b.fs.mkdir("/.github/workflows");
    },
    goals: [
        {
            id: "file",
            check: s => s.github.workflowsAt(s.github.branches().main).some(f => f.workflow?.on.push !== undefined),
        },
        { id: "green", check: s => testedOk(lastMainRun(s)) },
        { id: "view", check: s => ran(s, /^gh run (view|watch)\b/) && testedOk(lastMainRun(s)) },
    ],
    hints: [
        { key: "gh.first-workflow.hint1", code: "nano .github/workflows/ci.yml" },
        { key: "gh.first-workflow.hint2", code: CI_BASIC.replace(/on:\n[\s\S]*?\njobs:/, "on: [push]\n\njobs:") },
        { key: "gh.first-workflow.hint3", code: 'git add .github\ngit commit -m "Add CI"\ngit push' },
        { key: "gh.first-workflow.hint4", code: "gh run list\ngh run view" },
    ],
    example: `on: [push]              # when it runs
jobs:
  test:                 # one job
    runs-on: ubuntu-latest
    steps:              # run from top to bottom
      - uses: actions/checkout@v7
      - run: npm test`,
};

const PRICE_BUG = `export function withTax(net) {
  return net * 1.9;
}
`;

const taxTest = (files: Record<string, string>) => {
    const source = files["src/price.js"];
    const got = source === undefined ? 119 : taxOn100(source);
    const ok = Math.abs(got - 119) < 0.005;
    const found = Number.isNaN(got) ? "something else" : String(Math.round(got * 100) / 100);
    return ok
        ? { ok, log: ["✓ withTax adds 19%", "✓ 12 tests passed"] }
        : {
              ok,
              log: [
                  "✗ withTax adds 19%",
                  `  src/price.js: expected withTax(100) to be 119, got ${found}`,
                  "1 test failed",
              ],
          };
};

const redBuild: Lesson = {
    id: "red-build",
    part: "actions",
    free: false,
    setup: b => {
        team(b, { [CI_PATH]: CI_BASIC }, { test: taxTest });
        b.github.rules = { requireChecks: true };
        pushedBranch(b, "add-tax", "Show prices with tax", "you", { "src/price.js": PRICE_BUG }, "add-tax");
        b.github.openPull({
            title: { raw: "Show prices with tax" },
            body: { raw: "" },
            head: "add-tax",
            base: "main",
            author: ME,
        });
    },
    goals: [
        { id: "log", check: s => ran(s, /^gh run view\b.*--log/) },
        {
            id: "green",
            check: s => s.github.pulls.some(p => s.github.checksOf(p).some(c => c.conclusion === "success")),
        },
        {
            id: "merge",
            check: s =>
                s.github.pulls.some(p => p.state === "merged") &&
                s.github.fileOn("main", "src/price.js") !== undefined &&
                taxTest(s.github.files(s.github.branches().main)).ok,
        },
    ],
    hints: [
        { key: "gh.red-build.hint1", code: "gh pr checks" },
        { key: "gh.red-build.hint2", code: "gh run view --log-failed" },
        { key: "gh.red-build.hint3", code: 'nano src/price.js\ngit commit -am "Tax is 19%"\ngit push' },
        { key: "gh.red-build.hint4", code: "gh pr checks\ngh pr merge --squash" },
    ],
};

const CI_EVERYTHING = CI_BASIC.replace(/on:\n[\s\S]*?\njobs:/, "on: push\n\njobs:");

/** Runs for pull requests into main and pushes of code to main, and for nothing else. */
const narrowed = (w: Workflow | undefined) =>
    w !== undefined &&
    triggeredByPush(w, { name: "main", isTag: false }, ["src/cart.js"]) &&
    !triggeredByPush(w, { name: "my-experiment", isTag: false }, ["src/cart.js"]) &&
    triggeredByPullRequest(w, "main", ["src/cart.js"]) &&
    !triggeredByPullRequest(w, "my-experiment", ["src/cart.js"]);

const triggers: Lesson = {
    id: "triggers",
    part: "actions",
    free: false,
    setup: b => {
        team(b, { [CI_PATH]: CI_EVERYTHING });
    },
    goals: [
        { id: "scope", check: s => narrowed(onMain(s)) },
        {
            id: "docs",
            check: s => {
                const w = onMain(s);
                return (
                    narrowed(w) &&
                    !triggeredByPush(w!, { name: "main", isTag: false }, ["README.md"]) &&
                    !triggeredByPush(w!, { name: "main", isTag: false }, ["docs/setup.md"])
                );
            },
        },
        {
            id: "pr",
            check: s =>
                s.github.runs.some(
                    r =>
                        r.event === "pull_request" &&
                        r.conclusion === "success" &&
                        narrowed(s.github.workflowsAt(r.sha).find(f => f.path === r.path)?.workflow),
                ),
        },
    ],
    hints: [
        { key: "gh.triggers.hint1", code: "nano .github/workflows/ci.yml" },
        {
            key: "gh.triggers.hint2",
            code: "on:\n  push:\n    branches: [main]\n    paths-ignore: ['**.md']\n  pull_request:\n    branches: [main]",
        },
        { key: "gh.triggers.hint3", code: 'git commit -am "Narrow CI triggers"\ngit push' },
        {
            key: "gh.triggers.hint4",
            code: 'git switch -c greeting\ntouch src/hello.js\ngit add .\ngit commit -m "Add greeting"\ngit push -u origin greeting\ngh pr create --fill',
        },
    ],
    example: `on:
  push:
    branches: [main]        # only pushes to main
    paths-ignore: ['**.md'] # not for docs alone
  pull_request:
    branches: [main]        # pull requests into main`,
};

const testedVersions = (run: WorkflowRun) =>
    new Set(
        run.jobs
            .filter(job => job.conclusion === "success" && succeeded(job, TEST))
            .flatMap(job => job.steps.flatMap(step => step.log))
            .map(line => /^node: v(\d+)/.exec(line)?.[1])
            .filter(Boolean),
    );

const matrix: Lesson = {
    id: "matrix",
    part: "actions",
    free: false,
    setup: b => {
        team(b, { [CI_PATH]: CI_BASIC });
    },
    goals: [
        { id: "matrix", check: s => onMain(s)!.jobs.some(job => Object.keys(job.matrix).length > 0) },
        {
            id: "green",
            check: s => {
                const run = lastMainRun(s);
                if (run?.conclusion !== "success") return false;
                const versions = testedVersions(run);
                return ["22", "24", "26"].every(v => versions.has(v));
            },
        },
    ],
    hints: [
        { key: "gh.matrix.hint1", code: "strategy:\n  matrix:\n    node: [22, 24, 26]" },
        { key: "gh.matrix.hint2", code: "node-version: ${{ matrix.node }}" },
        { key: "gh.matrix.hint3", code: 'git commit -am "Test on 22, 24 and 26"\ngit push\ngh run view' },
    ],
    example: `strategy:
  matrix:
    node: [22, 24]   # one job per value
steps:
  - uses: actions/setup-node@v7
    with:
      node-version: \${{ matrix.node }}`,
};

const jobRunning = (w: Workflow, command: RegExp): Job | undefined =>
    w.jobs.find(job =>
        job.steps.some(step =>
            (step.run ?? "")
                .split("\n")
                .flatMap(splitChainedCommands)
                .some(c => command.test(c)),
        ),
    );

/** Would the job run for this event? */
const runsFor = (job: Job, event: "push" | "pull_request", branch: string) =>
    !job.if ||
    evaluateCondition(
        job.if,
        {
            ctx: {
                files: {},
                event,
                refName: branch,
                isTag: false,
                sha: "",
                secrets: {},
                project: {},
                createRelease: () => null,
            },
            matrix: {},
            env: {},
        },
        false,
    );

const needsAll = (w: Workflow, job: Job, target: string): boolean =>
    job.needs.includes(target) || job.needs.some(n => needsAll(w, w.jobs.find(j => j.id === n)!, target));

const jobs: Lesson = {
    id: "jobs",
    part: "actions",
    free: false,
    setup: b => {
        team(b, { [CI_PATH]: CI_BASIC });
    },
    goals: [
        {
            id: "build",
            check: s => {
                const w = onMain(s)!;
                const build = jobRunning(w, BUILD);
                const test = jobRunning(w, TEST);
                return !!build && !!test && build !== test && needsAll(w, build, test.id);
            },
        },
        {
            id: "guard",
            check: s => {
                const w = onMain(s)!;
                const deploy = jobRunning(w, DEPLOY);
                const build = jobRunning(w, BUILD);
                return (
                    !!deploy &&
                    !!build &&
                    needsAll(w, deploy, build.id) &&
                    !runsFor(deploy, "pull_request", "my-feature") &&
                    runsFor(deploy, "push", "main")
                );
            },
        },
        {
            id: "green",
            check: s => {
                const run = lastMainRun(s);
                return run?.conclusion === "success" && run.jobs.some(job => succeeded(job, DEPLOY));
            },
        },
    ],
    hints: [
        {
            key: "gh.jobs.hint1",
            code: "build:\n  needs: test\n  runs-on: ubuntu-latest\n  steps:\n    - uses: actions/checkout@v7\n    - run: npm ci\n    - run: npm run build\n    - uses: actions/upload-artifact@v7\n      with:\n        name: dist\n        path: dist",
        },
        {
            key: "gh.jobs.hint2",
            code: "deploy:\n  needs: build\n  if: github.ref == 'refs/heads/main'\n  runs-on: ubuntu-latest\n  steps:\n    - uses: actions/checkout@v7\n    - uses: actions/download-artifact@v8\n      with:\n        name: dist\n        path: dist\n    - run: ./scripts/deploy.sh",
        },
        { key: "gh.jobs.hint3", code: 'git commit -am "Build and deploy"\ngit push\ngh run view' },
    ],
    example: `jobs:
  test: { ... }
  build:
    needs: test          # waits for test
  deploy:
    needs: build
    if: github.ref == 'refs/heads/main'`,
};

const usesNpmCache = (path: string) => /^(~|\/home\/runner)\/\.npm\/?$/.test(path);
const INSTALL = /^npm (ci|install|i)(\s|$)/;

/**
 * The cache step of a job that keeps what the install downloads, under a key that changes with the
 * lock file. `node_modules` counts too, although `npm ci` throws it away again.
 */
const dependencyCache = (s: LessonState, run: WorkflowRun, job: JobRun) => {
    const hash = hashFiles(s.github.files(run.sha), ["package-lock.json"]);
    return job.steps.find(
        step =>
            hash !== "" &&
            step.cache?.key.includes(hash) &&
            step.cache.paths.some(path => usesNpmCache(path) || /^(\.\/)?node_modules\/?$/.test(path)),
    )?.cache;
};

/** Successful runs on main in which some job passed the tests and `wanted` holds for it. */
const mainRunWith = (s: LessonState, wanted: (run: WorkflowRun, job: JobRun) => boolean) =>
    s.github.runs.some(
        run =>
            run.event !== "pull_request" &&
            run.refName === "main" &&
            run.conclusion === "success" &&
            run.jobs.some(job => succeeded(job, TEST) && wanted(run, job)),
    );

const cache: Lesson = {
    id: "cache",
    part: "actions",
    free: false,
    setup: b => {
        team(b, { [CI_PATH]: CI_BASIC });
    },
    goals: [
        { id: "cache", check: s => mainRunWith(s, (run, job) => dependencyCache(s, run, job) !== undefined) },
        {
            id: "hit",
            check: s =>
                mainRunWith(s, (run, job) => {
                    const found = dependencyCache(s, run, job);
                    // A restored node_modules only helps when the install is then left out.
                    return found?.hit === "exact" && (found.paths.some(usesNpmCache) || !succeeded(job, INSTALL));
                }),
        },
        {
            id: "log",
            check: s =>
                s.history.some(
                    c =>
                        /^gh run (view|watch)\b.*--log\b/.test(c.command) &&
                        c.output.some(line => line.includes("Cache restored from key")),
                ),
        },
    ],
    hints: [
        {
            key: "gh.cache.hint1",
            code: "- uses: actions/setup-node@v7\n  with:\n    node-version: 24\n    cache: npm",
        },
        { key: "gh.cache.hint2", code: 'git commit -am "Cache the npm download"\ngit push' },
        { key: "gh.cache.hint3", code: "gh run list\ngh run rerun 101" },
        { key: "gh.cache.hint4", code: "gh run view 101 --log" },
    ],
    example: `# what \`cache: npm\` does, spelled out
- uses: actions/cache@v6
  with:
    path: ~/.npm
    key: \${{ runner.os }}-npm-\${{ hashFiles('**/package-lock.json') }}
    restore-keys: \${{ runner.os }}-npm-`,
};

const OLD_TOKEN = "shp_live_OLD8f3k2";
const NEW_TOKEN = "shp_live_q7m4x9";

const CI_LEAKY = `name: Deploy
on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - run: npm ci
      - run: npm run build
      - run: ./scripts/deploy.sh
        env:
          DEPLOY_TOKEN: ${OLD_TOKEN}
`;

const secrets: Lesson = {
    id: "secrets",
    part: "actions",
    free: false,
    setup: b => {
        team(b, { [CI_PATH]: CI_LEAKY }, { deployToken: NEW_TOKEN });
    },
    goals: [
        { id: "secret", check: s => s.github.secrets.DEPLOY_TOKEN === NEW_TOKEN },
        {
            id: "clean",
            check: s =>
                !main(s, CI_PATH).includes(OLD_TOKEN) && /\$\{\{\s*secrets\.DEPLOY_TOKEN\s*\}\}/.test(main(s, CI_PATH)),
        },
        {
            id: "green",
            check: s => {
                const run = lastMainRun(s);
                return run?.conclusion === "success" && run.jobs.some(job => succeeded(job, DEPLOY));
            },
        },
    ],
    failures: [
        {
            id: "committed",
            // Every commit on GitHub counts: deleting the line in a later one does not take it back.
            when: s =>
                s.repo
                    .revList([...Object.values(s.github.branches()), ...Object.values(s.github.tags())])
                    .some(sha => Object.values(s.github.files(sha)).join("\n").includes(NEW_TOKEN)),
        },
    ],
    hints: [
        { key: "gh.secrets.hint1", code: `gh secret set DEPLOY_TOKEN --body "${NEW_TOKEN}"` },
        { key: "gh.secrets.hint2", code: "env:\n  DEPLOY_TOKEN: ${{ secrets.DEPLOY_TOKEN }}" },
        { key: "gh.secrets.hint3", code: "permissions:\n  contents: read" },
        {
            key: "gh.secrets.hint4",
            code: 'git commit -am "Read the deploy token from a secret"\ngit push\ngh run view',
        },
    ],
    example: `env:
  DEPLOY_TOKEN: \${{ secrets.DEPLOY_TOKEN }}   # masked as *** in logs`,
};

const DEPLOY_PATH = ".github/workflows/deploy.yml";
const DEPLOY_TARGETS = ["staging", "production"];

/** Where the successful deploy steps of a run went. */
const deployedTo = (run: WorkflowRun) =>
    run.jobs
        .flatMap(job => job.steps.filter(step => step.conclusion === "success").flatMap(step => step.log))
        .flatMap(line => {
            const host = /^Deployed to https:\/\/(staging\.)?shop\.lumo\.dev$/.exec(line);
            return host ? [host[1] ? "staging" : "production"] : [];
        });

const deployedByHand = (s: LessonState, target: string) =>
    s.github.runs.some(
        run =>
            run.event === "workflow_dispatch" &&
            run.refName === "main" &&
            run.conclusion === "success" &&
            run.inputs?.environment === target &&
            deployedTo(run).includes(target),
    );

const DEPLOY_WORKFLOW = `name: Deploy
on:
  workflow_dispatch:
    inputs:
      environment:
        description: Where to deploy
        type: choice
        options: [staging, production]
        default: staging

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - run: npm ci
      - run: npm run build
      - run: ./scripts/deploy.sh "$TARGET"
        env:
          TARGET: \${{ inputs.environment }}
`;

const manualRun: Lesson = {
    id: "manual-run",
    part: "actions",
    free: false,
    setup: b => {
        team(
            b,
            { [CI_PATH]: CI_BASIC, "scripts/deploy.sh": '#!/bin/sh\n./upload dist/ --to "$1"\n' },
            { deployTargets: DEPLOY_TARGETS },
        );
    },
    goals: [
        {
            id: "file",
            check: s =>
                s.github
                    .workflowsAt(s.github.branches().main)
                    .some(
                        f =>
                            f.workflow?.on.workflow_dispatch?.inputs.environment !== undefined &&
                            !s.github.runs.some(
                                run =>
                                    run.path === f.path &&
                                    run.event !== "workflow_dispatch" &&
                                    run.jobs.some(job =>
                                        job.steps.some(step => step.log.some(l => /deploy\.sh/.test(l))),
                                    ),
                            ),
                    ),
        },
        { id: "staging", check: s => deployedByHand(s, "staging") },
        { id: "production", check: s => deployedByHand(s, "production") },
    ],
    failures: [
        {
            id: "wrong-target",
            // Asked for one place, shipped to the other.
            when: s =>
                s.github.runs.some(
                    run =>
                        run.event === "workflow_dispatch" &&
                        DEPLOY_TARGETS.includes(String(run.inputs?.environment)) &&
                        deployedTo(run).some(target => target !== run.inputs!.environment),
                ),
        },
    ],
    hints: [
        { key: "gh.manual-run.hint1", code: `nano ${DEPLOY_PATH}` },
        { key: "gh.manual-run.hint2", code: DEPLOY_WORKFLOW },
        { key: "gh.manual-run.hint3", code: 'git add .github\ngit commit -m "Add manual deploy"\ngit push' },
        { key: "gh.manual-run.hint4", code: "gh workflow run deploy.yml -f environment=staging\ngh run view" },
        { key: "gh.manual-run.hint5", code: "gh workflow run deploy.yml -f environment=production" },
    ],
    example: `on:
  workflow_dispatch:        # started by hand
    inputs:
      environment:
        type: choice
        options: [staging, production]
# in a step:  \${{ inputs.environment }}`,
};

const RELEASE_PATH = ".github/workflows/release.yml";

const RELEASE_HINT = `name: Release
on:
  push:
    tags: ['v*']

permissions:
  contents: write

jobs:
  release:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - run: gh release create "$GITHUB_REF_NAME" --generate-notes
        env:
          GH_TOKEN: \${{ github.token }}
`;

const release: Lesson = {
    id: "release",
    part: "actions",
    free: false,
    setup: b => {
        team(b, { [CI_PATH]: CI_BASIC });
    },
    goals: [
        {
            id: "file",
            check: s =>
                s.github
                    .workflowsAt(s.github.branches().main)
                    .some(
                        f =>
                            f.workflow !== undefined &&
                            triggeredByPush(f.workflow, { name: "v1.0.0", isTag: true }, []) &&
                            !triggeredByPush(f.workflow, { name: "main", isTag: false }, ["src/cart.js"]),
                    ),
        },
        { id: "tag", check: s => "v1.0.0" in s.github.tags() },
        { id: "release", check: s => s.github.releases.some(r => r.tag === "v1.0.0" && r.byWorkflow) },
    ],
    failures: [{ id: "by-hand", when: s => s.github.releases.some(r => r.tag === "v1.0.0" && !r.byWorkflow) }],
    hints: [
        { key: "gh.release.hint1", code: `nano ${RELEASE_PATH}` },
        { key: "gh.release.hint2", code: RELEASE_HINT },
        { key: "gh.release.hint3", code: 'git add .github\ngit commit -m "Add release workflow"\ngit push' },
        { key: "gh.release.hint4", code: "git tag v1.0.0\ngit push origin v1.0.0\ngh release view v1.0.0" },
    ],
    example: `on:
  push:
    tags: ['v*']          # v1.0.0, v2.3.1, …
permissions:
  contents: write         # may create releases`,
};

const BUILT_FILES = ["app.js", "index.html"];
/** v1.1.0, or a later patch of it after a first try went wrong. */
const NEXT_VERSION = /^v1\.1\.\d+$/;
const hasBuild = (assets: readonly string[]) => BUILT_FILES.every(file => assets.includes(file));

/** Would pushing the tag `v1.1.0` publish the build with generated notes? A run nobody sees. */
function attachesBuild(s: LessonState, workflow: Workflow): boolean {
    const sha = s.github.branches().main!;
    const published: ReleaseRequest[] = [];
    const jobs = runWorkflow(workflow, {
        files: s.github.files(sha),
        event: "push",
        refName: "v1.1.0",
        isTag: true,
        sha,
        secrets: s.github.secrets,
        project: s.github.project,
        createRelease: request => {
            published.push(request);
            return null;
        },
    });
    const assets = published.flatMap(request => request.assets);
    return (
        jobs.every(job => job.conclusion !== "failure") &&
        published.some(request => request.generateNotes) &&
        hasBuild(assets)
    );
}

const releaseFiles: Lesson = {
    id: "release-files",
    part: "actions",
    free: false,
    setup: b => {
        team(b, { [CI_PATH]: CI_BASIC, [RELEASE_PATH]: RELEASE_HINT });
        b.type("git tag v1.0.0");
        b.type("git push origin v1.0.0");
        b.scrollback.length = 0;
        b.github.createRelease({
            tag: "v1.0.0",
            title: "v1.0.0",
            notes: { key: "gh.release.generated", vars: { tag: "v1.0.0" } },
            byWorkflow: true,
            assets: [],
        });
        b.live();
    },
    goals: [
        {
            id: "workflow",
            check: s =>
                s.github
                    .workflowsAt(s.github.branches().main)
                    .some(
                        f =>
                            f.workflow !== undefined &&
                            triggeredByPush(f.workflow, { name: "v1.1.0", isTag: true }, []) &&
                            !triggeredByPush(f.workflow, { name: "main", isTag: false }, ["src/cart.js"]) &&
                            attachesBuild(s, f.workflow),
                    ),
        },
        { id: "tag", check: s => Object.keys(s.github.tags()).some(tag => NEXT_VERSION.test(tag)) },
        {
            id: "release",
            check: s =>
                s.github.releases.some(
                    r => NEXT_VERSION.test(r.tag) && r.byWorkflow && "key" in r.notes && hasBuild(r.assets),
                ),
        },
    ],
    failures: [{ id: "by-hand", when: s => s.github.releases.some(r => NEXT_VERSION.test(r.tag) && !r.byWorkflow) }],
    hints: [
        { key: "gh.release-files.hint1", code: `nano ${RELEASE_PATH}` },
        {
            key: "gh.release-files.hint2",
            code: RELEASE_HINT.replace(
                / {6}- run: gh release create[\s\S]*$/,
                `      - uses: actions/setup-node@v7
        with:
          node-version: 24
      - run: npm ci
      - run: npm run build
      - uses: softprops/action-gh-release@v3
        with:
          files: dist/*
          generate_release_notes: true
`,
            ),
        },
        { key: "gh.release-files.hint3", code: 'git commit -am "Attach the build to releases"\ngit push' },
        { key: "gh.release-files.hint4", code: "git tag v1.1.0\ngit push origin v1.1.0\ngh release view v1.1.0" },
    ],
    example: `- run: npm run build
- uses: softprops/action-gh-release@v3   # a release for the pushed tag
  with:
    files: dist/*                        # attached for download
    generate_release_notes: true`,
};

export const actionsLessons: Lesson[] = [
    firstWorkflow,
    redBuild,
    triggers,
    matrix,
    jobs,
    cache,
    secrets,
    manualRun,
    release,
    releaseFiles,
];
