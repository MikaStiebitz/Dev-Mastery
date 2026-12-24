"use client";

import {
    closestCenter,
    DndContext,
    DragOverlay,
    KeyboardSensor,
    MouseSensor,
    pointerWithin,
    TouchSensor,
    useDraggable,
    useDroppable,
    useSensor,
    useSensors,
    type Active,
    type Announcements,
    type CollisionDetection,
    type DragEndEvent,
    type DragOverEvent,
    type DragStartEvent,
    type Over,
} from "@dnd-kit/core";
import {
    SortableContext,
    sortableKeyboardCoordinates,
    useSortable,
    verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
    CLASS_LIMITS,
    HINT_POLICIES,
    type ApiFailure,
    type ClassRules,
    type HintPolicy,
    type LevelRule,
    type TeacherClassDetail,
} from "@mastery/account";
import { searchKey, searchText } from "@mastery/i18n/text";
import {
    ArrowDown,
    ArrowUp,
    CalendarClock,
    Check,
    GripVertical,
    HelpCircle,
    ListOrdered,
    Loader2,
    Plus,
    Search,
    SlidersHorizontal,
    SortAsc,
    X,
} from "lucide-react";
import { forwardRef, useId, useMemo, useState, type ButtonHTMLAttributes } from "react";

import { useI18n } from "~/contexts/LanguageContext";
import { COURSES, courseLevels, findLevel, levelCode, type LevelEntry } from "~/content";
import {
    fromLocalInput,
    insertLevels,
    moveLevel,
    moveLevelBy,
    planDiff,
    removeLevels,
    sortByCourse,
    toLocalInput,
    withLevelRule,
    type Plan,
} from "~/lib/classPlan";
import { classroomApi } from "~/lib/classroom";

import { ErrorLine, useClassroomAccount } from "../shared";

const PLAN_PREFIX = "plan:";
const LIB_PREFIX = "lib:";
const PLAN_DROP_ID = "plan-drop";

type DragData = { kind: "plan" | "library"; id: string };

function dataOf(item: Active | Over | null | undefined): DragData | undefined {
    const data = item?.data.current as Partial<DragData> | undefined;
    return data && (data.kind === "plan" || data.kind === "library") && typeof data.id === "string"
        ? (data as DragData)
        : undefined;
}

/**
 * Within the plan the nearest item's centre wins. From the library a level targets the plan only
 * while the pointer is over the plan pane, and then the nearest item decides where it lands.
 */
const collisionDetection: CollisionDetection = args => {
    const items = args.droppableContainers.filter(container => String(container.id).startsWith(PLAN_PREFIX));
    if (dataOf(args.active)?.kind === "plan") return closestCenter({ ...args, droppableContainers: items });
    const within = pointerWithin(args);
    if (within.length === 0) return [];
    return items.length > 0 ? closestCenter({ ...args, droppableContainers: items }) : within;
};

export interface PlannerProps {
    detail: TeacherClassDetail;
    /** The draft plan, or the saved one. */
    plan: Plan;
    /** The draft rules (only `levels` is edited here), or the saved ones. */
    rules: ClassRules;
    /** False when the Worker answered without rules (deployed before migration 0007). */
    rulesSupported: boolean;
    dirty: boolean;
    onPlan: (plan: Plan) => void;
    onRules: (rules: ClassRules) => void;
    onDiscard: () => void;
    /** The Worker's answer after a save. */
    onSaved: (detail: TeacherClassDetail) => void;
}

/**
 * The Levels tab: the game's levels on one side, the class's plan on the other. Levels are dragged
 * into the plan and around in it (mouse, touch, or the keyboard: Space, arrows, Space), or moved
 * with the buttons beside them. Each planned level can get its own deadline and hint rule. Edits are
 * a draft held by the dashboard until the save bar sends them, so switching tabs keeps them.
 */
export function LevelPlanner({
    detail,
    plan,
    rules,
    rulesSupported,
    dirty,
    onPlan,
    onRules,
    onDiscard,
    onSaved,
}: PlannerProps) {
    const { t, pick } = useI18n();
    const { authed } = useClassroomAccount()!;
    const [drag, setDrag] = useState<DragData | null>(null);
    const [overId, setOverId] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);
    const [failure, setFailure] = useState<ApiFailure | null>(null);
    const [notice, setNotice] = useState("");
    const [open, setOpen] = useState<string | null>(null);

    const nameOf = (id: string) => {
        const entry = findLevel(id);
        return entry ? `${levelCode(entry)} ${pick(entry.level.title)}` : id;
    };

    const add = (ids: readonly string[], at?: number) => {
        const result = insertLevels(plan, ids, at);
        if (result.plan !== plan) onPlan(result.plan);
        setNotice(
            result.overflow > 0
                ? t("classTeach.plan.full", { max: CLASS_LIMITS.levelsMax })
                : result.added.length === 1
                  ? t("classTeach.plan.addedOne", { level: nameOf(result.added[0]!) })
                  : result.added.length > 1
                    ? t("classTeach.plan.added", { count: result.added.length })
                    : "",
        );
    };

    const remove = (ids: readonly string[]) => {
        const next = removeLevels(plan, ids);
        if (next !== plan) onPlan(next);
        if (ids.length === 1) setNotice(t("classTeach.plan.removedOne", { level: nameOf(ids[0]!) }));
    };

    const save = async () => {
        setBusy(true);
        setFailure(null);
        const levels: Record<string, LevelRule> = {};
        for (const id of plan) {
            const rule = rules.levels[id];
            if (rule && (rule.dueAt !== null || rule.hints !== null)) levels[id] = rule;
        }
        const result = await authed(token =>
            classroomApi.update(token, detail.id, {
                levels: [...plan],
                // Only the per-level part is this tab's; the class-wide rules are the saved ones.
                ...(rulesSupported
                    ? { rules: { hints: detail.rules!.hints, builder: detail.rules!.builder, levels } }
                    : {}),
            }),
        );
        setBusy(false);
        if (!result.ok) {
            setFailure(result);
            return;
        }
        setNotice(t("classTeach.plan.saved"));
        onSaved(result.class);
    };

    // ── Dragging ─────────────────────────────────────────────────────────────

    const sensors = useSensors(
        // A click on a button stays a click until the pointer has really moved.
        useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
        // A short press, so a finger can still scroll the library.
        useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 8 } }),
        useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
    );

    const onDragStart = ({ active }: DragStartEvent) => {
        setDrag(dataOf(active) ?? null);
        setOverId(null);
    };
    const onDragOver = ({ over }: DragOverEvent) => {
        const target = dataOf(over);
        setOverId(target?.kind === "plan" ? target.id : over?.id === PLAN_DROP_ID ? PLAN_DROP_ID : null);
    };
    const onDragEnd = ({ active, over }: DragEndEvent) => {
        const data = dataOf(active);
        setDrag(null);
        setOverId(null);
        if (!data || !over) return;
        const target = dataOf(over);
        if (data.kind === "library") {
            const at = target?.kind === "plan" ? plan.indexOf(target.id) : plan.length;
            add([data.id], at === -1 ? plan.length : at);
            return;
        }
        if (target?.kind !== "plan" || target.id === data.id) return;
        onPlan(moveLevel(plan, plan.indexOf(data.id), plan.indexOf(target.id)));
    };

    const position = (id: string) => plan.indexOf(id) + 1;
    const announcements: Announcements = {
        onDragStart({ active }) {
            const data = dataOf(active);
            if (!data) return undefined;
            return data.kind === "plan"
                ? t("classTeach.dnd.pickedUp", {
                      level: nameOf(data.id),
                      position: position(data.id),
                      total: plan.length,
                  })
                : t("classTeach.dnd.pickedUpLibrary", { level: nameOf(data.id) });
        },
        onDragOver({ active, over }) {
            const data = dataOf(active);
            const target = dataOf(over);
            if (!data || target?.kind !== "plan") return undefined;
            return t("classTeach.dnd.over", {
                level: nameOf(data.id),
                position: position(target.id),
                total: plan.length,
            });
        },
        onDragEnd({ active, over }) {
            const data = dataOf(active);
            if (!data) return undefined;
            if (!over) return t("classTeach.dnd.cancelled", { level: nameOf(data.id) });
            return t("classTeach.dnd.dropped", { level: nameOf(data.id) });
        },
        onDragCancel({ active }) {
            const data = dataOf(active);
            return data ? t("classTeach.dnd.cancelled", { level: nameOf(data.id) }) : undefined;
        },
    };

    const diff = planDiff(detail.levels, plan);
    const dropIndex =
        drag?.kind === "library" && overId !== null
            ? overId === PLAN_DROP_ID
                ? plan.length
                : plan.indexOf(overId)
            : null;

    return (
        <DndContext
            sensors={sensors}
            collisionDetection={collisionDetection}
            onDragStart={onDragStart}
            onDragOver={onDragOver}
            onDragEnd={onDragEnd}
            onDragCancel={() => {
                setDrag(null);
                setOverId(null);
            }}
            accessibility={{
                announcements,
                screenReaderInstructions: { draggable: t("classTeach.dnd.instructions") },
            }}>
            <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
                <PlanSheet
                    plan={plan}
                    rules={rules}
                    rulesSupported={rulesSupported}
                    dropIndex={dropIndex}
                    accepting={drag?.kind === "library"}
                    open={open}
                    onToggle={id => setOpen(current => (current === id ? null : id))}
                    onMove={(id, delta) => onPlan(moveLevelBy(plan, id, delta))}
                    onRemove={id => remove([id])}
                    onRule={(id, rule) => onRules(withLevelRule(rules, id, rule))}
                    onSort={() => onPlan(sortByCourse(plan))}
                    className="lg:order-2"
                />
                <Library plan={plan} onAdd={add} onRemove={remove} className="lg:order-1" />
            </div>

            <DragOverlay dropAnimation={null}>{drag ? <DragTicket id={drag.id} /> : null}</DragOverlay>

            <p role="status" aria-live="polite" className="sr-only">
                {notice}
            </p>

            {(dirty || failure) && (
                <div className="border-gm-line bg-gm-night/95 sticky bottom-3 z-10 mt-6 flex flex-wrap items-center gap-3 rounded-[10px] border-2 px-4 py-3 shadow-[0_6px_0_var(--color-gm-line)] backdrop-blur">
                    <p className="text-gm-ink-soft min-w-0 flex-1 text-sm">
                        <span className="text-gm-ink font-semibold">{t("classTeach.save.unsaved")}</span>{" "}
                        <span className="[font-family:var(--font-code)] text-xs">
                            {diff.added > 0 && <span className="text-gm-lime">+{diff.added} </span>}
                            {diff.removed > 0 && <span className="text-gm-coral">−{diff.removed} </span>}
                            {diff.reordered && t("classTeach.save.reordered")}
                        </span>
                    </p>
                    {plan.length === 0 && (
                        <p className="text-gm-gold w-full text-sm sm:order-last">{t("classTeach.save.empty")}</p>
                    )}
                    {failure && <ErrorLine failure={failure} className="w-full sm:order-last" />}
                    <button
                        type="button"
                        onClick={() => {
                            setFailure(null);
                            onDiscard();
                        }}
                        disabled={busy}
                        className="btn-arcade btn-arcade-sm btn-arcade-night">
                        {t("classTeach.save.discard")}
                    </button>
                    <button
                        type="button"
                        onClick={() => void save()}
                        disabled={busy || plan.length === 0 || !dirty}
                        className="btn-arcade btn-arcade-sm btn-arcade-cyan">
                        {busy && (
                            <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
                        )}
                        {busy ? t("classroom.settings.saving") : t("classTeach.save.save")}
                    </button>
                </div>
            )}
        </DndContext>
    );
}

// ── The plan ─────────────────────────────────────────────────────────────────

function PlanSheet({
    plan,
    rules,
    rulesSupported,
    dropIndex,
    accepting,
    open,
    onToggle,
    onMove,
    onRemove,
    onRule,
    onSort,
    className,
}: {
    plan: Plan;
    rules: ClassRules;
    rulesSupported: boolean;
    dropIndex: number | null;
    accepting: boolean;
    open: string | null;
    onToggle: (id: string) => void;
    onMove: (id: string, delta: number) => void;
    onRemove: (id: string) => void;
    onRule: (id: string, rule: Partial<LevelRule>) => void;
    onSort: () => void;
    className: string;
}) {
    const { t, language } = useI18n();
    const { setNodeRef, isOver } = useDroppable({ id: PLAN_DROP_ID });
    return (
        <section
            aria-labelledby="plan-title"
            className={`sheet min-w-0 shadow-[0_6px_0_var(--color-gm-line)] ${className}`}>
            <div className="sheet-head">
                <span className="sheet-tab">{t("classTeach.plan.tab")}</span>
                <h3 id="plan-title" className="sheet-title">
                    {t("classTeach.plan.title")}
                </h3>
                <span className="sheet-meta tabular-nums">
                    {plan.length.toLocaleString(language)}/{CLASS_LIMITS.levelsMax.toLocaleString(language)}
                </span>
            </div>
            <div className="border-gm-rule flex flex-wrap items-center gap-2 border-b px-4 py-2.5">
                <p className="text-gm-ink-dim min-w-0 flex-1 text-xs leading-relaxed">{t("classTeach.plan.lead")}</p>
                <button
                    type="button"
                    onClick={onSort}
                    disabled={plan.length < 2}
                    className="border-gm-line text-gm-ink-soft hover:border-gm-grape-hi hover:text-gm-ink focus-visible:outline-gm-cyan inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-[0.6rem] border-2 px-3 text-sm font-semibold transition-colors duration-150 focus-visible:outline-3 focus-visible:outline-offset-2 disabled:cursor-default disabled:opacity-40">
                    <SortAsc className="h-3.5 w-3.5" aria-hidden="true" />
                    {t("classTeach.plan.sort")}
                </button>
            </div>
            <div ref={setNodeRef} className="p-3 sm:p-4">
                {plan.length === 0 ? (
                    <div
                        className={`flex flex-col items-center gap-3 rounded-[10px] border-2 border-dashed px-5 py-10 text-center transition-colors duration-150 ${
                            isOver || accepting ? "border-gm-cyan bg-gm-cyan/5" : "border-gm-line"
                        }`}>
                        <ListOrdered className="text-gm-ink-dim h-6 w-6" aria-hidden="true" />
                        <p className="text-gm-ink-soft max-w-[34ch] text-sm">{t("classTeach.plan.empty")}</p>
                    </div>
                ) : (
                    <SortableContext
                        items={plan.map(id => `${PLAN_PREFIX}${id}`)}
                        strategy={verticalListSortingStrategy}>
                        <ol className="space-y-2">
                            {plan.map((id, index) => (
                                <PlanItem
                                    key={id}
                                    id={id}
                                    index={index}
                                    total={plan.length}
                                    rule={rules.levels[id]}
                                    rulesSupported={rulesSupported}
                                    open={open === id}
                                    edge={
                                        dropIndex === index
                                            ? "before"
                                            : dropIndex === plan.length && index === plan.length - 1
                                              ? "after"
                                              : null
                                    }
                                    onToggle={() => onToggle(id)}
                                    onMove={delta => onMove(id, delta)}
                                    onRemove={() => onRemove(id)}
                                    onRule={rule => onRule(id, rule)}
                                />
                            ))}
                        </ol>
                    </SortableContext>
                )}
            </div>
        </section>
    );
}

function PlanItem({
    id,
    index,
    total,
    rule,
    rulesSupported,
    open,
    edge,
    onToggle,
    onMove,
    onRemove,
    onRule,
}: {
    id: string;
    index: number;
    total: number;
    rule: LevelRule | undefined;
    rulesSupported: boolean;
    open: boolean;
    edge: "before" | "after" | null;
    onToggle: () => void;
    onMove: (delta: number) => void;
    onRemove: () => void;
    onRule: (rule: Partial<LevelRule>) => void;
}) {
    const { t, pick, language } = useI18n();
    const formId = useId();
    const entry = findLevel(id);
    const name = entry ? pick(entry.level.title) : id;
    const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
        id: `${PLAN_PREFIX}${id}`,
        data: { kind: "plan", id } satisfies DragData,
        attributes: { roleDescription: t("classTeach.dnd.role") },
    });
    const first = index === 0;
    const last = index === total - 1;
    const due = rule?.dueAt ? new Date(rule.dueAt) : null;

    return (
        <li
            ref={setNodeRef}
            style={{ transform: CSS.Translate.toString(transform), transition }}
            className={`relative rounded-[10px] border-2 transition-colors duration-150 ${
                isDragging ? "border-gm-grape-hi border-dashed opacity-60" : "border-gm-line bg-gm-void"
            }`}>
            {edge && (
                <span
                    className={`bg-gm-cyan pointer-events-none absolute inset-x-2 h-[3px] rounded-full ${edge === "before" ? "-top-[7px]" : "-bottom-[7px]"}`}
                    aria-hidden="true"
                />
            )}
            <div className="flex min-h-14 items-center gap-1 p-1">
                <IconButton
                    ref={setActivatorNodeRef}
                    {...attributes}
                    {...listeners}
                    aria-label={t("classTeach.plan.handle", { level: name, position: index + 1, total })}
                    className="w-9 cursor-grab touch-none active:cursor-grabbing">
                    <GripVertical className="h-4 w-4" aria-hidden="true" />
                </IconButton>
                <span
                    className="text-gm-ink-dim w-7 shrink-0 text-end [font-family:var(--font-code)] text-xs tabular-nums max-sm:hidden"
                    aria-hidden="true">
                    {String(index + 1).padStart(2, "0")}
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5 px-2 py-1">
                    {/* On a phone a line of its own: beside the code only a few letters would fit. */}
                    <span className="flex min-w-0 items-start gap-1 max-sm:flex-col sm:items-baseline sm:gap-2">
                        {entry && <span className="level-code shrink-0">{levelCode(entry)}</span>}
                        <span className="text-gm-ink text-sm font-semibold sm:truncate" title={name}>
                            {name}
                        </span>
                    </span>
                    {(due || rule?.hints) && (
                        <span className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs">
                            {due && (
                                <span className="text-gm-gold inline-flex items-center gap-1">
                                    <CalendarClock className="h-3 w-3" aria-hidden="true" />
                                    {new Intl.DateTimeFormat(language, {
                                        dateStyle: "short",
                                        timeStyle: "short",
                                    }).format(due)}
                                </span>
                            )}
                            {rule?.hints && (
                                <span className="text-gm-cyan inline-flex items-center gap-1">
                                    <HelpCircle className="h-3 w-3" aria-hidden="true" />
                                    {t(`classTeach.hints.short.${rule.hints}`)}
                                </span>
                            )}
                        </span>
                    )}
                </span>
                <span className={`flex shrink-0 items-center ${isDragging ? "invisible" : ""}`}>
                    {rulesSupported && (
                        <IconButton
                            aria-label={t("classTeach.plan.options", { level: name })}
                            title={t("classTeach.plan.options", { level: name })}
                            aria-expanded={open}
                            aria-controls={formId}
                            onClick={onToggle}
                            className={open ? "text-gm-cyan" : ""}>
                            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
                        </IconButton>
                    )}
                    <IconButton
                        aria-label={t("classTeach.plan.up", { level: name })}
                        title={t("classTeach.plan.up", { level: name })}
                        aria-disabled={first || undefined}
                        onClick={() => !first && onMove(-1)}
                        className="max-sm:hidden">
                        <ArrowUp className="h-4 w-4" aria-hidden="true" />
                    </IconButton>
                    <IconButton
                        aria-label={t("classTeach.plan.down", { level: name })}
                        title={t("classTeach.plan.down", { level: name })}
                        aria-disabled={last || undefined}
                        onClick={() => !last && onMove(1)}
                        className="max-sm:hidden">
                        <ArrowDown className="h-4 w-4" aria-hidden="true" />
                    </IconButton>
                    <IconButton
                        tone="danger"
                        aria-label={t("classTeach.plan.remove", { level: name })}
                        title={t("classTeach.plan.remove", { level: name })}
                        onClick={onRemove}>
                        <X className="h-4 w-4" aria-hidden="true" />
                    </IconButton>
                </span>
            </div>
            {open && rulesSupported && (
                <div id={formId} className="border-gm-rule grid gap-3 border-t px-3 py-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                        <label htmlFor={`${formId}-due`} className="text-gm-ink-soft block text-xs font-semibold">
                            {t("classTeach.level.due")}
                        </label>
                        <div className="flex gap-2">
                            <input
                                id={`${formId}-due`}
                                type="datetime-local"
                                value={toLocalInput(rule?.dueAt ?? null)}
                                onChange={event => onRule({ dueAt: fromLocalInput(event.target.value) })}
                                className="gm-field h-10 min-w-0 flex-1 text-sm"
                            />
                            {rule?.dueAt && (
                                <IconButton
                                    aria-label={t("classTeach.level.clearDue")}
                                    title={t("classTeach.level.clearDue")}
                                    onClick={() => onRule({ dueAt: null })}
                                    className="h-10 w-10">
                                    <X className="h-4 w-4" aria-hidden="true" />
                                </IconButton>
                            )}
                        </div>
                        <p className="text-gm-ink-dim text-xs">{t("classTeach.level.dueHint")}</p>
                    </div>
                    <div className="space-y-1.5">
                        <label htmlFor={`${formId}-hints`} className="text-gm-ink-soft block text-xs font-semibold">
                            {t("classTeach.level.hints")}
                        </label>
                        <select
                            id={`${formId}-hints`}
                            value={rule?.hints ?? ""}
                            onChange={event =>
                                onRule({ hints: event.target.value === "" ? null : (event.target.value as HintPolicy) })
                            }
                            className="gm-field h-10 text-sm">
                            <option value="">{t("classTeach.level.hintsClass")}</option>
                            {HINT_POLICIES.map(policy => (
                                <option key={policy} value={policy}>
                                    {t(`classTeach.hints.${policy}`)}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>
            )}
        </li>
    );
}

// ── The library ──────────────────────────────────────────────────────────────

function Library({
    plan,
    onAdd,
    onRemove,
    className,
}: {
    plan: Plan;
    onAdd: (ids: readonly string[]) => void;
    onRemove: (ids: readonly string[]) => void;
    className: string;
}) {
    const { t, pick, language } = useI18n();
    const searchId = useId();
    const [query, setQuery] = useState("");
    const inPlan = useMemo(() => new Set(plan), [plan]);
    const needle = searchKey(query).trim();
    const matches = (entry: LevelEntry) =>
        !needle ||
        searchKey(searchText(entry.level.title, language)).includes(needle) ||
        levelCode(entry).includes(needle) ||
        entry.level.id.includes(needle);

    return (
        <section aria-labelledby="library-title" className={`sheet min-w-0 ${className}`}>
            <div className="sheet-head">
                <span className="sheet-tab">{t("classTeach.library.tab")}</span>
                <h3 id="library-title" className="sheet-title">
                    {t("classTeach.library.title")}
                </h3>
            </div>
            <div className="border-gm-rule border-b px-4 py-2.5">
                <label htmlFor={searchId} className="sr-only">
                    {t("classTeach.library.search")}
                </label>
                <div className="relative">
                    <Search
                        className="text-gm-ink-dim pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2"
                        aria-hidden="true"
                    />
                    <input
                        id={searchId}
                        type="search"
                        // Empty, it follows the page, so the placeholder does too
                        dir={query ? "auto" : undefined}
                        value={query}
                        onChange={event => setQuery(event.target.value)}
                        placeholder={t("classTeach.library.search")}
                        className="gm-field h-10 ps-9 text-sm"
                    />
                </div>
            </div>
            <div className="gm-scroll max-h-[70vh] overflow-y-auto">
                {COURSES.map(course => {
                    const entries = courseLevels(course);
                    const shown = entries.filter(matches);
                    if (shown.length === 0) return null;
                    const ids = entries.map(entry => entry.level.id);
                    const all = ids.every(id => inPlan.has(id));
                    return (
                        <div key={course.id} className="border-gm-line border-b-2 last:border-b-0">
                            <div className="bg-gm-deep/50 flex items-center gap-2 px-4 py-2">
                                <h4 className="text-gm-ink min-w-0 flex-1 truncate text-sm font-semibold">
                                    {pick(course.title)}
                                </h4>
                                <GroupButton
                                    all={all}
                                    label={
                                        all ? t("classTeach.library.removeCourse") : t("classTeach.library.addCourse")
                                    }
                                    onClick={() => (all ? onRemove(ids) : onAdd(ids))}
                                />
                            </div>
                            {course.stages.map(stage => {
                                const stageEntries = entries.filter(entry => entry.stage === stage);
                                const visible = stageEntries.filter(matches);
                                if (visible.length === 0) return null;
                                const stageIds = stageEntries.map(entry => entry.level.id);
                                const stageAll = stageIds.every(id => inPlan.has(id));
                                return (
                                    <div key={stage.id}>
                                        <div className="flex items-center gap-2 px-4 pt-3 pb-1">
                                            <p className="text-gm-ink-dim min-w-0 flex-1 truncate [font-family:var(--font-code)] text-xs">
                                                {pick(stage.title)}
                                            </p>
                                            <GroupButton
                                                all={stageAll}
                                                small
                                                label={
                                                    stageAll
                                                        ? t("classTeach.library.removeStage", {
                                                              stage: pick(stage.title),
                                                          })
                                                        : t("classTeach.library.addStage", { stage: pick(stage.title) })
                                                }
                                                onClick={() => (stageAll ? onRemove(stageIds) : onAdd(stageIds))}
                                            />
                                        </div>
                                        <ul className="px-2 pb-2">
                                            {visible.map(entry => (
                                                <LibraryItem
                                                    key={entry.level.id}
                                                    entry={entry}
                                                    planned={inPlan.has(entry.level.id)}
                                                    onAdd={() => onAdd([entry.level.id])}
                                                />
                                            ))}
                                        </ul>
                                    </div>
                                );
                            })}
                        </div>
                    );
                })}
            </div>
        </section>
    );
}

function GroupButton({
    all,
    label,
    onClick,
    small,
}: {
    all: boolean;
    label: string;
    onClick: () => void;
    small?: boolean;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={`focus-visible:outline-gm-cyan inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-[0.6rem] border-2 font-semibold transition-colors duration-150 focus-visible:outline-3 focus-visible:outline-offset-2 ${
                small ? "min-h-8 px-2 text-xs" : "min-h-9 px-2.5 text-xs"
            } ${
                all
                    ? "border-gm-line text-gm-ink-dim hover:text-gm-coral"
                    : "border-gm-grape-edge text-gm-ink hover:border-gm-grape-hi"
            }`}>
            {all ? (
                <X className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {label}
        </button>
    );
}

function LibraryItem({ entry, planned, onAdd }: { entry: LevelEntry; planned: boolean; onAdd: () => void }) {
    const { t, pick } = useI18n();
    const name = pick(entry.level.title);
    const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
        id: `${LIB_PREFIX}${entry.level.id}`,
        data: { kind: "library", id: entry.level.id } satisfies DragData,
        disabled: planned,
    });
    return (
        <li
            ref={setNodeRef}
            className={`flex min-h-11 items-center gap-2 rounded-[0.6rem] px-2 ${
                planned ? "opacity-55" : "hover:bg-gm-deep"
            } ${isDragging ? "opacity-40" : ""}`}>
            <span
                {...(planned ? {} : listeners)}
                {...(planned ? {} : attributes)}
                // The add button is the keyboard's way in; the row is for the pointer.
                tabIndex={-1}
                className={`flex min-w-0 flex-1 items-center gap-2 py-1.5 ${planned ? "" : "cursor-grab touch-none active:cursor-grabbing"}`}>
                {!planned && <GripVertical className="text-gm-ink-dim h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                <span className="level-code shrink-0">{levelCode(entry)}</span>
                <span className="text-gm-ink-soft truncate text-sm" title={name}>
                    {name}
                </span>
            </span>
            {planned ? (
                <span className="text-gm-lime inline-flex shrink-0 items-center gap-1 px-2 text-xs font-semibold">
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="sr-only">{name}: </span>
                    {t("classTeach.library.inPlan")}
                </span>
            ) : (
                <IconButton
                    aria-label={t("classTeach.library.add", { level: name })}
                    title={t("classTeach.library.add", { level: name })}
                    onClick={onAdd}
                    className="h-9 w-9">
                    <Plus className="h-4 w-4" aria-hidden="true" />
                </IconButton>
            )}
        </li>
    );
}

function DragTicket({ id }: { id: string }) {
    const { pick } = useI18n();
    const entry = findLevel(id);
    return (
        <div className="border-gm-grape-hi bg-gm-night flex min-h-12 [rotate:-1.5deg] items-center gap-2.5 rounded-[10px] border-2 px-3 py-2 shadow-[6px_6px_0_0_var(--color-gm-grape)] motion-reduce:[rotate:0deg]">
            <GripVertical className="text-gm-ink-soft h-4 w-4 shrink-0" aria-hidden="true" />
            {entry && <span className="level-code shrink-0">{levelCode(entry)}</span>}
            <span className="text-gm-ink truncate text-sm font-semibold">{entry ? pick(entry.level.title) : id}</span>
        </div>
    );
}

/**
 * The small controls: flat until hovered, with a 44px target. `aria-disabled` rather than `disabled`
 * at the ends of the list, so the button just used keeps focus.
 */
const IconButton = forwardRef<
    HTMLButtonElement,
    ButtonHTMLAttributes<HTMLButtonElement> & { tone?: "neutral" | "danger" }
>(({ tone = "neutral", className = "", ...props }, ref) => (
    <button
        ref={ref}
        type="button"
        className={`text-gm-ink-dim focus-visible:outline-gm-cyan hover:bg-gm-deep flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-[0.7rem] transition-colors duration-150 focus-visible:outline-3 focus-visible:-outline-offset-2 aria-disabled:cursor-default aria-disabled:opacity-35 aria-disabled:hover:bg-transparent ${
            tone === "danger" ? "hover:text-gm-coral" : "hover:text-gm-ink"
        } ${className}`}
        {...props}
    />
));
IconButton.displayName = "IconButton";
