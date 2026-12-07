import { CLASS_LIMITS, type ClassRules, type HintPolicy, type LevelRule } from "@mastery/account";

import { ALL_LEVELS } from "~/content";

/**
 * A class's level plan and rules as the teacher edits them, apart from React and dnd-kit, so the
 * rules (no duplicates, the Worker's limit, where an insert lands, what a save sends) live in one
 * tested place. Every function leaves its input alone; an edit that changes nothing returns the
 * input itself, so a caller can compare by reference.
 *
 * An SQL class with no list of its own follows every level of the game (the Worker's default), so
 * the editor starts from the class's levels as the Worker answers them, which is that full list.
 */

export type Plan = readonly string[];

export interface AddResult {
    plan: Plan;
    /** Ids that were actually inserted. */
    added: string[];
    /** New ids that did not fit under the limit. */
    overflow: number;
}

function clampIndex(index: number, length: number): number {
    if (!Number.isFinite(index)) return length;
    return Math.min(Math.max(Math.trunc(index), 0), length);
}

/** Insert `ids` at `at` (the end by default), skipping what is already there, up to the limit. */
export function insertLevels(
    plan: Plan,
    ids: readonly string[],
    at: number = plan.length,
    limit: number = CLASS_LIMITS.levelsMax,
): AddResult {
    const present = new Set(plan);
    const fresh: string[] = [];
    for (const id of ids) {
        if (present.has(id)) continue;
        present.add(id);
        fresh.push(id);
    }
    const room = Math.max(0, limit - plan.length);
    const added = fresh.slice(0, room);
    const overflow = fresh.length - added.length;
    if (added.length === 0) return { plan, added, overflow };
    const index = clampIndex(at, plan.length);
    return { plan: [...plan.slice(0, index), ...added, ...plan.slice(index)], added, overflow };
}

export function removeLevels(plan: Plan, ids: readonly string[]): Plan {
    const gone = new Set(ids);
    const next = plan.filter(id => !gone.has(id));
    return next.length === plan.length ? plan : next;
}

/** Move the item at `from` to index `to` (clamped), like dnd-kit's `arrayMove`. */
export function moveLevel(plan: Plan, from: number, to: number): Plan {
    if (!Number.isInteger(from) || from < 0 || from >= plan.length) return plan;
    const target = clampIndex(to, plan.length - 1);
    if (target === from) return plan;
    const next = [...plan];
    const [item] = next.splice(from, 1);
    next.splice(target, 0, item!);
    return next;
}

/** One step (or `delta` steps) for an id, stopping at the ends: the move buttons. */
export function moveLevelBy(plan: Plan, id: string, delta: number): Plan {
    const from = plan.indexOf(id);
    return from === -1 ? plan : moveLevel(plan, from, from + delta);
}

/** The plan in the order the game teaches the levels: the "sort by course" button. */
export function sortByCourse(plan: Plan): Plan {
    const order = new Map(ALL_LEVELS.map((entry, index) => [entry.level.id, index]));
    const next = [...plan].sort((a, b) => (order.get(a) ?? Infinity) - (order.get(b) ?? Infinity));
    return samePlan(plan, next) ? plan : next;
}

export function samePlan(a: Plan, b: Plan): boolean {
    return a.length === b.length && a.every((id, index) => id === b[index]);
}

export interface PlanDiff {
    added: number;
    removed: number;
    reordered: boolean;
}

/** What the save bar reports: +added −removed, and whether the shared levels moved. */
export function planDiff(base: Plan, next: Plan): PlanDiff {
    const before = new Set(base);
    const after = new Set(next);
    const kept = next.filter(id => before.has(id));
    const keptBefore = base.filter(id => after.has(id));
    return {
        added: next.filter(id => !before.has(id)).length,
        removed: base.filter(id => !after.has(id)).length,
        reordered: !samePlan(kept, keptBefore),
    };
}

// ── Rules ────────────────────────────────────────────────────────────────────

/** One level's override, or the rules without it when `rule` overrides nothing. */
export function withLevelRule(rules: ClassRules, id: string, rule: Partial<LevelRule>): ClassRules {
    const current = rules.levels[id] ?? { dueAt: null, hints: null };
    const next: LevelRule = { ...current, ...rule };
    const levels = { ...rules.levels };
    if (next.dueAt === null && next.hints === null) delete levels[id];
    else levels[id] = next;
    return { ...rules, levels };
}

export function withClassHints(rules: ClassRules, hints: HintPolicy): ClassRules {
    return rules.hints === hints ? rules : { ...rules, hints };
}

/** The rules as a save sends them: overrides only for levels still in the plan. */
export function rulesForPlan(rules: ClassRules, plan: Plan): ClassRules {
    const keep = new Set(plan);
    const levels: Record<string, LevelRule> = {};
    for (const [id, rule] of Object.entries(rules.levels)) {
        if (keep.has(id) && (rule.dueAt !== null || rule.hints !== null)) levels[id] = rule;
    }
    return { hints: rules.hints, builder: rules.builder, levels };
}

/** Whether two rule sets would save the same thing. Deadlines compare as instants. */
export function sameRules(a: ClassRules, b: ClassRules): boolean {
    if (a.hints !== b.hints || a.builder !== b.builder) return false;
    const ids = new Set([...Object.keys(a.levels), ...Object.keys(b.levels)]);
    for (const id of ids) {
        const x = a.levels[id] ?? { dueAt: null, hints: null };
        const y = b.levels[id] ?? { dueAt: null, hints: null };
        if (x.hints !== y.hints) return false;
        const dx = x.dueAt === null ? null : Date.parse(x.dueAt);
        const dy = y.dueAt === null ? null : Date.parse(y.dueAt);
        if (dx !== dy) return false;
    }
    return true;
}

// ── Deadlines in a date field ────────────────────────────────────────────────

/**
 * An ISO time as `<input type="datetime-local">` shows it, in this browser's time zone, or "" for
 * none. The teacher sets the date where they are; the Worker stores the instant.
 */
export function toLocalInput(iso: string | null): string {
    if (!iso) return "";
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return "";
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** The field's value back as an ISO instant, or null for an empty or unreadable field. */
export function fromLocalInput(value: string): string | null {
    if (!value) return null;
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date.toISOString();
}
