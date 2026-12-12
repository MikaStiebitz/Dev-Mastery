import { describe, it, expect } from "vitest";
import { FileSystem } from "~/models/FileSystem";
import { GitRepository } from "~/models/GitRepository";
import { LevelManager } from "~/models/LevelManager";
import { CommandProcessor } from "~/models/CommandProcessor";
import { ProgressManager } from "~/models/ProgressManager";
import { splitCommandRespectingQuotes } from "~/commands/base/CommandParser";
import { didCommandFail } from "~/models/commandOutcome";

/**
 * Levels must accept the other ways real Git offers to do the same thing: the long spelling of a
 * flag, `git merge --continue` instead of `git commit`, `git checkout -- <file>` instead of
 * `git restore`. Commands run the way the game runs them: a failed command counts for nothing,
 * and after every command the level's state-based requirements are checked too.
 */
function play(stageId: string, levelId: number, steps: (string | ((fs: FileSystem) => void))[]) {
    const fileSystem = new FileSystem();
    const gitRepository = new GitRepository(fileSystem);
    const levelManager = new LevelManager();
    const processor = new CommandProcessor(fileSystem, gitRepository, new ProgressManager());
    expect(levelManager.setupLevel(stageId, levelId, fileSystem, gitRepository)).toBe(true);

    let completed = false;
    for (const step of steps) {
        if (typeof step === "function") {
            step(fileSystem);
        } else {
            const output = processor.processCommand(step);
            expect(didCommandFail(output, step), `${step}\n${output.join("\n")}`).toBe(false);
            const [cmd, ...args] = splitCommandRespectingQuotes(step);
            if (levelManager.checkLevelCompletion(stageId, levelId, cmd ?? "", args, gitRepository)) completed = true;
        }
        if (levelManager.checkStateBasedRequirements(stageId, levelId, gitRepository, fileSystem)) completed = true;
    }
    return completed;
}

describe("levels accept equivalent real-Git commands", () => {
    it("stash/3 starts with stashes, so its hints work as written", () => {
        expect(play("stash", 3, ["git stash list", "git stash pop"])).toBe(true);
    });

    it("archaeology/4 accepts git reset <file> and git checkout -- <file>", () => {
        expect(play("archaeology", 4, ["git reset config.js", "git checkout -- notes.md"])).toBe(true);
    });

    it("workflow/4 accepts a bare git push once the branch tracks origin", () => {
        expect(play("workflow", 4, ["git add .", "git commit --amend -m 'Fix login timeout'", "git push"])).toBe(true);
    });

    it("remote/4 accepts --set-upstream for -u", () => {
        expect(
            play("remote", 4, [
                "git push --set-upstream origin login-form",
                "git add .",
                "git commit -m 'Polish login error messages'",
                "git push",
            ]),
        ).toBe(true);
    });

    it("teamwork/4 accepts --cached for --staged", () => {
        expect(
            play("teamwork", 4, ["git diff", "git add .", "git diff --cached", "git commit -m 'Add email validation'"]),
        ).toBe(true);
    });

    it("rebase/3 accepts --interactive for -i", () => {
        expect(play("rebase", 3, ["git rebase --interactive HEAD~3"])).toBe(true);
    });

    it("teamwork/1 notices an edit made between commands, not only one saved in the editor", () => {
        expect(
            play("teamwork", 1, [
                "git pull origin main",
                fs => fs.writeFile("/team.md", (fs.getFileContents("/team.md") ?? "") + "\n- New member added!"),
                "git switch -c feature/my-profile",
                "git add .",
                "git commit -m 'Add myself to the team'",
                "git push -u origin feature/my-profile",
            ]),
        ).toBe(true);
    });

    it("teamwork/2 can be resolved by taking their side with git checkout --theirs", () => {
        expect(
            play("teamwork", 2, [
                "git add .",
                "git commit -m 'My local changes'",
                "git pull",
                "git checkout --theirs src/auth/login.js",
                "git add src/auth/login.js",
                "git commit -m 'Resolve conflict'",
            ]),
        ).toBe(true);
    });

    it("merge/4 accepts git merge --continue to conclude the merge", () => {
        expect(
            play("merge", 4, [
                "git status",
                fs =>
                    fs.writeFile(
                        "/src/api.js",
                        "// API request handler\nconst RATE_LIMIT = 100;\nconst TIMEOUT_MS = 8000;\n\nmodule.exports = {};",
                    ),
                "git add .",
                "git merge --continue",
            ]),
        ).toBe(true);
    });
});

describe("levels judge what a command did, so other valid routes pass and no-ops do not", () => {
    const resolveApi = (fs: FileSystem) =>
        fs.writeFile("/src/api.js", "// API request handler\nconst RATE_LIMIT = 100;\nconst TIMEOUT_MS = 8000;\n");

    it("branches/6 accepts both branches deleted in one command, in either order or spelling", () => {
        expect(play("branches", 6, ["git branch -D feature/search-filters experiment/new-ui"])).toBe(true);
        expect(
            play("branches", 6, [
                "git branch --delete --force experiment/new-ui",
                "git branch -d feature/search-filters",
            ]),
        ).toBe(true);
    });

    it("merge/1 does not count `git merge main`, which merges nothing", () => {
        expect(play("merge", 1, ["git merge main"])).toBe(false);
        expect(play("merge", 1, ["git merge main", "git merge feature/user-auth"])).toBe(true);
    });

    it("merge/4 may skip the look at git status, but not the resolving", () => {
        expect(play("merge", 4, [resolveApi, "git add .", "git commit -m 'Resolve conflict'"])).toBe(true);
        expect(play("merge", 4, ["git status", "git add .", "git commit -m 'Keep the markers'"])).toBe(false);
    });

    it("reset/1 does not count soft resets that move nowhere", () => {
        expect(play("reset", 1, ["git reset --soft HEAD", "git reset --soft HEAD", "git reset --soft HEAD"])).toBe(
            false,
        );
    });

    it("reset/4 accepts reverting HEAD spelled as @ and without the editor", () => {
        expect(play("reset", 4, ["git log --oneline", "git revert --no-edit @"])).toBe(true);
    });

    it("rebase/1 does not count rebasing the branch onto itself", () => {
        expect(play("rebase", 1, ["git rebase feature"])).toBe(false);
    });

    it("stash/1 does not count `git stash list` as saving, and accepts checkout and `git switch -`", () => {
        expect(play("stash", 1, ["git stash list", "git checkout hotfix"])).toBe(false);
        expect(play("stash", 1, ["git stash", "git checkout hotfix", "git switch -", "git stash pop"])).toBe(true);
    });

    it("stash/2 does not count switching to main a second time as creating a branch", () => {
        expect(
            play("stash", 2, [
                "git stash",
                "git switch main",
                "git switch main",
                "git switch feature/old-task",
                "git stash pop",
            ]),
        ).toBe(false);
        expect(
            play("stash", 2, [
                "git stash",
                "git checkout main",
                "git checkout -b new-task",
                "git checkout feature/old-task",
                "git stash pop",
            ]),
        ).toBe(true);
    });

    it("archaeology/4 accepts restore -S and a bare git reset", () => {
        expect(play("archaeology", 4, ["git restore -S config.js", "git restore notes.md"])).toBe(true);
        expect(play("archaeology", 4, ["git reset", "git checkout notes.md"])).toBe(true);
    });

    it("advanced/1 accepts pushing the tag by name", () => {
        expect(
            play("advanced", 1, ["git tag -a v1.0.0 -m 'Release v1.0.0'", "git tag", "git push origin v1.0.0"]),
        ).toBe(true);
    });

    it("workflow/1 accepts git commit -a for add plus commit, and git switch - back to main", () => {
        expect(
            play("workflow", 1, [
                fs => fs.writeFile("/src/auth.js", "// Modified auth module\nfunction login() { return true; }"),
                "git checkout -b feature/auth",
                "git commit -am 'Add authentication'",
                "git push origin feature/auth",
                "git switch -",
                "git merge feature/auth",
            ]),
        ).toBe(true);
    });

    it("workflow/1 does not count merging main into main", () => {
        expect(
            play("workflow", 1, [
                fs => fs.writeFile("/src/auth.js", "// Modified auth module\nfunction login() { return true; }"),
                "git switch -c feature/auth",
                "git add .",
                "git commit -m 'Add authentication'",
                "git push origin feature/auth",
                "git switch main",
                "git merge main",
            ]),
        ).toBe(false);
    });

    it("mastery/1 is solved exactly the way its hints describe", () => {
        expect(
            play("mastery", 1, [
                "git merge feature/auth feature/payments feature/ui",
                "git status",
                fs =>
                    fs.writeFile(
                        "/src/utils/shared.js",
                        "// Shared utilities\nfunction formatDate(date) {\n  return date.toLocaleString();\n}",
                    ),
                "git add src/utils/shared.js",
                'git commit -m "Merge auth, payments and ui"',
            ]),
        ).toBe(true);
    });

    it("mastery/3 is solved exactly the way its hints describe", () => {
        expect(
            play("mastery", 3, [
                "git log --oneline",
                "git switch -c emergency-fix HEAD~2",
                "git cherry-pick hotfix/checkout",
                'git tag -a v2.1.1 -m "Emergency hotfix"',
                "git push --tags",
            ]),
        ).toBe(true);
    });

    it("workflow/2 is solved the way its hints describe, and needs the edit before git add", () => {
        const fix = (fs: FileSystem) =>
            fs.writeFile(
                "/src/payment.js",
                "// Payment processing\nfunction processPayment(data) {\n  return validate(data);\n}",
            );
        expect(
            play("workflow", 2, [
                "git switch -c hotfix/security-patch",
                fix,
                "git add .",
                'git commit -m "Validate payment input"',
                "git switch main",
                "git merge hotfix/security-patch",
            ]),
        ).toBe(true);
    });

    it("teamwork/2 accepts the repository-relative path its hints now use", () => {
        expect(
            play("teamwork", 2, [
                "git add src/auth/login.js",
                'git commit -m "My local changes"',
                "git pull origin main",
                "git checkout --theirs src/auth/login.js",
                "git add src/auth/login.js",
                'git commit -m "Resolve merge conflict"',
            ]),
        ).toBe(true);
    });
});
