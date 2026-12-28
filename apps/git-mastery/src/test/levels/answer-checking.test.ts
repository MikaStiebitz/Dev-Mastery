import { describe, expect, it, vi } from "vitest";
import { splitCommandRespectingQuotes } from "~/commands/base/CommandParser";
import { CommandProcessor } from "~/models/CommandProcessor";
import { FileSystem } from "~/models/FileSystem";
import { GitRepository } from "~/models/GitRepository";
import { LevelManager } from "~/models/LevelManager";
import { ProgressManager } from "~/models/ProgressManager";
import { didCommandFail } from "~/models/commandOutcome";

/**
 * Plays a level and says whether it counts as solved: wrong answers must not, other correct ways must.
 *
 * A step is a command, `[path, content]` for an edit in the editor, and `{hash:Message}` inside a
 * command stands for the id of the commit whose message starts with "Message".
 */
type Step = string | [path: string, content: string | Record<string, string>];

function play(level: string, steps: Step[]): boolean {
    vi.spyOn(console, "log").mockImplementation(() => {});
    const [stageId = "", levelText = ""] = level.split("/");
    const levelId = Number(levelText);
    const fileSystem = new FileSystem();
    const git = new GitRepository(fileSystem);
    const levelManager = new LevelManager();
    const processor = new CommandProcessor(fileSystem, git, new ProgressManager());
    levelManager.setupLevel(stageId, levelId, fileSystem, git);
    const current = levelManager.getLevel(stageId, levelId)!;
    current.completedRequirements = [];
    current.completedObjectives = [];

    for (const step of steps) {
        if (Array.isArray(step)) {
            const [path, content] = step;
            if (typeof content === "string") {
                fileSystem.writeFile(path, content);
            } else {
                // Rewrite the action in front of each commit whose subject is named.
                let text = fileSystem.getFileContents(path)!;
                for (const [subject, action] of Object.entries(content)) {
                    text = text.replace(new RegExp(`^\\w+( \\w+ ${subject})$`, "m"), `${action}$1`);
                }
                fileSystem.writeFile(path, text);
            }
        } else {
            const command = step.replace(/\{hash:([^}]+)\}/g, (_, message: string) => {
                const found = Object.entries(git.getCommits()).find(([, c]) => c.message.startsWith(message));
                return found![0].slice(0, 7);
            });
            // In the game a failed command never completes anything.
            if (didCommandFail(processor.processCommand(command), command)) continue;
            const [base = "", ...args] = splitCommandRespectingQuotes(processor.expandAlias(command).trim());
            levelManager.checkLevelCompletion(stageId, levelId, base, args, git);
        }
        levelManager.checkStateBasedRequirements(stageId, levelId, git, fileSystem);
    }

    return current.requirements.every(r => !r.id || current.completedRequirements!.includes(r.id));
}

const TODO = "/.git/rebase-merge/git-rebase-todo";

/** An edit of the interactive rebase todo list: the action for the line of each commit named. */
function todo(actions: Record<string, string>): Step {
    return [TODO, actions];
}

const CLONE = "git clone https://github.com/example/repo.git";
const LOGIN: [string, string] = ["/src/auth/login.js", "// merged\nfunction validateLogin() {\n  return true;\n}"];
const LOGIN_HALF: [string, string] = ["/src/auth/login.js", "// half\n=======\n>>>>>>> origin/main"];
const API: [string, string] = ["/src/api.js", "// merged"];
const API_HALF: [string, string] = ["/src/api.js", "a\n=======\nb\n>>>>>>> feature/rate-limit"];

const COMMIT = "git commit -m 'Retry failed payments'";
const TIDY = todo({ wip: "fixup", "Add debug logging": "drop", "fix typo": "fixup" });

const solved: [string, string, Step[]][] = [
    ["files/6", "read the history three ways", ["git log", "git log --oneline", "git log --stat"]],
    [
        "reset/6",
        "the steps the level asks for",
        ["git reset --soft HEAD~1", "git restore --staged .env", COMMIT, "git restore src/config.js"],
    ],
    [
        "reset/6",
        "the older spellings",
        ["git reset HEAD^ --soft", "git reset HEAD .env", COMMIT, "git checkout -- src/config.js"],
    ],
    ["reset/6", "rm --cached to unstage", ["git reset --soft HEAD~1", "git rm --cached .env", COMMIT, "git restore ."]],
    [
        "reset/6",
        "a mixed reset, which leaves nothing to unstage",
        ["git reset HEAD~1", "git add src/checkout.js src/retry.js", COMMIT, "git restore src/config.js"],
    ],
    [
        "reset/6",
        "the experiment thrown away first, then again at the end",
        [
            "git restore src/config.js",
            "git reset --soft HEAD~1",
            "git restore -S .env",
            COMMIT,
            "git restore src/config.js",
        ],
    ],
    [
        "reset/6",
        "a second try after the key file went back in",
        [
            "git reset --soft HEAD~1",
            COMMIT,
            "git reset --soft HEAD~1",
            "git restore --staged .env",
            COMMIT,
            "git restore src/config.js",
        ],
    ],
    ["rebase/6", "fixup and drop in one rebase", ["git rebase -i main", TIDY, "git rebase --continue"]],
    [
        "rebase/6",
        "squash, keeping the messages",
        [
            "git rebase -i HEAD~4",
            todo({ wip: "squash", "Add debug logging": "d", "fix typo": "s" }),
            "git rebase --continue",
        ],
    ],
    [
        "rebase/6",
        "drop first, fold in with a second rebase",
        [
            "git rebase -i main",
            todo({ "Add debug logging": "drop" }),
            "git rebase --continue",
            "git rebase -i main",
            todo({ wip: "fixup", "fix typo": "fixup" }),
            "git rebase --continue",
        ],
    ],
    ["intro/3", "cd into the clone", [CLONE, "cd repo"]],
    ["intro/3", "cd with an absolute path", [CLONE, "cd /repo"]],
    ["files/3", "git rm temp.txt", ["git rm temp.txt"]],
    ["merge/4", "git commit --no-edit", [API, "git add .", "git commit --no-edit"]],
    ["merge/4", "git merge --continue", [API, "git add .", "git merge --continue"]],
    ["reset/3", "reset to the good version", ["git log", "git reset --hard {hash:Version 2}"]],
    ["reset/5", "clean -df", ["git clean -n -d", "git clean -df", "git status"]],
    ["stash/1", "stash apply", ["git stash", "git switch hotfix", "git switch feature", "git stash apply"]],
    ["stash/3", "stash apply", ["git stash list", "git stash apply"]],
    [
        "workflow/4",
        "amend with a corrected message",
        ["git add .", "git commit --amend -m 'Fix login timeout'", "git push"],
    ],
    [
        "mastery/3",
        "start over after branching off the broken commit",
        [
            "git switch -c too-late",
            "git cherry-pick hotfix/checkout",
            "git switch -c emergency HEAD~3",
            "git cherry-pick hotfix/checkout",
            "git tag -a v2.1.1 -m fix",
            "git push origin v2.1.1",
        ],
    ],
];

const notSolved: [string, string, Step[]][] = [
    ["files/6", "only the plain log, twice", ["git log", "git log", "git log --stat"]],
    [
        "reset/6",
        "a hard reset that loses the work",
        ["git reset --hard HEAD~1", "git restore --staged .env", COMMIT, "git restore src/config.js"],
    ],
    ["reset/6", "the key file committed again", ["git reset --soft HEAD~1", COMMIT, "git restore src/config.js"]],
    [
        "reset/6",
        "the key file deleted instead of unstaged",
        ["git reset --soft HEAD~1", "git rm -f .env", COMMIT, "git restore src/config.js"],
    ],
    [
        "reset/6",
        "the experiment committed with -a",
        ["git reset --soft HEAD~1", "git restore --staged .env", "git commit -a -m retry", "git restore src/config.js"],
    ],
    [
        "reset/6",
        "the experiment left in the file",
        ["git reset --soft HEAD~1", "git restore --staged .env", COMMIT, "git restore --staged src/config.js"],
    ],
    ["rebase/6", "the todo list saved unchanged", ["git rebase -i main", "git rebase --continue"]],
    [
        "rebase/6",
        "the debug commit folded in instead of dropped",
        [
            "git rebase -i main",
            todo({ wip: "fixup", "Add debug logging": "fixup", "fix typo": "fixup" }),
            "git rebase --continue",
        ],
    ],
    [
        "rebase/6",
        "the typo fix dropped with the debug commit",
        [
            "git rebase -i main",
            todo({ wip: "fixup", "Add debug logging": "drop", "fix typo": "drop" }),
            "git rebase --continue",
        ],
    ],
    [
        "rebase/6",
        "dropped but not squashed",
        ["git rebase -i main", todo({ "Add debug logging": "drop" }), "git rebase --continue"],
    ],
    ["rebase/6", "the rebase given up", ["git rebase -i main", "git rebase --abort"]],
    ["rebase/6", "the branch thrown away", ["git rebase -i main", "git rebase --abort", "git reset --hard main"]],
    ["intro/3", "cd somewhere else", [CLONE, "cd /"]],
    ["files/3", "removing another file", ["git rm README.md"]],
    ["files/4", "renaming to another name", ["git mv src/app-config.js x.js", "git commit -m rename"]],
    ["merge/4", "half of the conflict markers left in", [API_HALF, "git add .", "git commit -m x"]],
    [
        "teamwork/2",
        "half of the conflict markers left in",
        ["git add .", "git commit -m x", "git pull", LOGIN_HALF, "git add .", "git commit -m y"],
    ],
    [
        "workflow/1",
        "pushing main instead of the branch",
        [
            "git switch -c feature/x",
            "git commit -am x",
            "git push origin main",
            "git switch main",
            "git merge feature/x",
        ],
    ],
    ["workflow/4", "amend that keeps the typo", ["git add .", "git commit --amend", "git push"]],
    ["reset/3", "reset to any other hash", ["git log", "git reset {hash:Attempted fix v3}"]],
    ["reset/5", "clean -x also deletes .env", ["git clean -n", "git clean -fdx", "git status"]],
    ["reset/5", "clean limited to src", ["git clean -n", "git clean -fd src", "git status"]],
    ["archaeology/4", "reset --hard instead of unstaging", ["git reset --hard", "git restore notes.md"]],
    [
        "mastery/3",
        "release from the broken commit",
        ["git switch -c x", "git cherry-pick hotfix/checkout", "git tag -a v2.1.1 -m fix", "git push --tags"],
    ],
    [
        "mastery/4",
        "amend without the notes",
        ["git add CHANGELOG.md", "git commit --amend -m x", "git tag -a v3 -m v3"],
    ],
];

describe("Answer checking", () => {
    it.each(solved)("%s accepts: %s", (level, _name, steps) => {
        expect(play(level, steps)).toBe(true);
    });

    it.each(notSolved)("%s rejects: %s", (level, _name, steps) => {
        expect(play(level, steps)).toBe(false);
    });

    it("teamwork/2 accepts the resolved merge", () => {
        const steps: Step[] = ["git add .", "git commit -m x", "git pull", LOGIN, "git add .", "git commit -m y"];
        expect(play("teamwork/2", steps)).toBe(true);
    });
});
