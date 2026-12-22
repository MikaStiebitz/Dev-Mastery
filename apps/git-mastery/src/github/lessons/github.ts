import { ME } from "../platform";
import type { PullRequest } from "../types";
import type { Lesson, LessonState } from "../session";
import { comparesUpperCase, countsQuantity } from "./checks";
import { CI_BASIC, CI_PATH, pushedBranch, team } from "./project";

/** Part one: working with GitHub. Pull requests, reviews, issues and protected branches. */

const myPulls = (s: LessonState) => s.github.pulls.filter(p => p.author === ME && p.base === "main");
const merged = (s: LessonState) => myPulls(s).filter(p => p.state === "merged");
const main = (s: LessonState, path: string) => s.github.fileOn("main", path) ?? "";
const headFile = (s: LessonState, pr: PullRequest, path: string) => s.github.files(pr.headSha)[path] ?? "";
const ran = (s: LessonState, pattern: RegExp) => s.history.some(c => !c.failed && pattern.test(c.command));

/** Some branch on GitHub (or a pull request made from it) has this in the file. */
const onSomeBranch = (s: LessonState, path: string, wanted: RegExp) =>
    Object.keys(s.github.branches()).some(b => b !== "main" && wanted.test(s.github.fileOn(b, path) ?? "")) ||
    s.github.pulls.some(p => wanted.test(headFile(s, p, path)));

/** main moved although no pull request was merged on GitHub: somebody pushed straight to it. */
const pushedToMain = (s: LessonState) =>
    s.github.branches().main !== s.facts.start && !s.github.pulls.some(p => p.state === "merged" && !p.viaPush);

const firstPullRequest: Lesson = {
    id: "first-pull-request",
    part: "github",
    free: true,
    setup: b => {
        team(b);
    },
    goals: [
        { id: "change", check: s => onSomeBranch(s, "src/shipping.js", /FREE_SHIPPING_FROM\s*=\s*30\b/) },
        { id: "open", check: s => myPulls(s).length > 0 },
        {
            id: "merge",
            check: s => merged(s).length > 0 && /FREE_SHIPPING_FROM\s*=\s*30\b/.test(main(s, "src/shipping.js")),
        },
    ],
    failures: [{ id: "direct-push", when: pushedToMain }],
    hints: [
        { key: "gh.first-pull-request.hint1", code: "git switch -c free-shipping" },
        { key: "gh.first-pull-request.hint2", code: "nano src/shipping.js" },
        {
            key: "gh.first-pull-request.hint3",
            code: 'git add src/shipping.js\ngit commit -m "Free shipping from 30"\ngit push -u origin free-shipping',
        },
        {
            key: "gh.first-pull-request.hint4",
            code: 'gh pr create --title "Free shipping from 30" --body "Lena asked for it"',
        },
        { key: "gh.first-pull-request.hint5", code: "gh pr merge --merge" },
    ],
};

const DISCOUNT = `const CODES = { WELCOME: 10, SUMMER: 15 };

export function discount(code) {
  return CODES[code] ?? 0;
}
`;

const reviewFeedback: Lesson = {
    id: "review-feedback",
    part: "github",
    free: true,
    setup: b => {
        team(b);
        b.github.rules = { requiredApprovals: 1 };
        pushedBranch(b, "discount-codes", "Add discount codes", "you", { "src/discount.js": DISCOUNT });
        const pr = b.github.openPull({
            title: { raw: "Add discount codes" },
            body: { raw: "Customers can enter a code at checkout." },
            head: "discount-codes",
            base: "main",
            author: ME,
        });
        pr.reviews.push({
            author: "lena",
            state: "changes_requested",
            body: { key: "gh.review-feedback.msg.request" },
        });
        b.fact("head", pr.headSha);
    },
    goals: [
        {
            id: "fix",
            check: s => s.github.pulls.some(p => comparesUpperCase(headFile(s, p, "src/discount.js"))),
        },
        { id: "approval", check: s => s.github.pulls.some(p => s.github.approvals(p) > 0) },
        { id: "merge", check: s => merged(s).length > 0 && comparesUpperCase(main(s, "src/discount.js")) },
    ],
    reactions: [
        {
            id: "approve",
            when: s => s.github.pulls.some(p => comparesUpperCase(headFile(s, p, "src/discount.js"))),
            apply: s => {
                const text = { key: "gh.review-feedback.msg.approve" };
                s.github.pulls[0]!.reviews.push({ author: "lena", state: "approved", body: text });
                return { author: "lena", text };
            },
        },
        {
            id: "not-yet",
            when: s => {
                const pr = s.github.pulls[0]!;
                return pr.headSha !== s.facts.head && !comparesUpperCase(headFile(s, pr, "src/discount.js"));
            },
            apply: s => {
                const text = { key: "gh.review-feedback.msg.notYet" };
                s.github.pulls[0]!.comments.push({ author: "lena", body: text });
                return { author: "lena", text };
            },
        },
    ],
    failures: [{ id: "direct-push", when: pushedToMain }],
    hints: [
        { key: "gh.review-feedback.hint1", code: "gh pr view 1" },
        { key: "gh.review-feedback.hint2", code: "git switch discount-codes\nnano src/discount.js" },
        {
            key: "gh.review-feedback.hint3",
            code: 'git commit -am "Accept codes in any case"\ngit push',
        },
        { key: "gh.review-feedback.hint4", code: "gh pr merge 1 --squash" },
    ],
};

const CART = `export function total(items) {
  return items.reduce((sum, item) => sum + item.price, 0);
}
`;

const cartTest = (files: Record<string, string>) => {
    const ok = countsQuantity(files["src/cart.js"] ?? "");
    return ok
        ? { ok, log: ["✓ total() counts the quantity", "✓ 12 tests passed"] }
        : { ok, log: ["✗ total() counts the quantity", "  expected 30, got 10", "1 test failed"] };
};

const issues: Lesson = {
    id: "issues",
    part: "github",
    free: false,
    setup: b => {
        team(b, { "src/cart.js": CART, [CI_PATH]: CI_BASIC.replace("      - run: npm test\n", "") });
        b.github.skipNumbers(12);
        b.github.openIssue({
            title: { key: "gh.issues.msg.title" },
            body: { key: "gh.issues.msg.body" },
            author: "tom",
        });
    },
    goals: [
        { id: "read", check: s => ran(s, /^gh issue view\b/) },
        { id: "fix", check: s => cartTest(s.github.files(s.github.branches().main)).ok && merged(s).length > 0 },
        { id: "closed", check: s => s.github.issue(12)?.closedBy !== undefined },
    ],
    failures: [
        { id: "direct-push", when: pushedToMain },
        {
            id: "closed-by-hand",
            when: s => s.github.issue(12)?.state === "closed" && !cartTest(s.github.files(s.github.branches().main)).ok,
        },
        {
            id: "merged-unlinked",
            when: s => s.github.issue(12)?.state === "open" && cartTest(s.github.files(s.github.branches().main)).ok,
        },
    ],
    hints: [
        { key: "gh.issues.hint1", code: "gh issue list\ngh issue view 12" },
        { key: "gh.issues.hint2", code: "git switch -c fix-cart-total\nnano src/cart.js" },
        { key: "gh.issues.hint3", code: "sum + item.price * item.quantity" },
        {
            key: "gh.issues.hint4",
            code: 'git commit -am "Count the quantity"\ngit push -u origin fix-cart-total\ngh pr create --title "Count the quantity" --body "Closes #12"\ngh pr merge --squash',
        },
    ],
};

const BULK_BUG = `export function bulkPrice(price, quantity) {
  if (quantity >= 10) return price * 0.1;
  return price;
}
`;

const bulkFixed = (source: string) => /price\s*\*\s*0\.9\b/.test(source);

const reviewTeammate: Lesson = {
    id: "review-teammate",
    part: "github",
    free: false,
    setup: b => {
        team(b, { [CI_PATH]: CI_BASIC });
        b.github.rules = { requiredApprovals: 1, requireChecks: true };
        b.github.skipNumbers(7);
        pushedBranch(b, "bulk-discount", "Add 10% bulk discount", "Tom", { "src/bulk.js": BULK_BUG });
        b.github.openPull({
            title: { raw: "Add 10% bulk discount" },
            body: { key: "gh.review-teammate.msg.body" },
            head: "bulk-discount",
            base: "main",
            author: "tom",
        });
    },
    goals: [
        { id: "read", check: s => ran(s, /^gh pr diff\b/) },
        {
            id: "request",
            check: s => s.github.pull(7)!.reviews.some(r => r.author === ME && r.state === "changes_requested"),
        },
        { id: "approve", check: s => s.github.pull(7)!.reviews.some(r => r.author === ME && r.state === "approved") },
        { id: "merge", check: s => s.github.pull(7)!.state === "merged" && bulkFixed(main(s, "src/bulk.js")) },
    ],
    reactions: [
        {
            id: "fix",
            when: s => s.github.pull(7)!.reviews.some(r => r.author === ME && r.state === "changes_requested"),
            apply: s => {
                const current = s.github.branches()["bulk-discount"]!;
                const tip = s.repo.writeCommit({
                    tree: { ...s.github.files(current), "src/bulk.js": BULK_BUG.replace("0.1", "0.9") },
                    parents: [current],
                    message: "Charge 90%, not 10%",
                    author: { name: "Tom", email: "tom@lumo.dev" },
                });
                s.repo.setServerBranch(s.github.url, "bulk-discount", tip);
                const text = { key: "gh.review-teammate.msg.fixed" };
                s.github.pull(7)!.comments.push({ author: "tom", body: text });
                return { author: "tom", text };
            },
        },
    ],
    failures: [
        {
            id: "approved-bug",
            when: s => {
                const pr = s.github.pull(7)!;
                const approved = pr.reviews.some(r => r.author === ME && r.state === "approved");
                return approved && !bulkFixed(headFile(s, pr, "src/bulk.js"));
            },
        },
    ],
    hints: [
        { key: "gh.review-teammate.hint1", code: "gh pr list\ngh pr view 7\ngh pr diff 7" },
        { key: "gh.review-teammate.hint2" },
        {
            key: "gh.review-teammate.hint3",
            code: 'gh pr review 7 --request-changes --body "10 or more should cost 90%, not 10%"',
        },
        { key: "gh.review-teammate.hint4", code: "gh pr diff 7\ngh pr review 7 --approve\ngh pr merge 7 --squash" },
    ],
};

const BUTTON = `export const checkoutLabel = "Procced to checkout";\n`;

const protectedMain: Lesson = {
    id: "protected-main",
    part: "github",
    free: false,
    setup: b => {
        team(b, { "src/labels.js": BUTTON, [CI_PATH]: CI_BASIC });
        b.protect("main");
        b.github.rules = { requirePullRequest: true, requireChecks: true };
        // Yesterday's work, committed on main before anyone said main was protected.
        b.commit("Fix typo on the checkout button", {
            author: "you",
            hoursAgo: 1,
            files: { "src/labels.js": BUTTON.replace("Procced", "Proceed") },
        });
    },
    goals: [
        {
            id: "try",
            // A player who goes straight to the branch has nothing left to push to main: not stuck.
            check: s => s.history.some(c => c.output.some(line => line.includes("GH006"))) || merged(s).length > 0,
        },
        { id: "merge", check: s => merged(s).length > 0 && /Proceed/.test(main(s, "src/labels.js")) },
        {
            id: "sync",
            check: s => merged(s).length > 0 && s.repo.getBranchTip("main") === s.github.branches().main,
        },
    ],
    hints: [
        { key: "gh.protected-main.hint1", code: "git push" },
        { key: "gh.protected-main.hint2", code: "git switch -c fix-typo\ngit push -u origin fix-typo" },
        { key: "gh.protected-main.hint3", code: "gh pr create --fill\ngh pr checks\ngh pr merge --squash" },
        { key: "gh.protected-main.hint4", code: "git switch main\ngit fetch\ngit reset --hard origin/main" },
    ],
};

export const githubLessons: Lesson[] = [firstPullRequest, reviewFeedback, issues, reviewTeammate, protectedMain];
