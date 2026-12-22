import { describe, expect, it } from "vitest";

import { getLesson } from "~/github/lessons";
import { comparesUpperCase, countsQuantity, taxOn100 } from "~/github/lessons/checks";
import { CI_BASIC, CI_PATH } from "~/github/lessons/project";
import { LessonSession } from "~/github/session";
import { matchesPattern, parseWorkflow } from "~/github/workflow";
import { ProgressManager } from "~/models/ProgressManager";
import { JOBS, RELEASE, SOLUTIONS } from "./solutions";

const open = (id: string) => new LessonSession(getLesson(id)!, new ProgressManager());

function run(session: LessonSession, ...commands: string[]): string {
    return commands.map(command => session.run(command).output.join("\n")).join("\n");
}

function save(session: LessonSession, path: string, content: string | ((old: string) => string)): void {
    const old = session.fileSystem.getFileContents(`/${path}`) ?? "";
    session.fileSystem.writeFile(`/${path}`, typeof content === "string" ? content : content(old));
    session.afterEdit();
}

const goal = (session: LessonSession, id: string) => session.goals().find(g => g.id === id)!.done;

/** Save a workflow on main, push it and return the session with its newest run. */
function pushWorkflow(session: LessonSession, content: string, path = CI_PATH) {
    save(session, path, content);
    run(session, "git add .", 'git commit -m "workflow"', "git push");
    return session.github.runs.at(-1)!;
}

describe("reading the player's code", () => {
    it.each([
        ["return CODES[code.toUpperCase()] ?? 0;", true],
        ["return CODES[code?.toUpperCase()] ?? 0;", true],
        ["code = code.toUpperCase();\n return CODES[code] ?? 0;", true],
        ["const key = String(code).toUpperCase();\n return CODES[key] ?? 0;", true],
        ["// code.toUpperCase()\n return CODES[code] ?? 0;", false],
        ["return CODES[code] ?? 0;\n code.toUpperCase();", false],
        ["return String(CODES[code]).toUpperCase();", false],
    ])("discount: %s", (source, ok) => expect(comparesUpperCase(source)).toBe(ok));

    it.each([
        ["items.reduce((sum, item) => sum + item.price * item.quantity, 0)", true],
        ["items.reduce((acc, i) => acc + i.quantity * i.price, 0)", true],
        ["items.reduce((sum, { price, quantity }) => sum + price * quantity, 0)", true],
        ["items.reduce((sum, item) => sum + item.price * (item.quantity ?? 1), 0)", true],
        ["for (const item of items) total += item.price * item.quantity;", true],
        ["items.map(i => i.price * i.quantity).reduce((a, b) => a + b, 0)", true],
        ["items.reduce((sum, item) => item.price * item.quantity, 0)", false],
        ["items.reduce((sum, item) => sum + item.price, 0) // price * quantity", false],
    ])("cart total: %s", (source, ok) => expect(countsQuantity(source)).toBe(ok));

    it.each([
        ["return net * 1.19;", 119],
        ["return 1.19 * net;", 119],
        ["return net + net * 0.19;", 119],
        ["return net * (1 + 0.19);", 119],
        ["const VAT = 0.19;\n return net + net * VAT;", 119],
        ["return Math.round(net * 119) / 100;", 119],
        ["return Number((net * 1.19).toFixed(2));", 119],
        ["return net * 1.9;", 190],
        ["return net * 0.19;", 19],
    ])("tax: %s", (body, result) => {
        expect(taxOn100(`export function withTax(net) {\n  ${body}\n}\n`)).toBeCloseTo(result, 6);
    });

    it("reads an arrow function", () => {
        expect(taxOn100("export const withTax = net => net * 1.19;\n")).toBeCloseTo(119, 6);
    });
});

describe("workflow files", () => {
    it.each([
        ["**.md", "README.md", true],
        ["**/*.md", "README.md", true],
        ["**/*.md", "docs/setup.md", true],
        ["*.md", "docs/setup.md", false],
        ["docs/**", "docs/a/b.md", true],
        ["v*", "v1.0.0", true],
        ["v[0-9]+.[0-9]+.[0-9]+", "v1.0.0", true],
        ["v[0-9]+.[0-9]+.[0-9]+", "v1.0", false],
    ])("pattern %s on %s", (pattern, value, ok) => expect(matchesPattern(pattern, value)).toBe(ok));

    const job = "jobs:\n  a:\n    runs-on: ubuntu-latest\n    steps:\n      - run: npm test\n";

    it.each([
        ["on:\n  push:\n  schedule:\n    - cron: '0 3 * * *'\n", true],
        ["on:\n  push:\n    branches: [main]\n    branches-ignore: [dev]\n", false],
        ["on:\n  push:\n    paths: [src/**]\n    paths-ignore: ['**.md']\n", false],
        ["on: psuh\n", false],
    ])("triggers: %s", (on, ok) => expect(parseWorkflow(on + job).ok).toBe(ok));

    it("rejects double quotes in an expression", () => {
        const quoted =
            "on: push\n" + job.replace("    runs-on", '    if: github.ref == "refs/heads/main"\n    runs-on');
        expect(parseWorkflow(quoted).ok).toBe(false);
    });
});

describe("the simulated runner", () => {
    it("skips a step with a plain `if` after a failed one", () => {
        const session = open("first-workflow");
        const steps = `      - run: npm ci\n      - run: npm test\n      - run: echo deploy\n        if: github.ref == 'refs/heads/main'\n`;
        const result = pushWorkflow(session, CI_BASIC.replace(/ {6}- run: npm ci\n {6}- run: npm test\n/, steps));
        expect(result.jobs[0]!.steps.at(-1)!.conclusion).toBe("success");
        const failing = pushWorkflow(session, CI_BASIC.replace("npm ci", "npm run nope").replace("npm test", "echo"));
        expect(failing.jobs[0]!.conclusion).toBe("failure");
    });

    it.each([
        ["a typo in an action", CI_BASIC.replace("actions/checkout", "actions/chekout")],
        ["a matrix value without ${{ }}", CI_BASIC.replace("node-version: 24", "node-version: matrix.node")],
    ])("fails on %s", (_name, source) => {
        expect(pushWorkflow(open("jobs"), source).conclusion).toBe("failure");
    });

    it("does not take an echo for a test run", () => {
        const session = open("first-workflow");
        pushWorkflow(session, CI_BASIC.replace("run: npm test", 'run: echo "npm test"'));
        expect(goal(session, "green")).toBe(false);
    });

    it("leaves a download without `path` out of dist/", () => {
        const result = pushWorkflow(
            open("jobs"),
            JOBS.replace(/(download-artifact@v8[\s\S]*?)\n {10}path: dist/, "$1"),
        );
        expect(result.conclusion).toBe("failure");
    });

    it.each([
        ["secrets.GITHUB_TOKEN", RELEASE.replace("github.token", "secrets.GITHUB_TOKEN"), "success"],
        ["no checkout", RELEASE.replace("      - uses: actions/checkout@v7\n", ""), "failure"],
        ["--repo before the tag", RELEASE.replace("create ", "create --repo ${{ github.repository }} "), "success"],
    ])("release with %s", (_name, source, conclusion) => {
        const session = open("release");
        save(session, ".github/workflows/release.yml", source);
        run(session, "git add .", 'git commit -m "release"', "git push", "git tag v1.0.0", "git push origin v1.0.0");
        expect(session.github.runs.at(-1)!.conclusion).toBe(conclusion);
    });

    it("gives a pull request run its merge ref", () => {
        const session = open("red-build");
        const log = session.github.runs.at(-1)!.jobs[0]!.steps[0]!.log.join("\n");
        expect(log).toContain("refs/pull/1/merge");
    });

    it("reruns a failed run with the secrets as they are now", () => {
        const session = open("secrets");
        save(session, CI_PATH, old => old.replace(/DEPLOY_TOKEN: \S+/, "DEPLOY_TOKEN: ${{ secrets.DEPLOY_TOKEN }}"));
        run(session, 'git commit -am "secret"', "git push");
        expect(session.github.runs.at(-1)!.conclusion).toBe("failure");
        run(session, 'gh secret set DEPLOY_TOKEN --body "shp_live_q7m4x9"', "gh run rerun 101");
        expect(session.status).toBe("solved");
    });
});

describe("lesson goals", () => {
    it("does not tick a goal for a gh command that failed", () => {
        const issues = open("issues");
        run(issues, "gh issue view 99");
        expect(goal(issues, "read")).toBe(false);
        const review = open("review-teammate");
        run(review, "gh pr diff");
        expect(goal(review, "read")).toBe(false);
    });

    it("counts only a rejected push of main as trying", () => {
        const session = open("protected-main");
        run(session, "git switch -c fix-typo", "git push -u origin fix-typo");
        expect(goal(session, "try")).toBe(false);
        run(session, "git switch main", "git push");
        expect(goal(session, "try")).toBe(true);
    });

    it("can be solved without ever pushing main", () => {
        const session = open("protected-main");
        run(session, ...SOLUTIONS["protected-main"]!.slice(1).map(String));
        expect(session.status).toBe("solved");
    });

    it("fails a merge done locally and pushed to main", () => {
        const session = open("first-pull-request");
        run(session, "git switch -c free-shipping");
        save(session, "src/shipping.js", "export const FREE_SHIPPING_FROM = 30;\n");
        run(session, 'git commit -am "30"', "git push -u origin free-shipping", "gh pr create --fill");
        run(session, "git switch main", "git merge free-shipping", "git push");
        expect(session.failure).toBe("direct-push");
    });

    it("notices a token that was committed and deleted again", () => {
        const session = open("secrets");
        save(session, "token.txt", "shp_live_q7m4x9\n");
        run(session, "git add .", 'git commit -m "oops"');
        run(session, "git rm token.txt", 'git commit -m "remove"', "git push");
        expect(session.failure).toBe("committed");
    });

    it("checks out a pull request with gh", () => {
        const session = open("review-feedback");
        run(session, "gh pr checkout 1");
        expect(session.gitRepository.getBranchName()).toBe("discount-codes");
    });

    it("does not accept a pull request filter for every base", () => {
        const session = open("triggers");
        pushWorkflow(session, CI_BASIC.replace("  pull_request:\n    branches: [main]\n", "  pull_request:\n"));
        expect(goal(session, "scope")).toBe(false);
    });
});
