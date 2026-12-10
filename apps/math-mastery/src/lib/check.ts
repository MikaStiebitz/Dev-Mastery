import type {
    ExprShape,
    ExprTask,
    GraphTask,
    Localized,
    NumberField,
    NumberForm,
    PointsTask,
    Pt,
    SetTask,
    Task,
} from "~/content/types";

import { evaluate, functionsOf, parse, ParseError, tryParse, variablesOf, type Node } from "./math/expr";
import { seededRandom } from "./math/random";

/**
 * Grading, without any React: what a learner typed or clicked, and whether it is right. Pure
 * functions over the task data, so every rule is unit-tested and the exam can grade a whole sheet at
 * the end. Every check is computed: numbers are compared by value, expressions at random points,
 * graphs along the x-axis.
 */

export type Answer =
    | { kind: "choice"; index: number }
    | { kind: "number"; values: readonly string[] }
    | { kind: "expr"; value: string }
    | { kind: "set"; value: string; none: boolean }
    | { kind: "points"; points: readonly Pt[] }
    | { kind: "graph"; values: Readonly<Record<string, number>> };

/** Why an answer was not accepted, beyond "wrong value": shown as a translated hint. */
export type Reason =
    | "parse"
    | "not-literal"
    | "not-integer"
    | "not-fraction"
    | "not-reduced"
    | "unknown-var"
    | "forbidden"
    | "shape-expanded"
    | "shape-collected"
    | "shape-factored"
    | "count";

export interface Grade {
    correct: boolean;
    /** Prose on why this answer is not it (a choice option's `why`). */
    why?: Localized;
    reason?: Reason;
    /** Extra detail for the reason, e.g. the unknown variable. */
    detail?: string;
    /** For number tasks: the fields that are wrong. */
    wrongFields?: readonly number[];
}

// ── Numbers ──────────────────────────────────────────────────────────────────

const LITERAL = /^[+-]?(\d+([.,]\d+)?|[.,]\d+)$/;
const FRACTION = /^([+-]?)(\d+)\/(\d+)$/;
const INTEGER = /^[+-]?\d+$/;

export function gcd(a: number, b: number): number {
    let x = Math.abs(a);
    let y = Math.abs(b);
    while (y) [x, y] = [y, x % y];
    return x;
}

/** Removes what a learner may write around a number: "x =", spaces, the field's unit. */
export function cleanNumberInput(input: string, unit?: string): string {
    let text = input.trim().replace(/^[a-zA-Z][a-zA-Z0-9_']*(\([a-z]\))?\s*=\s*/, "");
    if (unit) {
        const escaped = unit.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        text = text.replace(new RegExp(`\\s*${escaped}$`), "");
    }
    return text.replace(/\s+/g, "").replace(/−/g, "-");
}

export interface ReadNumber {
    value: number;
    reason?: Reason;
}

/** The value of a typed number under a form's rules; NaN with a reason when it does not qualify. */
export function readNumber(input: string, form: NumberForm = "literal", unit?: string): ReadNumber {
    const text = cleanNumberInput(input, unit);
    if (text === "") return { value: Number.NaN, reason: "parse" };
    const fraction = FRACTION.exec(text);
    switch (form) {
        case "integer":
            if (!INTEGER.test(text)) return { value: Number.NaN, reason: "not-integer" };
            return { value: Number(text) };
        case "fraction": {
            if (INTEGER.test(text)) return { value: Number(text) };
            if (!fraction) return { value: Number.NaN, reason: "not-fraction" };
            const [, sign, top, bottom] = fraction;
            const p = Number(top);
            const q = Number(bottom);
            if (q === 0) return { value: Number.NaN, reason: "parse" };
            if (q === 1 || gcd(p, q) !== 1) return { value: (sign === "-" ? -p : p) / q, reason: "not-reduced" };
            return { value: (sign === "-" ? -p : p) / q };
        }
        case "literal": {
            if (LITERAL.test(text)) return { value: Number(text.replace(",", ".")) };
            if (fraction) {
                const q = Number(fraction[3]);
                if (q === 0) return { value: Number.NaN, reason: "parse" };
                return { value: ((fraction[1] === "-" ? -1 : 1) * Number(fraction[2])) / q };
            }
            const node = tryParse(text);
            if (!node) return { value: Number.NaN, reason: "parse" };
            return { value: Number.NaN, reason: "not-literal" };
        }
        case "exact":
        case "any": {
            const node = tryParse(text);
            if (!node) return { value: Number.NaN, reason: "parse" };
            if (variablesOf(node).size > 0) return { value: Number.NaN, reason: "unknown-var" };
            return { value: evaluate(node) };
        }
    }
}

/** The exact value of a field's answer. */
export function fieldValue(field: Pick<NumberField, "answer">): number {
    return typeof field.answer === "number" ? field.answer : evaluate(parse(field.answer));
}

export function closeEnough(given: number, expected: number, tol?: number): boolean {
    if (!Number.isFinite(given) || !Number.isFinite(expected)) return false;
    const allowed = tol !== undefined ? tol + 1e-9 : 1e-9 * Math.max(1, Math.abs(expected));
    return Math.abs(given - expected) <= allowed;
}

function gradeField(field: NumberField, input: string): { ok: boolean; reason?: Reason } {
    const read = readNumber(input, field.form ?? "literal", field.unit);
    if (read.reason && read.reason !== "not-reduced") return { ok: false, reason: read.reason };
    const right = closeEnough(read.value, fieldValue(field), field.tol);
    if (!right) return { ok: false };
    if (read.reason === "not-reduced") return { ok: false, reason: "not-reduced" };
    return { ok: true };
}

// ── Expressions ──────────────────────────────────────────────────────────────

/** "y = 2x+1", "f(x) = …", "f'(x) = …": the part after the name. */
export function stripLeftSide(input: string): string {
    const match = /^\s*[a-zA-Z]{1,2}'*\s*(\(\s*[a-z]\s*(;\s*[a-z]\s*)*\))?\s*=(.*)$/.exec(input);
    return match ? match[3]! : input;
}

function stripNeg(node: Node): Node {
    return node.t === "neg" ? stripNeg(node.a) : node;
}

function isSum(node: Node): boolean {
    const inner = stripNeg(node);
    return inner.t === "bin" && (inner.op === "+" || inner.op === "-");
}

function hasVar(node: Node): boolean {
    return variablesOf(node).size > 0;
}

/** No product or whole power of a sum with variables is left to multiply out. */
export function isExpanded(node: Node): boolean {
    switch (node.t) {
        case "bin":
            if (node.op === "*" && hasVar(node) && (isSum(node.a) || isSum(node.b))) {
                // 3(x+1) is not expanded; (x+1)·2 neither.
                return false;
            }
            if (
                node.op === "^" &&
                isSum(node.a) &&
                hasVar(node.a) &&
                stripNeg(node.b).t === "num" &&
                Number.isInteger(evaluate(node.b)) &&
                evaluate(node.b) > 1
            ) {
                return false;
            }
            return isExpanded(node.a) && isExpanded(node.b);
        case "neg":
        case "fact":
            return isExpanded(node.a);
        case "call":
            return node.args.every(isExpanded);
        default:
            return true;
    }
}

function sumTerms(node: Node): Node[] {
    if (node.t === "bin" && (node.op === "+" || node.op === "-")) return [...sumTerms(node.a), ...sumTerms(node.b)];
    if (node.t === "neg") return sumTerms(node.a);
    return [node];
}

/** The powers of the variables in a monomial ({x: 2, y: 1} for 3x²y), or null when it is not one. */
function monomial(node: Node): Record<string, number> | null {
    switch (node.t) {
        case "num":
        case "const":
            return {};
        case "var":
            return { [node.name]: 1 };
        case "neg":
            return monomial(node.a);
        case "bin": {
            if (node.op === "*") {
                const a = monomial(node.a);
                const b = monomial(node.b);
                if (!a || !b) return null;
                const merged = { ...a };
                for (const [name, power] of Object.entries(b)) merged[name] = (merged[name] ?? 0) + power;
                return merged;
            }
            if (node.op === "/") return hasVar(node.b) ? null : monomial(node.a);
            if (node.op === "^") {
                if (!hasVar(node.a)) return hasVar(node.b) ? null : {};
                if (node.a.t !== "var" || hasVar(node.b)) return null;
                return { [node.a.name]: evaluate(node.b) };
            }
            return null;
        }
        default:
            return null;
    }
}

/** Expanded, and every power of the variables appears in one term only (3x + 2x is not collected). */
export function isCollected(node: Node): boolean {
    if (!isExpanded(node)) return false;
    const seen = new Set<string>();
    for (const term of sumTerms(node)) {
        const powers = monomial(term);
        if (!powers) continue;
        const key = Object.entries(powers)
            .filter(([, power]) => power !== 0)
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([name, power]) => `${name}^${power}`)
            .join("*");
        if (seen.has(key)) return false;
        seen.add(key);
    }
    return true;
}

/** A product, a power or a quotient at the top: something was factored out. */
export function isFactored(node: Node): boolean {
    const inner = stripNeg(node);
    return inner.t === "bin" && (inner.op === "*" || inner.op === "^" || inner.op === "/");
}

export function hasShape(node: Node, shape: ExprShape): boolean {
    switch (shape) {
        case "expanded":
            return isExpanded(node);
        case "collected":
            return isCollected(node);
        case "factored":
            return isFactored(node);
    }
}

/** Sample points for comparing expressions: fixed, so a grade never depends on luck. */
function samplePoints(vars: readonly string[], domain: ExprTask["domain"], count: number) {
    const random = seededRandom(20261210);
    return Array.from({ length: count }, () =>
        Object.fromEntries(
            vars.map(name => {
                const [low, high] = domain?.[name] ?? [-3, 3];
                return [name, low + (high - low) * random()];
            }),
        ),
    );
}

export interface ExprCompare {
    equal: boolean;
    /** How many sample points both sides were defined at. */
    compared: number;
}

/** Whether two expressions agree at sample points (or differ by one constant, for antiderivatives). */
export function sameFunction(
    given: Node,
    expected: Node,
    vars: readonly string[],
    domain?: ExprTask["domain"],
    upToConstant = false,
): ExprCompare {
    let compared = 0;
    let offset: number | null = null;
    for (const point of samplePoints(vars, domain, 16)) {
        const reference = evaluate(expected, point);
        if (!Number.isFinite(reference) || Math.abs(reference) > 1e9) continue;
        const value = evaluate(given, { ...point, C: 0 });
        if (!Number.isFinite(value)) return { equal: false, compared };
        compared += 1;
        const scale = 1e-6 * Math.max(1, Math.abs(reference), Math.abs(value));
        if (upToConstant) {
            const difference = value - reference;
            if (offset === null) offset = difference;
            else if (Math.abs(difference - offset) > scale) return { equal: false, compared };
        } else if (Math.abs(value - reference) > scale) return { equal: false, compared };
    }
    return { equal: compared >= 4, compared };
}

function gradeExpr(task: ExprTask, input: string): Grade {
    let node: Node;
    try {
        node = parse(stripLeftSide(input));
    } catch (error) {
        return { correct: false, reason: "parse", detail: error instanceof ParseError ? error.detail : "" };
    }
    const vars = task.vars ?? ["x"];
    const allowed = new Set([...vars, ...(task.upToConstant ? ["C"] : [])]);
    const unknown = [...variablesOf(node)].find(name => !allowed.has(name));
    if (unknown) return { correct: false, reason: "unknown-var", detail: unknown };
    const forbidden = [...functionsOf(node)].find(name => task.forbid?.includes(name));
    if (forbidden) return { correct: false, reason: "forbidden", detail: forbidden };
    const { equal } = sameFunction(node, parse(task.answer), vars, task.domain, task.upToConstant);
    if (!equal) return { correct: false };
    if (task.shape && !hasShape(node, task.shape)) return { correct: false, reason: `shape-${task.shape}` };
    return { correct: true };
}

// ── Solution sets ────────────────────────────────────────────────────────────

/** "x = 2; x = -3", "2 und -3", "2, -3" → ["2", "-3"]. A decimal comma ("2,5") stays inside its number. */
export function splitSet(input: string): string[] {
    return input
        .split(/;|\bund\b|\band\b|\boder\b|\bor\b|,(?!\d)|(?<!\d),/i)
        .map(part => part.trim())
        .filter(part => part !== "" && part !== "{" && part !== "}")
        .map(part => part.replace(/^\{|\}$/g, "").trim())
        .filter(Boolean);
}

function gradeSet(task: SetTask, answer: Extract<Answer, { kind: "set" }>): Grade {
    const expected = task.answer.map(value => (typeof value === "number" ? value : evaluate(parse(value))));
    if (answer.none) return { correct: expected.length === 0 };
    const values: number[] = [];
    for (const part of splitSet(answer.value)) {
        const read = readNumber(part, task.form ?? "exact");
        if (read.reason) return { correct: false, reason: read.reason };
        if (!values.some(value => closeEnough(value, read.value, task.tol))) values.push(read.value);
    }
    if (values.length !== expected.length) {
        return { correct: false, reason: values.length > 0 && expected.length > values.length ? "count" : undefined };
    }
    return { correct: expected.every(value => values.some(given => closeEnough(given, value, task.tol))) };
}

// ── Points and graphs ────────────────────────────────────────────────────────

function samePoint(a: Pt, b: Pt): boolean {
    return Math.abs(a[0] - b[0]) < 1e-9 && Math.abs(a[1] - b[1]) < 1e-9;
}

function gradePoints(task: PointsTask, points: readonly Pt[]): Grade {
    if (task.answer) {
        const expected = task.answer;
        if (points.length !== expected.length) return { correct: false, reason: "count" };
        return { correct: expected.every(point => points.some(given => samePoint(given, point))) };
    }
    if (task.onGraph) {
        const f = parse(task.onGraph);
        const count = task.count ?? 2;
        const distinct = points.filter(
            (point, index) => points.findIndex(other => Math.abs(other[0] - point[0]) < 1e-9) === index,
        );
        if (distinct.length < count || points.length !== count) return { correct: false, reason: "count" };
        return { correct: points.every(([x, y]) => closeEnough(y, evaluate(f, { x }), 1e-6)) };
    }
    return { correct: false };
}

/** The graph of the family with these slider values, sampled across the view. */
function graphSamples(task: GraphTask, values: Readonly<Record<string, number>>): number[] {
    const f = parse(task.expr);
    const [xmin, xmax] = task.view;
    return Array.from({ length: 41 }, (_, index) => evaluate(f, { ...values, x: xmin + ((xmax - xmin) * index) / 40 }));
}

function gradeGraph(task: GraphTask, values: Readonly<Record<string, number>>): Grade {
    const target = graphSamples(task, task.target);
    const given = graphSamples(task, values);
    const correct = target.every((y, index) => {
        const other = given[index]!;
        if (!Number.isFinite(y)) return !Number.isFinite(other);
        return Number.isFinite(other) && Math.abs(other - y) <= 1e-6 * Math.max(1, Math.abs(y));
    });
    return { correct };
}

// ── Everything ───────────────────────────────────────────────────────────────

/** The answer an untouched widget starts with. */
export function emptyAnswer(task: Task): Answer {
    switch (task.kind) {
        case "choice":
            return { kind: "choice", index: -1 };
        case "number":
            return { kind: "number", values: task.fields.map(() => "") };
        case "expr":
            return { kind: "expr", value: "" };
        case "set":
            return { kind: "set", value: "", none: false };
        case "points":
            return { kind: "points", points: [] };
        case "graph":
            return {
                kind: "graph",
                values: Object.fromEntries(task.sliders.map(slider => [slider.name, slider.value])),
            };
    }
}

/** Whether there is something to check yet. */
export function isAnswered(task: Task, answer: Answer): boolean {
    switch (answer.kind) {
        case "choice":
            return answer.index >= 0;
        case "number":
            return answer.values.every(value => value.trim() !== "");
        case "expr":
            return answer.value.trim() !== "";
        case "set":
            return answer.none || answer.value.trim() !== "";
        case "points":
            return answer.points.length > 0;
        case "graph":
            return task.kind === "graph";
    }
}

export function gradeTask(task: Task, answer: Answer): Grade {
    if (answer.kind !== task.kind) return { correct: false };
    switch (task.kind) {
        case "choice": {
            const option = task.options[(answer as Extract<Answer, { kind: "choice" }>).index];
            if (!option) return { correct: false };
            return option.correct ? { correct: true } : { correct: false, why: option.why };
        }
        case "number": {
            const { values } = answer as Extract<Answer, { kind: "number" }>;
            const results = task.fields.map((field, index) => gradeField(field, values[index] ?? ""));
            const wrongFields = results.flatMap((result, index) => (result.ok ? [] : [index]));
            if (wrongFields.length === 0) return { correct: true };
            const reason = results.find(result => result.reason)?.reason;
            return { correct: false, wrongFields, reason };
        }
        case "expr":
            return gradeExpr(task, (answer as Extract<Answer, { kind: "expr" }>).value);
        case "set":
            return gradeSet(task, answer as Extract<Answer, { kind: "set" }>);
        case "points":
            return gradePoints(task, (answer as Extract<Answer, { kind: "points" }>).points);
        case "graph":
            return gradeGraph(task, (answer as Extract<Answer, { kind: "graph" }>).values);
    }
}

/** A number written the way a learner would type it: no float noise (0.30000000000000004 → 0.3). */
export function formatNumber(value: number): string {
    if (Number.isInteger(value)) return String(value);
    return String(Number(value.toFixed(10)));
}

function fieldSolution(field: NumberField): string {
    if (typeof field.answer === "string") return field.answer;
    return formatNumber(field.answer);
}

/** The model answer of a task, as the widgets would hold it: "show solution", and the content tests. */
export function solutionOf(task: Task): Answer {
    switch (task.kind) {
        case "choice":
            return { kind: "choice", index: task.options.findIndex(option => option.correct) };
        case "number":
            return { kind: "number", values: task.fields.map(fieldSolution) };
        case "expr":
            return { kind: "expr", value: task.answer };
        case "set":
            return {
                kind: "set",
                value: task.answer.map(value => (typeof value === "number" ? formatNumber(value) : value)).join("; "),
                none: task.answer.length === 0,
            };
        case "points": {
            if (task.answer) return { kind: "points", points: task.answer };
            const f = parse(task.onGraph!);
            const [xmin, xmax] = task.view;
            const snap = task.snap ?? 1;
            const points: Pt[] = [];
            for (let x = Math.ceil(xmin / snap) * snap; x <= xmax && points.length < (task.count ?? 2); x += snap) {
                const y = evaluate(f, { x });
                const [, , ymin, ymax] = task.view;
                if (Number.isFinite(y) && y >= ymin && y <= ymax && Math.abs(y / snap - Math.round(y / snap)) < 1e-9) {
                    points.push([x, y]);
                }
            }
            return { kind: "points", points };
        }
        case "graph":
            return { kind: "graph", values: task.target };
    }
}
