import type { Tree } from "~/models/GitRepository";
import type { Conclusion, JobRun, Project, RunEvent, StepRun } from "./types";
import { matchesAny, matchesPattern, type Job, type Step, type Workflow } from "./workflow";
import { splitChainedCommands, splitCommandRespectingQuotes } from "~/commands/base/CommandParser";
import { sha1 } from "~/models/git/sha1";

/**
 * The simulated runner. It knows the actions and commands the course teaches and behaves like
 * GitHub for the mistakes people really make: no checkout, a missing secret, too few permissions,
 * an artifact that was never uploaded, a cache saved from a folder that does not exist.
 */

export interface ReleaseRequest {
    tag: string;
    title?: string;
    /** Notes written in the workflow. */
    notes?: string;
    generateNotes: boolean;
    assets: string[];
    /** Add to a release that already exists instead of refusing. */
    update: boolean;
}

/** The repository's Actions cache as one run sees it. */
export interface CacheStore {
    /** The entry for the first of `keys` there is: the first one exactly, the others as prefixes. */
    restore: (keys: string[], paths: string[]) => { key: string; exact: boolean } | null;
    save: (key: string, paths: string[]) => void;
}

export interface RunContext {
    files: Tree;
    event: RunEvent;
    refName: string;
    isTag: boolean;
    sha: string;
    /** The pull request a `pull_request` run belongs to; `fork` when it comes from a fork. */
    pull?: { number: number; base: string; fork?: boolean };
    /** What was filled in for a `workflow_dispatch` run. */
    inputs?: Record<string, string | boolean>;
    secrets: Record<string, string>;
    project: Project;
    cache?: CacheStore;
    /** A release published from inside a job. Returns the error line, or null when it worked. */
    createRelease: (release: ReleaseRequest) => string | null;
}

interface Machine {
    checkedOut: boolean;
    node: string;
    /** Paths present in the workspace beyond the checkout (build output, downloads). */
    built: Set<string>;
    /** Single files the job made, such as a zip. */
    files: Set<string>;
    /** npm's download cache (~/.npm) has the packages. */
    npmCache: boolean;
    /** node_modules is there. */
    modules: boolean;
    failed: boolean;
    /** Step outputs, by step id. */
    outputs: Record<string, Record<string, string>>;
    /** Work that actions do when the job has succeeded, such as saving a cache. */
    post: (() => StepRun)[];
}

/** `GITHUB_REF`. A pull request runs on its merge ref, not on the branch it comes from. */
export function refOf(ctx: Pick<RunContext, "refName" | "isTag" | "event" | "pull">): string {
    if (ctx.event === "pull_request") return `refs/pull/${ctx.pull?.number ?? 1}/merge`;
    return ctx.isTag ? `refs/tags/${ctx.refName}` : `refs/heads/${ctx.refName}`;
}

const refNameOf = (ctx: RunContext) => (ctx.event === "pull_request" ? `${ctx.pull?.number ?? 1}/merge` : ctx.refName);

const TOKEN = "ghs_simulatedtoken";

const DEFAULT_NODE = "22";
const MASK = "***";

function mask(line: string, secrets: Record<string, string>): string {
    return Object.values(secrets).reduce((out, value) => (value ? out.split(value).join(MASK) : out), line);
}

interface Scope {
    ctx: RunContext;
    matrix: Record<string, string>;
    env: Record<string, string>;
    /** Missing for a job's own `if`, which is decided before there is a machine. */
    machine?: Machine;
}

/** `hashFiles()`: one hash over the files that match, or "" when none does. */
export function hashFiles(files: Tree, patterns: readonly string[]): string {
    const paths = Object.keys(files)
        .filter(path => matchesAny(patterns, path))
        .sort();
    return paths.length > 0 ? sha1(paths.map(path => files[path]).join("\0")) : "";
}

/** The value of one `${{ … }}` expression (the handful of contexts the course uses). */
function lookup(expression: string, scope: Scope): string {
    const name = expression.trim();
    const { ctx } = scope;
    // Secret names are not case sensitive, and every run has `GITHUB_TOKEN` among them.
    if (name.startsWith("secrets.")) {
        const secret = name.slice(8).toUpperCase();
        return secret === "GITHUB_TOKEN" ? TOKEN : (ctx.secrets[secret] ?? "");
    }
    if (name.startsWith("matrix.")) return scope.matrix[name.slice(7)] ?? "";
    if (name.startsWith("env.")) return scope.env[name.slice(4)] ?? "";
    const input = /^(?:github\.event\.)?inputs\.([\w-]+)$/.exec(name);
    if (input) return String(ctx.inputs?.[input[1]!] ?? "");
    const output = /^steps\.([\w-]+)\.outputs\.([\w-]+)$/.exec(name);
    if (output) return scope.machine?.outputs[output[1]!]?.[output[2]!] ?? "";
    const hashed = /^hashFiles\((.*)\)$/.exec(name);
    if (hashed) {
        if (!scope.machine?.checkedOut) return "";
        const patterns = hashed[1]!.split(",").map(p => p.trim().replace(/^'(.*)'$/, "$1"));
        return hashFiles(ctx.files, patterns);
    }
    if (name === "github.ref") return refOf(ctx);
    if (name === "github.ref_name") return refNameOf(ctx);
    if (name === "github.ref_type") return ctx.isTag ? "tag" : "branch";
    if (name === "github.head_ref") return ctx.event === "pull_request" ? ctx.refName : "";
    if (name === "github.base_ref") return ctx.event === "pull_request" ? (ctx.pull?.base ?? "") : "";
    if (name === "github.event_name") return ctx.event;
    if (name === "github.sha") return ctx.sha;
    if (name === "github.repository") return "lumo/shop";
    if (name === "github.token") return TOKEN;
    if (name === "runner.os") return "Linux";
    return "";
}

export function substitute(text: string, scope: Scope): string {
    return text.replace(/\$\{\{([^}]*)\}\}/g, (_all, expression: string) => lookup(expression, scope));
}

/**
 * `if:` conditions: comparisons with `==`/`!=`, `startsWith()`, `endsWith()`, `contains()`, `!`,
 * `&&`, `||`, `always()`, `success()`, `failure()`, `cancelled()` and a value on its own. Anything
 * else is false, so a condition the runner cannot read never passes.
 */
export function evaluateCondition(condition: string, scope: Scope, failed: boolean): boolean {
    const source = condition.replace(/^\s*\$\{\{(.*)\}\}\s*$/s, "$1").trim();
    if (source.includes("||")) return source.split("||").some(part => evaluateCondition(part, scope, failed));
    if (source.includes("&&")) return source.split("&&").every(part => evaluateCondition(part, scope, failed));
    if (source === "always()") return true;
    if (source === "success()") return !failed;
    if (source === "failure()") return failed;
    if (source === "cancelled()") return false;
    if (source.startsWith("!")) return !evaluateCondition(source.slice(1), scope, failed);
    if (source === "true" || source === "false") return source === "true";
    const value = (term: string): string => {
        const trimmed = term.trim();
        const quoted = /^'(.*)'$/.exec(trimmed);
        if (quoted) return quoted[1]!;
        return trimmed === "true" || trimmed === "false" ? trimmed : lookup(trimmed, scope);
    };
    /** A real boolean, which GitHub never finds equal to the text 'true'. */
    const isBoolean = (term: string) => {
        const input = /^inputs\.([\w-]+)$/.exec(term.trim());
        return /^(true|false)$/.test(term.trim()) || typeof scope.ctx.inputs?.[input?.[1] ?? ""] === "boolean";
    };
    const call = /^(startsWith|endsWith|contains)\(([^,]+),(.+)\)$/.exec(source);
    if (call) {
        const [text, part] = [value(call[2]!), value(call[3]!)];
        if (call[1] === "startsWith") return text.startsWith(part);
        return call[1] === "endsWith" ? text.endsWith(part) : text.includes(part);
    }
    const comparison = /^(.+?)(==|!=)(.+)$/.exec(source);
    if (comparison) {
        const [left, right] = [comparison[1]!, comparison[3]!];
        const mixed = isBoolean(left) !== isBoolean(right);
        const equal = !mixed && value(left) === value(right);
        return comparison[2] === "==" ? equal : !equal;
    }
    // A value on its own: any text but the empty one counts, a boolean as it is.
    if (/^[\w.-]+$/.test(source)) return isBoolean(source) ? value(source) === "true" : value(source) !== "";
    return false;
}

interface Result {
    ok: boolean;
    log: string[];
    cache?: StepRun["cache"];
}

/** Without one of these, GitHub adds `success()` to an `if:`. */
const STATUS_CHECK = /\b(always|success|failure|cancelled)\(\)/;

/** `./dist/` and `dist/**` name the same folder. */
const folder = (path: string) =>
    path
        .replace(/^\.\//, "")
        .replace(/(\/\*{1,2})+$/, "")
        .replace(/\/+$/, "");

/** The actions of GitHub's own organisation a learner may name; any other `actions/…` is a typo. */
const OFFICIAL = new Set([
    "attest-build-provenance",
    "cache",
    "checkout",
    "configure-pages",
    "create-github-app-token",
    "dependency-review-action",
    "deploy-pages",
    "download-artifact",
    "github-script",
    "labeler",
    "setup-dotnet",
    "setup-go",
    "setup-java",
    "setup-node",
    "setup-python",
    "stale",
    "upload-artifact",
    "upload-pages-artifact",
]);

const NODE_VERSION = /^(v?\d+(\.(\d+|x)){0,2}|lts\/[\w*-]+|latest|current|node)?$/;

const ok = (...log: string[]): Result => ({ ok: true, log });
const error = (...log: string[]): Result => ({ ok: false, log });

function packageScripts(files: Tree): Record<string, string> | null {
    const source = files["package.json"];
    if (source === undefined) return null;
    try {
        const parsed = JSON.parse(source) as { scripts?: Record<string, string> };
        return parsed.scripts ?? {};
    } catch {
        return null;
    }
}

/** What `npm run build` leaves in a folder. */
const BUILD_OUTPUT = ["app.js", "index.html"];

/** Every file in the job's workspace, as a glob would see it. */
function workspace(scope: Scope, machine: Machine): string[] {
    const built = [...machine.built].flatMap(path =>
        BUILD_OUTPUT.map(file => (path === "." ? file : `${path}/${file}`)),
    );
    return [...new Set([...(machine.checkedOut ? Object.keys(scope.ctx.files) : []), ...built, ...machine.files])];
}

/** The names of the files a path or glob stands for. */
function assetNames(pattern: string, files: readonly string[]): string[] {
    const clean = pattern.replace(/^\.\//, "").replace(/#.*$/, "");
    return files.filter(file => matchesPattern(clean, file)).map(file => file.split("/").at(-1)!);
}

/** May this job write to the repository (create releases, push tags)? */
function mayWrite(scope: Scope, job: Job, workflow: Workflow): boolean {
    const granted = job.permissions ?? workflow.permissions ?? {};
    return !scope.ctx.pull?.fork && (granted.contents ?? granted["*"]) === "write";
}

const lines = (text: string) =>
    text
        .split("\n")
        .map(line => line.trim())
        .filter(Boolean);

const isNpmCache = (path: string) => /^(~|\/home\/runner)\/\.npm$/.test(folder(path));

/** Put what a cache holds back on the machine. */
function unpack(paths: readonly string[], machine: Machine): void {
    for (const path of paths) {
        if (isNpmCache(path)) machine.npmCache = true;
        else if (folder(path) === "node_modules") machine.modules = true;
        else machine.built.add(folder(path));
    }
}

/** Is there anything at these paths to put into a cache? */
const present = (paths: readonly string[], machine: Machine) =>
    paths.some(path => {
        if (isNpmCache(path)) return machine.npmCache;
        return folder(path) === "node_modules" ? machine.modules : machine.built.has(folder(path));
    });

const NOTHING_TO_SAVE =
    "Warning: Path Validation Error: Path(s) specified in the action for caching do(es) not exist, hence no cache is being saved.";

function saveStep(uses: string, key: string, paths: string[], scope: Scope, machine: Machine): () => StepRun {
    return () => {
        const log = present(paths, machine) ? [`Cache saved with key: ${key}`] : [NOTHING_TO_SAVE];
        if (present(paths, machine)) scope.ctx.cache?.save(key, paths);
        return { name: `Post Run ${uses}`, uses, conclusion: "success", log };
    };
}

/** `actions/setup-node` with `cache: npm`: npm's download cache, keyed on the lock file. */
function setupNodeCache(step: Step, manager: string, scope: Scope, machine: Machine): Result {
    if (!["npm", "yarn", "pnpm"].includes(manager)) return error(`Error: Caching for '${manager}' is not supported`);
    const wanted = step.with["cache-dependency-path"];
    const patterns = wanted
        ? lines(substitute(wanted, scope))
        : manager === "npm"
          ? ["package-lock.json", "npm-shrinkwrap.json"]
          : [manager === "yarn" ? "yarn.lock" : "pnpm-lock.yaml"];
    const hash = machine.checkedOut ? hashFiles(scope.ctx.files, patterns) : "";
    if (!hash) {
        const names = manager === "npm" ? "package-lock.json,npm-shrinkwrap.json,yarn.lock" : patterns.join();
        return error(
            `Error: Dependencies lock file is not found in /home/runner/work/shop/shop. Supported file patterns: ${names}`,
        );
    }
    const key = `node-cache-Linux-x64-${manager}-${hash}`;
    const paths = ["~/.npm"];
    const found = scope.ctx.cache?.restore([key], paths) ?? null;
    if (found) unpack(paths, machine);
    if (step.id) machine.outputs[step.id] = { "cache-hit": String(found !== null) };
    const uses = step.uses!;
    machine.post.push(
        found
            ? () => ({
                  name: `Post Run ${uses}`,
                  uses,
                  conclusion: "success",
                  log: [`Cache hit occurred on the primary key ${key}, not saving cache.`],
              })
            : saveStep(uses, key, paths, scope, machine),
    );
    return {
        ok: true,
        log: found
            ? ["Cache restored successfully", `Cache restored from key: ${key}`]
            : [`${manager} cache is not found`],
        cache: { key, paths, hit: found ? "exact" : null },
    };
}

/** `actions/cache` and its `restore` and `save` halves. */
function runCache(step: Step, part: string | undefined, scope: Scope, machine: Machine): Result {
    const option = (name: string) => substitute(step.with[name] ?? "", scope).trim();
    const paths = lines(option("path"));
    const key = option("key");
    if (paths.length === 0) return error("Error: Input required and not supplied: path");
    if (!key) return error("Error: Input required and not supplied: key");
    if (part === "save") {
        const saved = saveStep(step.uses!, key, paths, scope, machine)();
        return { ok: true, log: saved.log };
    }
    const fallbacks = lines(option("restore-keys"));
    const found = scope.ctx.cache?.restore([key, ...fallbacks], paths) ?? null;
    if (found) unpack(paths, machine);
    if (step.id) machine.outputs[step.id] = { "cache-hit": found ? String(found.exact) : "" };
    if (!part) {
        machine.post.push(
            found?.exact
                ? () => ({
                      name: `Post Run ${step.uses}`,
                      uses: step.uses,
                      conclusion: "success",
                      log: [`Cache hit occurred on the primary key ${key}, not saving cache.`],
                  })
                : saveStep(step.uses!, key, paths, scope, machine),
        );
    }
    return {
        ok: true,
        log: found
            ? ["Cache restored successfully", `Cache restored from key: ${found.key}`]
            : [`Cache not found for input keys: ${[key, ...fallbacks].join(", ")}`],
        cache: { key, paths, hit: found ? (found.exact ? "exact" : "partial") : null },
    };
}

/** `softprops/action-gh-release`: a release for the tag of the run, with files attached. */
function runReleaseAction(step: Step, scope: Scope, machine: Machine, job: Job, workflow: Workflow): Result {
    const option = (name: string) => substitute(step.with[name] ?? "", scope).trim();
    const tag = option("tag_name").replace(/^refs\/tags\//, "") || (scope.ctx.isTag ? scope.ctx.refName : "");
    if (!tag) return error("⚠️ GitHub Releases requires a tag");
    if (!mayWrite(scope, job, workflow)) return error("⚠️ GitHub release failed with status: 403");
    const files = workspace(scope, machine);
    const assets: string[] = [];
    const log: string[] = [];
    for (const pattern of lines(option("files"))) {
        const found = assetNames(pattern, files);
        assets.push(...found);
        if (found.length > 0) continue;
        if (option("fail_on_unmatched_files") === "true") {
            return error(...log, `⚠️  Pattern '${pattern}' does not match any files.`);
        }
        log.push(`🤔 Pattern '${pattern}' does not match any files.`);
    }
    const failure = scope.ctx.createRelease({
        tag,
        title: option("name") || undefined,
        notes: option("body") || undefined,
        generateNotes: option("generate_release_notes") === "true",
        assets: [...new Set(assets)],
        update: true,
    });
    if (failure) return error(...log, failure);
    return ok(
        ...log,
        ...[...new Set(assets)].flatMap(name => [`⬆️ Uploading ${name}...`, `✅ Uploaded ${name}`]),
        `🎉 Release ready at https://github.com/lumo/shop/releases/tag/${tag}`,
    );
}

function runAction(
    step: Step,
    scope: Scope,
    machine: Machine,
    artifacts: Set<string>,
    job: Job,
    workflow: Workflow,
): Result {
    const uses = step.uses!;
    const [action] = uses.split("@");
    const option = (key: string) => (step.with[key] === undefined ? undefined : substitute(step.with[key], scope));
    const [owner, repository, part] = action!.split("/");
    if (owner === "actions" && !OFFICIAL.has(repository!)) {
        return error(`Error: Unable to resolve action \`${uses}\`, repository not found`);
    }
    if (action === "actions/checkout") {
        machine.checkedOut = true;
        return ok(`Syncing repository: lumo/shop`, `Checking out ${refOf(scope.ctx)}`);
    }
    if (action === "actions/setup-node") {
        const version = option("node-version") ?? "";
        if (!NODE_VERSION.test(version)) {
            return error(`Error: Unable to find Node version '${version}' for platform linux and architecture x64.`);
        }
        machine.node = version.replace(/^v/, "") || DEFAULT_NODE;
        const installed = [`Found in cache @ /opt/hostedtoolcache/node/${machine.node}`, `node: v${machine.node}`];
        const manager = option("cache")?.trim();
        if (!manager) return ok(...installed);
        const cached = setupNodeCache(step, manager, scope, machine);
        return { ...cached, log: [...installed, ...cached.log] };
    }
    if (action === "actions/upload-artifact") {
        const path = option("path");
        if (!path) return error("Error: Input required and not supplied: path");
        if (!machine.built.has(folder(path)))
            return error(`Error: No files were found with the provided path: ${path}.`);
        const name = option("name") ?? "artifact";
        artifacts.add(name);
        return ok(`Artifact ${name} has been successfully uploaded!`);
    }
    if (action === "actions/download-artifact") {
        const name = option("name");
        if (name && !artifacts.has(name)) {
            return error(`Error: Unable to download artifact(s): Artifact not found: ${name}`);
        }
        // Without `path` the files land in the root of the workspace, not back in their old folder.
        // Without `name` every artifact is fetched, several of them each into a folder of its own.
        const path = folder(option("path") ?? ".");
        const found = name ? [name] : [...artifacts];
        if (found.length === 1) machine.built.add(path);
        else for (const each of found) machine.built.add(path === "." ? each : `${path}/${each}`);
        return ok(`Total of ${found.length} artifact(s) downloaded`);
    }
    if (owner === "actions" && repository === "cache") return runCache(step, part, scope, machine);
    if (action === "softprops/action-gh-release") return runReleaseAction(step, scope, machine, job, workflow);
    return ok(`Run ${uses}`);
}

function needsRepository(): Result {
    return error(
        "npm error code ENOENT",
        "npm error syscall open",
        "npm error path /home/runner/work/shop/shop/package.json",
        "npm error enoent Could not read package.json",
    );
}

function runCheck(script: "test" | "lint", scope: Scope): Result {
    const check = script === "test" ? scope.ctx.project.test : scope.ctx.project.lint;
    return check?.(scope.ctx.files) ?? ok(script === "test" ? "✓ 12 tests passed" : "No problems found");
}

function runNpm(args: string[], scope: Scope, machine: Machine): Result {
    if (!machine.checkedOut) return needsRepository();
    const scripts = packageScripts(scope.ctx.files);
    if (!scripts) return needsRepository();
    const [first, second] = args;
    if (first === "ci" || first === "install" || first === "i") {
        if (first === "ci" && scope.ctx.files["package-lock.json"] === undefined) {
            return error("npm error The `npm ci` command can only install with an existing package-lock.json");
        }
        const seconds = machine.npmCache ? 6 : 41;
        machine.npmCache = true;
        machine.modules = true;
        return ok(`added 214 packages in ${seconds}s`);
    }
    const script = first === "run" ? second : first === "test" || first === "t" ? "test" : undefined;
    if (!script) return error(`Unknown command: "${first ?? ""}"`);
    if (scripts[script] === undefined) return error(`npm error Missing script: "${script}"`);
    const header = [`> shop@1.0.0 ${script}`, `> ${scripts[script]}`, ""];
    if (script === "test" || script === "lint") {
        const result = runCheck(script, scope);
        return { ok: result.ok, log: [...header, ...result.log] };
    }
    if (script === "build") {
        machine.built.add("dist");
        return ok(...header, "dist/index.html  0.42 kB", "dist/app.js      18.30 kB", "✓ built in 1.2s");
    }
    return ok(...header, "done");
}

function runDeploy(args: string[], scope: Scope, machine: Machine): Result {
    if (!machine.checkedOut) return error("./scripts/deploy.sh: No such file or directory");
    if (scope.ctx.files["scripts/deploy.sh"] === undefined) {
        return error("./scripts/deploy.sh: No such file or directory");
    }
    if (!machine.built.has("dist")) return error("deploy: nothing to deploy, dist/ is missing");
    const expected = scope.ctx.project.deployToken;
    if (expected && scope.env.DEPLOY_TOKEN !== expected) {
        return error("deploy: 401 Unauthorized (DEPLOY_TOKEN is missing or wrong)");
    }
    const targets = scope.ctx.project.deployTargets;
    const target = args[0] ?? "";
    if (targets && !targets.includes(target)) return error(`deploy: usage: deploy.sh <${targets.join("|")}>`);
    const host = targets && target !== "production" ? `${target}.shop.lumo.dev` : "shop.lumo.dev";
    return ok("Uploading dist/ …", `Deployed to https://${host}`);
}

/** The `gh release create` flags whose next word is their value, not the tag or a file. */
const VALUE_FLAGS = [
    "-R",
    "--repo",
    "-t",
    "--title",
    "-n",
    "--notes",
    "-F",
    "--notes-file",
    "--target",
    "--discussion-category",
    "--notes-start-tag",
];

/** `gh release create` and `gh release upload` inside a job. */
function runRelease(words: string[], scope: Scope, machine: Machine, job: Job, workflow: Workflow): Result {
    if (!scope.env.GH_TOKEN && !scope.env.GITHUB_TOKEN) {
        return error("gh: To use GitHub CLI in a GitHub Actions workflow, set the GH_TOKEN environment variable.");
    }
    // `gh` learns which repository it is in from the checkout, unless it is told.
    const told = words.some(word => word === "-R" || word === "--repo" || word.startsWith("--repo="));
    if (!machine.checkedOut && !scope.env.GH_REPO && !told) {
        return error("failed to run git: fatal: not a git repository (or any of the parent directories): .git");
    }
    if (!mayWrite(scope, job, workflow)) return error("HTTP 403: Resource not accessible by integration");
    const rest = words.slice(3);
    const valueOf = (...flags: string[]) => {
        const at = rest.findIndex(word => flags.includes(word));
        return at === -1 ? undefined : rest[at + 1];
    };
    const [tag, ...patterns] = rest.filter(
        (word, i) => !word.startsWith("-") && !VALUE_FLAGS.includes(rest[i - 1] ?? ""),
    );
    if (!tag) return error("gh: a release needs a tag name");
    const files = workspace(scope, machine);
    const assets: string[] = [];
    for (const pattern of patterns) {
        const found = assetNames(pattern, files);
        if (found.length === 0) return error(`no matches found for \`${pattern}\``);
        assets.push(...found);
    }
    const upload = words[2] === "upload";
    const failure = scope.ctx.createRelease({
        tag,
        title: valueOf("-t", "--title"),
        notes: valueOf("-n", "--notes"),
        generateNotes: rest.includes("--generate-notes"),
        assets,
        update: upload,
    });
    return failure ? error(failure) : ok(`https://github.com/lumo/shop/releases/tag/${tag}`);
}

/** `zip -r shop.zip dist` and `tar -czf shop.tar.gz dist`: one file made out of a folder. */
function runArchive(words: string[], scope: Scope, machine: Machine): Result {
    const [archive, ...sources] = words.slice(1).filter(word => !word.startsWith("-"));
    const files = workspace(scope, machine);
    const found = sources.flatMap(source =>
        files.filter(file => file === folder(source) || file.startsWith(`${folder(source)}/`)),
    );
    if (!archive || found.length === 0) return error(`${words[0]}: nothing to do`);
    machine.files.add(archive.replace(/^\.\//, ""));
    return ok(...found.map(file => `  adding: ${file}`));
}

/** `$NAME` and `${NAME}` as the runner's shell expands them. */
function expandVariables(line: string, env: Record<string, string>): string {
    return line.replace(/\$\{?([A-Z_][A-Z0-9_]*)\}?/g, (_all, name: string) => env[name] ?? "");
}

function runShellLine(line: string, scope: Scope, machine: Machine, job: Job, workflow: Workflow): Result {
    const builtin: Record<string, string> = {
        GITHUB_REF: refOf(scope.ctx),
        GITHUB_REF_NAME: refNameOf(scope.ctx),
        GITHUB_REPOSITORY: "lumo/shop",
        GITHUB_SHA: scope.ctx.sha,
        CI: "true",
    };
    const expanded = expandVariables(line, { ...builtin, ...scope.env });
    const words = splitCommandRespectingQuotes(expanded);
    const program = words[0] ?? "";
    if (program === "echo") return ok(words.slice(1).join(" "));
    if (program === "npm") return runNpm(words.slice(1), scope, machine);
    if (["chmod", "mkdir", "true"].includes(program)) return ok();
    if (program === "zip" || (program === "tar" && /c/.test(words[1] ?? ""))) return runArchive(words, scope, machine);
    if (program === "node") {
        if (words[1] === "--version" || words[1] === "-v") return ok(`v${machine.node}`);
        // The project's test script, typed out.
        if (words[1] === "--test" && machine.checkedOut) return runCheck("test", scope);
        return machine.checkedOut ? ok() : error(`Error: Cannot find module '${words[1] ?? ""}'`);
    }
    const script = program === "bash" || program === "sh" ? words[1] : program;
    if (script?.replace(/^\.\//, "") === "scripts/deploy.sh") {
        return runDeploy(words.slice(program === script ? 1 : 2), scope, machine);
    }
    if (program === "gh" && words[1] === "release" && (words[2] === "create" || words[2] === "upload")) {
        return runRelease(words, scope, machine, job, workflow);
    }
    if (program === "ls") return ok(machine.checkedOut ? Object.keys(scope.ctx.files).sort().join("  ") : "");
    if (program === "pwd") return ok("/home/runner/work/shop/shop");
    return error(`bash: ${program}: command not found`);
}

function runStep(step: Step, scope: Scope, machine: Machine, job: Job, workflow: Workflow, artifacts: Set<string>) {
    const label = step.name
        ? substitute(step.name, scope)
        : step.uses
          ? `Run ${step.uses}`
          : `Run ${step.run!.split("\n")[0]}`;
    const env = { ...scope.env };
    for (const [key, value] of Object.entries(step.env)) env[key] = substitute(value, scope);
    const stepScope = { ...scope, env };
    const command = step.run?.trim();
    const run: StepRun = { name: label, uses: step.uses, command, conclusion: "success", log: [] };
    const mayRun = !machine.failed || STATUS_CHECK.test(step.if ?? "");
    const wanted = mayRun && (!step.if || evaluateCondition(step.if, stepScope, machine.failed));
    if (!wanted) return { ...run, conclusion: "skipped" as Conclusion };

    let result: Result = ok();
    if (step.uses) result = runAction(step, stepScope, machine, artifacts, job, workflow);
    else {
        const log: string[] = [];
        let passed = true;
        for (const trimmed of substitute(command!, stepScope).split("\n").flatMap(splitChainedCommands)) {
            if (trimmed.startsWith("#")) continue;
            const outcome = runShellLine(trimmed, stepScope, machine, job, workflow);
            log.push(`$ ${trimmed}`, ...outcome.log);
            if (!outcome.ok) {
                passed = false;
                log.push("Error: Process completed with exit code 1.");
                break;
            }
        }
        result = { ok: passed, log };
    }
    if (!result.ok && !step.continueOnError) machine.failed = true;
    return {
        ...run,
        conclusion: (result.ok ? "success" : "failure") as Conclusion,
        log: result.log.map(line => mask(line, scope.ctx.secrets)),
        ...(result.cache ? { cache: result.cache } : {}),
    };
}

function combinations(matrix: Job["matrix"]): Record<string, string>[] {
    return Object.entries(matrix).reduce<Record<string, string>[]>(
        (all, [key, values]) => all.flatMap(entry => values.map(value => ({ ...entry, [key]: value }))),
        [{}],
    );
}

export function runWorkflow(workflow: Workflow, ctx: RunContext): JobRun[] {
    const artifacts = new Set<string>();
    const results: JobRun[] = [];
    const byId = new Map<string, Conclusion>();
    for (const job of workflow.jobs) {
        const blocked = job.needs.some(need => byId.get(need) !== "success");
        const base: Scope = { ctx, matrix: {}, env: {} };
        const wanted = job.if ? evaluateCondition(job.if, base, blocked) : true;
        // A job whose need did not succeed is skipped, unless its condition says `always()`.
        const skipped = !wanted || (blocked && !/always\(\)|failure\(\)|!\s*cancelled\(\)/.test(job.if ?? ""));
        const instances = skipped ? [{}] : combinations(job.matrix);
        let conclusion: Conclusion = skipped ? "skipped" : "success";
        for (const matrix of instances) {
            const values = Object.values(matrix);
            const name = values.length > 0 ? `${job.id} (${values.join(", ")})` : job.id;
            if (skipped) {
                results.push({ id: job.id, name, needs: job.needs, conclusion: "skipped", steps: [] });
                continue;
            }
            const machine: Machine = {
                checkedOut: false,
                node: DEFAULT_NODE,
                built: new Set(),
                files: new Set(),
                npmCache: false,
                modules: false,
                failed: false,
                outputs: {},
                post: [],
            };
            const scope: Scope = { ctx, matrix, env: {}, machine };
            for (const [key, value] of Object.entries({ ...workflow.env, ...job.env })) {
                scope.env[key] = substitute(value, scope);
            }
            const steps = job.steps.map(step => runStep(step, scope, machine, job, workflow, artifacts));
            // Like GitHub, actions clean up in reverse order, and caches are saved only on success.
            if (!machine.failed) steps.push(...machine.post.reverse().map(post => post()));
            const own: Conclusion = machine.failed ? "failure" : "success";
            if (own === "failure") conclusion = "failure";
            results.push({ id: job.id, name, needs: job.needs, conclusion: own, steps });
        }
        byId.set(job.id, conclusion);
    }
    return results;
}
