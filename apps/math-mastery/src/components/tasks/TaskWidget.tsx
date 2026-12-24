"use client";

import { localDecimal } from "@mastery/i18n/numbers";
import { Plus, X } from "lucide-react";
import { useState } from "react";

import { MathInput } from "~/components/math/MathInput";
import { graphPath, Plane, TONE_COLOR } from "~/components/math/Plane";
import { Tex } from "~/components/math/Tex";
import { RichText } from "~/components/RichText";
import { useI18n } from "~/contexts/LanguageContext";
import {
    isLocalized,
    type ChoiceTask,
    type ExprTask,
    type GraphTask,
    type NumberTask,
    type PointsTask,
    type Pt,
    type SetTask,
    type Task,
} from "~/content/types";
import { formatNumber, readCoordinate, type Answer, type Grade } from "~/lib/check";
import { toLatex, tryParse } from "~/lib/math/expr";

export interface WidgetProps<T extends Task, A extends Answer> {
    task: T;
    answer: A;
    onChange: (answer: A) => void;
    /** No more changes: the task is solved, or the exam is over. */
    locked: boolean;
    /** The result of the last check, when there was one and the answer has not changed since. */
    grade: Grade | null;
    /** Enter in a field checks the answer. */
    onSubmit?: () => void;
}

const OPTION =
    "focus-visible:outline-gm-cyan w-full cursor-pointer rounded-[0.85rem] border-2 px-4 py-3 text-start transition-colors duration-150 focus-visible:outline-3 focus-visible:outline-offset-2 disabled:cursor-default";

function optionTone(picked: boolean, grade: Grade | null, locked: boolean): string {
    if (picked && grade)
        return grade.correct ? "border-gm-lime-edge bg-gm-lime/15" : "border-gm-coral-edge bg-gm-coral/15";
    if (picked) return "border-gm-cyan bg-gm-deep";
    return locked
        ? "border-gm-line bg-gm-night opacity-70"
        : "border-gm-line bg-gm-night hover:border-gm-grape-hi hover:bg-gm-deep";
}

function ChoiceWidget({
    task,
    answer,
    onChange,
    locked,
    grade,
}: WidgetProps<ChoiceTask, Extract<Answer, { kind: "choice" }>>) {
    const { pick } = useI18n();
    return (
        <div role="radiogroup" className="grid gap-2 sm:grid-cols-2">
            {task.options.map((option, index) => {
                const picked = answer.index === index;
                return (
                    <button
                        key={index}
                        type="button"
                        role="radio"
                        aria-checked={picked}
                        disabled={locked}
                        onClick={() => onChange({ kind: "choice", index })}
                        className={`${OPTION} ${optionTone(picked, grade, locked)} text-gm-ink text-base font-medium`}>
                        <RichText text={pick(option.label)} />
                    </button>
                );
            })}
        </div>
    );
}

function NumberWidget({
    task,
    answer,
    onChange,
    locked,
    grade,
    onSubmit,
}: WidgetProps<NumberTask, Extract<Answer, { kind: "number" }>>) {
    const { pick, t } = useI18n();
    const exactish = task.fields.some(field => field.form === "exact" || field.form === "any");
    const set = (index: number, value: string) =>
        onChange({ kind: "number", values: answer.values.map((old, at) => (at === index ? value : old)) });
    const fields = task.fields.map((field, index) => {
        const label = field.label && isLocalized(field.label) ? pick(field.label) : field.label;
        return (
            <MathInput
                key={index}
                value={answer.values[index] ?? ""}
                onChange={value => set(index, value)}
                label={task.columns ? undefined : label}
                ariaLabel={
                    label
                        ? t("task.field.named", { name: label.replace(/\$/g, "") })
                        : t("task.field", { n: index + 1 })
                }
                unit={field.unit}
                disabled={locked}
                invalid={grade?.wrongFields?.includes(index)}
                preview={field.form === "exact" || field.form === "any"}
                keys={exactish && index === 0}
                wide={Boolean(task.columns)}
                onEnter={onSubmit}
            />
        );
    });
    if (task.columns) {
        return (
            <div dir="ltr" className="flex gap-3 rtl:justify-end">
                <span
                    aria-hidden="true"
                    className="border-gm-ink-dim w-2 shrink-0 rounded-s-md border-y-2 border-s-2"
                />
                <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${task.columns}, minmax(0, 7rem))` }}>
                    {fields}
                </div>
                <span
                    aria-hidden="true"
                    className="border-gm-ink-dim w-2 shrink-0 rounded-e-md border-y-2 border-e-2"
                />
            </div>
        );
    }
    return <div className="flex flex-col gap-3">{fields}</div>;
}

function ExprWidget({
    task,
    answer,
    onChange,
    locked,
    grade,
    onSubmit,
}: WidgetProps<ExprTask, Extract<Answer, { kind: "expr" }>>) {
    const { t } = useI18n();
    return (
        <MathInput
            value={answer.value}
            onChange={value => onChange({ kind: "expr", value })}
            label={task.label}
            ariaLabel={t("task.expr.label")}
            placeholder={t("task.expr.placeholder")}
            disabled={locked}
            invalid={grade ? !grade.correct : false}
            preview
            keys
            wide
            onEnter={onSubmit}
        />
    );
}

function SetWidget({
    task,
    answer,
    onChange,
    locked,
    grade,
    onSubmit,
}: WidgetProps<SetTask, Extract<Answer, { kind: "set" }>>) {
    const { t } = useI18n();
    return (
        <div className="flex flex-col gap-3">
            <MathInput
                value={answer.value}
                onChange={value => onChange({ kind: "set", value, none: false })}
                label={`$${task.variable ?? "x"} =$`}
                ariaLabel={t("task.set.label")}
                placeholder={t("task.set.placeholder")}
                disabled={locked || answer.none}
                invalid={grade ? !grade.correct : false}
                wide
                onEnter={onSubmit}
            />
            <p className="text-gm-ink-dim text-xs">{t("task.set.help")}</p>
            <label className="text-gm-ink-soft inline-flex items-center gap-2 self-start text-sm font-semibold">
                <input
                    type="checkbox"
                    checked={answer.none}
                    disabled={locked}
                    onChange={event => onChange({ kind: "set", value: "", none: event.target.checked })}
                    className="accent-gm-cyan h-4 w-4"
                />
                {t("task.set.none")}
            </label>
        </div>
    );
}

function PointsWidget({
    task,
    answer,
    onChange,
    locked,
    grade,
}: WidgetProps<PointsTask, Extract<Answer, { kind: "points" }>>) {
    const { t, language } = useI18n();
    const [x, setX] = useState("");
    const [y, setY] = useState("");
    const snap = task.snap ?? 1;
    const max = task.answer?.length ?? task.count ?? 2;
    const toggle = (point: Pt) => {
        if (locked) return;
        const exists = answer.points.some(other => other[0] === point[0] && other[1] === point[1]);
        if (exists)
            onChange({
                kind: "points",
                points: answer.points.filter(other => other[0] !== point[0] || other[1] !== point[1]),
            });
        else if (answer.points.length < max) onChange({ kind: "points", points: [...answer.points, point] });
        else onChange({ kind: "points", points: [...answer.points.slice(1), point] });
    };
    const addTyped = () => {
        const px = readCoordinate(x, snap);
        const py = readCoordinate(y, snap);
        if (!Number.isFinite(px) || !Number.isFinite(py)) return;
        toggle([Math.round(px / snap) * snap, Math.round(py / snap) * snap]);
        setX("");
        setY("");
    };
    const tone = grade ? (grade.correct ? "lime" : "coral") : "gold";
    const show = (value: number) => localDecimal(formatNumber(value), language);
    return (
        <div className="flex flex-col gap-3">
            <Plane
                view={task.view}
                items={[
                    ...(task.items ?? []),
                    ...answer.points.map(point => ({ kind: "point" as const, at: point, tone: tone as "gold" })),
                ]}
                onPick={locked ? undefined : toggle}
                snap={snap}
                label={t("task.points.plane", { n: max })}
                className="max-h-[min(70dvh,34rem)]"
            />
            <p className="text-gm-ink-dim text-xs">{t("task.points.help", { n: max })}</p>
            <div dir="ltr" className="flex flex-wrap items-center gap-2 rtl:justify-end">
                {answer.points.map(point => (
                    <button
                        key={`${point[0]},${point[1]}`}
                        type="button"
                        disabled={locked}
                        onClick={() => toggle(point)}
                        aria-label={t("task.points.remove", { point: `(${show(point[0])} | ${show(point[1])})` })}
                        className="border-gm-gold-edge bg-gm-gold/10 text-gm-gold inline-flex items-center gap-1 rounded-full border-2 px-3 py-1 text-sm font-semibold tabular-nums">
                        ({show(point[0])} | {show(point[1])})
                        {!locked && <X className="h-3.5 w-3.5" aria-hidden="true" />}
                    </button>
                ))}
            </div>
            {!locked && (
                <form
                    className="flex flex-wrap items-center gap-2 text-sm"
                    onSubmit={event => {
                        event.preventDefault();
                        addTyped();
                    }}>
                    <span className="text-gm-ink-soft">{t("task.points.type")}</span>
                    <span dir="ltr" className="flex items-center gap-2">
                        <input
                            value={x}
                            onChange={event => setX(event.target.value)}
                            aria-label={t("task.points.x")}
                            placeholder="x"
                            inputMode="decimal"
                            className="bg-gm-night border-gm-line text-gm-ink focus-visible:outline-gm-cyan w-16 rounded-[0.6rem] border-2 px-2 py-1.5 focus-visible:outline-2"
                        />
                        <span className="text-gm-ink-dim">|</span>
                        <input
                            value={y}
                            onChange={event => setY(event.target.value)}
                            aria-label={t("task.points.y")}
                            placeholder="y"
                            inputMode="decimal"
                            className="bg-gm-night border-gm-line text-gm-ink focus-visible:outline-gm-cyan w-16 rounded-[0.6rem] border-2 px-2 py-1.5 focus-visible:outline-2"
                        />
                    </span>
                    <button type="submit" className="btn-arcade btn-arcade-night btn-arcade-sm">
                        <Plus className="h-4 w-4" aria-hidden="true" />
                        {t("task.points.add")}
                    </button>
                </form>
            )}
        </div>
    );
}

/** Sliders and the graph they draw, for graph tasks and the lesson's explore blocks. */
export function SliderGraph({
    expr,
    sliders,
    values,
    onChange,
    view,
    target,
    items,
    disabled,
    tone = "cyan",
    label,
}: {
    expr: string;
    sliders: GraphTask["sliders"];
    values: Readonly<Record<string, number>>;
    onChange: (values: Record<string, number>) => void;
    view: GraphTask["view"];
    target?: Readonly<Record<string, number>>;
    items?: GraphTask["items"];
    disabled?: boolean;
    tone?: "cyan" | "lime" | "coral";
    label: string;
}) {
    const { language } = useI18n();
    const node = tryParse(expr);
    const filled = (template: Readonly<Record<string, number>>) => {
        let text = expr;
        for (const slider of sliders)
            text = text.replace(new RegExp(`\\b${slider.name}\\b`, "g"), `(${template[slider.name]})`);
        return text;
    };
    return (
        <div className="flex flex-col gap-3">
            <Plane view={view} items={items} label={label} className="max-h-[min(70dvh,34rem)]">
                {node && target && (
                    <path
                        d={graphPath(node, view, target)}
                        fill="none"
                        stroke="var(--color-gm-ink-dim)"
                        strokeWidth={3}
                        strokeDasharray="9 7"
                    />
                )}
                {node && (
                    <path d={graphPath(node, view, values)} fill="none" stroke={TONE_COLOR[tone]} strokeWidth={3} />
                )}
            </Plane>
            <FormulaLine expr={filled(values)} />
            <div className="grid gap-3 sm:grid-cols-2">
                {sliders.map(slider => {
                    const value = values[slider.name] ?? slider.value;
                    const shown = localDecimal(formatNumber(value), language);
                    return (
                        <label key={slider.name} className="flex flex-col gap-1">
                            <span className="text-gm-ink-soft flex items-center justify-between text-sm font-semibold">
                                <Tex tex={slider.name} />
                                <span dir="ltr" className="text-gm-ink tabular-nums">
                                    {shown}
                                </span>
                            </span>
                            <input
                                type="range"
                                dir="ltr"
                                min={slider.min}
                                max={slider.max}
                                step={slider.step}
                                value={value}
                                disabled={disabled}
                                aria-label={slider.name}
                                aria-valuetext={shown}
                                onChange={event =>
                                    onChange({
                                        ...values,
                                        [slider.name]: Number(Number(event.target.value).toFixed(6)),
                                    })
                                }
                                className="accent-gm-cyan h-6 w-full"
                            />
                        </label>
                    );
                })}
            </div>
        </div>
    );
}

function FormulaLine({ expr }: { expr: string }) {
    const { language } = useI18n();
    const node = tryParse(
        expr.replace(/\(\s*(-?[\d.]+)\s*\)/g, (match, inner: string) => (inner.startsWith("-") ? match : inner)),
    );
    if (!node) return null;
    return (
        <p className="text-gm-ink text-center text-lg">
            <Tex tex={`y = ${simplifyLatex(node, language)}`} />
        </p>
    );
}

/** The family with its current values, written plainly: 1x → x, + -2 → - 2, 0x dropped where obvious. */
function simplifyLatex(node: NonNullable<ReturnType<typeof tryParse>>, language: string): string {
    let tex = toLatex(node, language)
        .replace(/\+ -/g, "- ")
        .replace(/- -/g, "+ ")
        .replace(/(^|[^\d.}])1 \\cdot /g, "$1")
        .replace(/(^|[^\d.}])1(?!\\right)([a-z(\\])/g, "$1$2");
    // Zero terms add nothing: (x - 0)^2 + 0 reads as x^2. A function keeps its brackets: sin(x).
    for (let pass = 0; pass < 2; pass += 1) {
        tex = tex
            .replace(/ [+-] 0(?: \\cdot [a-z])?(?![\d.{^]| \\cdot)/g, "")
            .replace(/(?<!\\[a-z]+)\\left\(([a-z])\\right\)/g, "$1")
            .replace(/\\left\((\\left\([^()]*\\right\))\\right\)/g, "$1");
    }
    return tex;
}

function GraphWidget({
    task,
    answer,
    onChange,
    locked,
    grade,
}: WidgetProps<GraphTask, Extract<Answer, { kind: "graph" }>>) {
    const { t } = useI18n();
    return (
        <SliderGraph
            expr={task.expr}
            sliders={task.sliders}
            values={answer.values}
            onChange={values => onChange({ kind: "graph", values })}
            view={task.view}
            target={task.showTarget ? task.target : undefined}
            items={task.items}
            disabled={locked}
            tone={grade ? (grade.correct ? "lime" : "coral") : "cyan"}
            label={t("task.graph.plane")}
        />
    );
}

/** The input of a task, by kind. */
export function TaskWidget(props: WidgetProps<Task, Answer>) {
    const { task } = props;
    switch (task.kind) {
        case "choice":
            return <ChoiceWidget {...(props as WidgetProps<ChoiceTask, Extract<Answer, { kind: "choice" }>>)} />;
        case "number":
            return <NumberWidget {...(props as WidgetProps<NumberTask, Extract<Answer, { kind: "number" }>>)} />;
        case "expr":
            return <ExprWidget {...(props as WidgetProps<ExprTask, Extract<Answer, { kind: "expr" }>>)} />;
        case "set":
            return <SetWidget {...(props as WidgetProps<SetTask, Extract<Answer, { kind: "set" }>>)} />;
        case "points":
            return <PointsWidget {...(props as WidgetProps<PointsTask, Extract<Answer, { kind: "points" }>>)} />;
        case "graph":
            return <GraphWidget {...(props as WidgetProps<GraphTask, Extract<Answer, { kind: "graph" }>>)} />;
    }
}
