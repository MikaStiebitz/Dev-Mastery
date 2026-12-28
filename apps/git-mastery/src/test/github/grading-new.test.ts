import { describe, expect, it } from "vitest";

import { getLesson } from "~/github/lessons";
import { keepsBothChanges } from "~/github/lessons/checks";
import { CI_BASIC, CI_PATH } from "~/github/lessons/project";
import { LessonSession } from "~/github/session";
import { parseWorkflow } from "~/github/workflow";
import { ProgressManager } from "~/models/ProgressManager";
import { CACHED, DEPLOY, RELEASE_FILES, RESOLVED } from "./solutions";

const open = (id: string) => new LessonSession(getLesson(id)!, new ProgressManager());

function run(session: LessonSession, ...commands: string[]): string {
    return commands.map(command => session.run(command).output.join("\n")).join("\n");
}

function save(session: LessonSession, path: string, content: string | ((old: string) => string)): void {
    const old = session.fileSystem.getFileContents(`/${path}`) ?? "";
    session.fileSystem.writeFile(`/${path}`, typeof content === "string" ? content : content(old));
    session.afterEdit();
}

const done = (session: LessonSession) =>
    session
        .goals()
        .filter(g => g.done)
        .map(g => g.id);

/** Save a file, commit everything and push. */
function ship(session: LessonSession, path: string, content: string, message = "change"): string {
    save(session, path, content);
    return run(session, "git add .", `git commit -m "${message}"`, "git push");
}

const lastRun = (session: LessonSession) => session.github.runs.at(-1)!;
const logOf = (session: LessonSession) =>
    lastRun(session)
        .jobs.flatMap(job => job.steps.flatMap(step => step.log))
        .join("\n");

describe("resolving a merge conflict in a pull request", () => {
    const start = () => {
        const session = open("merge-conflict");
        run(session, "git fetch", "git merge origin/main");
        return session;
    };
    const finish = (session: LessonSession, content: string) => {
        save(session, "src/shipping.js", content);
        return run(session, "git add src/shipping.js", 'git commit -m "Merge main"', "git push");
    };

    it("starts blocked: gh says why, and no workflow runs for new pushes", () => {
        const session = open("merge-conflict");
        expect(session.github.mergeBlocker(session.github.pull(1)!)).toBe("conflicts");
        expect(run(session, "gh pr merge --merge")).toContain("the merge commit cannot be cleanly created");
        const runs = session.github.runs.length;
        run(session, "touch notes.txt", "git add .", 'git commit -m "notes"', "git push");
        expect(session.github.runs).toHaveLength(runs);
        expect(done(session)).toEqual([]);
    });

    it("really is a conflict for Git too", () => {
        const session = open("merge-conflict");
        expect(run(session, "git fetch", "git merge origin/main")).toContain("CONFLICT");
    });

    it("accepts a rebase and a forced push", () => {
        const session = open("merge-conflict");
        run(session, "git fetch", "git rebase origin/main");
        save(session, "src/shipping.js", RESOLVED);
        run(session, "git add src/shipping.js", "git rebase --continue", "git push --force-with-lease");
        run(session, "gh pr merge --squash");
        expect(session.status).toBe("solved");
    });

    it("accepts git pull with a merge", () => {
        const session = open("merge-conflict");
        run(session, "git pull --no-rebase origin main");
        finish(session, RESOLVED);
        // As on GitHub: the clash is still in the commits, so they cannot be replayed one by one.
        expect(run(session, "gh pr merge --rebase")).toContain("This branch can't be rebased");
        expect(session.status).toBe("playing");
        run(session, "gh pr merge --merge");
        expect(session.status).toBe("solved");
    });

    it("accepts a fresh branch from main with both changes and a new pull request", () => {
        const session = open("merge-conflict");
        run(session, "git fetch", "git switch -c again origin/main");
        save(session, "src/shipping.js", RESOLVED);
        run(session, 'git commit -am "30"', "git push -u origin again", "gh pr create --fill", "gh pr merge --merge");
        expect(session.status).toBe("solved");
    });

    it("fails when your side wins and Tom's price is lost", () => {
        const session = start();
        finish(session, "export const FREE_SHIPPING_FROM = 30;\nexport const SHIPPING_COST = 4.9;\n");
        expect(done(session)).toEqual(["checks"]);
        run(session, "gh pr merge --merge");
        expect(session.failure).toBe("lost-change");
    });

    it("fails when their side wins and your limit is lost", () => {
        const session = start();
        finish(session, "export const FREE_SHIPPING_FROM = 50;\nexport const SHIPPING_COST = 5.9;\n");
        run(session, "gh pr merge --merge");
        expect(session.failure).toBe("lost-change");
    });

    it("keeps committed conflict markers out of main with a red check", () => {
        const session = start();
        run(session, "git add src/shipping.js", 'git commit -m "oops"', "git push");
        expect(lastRun(session).conclusion).toBe("failure");
        expect(run(session, "gh pr merge --merge")).toContain("required status check");
        expect(done(session)).toEqual([]);
        finish(session, RESOLVED);
        run(session, "gh pr merge --merge");
        expect(session.status).toBe("solved");
    });

    it("fails a merge done locally and pushed to main", () => {
        const session = start();
        finish(session, RESOLVED);
        run(session, "git switch main", "git pull", "git merge free-shipping-30", "git push");
        expect(session.failure).toBe("direct-push");
    });

    it.each([
        [RESOLVED, true],
        ["export const SHIPPING_COST = 5.90;\nexport const FREE_SHIPPING_FROM = 30; // was 50\n", true],
        [`${RESOLVED}export const FREE_SHIPPING_FROM = 50;\n`, false],
        ["export const FREE_SHIPPING_FROM = 30;\n// SHIPPING_COST = 5.9\n", false],
        [`<<<<<<< HEAD\n${RESOLVED}=======\n>>>>>>> origin/main\n`, false],
    ])("reads the resolution %#", (source, ok) => expect(keepsBothChanges(source)).toBe(ok));
});

describe("contributing from a fork", () => {
    const fix = (session: LessonSession, branch = "fix-greeting") => {
        run(session, `git switch -c ${branch}`);
        save(session, "src/greeting.js", old => old.replace("Welcom ", "Welcome "));
        run(session, 'git commit -am "Fix the greeting"');
    };
    const pull = 'gh pr create --title "Fix" --body "Typo"';

    it("turns down a push to the original, and to a fork that does not exist yet", () => {
        const session = open("fork");
        fix(session);
        const main = session.github.branches();
        expect(run(session, "git push -u origin fix-greeting")).toContain("403");
        expect(session.github.branches()).toEqual(main);
        run(session, "git remote add mine https://github.com/you/shop.git");
        expect(run(session, "git push mine fix-greeting")).toContain("Repository not found");
        expect(run(session, "gh secret set X --body y")).toContain("403");
        expect(run(session, "gh release create v9")).toContain("403");
    });

    it("renames origin to upstream and points origin at the fork", () => {
        const session = open("fork");
        expect(run(session, "gh repo fork --remote")).toContain("Renamed remote origin to upstream");
        expect(session.gitRepository.getRemotes()).toEqual({
            origin: "https://github.com/you/shop.git",
            upstream: "https://github.com/lumo/shop.git",
        });
        expect(run(session, "git push upstream main")).toContain("403");
        expect(run(session, "gh repo fork")).toContain("already exists");
    });

    it("works with a remote added by hand, and with git commands to sync", () => {
        const session = open("fork");
        run(session, "gh repo fork", "git remote add mine https://github.com/you/shop.git");
        fix(session);
        run(session, "git push -u mine fix-greeting");
        expect(run(session, pull)).toContain("you:fix-greeting into main in lumo/shop");
        expect(session.github.pulls[0]!.state).toBe("merged");
        run(session, "git switch main", "git pull", "git push mine main");
        expect(session.status).toBe("solved");
    });

    it("accepts --head you:branch and gh repo sync without an argument", () => {
        const session = open("fork");
        run(session, "gh repo fork --remote");
        fix(session);
        run(session, "git push -u origin fix-greeting", "git switch main", `${pull} --head you:fix-greeting`);
        expect(run(session, "gh repo sync")).toContain("to local repository");
        expect(done(session)).not.toContain("sync");
        run(session, "git push origin main");
        expect(session.status).toBe("solved");
    });

    it("does not let you merge your own pull request into the original", () => {
        const session = open("fork");
        run(session, "gh repo fork --remote");
        run(session, "git switch -c other", "touch a.txt", "git add .", 'git commit -m "a"');
        run(session, "git push -u origin other", pull);
        expect(run(session, "gh pr merge --merge")).toContain("permissions");
        expect(session.github.pulls[0]!.state).toBe("open");
        expect(done(session)).toEqual(["fork"]);
    });

    it("waits for the fix and updates the pull request from the fork", () => {
        const session = open("fork");
        run(session, "gh repo fork --remote", "git switch -c fix-greeting", "touch a.txt", "git add .");
        run(session, 'git commit -m "a"', "git push -u origin fix-greeting", pull);
        expect(session.github.pulls[0]!.comments).toHaveLength(1);
        save(session, "src/greeting.js", old => old.replace("Welcom ", "Welcome "));
        run(session, 'git commit -am "fix"', "git push");
        expect(session.github.pulls[0]!.state).toBe("merged");
    });

    it("refuses to sync over commits of your own without --force", () => {
        const session = open("fork");
        run(session, "gh repo fork --remote");
        save(session, "src/greeting.js", old => old.replace("Welcom ", "Welcome "));
        run(session, 'git commit -am "Fix"', "git push origin main", pull);
        // Squashed into the original: the fork's main has another commit for the same change.
        expect(run(session, "gh repo sync you/shop")).toContain("diverging changes");
        run(session, "gh repo sync you/shop --force");
        expect(session.status).toBe("solved");
    });
});

describe("caching the dependencies", () => {
    const again = (session: LessonSession) => run(session, 'git commit --allow-empty -m "again"', "git push");
    const manual = (key: string, path: string, install = "      - run: npm ci\n") =>
        CI_BASIC.replace(
            "      - run: npm ci\n",
            `      - uses: actions/cache@v6\n        id: cache\n        with:\n          path: ${path}\n          key: ${key}\n${install}`,
        );
    const KEY = "${{ runner.os }}-npm-${{ hashFiles('**/package-lock.json') }}";

    it("misses first, saves, then restores", () => {
        const session = open("cache");
        ship(session, CI_PATH, CACHED);
        expect(logOf(session)).toContain("npm cache is not found");
        expect(logOf(session)).toContain("Cache saved with key: node-cache-Linux-x64-npm-");
        expect(done(session)).toEqual(["cache"]);
        again(session);
        expect(logOf(session)).toContain("Cache restored from key: node-cache-Linux-x64-npm-");
        expect(logOf(session)).toContain("added 214 packages in 6s");
        expect(done(session)).toEqual(["cache", "hit"]);
        run(session, "gh run view --log");
        expect(session.status).toBe("solved");
    });

    it("accepts actions/cache over npm's folder with the lock file in the key", () => {
        const session = open("cache");
        ship(session, CI_PATH, manual(KEY, "~/.npm"));
        again(session);
        run(session, "gh run view --log");
        expect(session.status).toBe("solved");
    });

    it("accepts node_modules only when the install is left out on a hit", () => {
        const always = open("cache");
        ship(always, CI_PATH, manual(KEY, "node_modules"));
        again(always);
        expect(logOf(always)).toContain("added 214 packages in 41s");
        expect(done(always)).toEqual(["cache"]);

        const skipped = open("cache");
        const install = "      - if: steps.cache.outputs.cache-hit != 'true'\n        run: npm ci\n";
        ship(skipped, CI_PATH, manual(KEY, "node_modules", install));
        again(skipped);
        expect(done(skipped)).toEqual(["cache", "hit"]);
    });

    it.each([
        ["a key that never changes", manual("npm-cache", "~/.npm")],
        ["a folder npm does not use", manual(KEY, "~/.cache/yarn")],
        ["a matrix of nothing but a new run", CI_BASIC],
    ])("does not count %s", (_name, source) => {
        const session = open("cache");
        ship(session, CI_PATH, source);
        again(session);
        expect(done(session)).toEqual([]);
    });

    it("cannot hash a lock file before the checkout", () => {
        const session = open("cache");
        const early = CACHED.replace("      - uses: actions/checkout@v7\n", "");
        ship(session, CI_PATH, early);
        expect(logOf(session)).toContain("Dependencies lock file is not found");
    });

    it("saves nothing after a failed job, and main does not see a branch's cache", () => {
        const session = open("cache");
        ship(session, CI_PATH, CACHED.replace("npm test", "npm run nope"));
        expect(logOf(session)).not.toContain("Cache saved");

        const scoped = open("cache");
        run(scoped, "git switch -c cached");
        save(scoped, CI_PATH, CACHED);
        run(scoped, 'git commit -am "cache"', "git push -u origin cached", "gh pr create --fill");
        expect(logOf(scoped)).toContain("Cache saved");
        run(scoped, "gh pr merge --squash");
        expect(logOf(scoped)).toContain("npm cache is not found");
    });

    it("restores an older cache through restore-keys without calling it a hit", () => {
        const session = open("cache");
        const fallback = manual(KEY, "~/.npm").replace(
            `key: ${KEY}\n`,
            `key: ${KEY}\n          restore-keys: \${{ runner.os }}-npm-\n      - run: echo "hit=\${{ steps.cache.outputs.cache-hit }}"\n`,
        );
        ship(session, CI_PATH, fallback);
        ship(session, "package-lock.json", '{ "name": "shop", "lockfileVersion": 3, "new": true }\n');
        expect(logOf(session)).toContain("hit=false");
        expect(logOf(session)).toContain("Cache saved with key");
        expect(done(session)).not.toContain("hit");
    });
});

describe("starting a workflow by hand", () => {
    const PATH = ".github/workflows/deploy.yml";
    const start = (content = DEPLOY) => {
        const session = open("manual-run");
        ship(session, PATH, content);
        return session;
    };

    it("knows only what is on the default branch", () => {
        const session = open("manual-run");
        expect(run(session, "gh workflow run deploy.yml")).toContain("HTTP 404: workflow deploy.yml not found");
        expect(run(session, "gh workflow run")).toContain("required when not running interactively");
        expect(run(session, "gh workflow run ci.yml")).toContain("does not have 'workflow_dispatch' trigger");
    });

    it("checks the inputs like the API", () => {
        const session = start();
        const runs = session.github.runs.length;
        expect(run(session, "gh workflow run deploy.yml -f environment=moon")).toContain(
            "Provided value 'moon' for input 'environment' not in the list of allowed values",
        );
        expect(run(session, "gh workflow run deploy.yml -f target=staging")).toContain(
            'Unexpected inputs provided: ["target"]',
        );
        expect(run(session, "gh workflow run deploy.yml --ref nope")).toContain("No ref found for: nope");
        expect(session.github.runs).toHaveLength(runs);
        const required = start(DEPLOY.replace("        default: staging\n", "        required: true\n"));
        expect(run(required, "gh workflow run deploy.yml")).toContain("Required input 'environment' not provided");
    });

    it("uses the default, the workflow's name and -F", () => {
        const session = start();
        run(session, "gh workflow run Deploy");
        expect(lastRun(session).inputs).toEqual({ environment: "staging" });
        run(session, "gh workflow run deploy.yml -F environment=production");
        expect(session.status).toBe("solved");
        expect(run(session, "gh run list --event workflow_dispatch")).toContain("workflow_dispatch");
    });

    it.each([
        ["github.event.inputs in the command", DEPLOY.replace('"$TARGET"', "${{ github.event.inputs.environment }}")],
        ["a free text input", DEPLOY.replace(/type: choice\n {8}options: .*\n/, "type: string\n")],
        ["a list of events", DEPLOY.replace('"$TARGET"', "${{ inputs.environment }}")],
    ])("accepts %s", (_name, source) => {
        const session = start(source);
        run(session, "gh workflow run deploy.yml -f environment=staging");
        run(session, "gh workflow run deploy.yml -f environment=production");
        expect(session.status).toBe("solved");
    });

    it("accepts a manual deploy job inside ci.yml", () => {
        const session = open("manual-run");
        const inputs = "  workflow_dispatch:\n    inputs:\n      environment:\n        default: staging\n";
        const deploy = `  deploy:
    if: github.event_name == 'workflow_dispatch'
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - run: npm ci && npm run build
      - run: ./scripts/deploy.sh \${{ inputs.environment }}
`;
        ship(session, CI_PATH, CI_BASIC.replace("on:\n", `on:\n${inputs}`) + deploy);
        run(session, "gh workflow run ci.yml", "gh workflow run ci.yml -f environment=production");
        expect(session.status).toBe("solved");
    });

    it("fails when the script gets another target than the input", () => {
        const session = start(DEPLOY.replace('"$TARGET"', "staging"));
        run(session, "gh workflow run deploy.yml -f environment=production");
        expect(session.failure).toBe("wrong-target");
    });

    it("does not count a workflow that deploys on every push", () => {
        const session = start(
            DEPLOY.replace("on:\n", "on:\n  push:\n    branches: [main]\n").replace('"$TARGET"', "production"),
        );
        expect(done(session)).not.toContain("file");
    });

    it("stops at the script without a target", () => {
        const session = start(DEPLOY.replace('"$TARGET"', ""));
        run(session, "gh workflow run deploy.yml");
        expect(logOf(session)).toContain("usage: deploy.sh <staging|production>");
    });

    it.each([
        ["on:\n  workflow_dispatch:\n    inputs:\n      a:\n        type: choice\n", false],
        ["on:\n  workflow_dispatch:\n    branches: [main]\n", false],
        ["on:\n  workflow_dispatch:\n    inputs:\n      a:\n        type: text\n", false],
        ["on:\n  workflow_dispatch:\n    inputs:\n      a:\n        type: boolean\n        default: false\n", true],
        ["on: [push, workflow_dispatch]\n", true],
    ])("parses %#", (on, ok) => {
        const job = "jobs:\n  a:\n    runs-on: ubuntu-latest\n    steps:\n      - run: npm test\n";
        expect(parseWorkflow(on + job).ok).toBe(ok);
    });

    it("keeps a boolean input a boolean", () => {
        const source = `on:
  workflow_dispatch:
    inputs:
      dry:
        type: boolean
jobs:
  a:
    runs-on: ubuntu-latest
    steps:
      - run: echo bare
        if: inputs.dry
      - run: echo boolean
        if: inputs.dry == true
      - run: echo text
        if: inputs.dry == 'true'
`;
        const session = start(source);
        run(session, "gh workflow run deploy.yml -f dry=true");
        expect(lastRun(session).jobs[0]!.steps.map(s => s.conclusion)).toEqual(["success", "success", "skipped"]);
        run(session, "gh workflow run deploy.yml");
        expect(lastRun(session).jobs[0]!.steps.map(s => s.conclusion)).toEqual(["skipped", "skipped", "skipped"]);
    });
});

describe("attaching the build to a release", () => {
    const PATH = ".github/workflows/release.yml";
    const tag = (session: LessonSession, name = "v1.1.0") => run(session, `git tag ${name}`, `git push origin ${name}`);
    const start = (content = RELEASE_FILES) => {
        const session = open("release-files");
        ship(session, PATH, content);
        return session;
    };

    it("lists the files of the release", () => {
        const session = start();
        tag(session);
        expect(session.status).toBe("solved");
        expect(run(session, "gh release view v1.1.0")).toContain("asset:  app.js\nasset:  index.html");
    });

    const block = /      - uses: softprops[\s\S]*$/;
    const cli = `      - run: gh release create "$GITHUB_REF_NAME" dist/* --generate-notes
        env:
          GH_TOKEN: \${{ github.token }}
`;

    it.each([
        ["gh release create with the files", RELEASE_FILES.replace(block, cli)],
        [
            "each file on a line",
            RELEASE_FILES.replace("files: dist/*", "files: |\n            dist/app.js\n            dist/index.html"),
        ],
        [
            "a build job and an artifact",
            RELEASE_FILES.replace(
                "      - uses: softprops",
                `      - uses: actions/upload-artifact@v7
        with:
          name: dist
          path: dist
  publish:
    needs: release
    runs-on: ubuntu-latest
    steps:
      - uses: actions/download-artifact@v8
        with:
          name: dist
          path: dist
      - uses: softprops`,
            ),
        ],
    ])("accepts %s", (_name, source) => {
        const session = start(source);
        expect(done(session)).toEqual(["workflow"]);
        tag(session);
        expect(session.status).toBe("solved");
    });

    it.each([
        ["no build", RELEASE_FILES.replace("      - run: npm run build\n", "")],
        ["no notes", RELEASE_FILES.replace("          generate_release_notes: true\n", "")],
        ["the folder instead of its files", RELEASE_FILES.replace("files: dist/*", "files: dist")],
        ["no permission", RELEASE_FILES.replace("contents: write", "contents: read")],
    ])("does not accept %s", (_name, source) => {
        const session = start(source);
        tag(session);
        expect(done(session)).toEqual(["tag"]);
        expect(session.status).toBe("playing");
    });

    it("warns about a pattern that matches nothing, or fails when told to", () => {
        const loose = start(RELEASE_FILES.replace("      - run: npm run build\n", ""));
        tag(loose);
        expect(lastRun(loose).conclusion).toBe("success");
        expect(logOf(loose)).toContain("Pattern 'dist/*' does not match any files.");
        const strict = start(
            RELEASE_FILES.replace("      - run: npm run build\n", "").replace(
                "files: dist/*",
                "files: dist/*\n          fail_on_unmatched_files: true",
            ),
        );
        tag(strict);
        expect(lastRun(strict).conclusion).toBe("failure");
    });

    it("recovers from a tag that went out too early", () => {
        const session = open("release-files");
        tag(session);
        expect(done(session)).toEqual(["tag"]);
        ship(session, PATH, RELEASE_FILES);
        tag(session, "v1.1.1");
        expect(session.status).toBe("solved");
    });

    it("adds the files to the release when the tag is moved", () => {
        const session = open("release-files");
        tag(session);
        ship(session, PATH, RELEASE_FILES);
        run(session, "git push --delete origin v1.1.0", "git tag -d v1.1.0");
        tag(session);
        expect(session.github.releases.filter(r => r.tag === "v1.1.0")).toHaveLength(1);
        expect(session.status).toBe("solved");
    });

    it("fails a release made by hand", () => {
        const session = start();
        run(session, "gh release create v1.1.0 --generate-notes");
        expect(session.failure).toBe("by-hand");
    });

    it("also lets softprops publish v1.0.0 in the first release lesson", () => {
        const session = open("release");
        ship(session, PATH, RELEASE_FILES);
        tag(session, "v1.0.0");
        expect(session.status).toBe("solved");
    });
});

describe("following the hints", () => {
    /** Where the player saves a hint that is a file's content, or a piece of one. */
    const FILES: Record<string, Record<number, [string, (old: string, code: string) => string]>> = {
        "merge-conflict": { 1: ["src/shipping.js", (_old, code) => code] },
        fork: {},
        cache: { 0: [CI_PATH, () => CACHED] },
        "manual-run": { 1: [".github/workflows/deploy.yml", (_old, code) => code] },
        "release-files": { 1: [".github/workflows/release.yml", (_old, code) => code] },
    };

    it.each(Object.keys(FILES))("solves %s", id => {
        const session = open(id);
        getLesson(id)!.hints.forEach((hint, i) => {
            const file = FILES[id]![i];
            if (file) {
                const [path, content] = file;
                save(session, path, old => content(old, hint.code!));
                return;
            }
            for (const line of hint.code!.split("\n")) {
                if (line === "nano src/greeting.js") {
                    save(session, "src/greeting.js", old => old.replace("Welcom ", "Welcome "));
                } else if (!line.startsWith("nano ")) run(session, line);
            }
        });
        expect(session.status).toBe("solved");
    });
});
