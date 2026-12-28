import { parseDocument } from "yaml";

/**
 * Reading a workflow file the way GitHub does, as far as the course needs it: the triggers with
 * their branch, tag and path filters and the inputs of a manual run, the jobs with `needs`, `if`, `strategy.matrix`,
 * `permissions` and `env`, and the steps with `uses`, `run`, `with` and `env`.
 */

export interface Filter {
    branches?: string[];
    branchesIgnore?: string[];
    tags?: string[];
    tagsIgnore?: string[];
    paths?: string[];
    pathsIgnore?: string[];
}

export type InputType = "string" | "number" | "boolean" | "choice" | "environment";

export interface DispatchInput {
    type: InputType;
    required: boolean;
    default?: string;
    options?: string[];
}

export interface Dispatch {
    inputs: Record<string, DispatchInput>;
}

export interface Step {
    id?: string;
    name?: string;
    uses?: string;
    run?: string;
    if?: string;
    continueOnError: boolean;
    with: Record<string, string>;
    env: Record<string, string>;
}

export interface Job {
    id: string;
    runsOn: string;
    needs: string[];
    if?: string;
    matrix: Record<string, string[]>;
    env: Record<string, string>;
    permissions?: Record<string, string>;
    steps: Step[];
}

export interface Workflow {
    name?: string;
    on: { push?: Filter; pull_request?: Filter; workflow_dispatch?: Dispatch };
    env: Record<string, string>;
    permissions?: Record<string, string>;
    jobs: Job[];
}

export type ParseResult = { ok: true; workflow: Workflow } | { ok: false; error: string };

export const WORKFLOW_DIR = ".github/workflows/";

export function isWorkflowPath(path: string): boolean {
    return path.startsWith(WORKFLOW_DIR) && /\.ya?ml$/.test(path) && !path.slice(WORKFLOW_DIR.length).includes("/");
}

class Invalid extends Error {}

function fail(message: string): never {
    throw new Invalid(message);
}

type Mapping = Record<string, unknown>;

function isMapping(value: unknown): value is Mapping {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

function scalar(value: unknown, where: string): string {
    if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") return String(value);
    return fail(`${where} must be a single value`);
}

function list(value: unknown, where: string): string[] {
    if (Array.isArray(value)) return value.map(item => scalar(item, where));
    return [scalar(value, where)];
}

function stringMap(value: unknown, where: string): Record<string, string> {
    if (value === undefined || value === null) return {};
    if (!isMapping(value)) return fail(`${where} must be a mapping`);
    return Object.fromEntries(Object.entries(value).map(([key, v]) => [key, scalar(v, `${where}.${key}`)]));
}

const EVENTS = ["push", "pull_request", "workflow_dispatch"] as const;

/** Real events the course never fires: accepted, so a file using one is not called invalid. */
const OTHER_EVENTS = new Set([
    "create",
    "delete",
    "issue_comment",
    "issues",
    "merge_group",
    "pull_request_review",
    "pull_request_target",
    "release",
    "repository_dispatch",
    "schedule",
    "workflow_call",
    "workflow_run",
]);

function filter(value: unknown, where: string): Filter {
    if (value === undefined || value === null) return {};
    if (!isMapping(value)) return fail(`${where} must be a mapping`);
    const out: Filter = {};
    for (const [key, v] of Object.entries(value)) {
        const values = list(v, `${where}.${key}`);
        if (key === "branches") out.branches = values;
        else if (key === "branches-ignore") out.branchesIgnore = values;
        else if (key === "tags") out.tags = values;
        else if (key === "tags-ignore") out.tagsIgnore = values;
        else if (key === "paths") out.paths = values;
        else if (key === "paths-ignore") out.pathsIgnore = values;
        else if (key !== "types" && key !== "inputs") fail(`Unexpected value '${key}' in ${where}`);
    }
    for (const [name, both] of [
        ["branches", out.branches && out.branchesIgnore],
        ["tags", out.tags && out.tagsIgnore],
        ["paths", out.paths && out.pathsIgnore],
    ] as const) {
        if (both) fail(`${where}: you may only define one of '${name}' and '${name}-ignore'`);
    }
    return out;
}

const INPUT_TYPES: readonly InputType[] = ["string", "number", "boolean", "choice", "environment"];

/** `on.workflow_dispatch`: nothing but the inputs the person starting the run fills in. */
function dispatch(value: unknown): Dispatch {
    const out: Dispatch = { inputs: {} };
    if (value === undefined || value === null) return out;
    const where = "on.workflow_dispatch";
    if (!isMapping(value)) return fail(`${where} must be a mapping`);
    for (const key of Object.keys(value)) if (key !== "inputs") fail(`Unexpected value '${key}' in ${where}`);
    if (value.inputs === undefined || value.inputs === null) return out;
    if (!isMapping(value.inputs)) return fail(`${where}.inputs must be a mapping`);
    for (const [name, config] of Object.entries(value.inputs)) {
        const at = `${where}.inputs.${name}`;
        if (config !== null && !isMapping(config)) fail(`${at} must be a mapping`);
        const fields = (config ?? {}) as Mapping;
        for (const key of Object.keys(fields)) {
            if (!["description", "required", "default", "type", "options", "deprecationMessage"].includes(key)) {
                fail(`Unexpected value '${key}' in ${at}`);
            }
        }
        const type = fields.type === undefined ? "string" : scalar(fields.type, `${at}.type`);
        const known = INPUT_TYPES.find(t => t === type);
        if (!known) fail(`${at}: unexpected type '${type}'`);
        const options = fields.options === undefined ? undefined : list(fields.options, `${at}.options`);
        if (known === "choice" && !options?.length) fail(`${at}: a choice input needs 'options'`);
        const preset = fields.default === undefined ? undefined : scalar(fields.default, `${at}.default`);
        if (known === "choice" && preset !== undefined && !options!.includes(preset)) {
            fail(`${at}: default '${preset}' is not one of the options`);
        }
        out.inputs[name] = { type: known!, required: String(fields.required) === "true", default: preset, options };
    }
    return out;
}

function triggers(value: unknown): Workflow["on"] {
    if (value === undefined || value === null) return fail("No event triggers defined in `on`");
    const on: Workflow["on"] = {};
    const add = (name: string, config: unknown) => {
        const event = EVENTS.find(e => e === name);
        if (OTHER_EVENTS.has(name)) return;
        if (!event) fail(`Unexpected value '${name}' in on`);
        else if (event === "workflow_dispatch") on[event] = dispatch(config);
        else on[event] = filter(config, `on.${name}`);
    };
    if (typeof value === "string") add(value, null);
    else if (Array.isArray(value)) for (const name of list(value, "on")) add(name, null);
    else if (isMapping(value)) for (const [name, config] of Object.entries(value)) add(name, config);
    else fail("`on` must be an event, a list of events or a mapping");
    return on;
}

function step(value: unknown, where: string): Step {
    if (!isMapping(value)) return fail(`${where} must be a mapping`);
    for (const key of Object.keys(value)) {
        const known = ["name", "id", "uses", "run", "if", "with", "env", "shell", "working-directory"];
        if (![...known, "continue-on-error", "timeout-minutes"].includes(key)) {
            fail(`Unexpected value '${key}' in ${where}`);
        }
    }
    const uses = value.uses === undefined ? undefined : scalar(value.uses, `${where}.uses`);
    const run = value.run === undefined ? undefined : scalar(value.run, `${where}.run`);
    if ((uses === undefined) === (run === undefined)) fail(`${where} needs exactly one of 'uses' or 'run'`);
    if (uses !== undefined && !uses.startsWith("./") && !uses.includes("@")) {
        fail(`${where}: '${uses}' needs a version, such as ${uses}@v1`);
    }
    return {
        id: value.id === undefined ? undefined : scalar(value.id, `${where}.id`),
        name: value.name === undefined ? undefined : scalar(value.name, `${where}.name`),
        uses,
        run,
        if: value.if === undefined ? undefined : condition(value.if, `${where}.if`),
        continueOnError: String(value["continue-on-error"]) === "true",
        with: stringMap(value.with, `${where}.with`),
        env: stringMap(value.env, `${where}.env`),
    };
}

/** An `if:` expression. GitHub's expressions take single quotes only. */
function condition(value: unknown, where: string): string {
    const text = scalar(value, where);
    if (text.includes('"')) fail(`${where}: unexpected symbol '"'. Expressions use single quotes.`);
    return text;
}

function permissions(value: unknown, where: string): Record<string, string> | undefined {
    if (value === undefined) return undefined;
    if (value === "write-all") return { "*": "write" };
    if (value === "read-all") return { "*": "read" };
    return stringMap(value, where);
}

function job(id: string, value: unknown): Job {
    const where = `jobs.${id}`;
    if (!isMapping(value)) return fail(`${where} must be a mapping`);
    const known = [
        "name",
        "runs-on",
        "needs",
        "if",
        "strategy",
        "env",
        "permissions",
        "steps",
        "environment",
        "concurrency",
        "timeout-minutes",
        "outputs",
        "defaults",
    ];
    for (const key of Object.keys(value)) if (!known.includes(key)) fail(`Unexpected value '${key}' in ${where}`);
    if (value["runs-on"] === undefined) fail(`${where}: required property 'runs-on' is missing`);
    if (!Array.isArray(value.steps) || value.steps.length === 0) fail(`${where}: required property 'steps' is missing`);

    const matrix: Job["matrix"] = {};
    if (value.strategy !== undefined) {
        if (!isMapping(value.strategy)) fail(`${where}.strategy must be a mapping`);
        const raw = (value.strategy as Mapping).matrix;
        if (raw !== undefined) {
            if (!isMapping(raw)) fail(`${where}.strategy.matrix must be a mapping`);
            for (const [key, v] of Object.entries(raw as Mapping)) {
                if (!Array.isArray(v) || v.length === 0) fail(`${where}.strategy.matrix.${key} must be a list`);
                matrix[key] = list(v, `${where}.strategy.matrix.${key}`);
            }
        }
    }

    return {
        id,
        runsOn: list(value["runs-on"], `${where}.runs-on`).join(", "),
        needs: value.needs === undefined ? [] : list(value.needs, `${where}.needs`),
        if: value.if === undefined ? undefined : condition(value.if, `${where}.if`),
        matrix,
        env: stringMap(value.env, `${where}.env`),
        permissions: permissions(value.permissions, `${where}.permissions`),
        steps: (value.steps as unknown[]).map((s, i) => step(s, `${where}.steps[${i}]`)),
    };
}

/** Jobs in an order where each comes after everything it `needs`. */
function inOrder(jobs: Job[]): Job[] {
    const byId = new Map(jobs.map(j => [j.id, j]));
    const done = new Set<string>();
    const busy = new Set<string>();
    const order: Job[] = [];
    const visit = (j: Job) => {
        if (done.has(j.id)) return;
        if (busy.has(j.id)) fail(`Circular dependency in jobs.${j.id}.needs`);
        busy.add(j.id);
        for (const need of j.needs) {
            const next = byId.get(need);
            if (!next) fail(`Job '${j.id}' depends on unknown job '${need}'`);
            else visit(next);
        }
        busy.delete(j.id);
        done.add(j.id);
        order.push(j);
    };
    jobs.forEach(visit);
    return order;
}

export function parseWorkflow(source: string): ParseResult {
    const document = parseDocument(source);
    const [error] = document.errors;
    if (error) return { ok: false, error: `Invalid YAML: ${error.message.split("\n")[0]}` };
    try {
        const data: unknown = document.toJS();
        if (!isMapping(data)) return fail("The file must be a mapping with `on` and `jobs`");
        for (const key of Object.keys(data)) {
            if (!["name", "run-name", "on", "env", "permissions", "concurrency", "defaults", "jobs"].includes(key)) {
                fail(`Unexpected value '${key}' at the top level`);
            }
        }
        if (!isMapping(data.jobs) || Object.keys(data.jobs).length === 0) fail("No jobs defined in `jobs`");
        return {
            ok: true,
            workflow: {
                name: data.name === undefined ? undefined : scalar(data.name, "name"),
                on: triggers(data.on),
                env: stringMap(data.env, "env"),
                permissions: permissions(data.permissions, "permissions"),
                jobs: inOrder(Object.entries(data.jobs as Mapping).map(([id, value]) => job(id, value))),
            },
        };
    } catch (e) {
        if (e instanceof Invalid) return { ok: false, error: e.message };
        throw e;
    }
}

/**
 * GitHub's filter patterns: `*` stops at a slash, `**` does not, and `**` followed by a slash also
 * matches no folder at all. `?` and `+` repeat the character before them; `[0-9]` is a set.
 */
export function matchesPattern(pattern: string, value: string): boolean {
    const source = pattern
        .split(/(\*\*\/|\*\*|\*|\?|\+|\[[A-Za-z0-9-]+\])/)
        .map(part => {
            if (part === "**/") return "(?:.*/)?";
            if (part === "**") return ".*";
            if (part === "*") return "[^/]*";
            if (part === "?" || part === "+" || /^\[[A-Za-z0-9-]+\]$/.test(part)) return part;
            return part.replace(/[.^${}()|[\]\\]/g, "\\$&");
        })
        .join("");
    try {
        return new RegExp(`^${source}$`).test(value);
    } catch {
        // `?` or `+` with nothing before it, or a backwards range: GitHub rejects the pattern too.
        return false;
    }
}

/** Patterns in order; a later `!pattern` takes a match back. */
export function matchesAny(patterns: readonly string[], value: string): boolean {
    let matched = false;
    for (const pattern of patterns) {
        if (pattern.startsWith("!")) {
            if (matched && matchesPattern(pattern.slice(1), value)) matched = false;
        } else if (matchesPattern(pattern, value)) {
            matched = true;
        }
    }
    return matched;
}

function pathsAllow(f: Filter, changed: readonly string[]): boolean {
    if (f.paths && !changed.some(path => matchesAny(f.paths!, path))) return false;
    if (f.pathsIgnore && changed.every(path => matchesAny(f.pathsIgnore!, path))) return false;
    return true;
}

/** Does a push of this branch (or tag) start the workflow? */
export function triggeredByPush(
    workflow: Workflow,
    ref: { name: string; isTag: boolean },
    changed: readonly string[],
): boolean {
    const f = workflow.on.push;
    if (!f) return false;
    const branchFilter = f.branches !== undefined || f.branchesIgnore !== undefined;
    const tagFilter = f.tags !== undefined || f.tagsIgnore !== undefined;
    if (ref.isTag) {
        if (f.tags) return matchesAny(f.tags, ref.name);
        if (f.tagsIgnore) return !matchesAny(f.tagsIgnore, ref.name);
        return !branchFilter;
    }
    if (tagFilter && !branchFilter) return false;
    if (f.branches && !matchesAny(f.branches, ref.name)) return false;
    if (f.branchesIgnore && matchesAny(f.branchesIgnore, ref.name)) return false;
    return pathsAllow(f, changed);
}

/** Does a pull request into `base` start the workflow? */
export function triggeredByPullRequest(workflow: Workflow, base: string, changed: readonly string[]): boolean {
    const f = workflow.on.pull_request;
    if (!f) return false;
    if (f.branches && !matchesAny(f.branches, base)) return false;
    if (f.branchesIgnore && matchesAny(f.branchesIgnore, base)) return false;
    return pathsAllow(f, changed);
}
