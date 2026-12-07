"use client";

import { ArrowDown, ArrowUp } from "lucide-react";
import type { ReactNode } from "react";

import { CodeBlock, type LineMark } from "~/components/code/CodeBlock";
import { useI18n } from "~/contexts/LanguageContext";
import type { ArrangeTask, BlankTask, ChoiceTask, FixTask, LinesTask, Task } from "~/content/types";
import { wrongBlanks, type Answer, type Grade } from "~/lib/check";
import { tokenize, TOKEN_CLASS } from "~/lib/highlight";

export interface WidgetProps<T extends Task, A extends Answer> {
    task: T;
    answer: A;
    onChange: (answer: A) => void;
    /** No more changes: the task is solved, or the exam is over. */
    locked: boolean;
    /** The result of the last check, when there was one and the answer has not changed since. */
    grade: Grade | null;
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
        <div role="radiogroup" className="flex flex-col gap-2">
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
                        className={`${OPTION} ${optionTone(picked, grade, locked)} ${
                            task.mono ? "rs-code whitespace-pre-wrap" : "text-sm font-medium"
                        }`}>
                        {pick(option.label)}
                    </button>
                );
            })}
        </div>
    );
}

function LinesWidget({
    task,
    answer,
    onChange,
    locked,
    grade,
}: WidgetProps<LinesTask, Extract<Answer, { kind: "lines" }>>) {
    const marks: Record<number, LineMark> = {};
    for (const line of answer.lines) {
        marks[line] = grade ? (task.answer.includes(line) ? "right" : "wrong") : "selected";
    }
    if (locked && grade?.correct) for (const line of task.answer) marks[line] = "right";
    return (
        <CodeBlock
            code={task.code}
            marks={marks}
            disabledLines={locked}
            onToggleLine={line =>
                onChange({
                    kind: "lines",
                    lines: answer.lines.includes(line)
                        ? answer.lines.filter(value => value !== line)
                        : [...answer.lines, line],
                })
            }
        />
    );
}

function FixWidget({ task, answer, onChange, locked, grade }: WidgetProps<FixTask, Extract<Answer, { kind: "fix" }>>) {
    const { t } = useI18n();
    const marks: Record<number, LineMark> = {};
    for (let line = task.target[0]; line <= task.target[1]; line += 1) marks[line] = "replace";
    return (
        <div className="flex flex-col gap-3">
            <CodeBlock
                code={task.code}
                marks={marks}
                caption={t("task.fix.target", { from: task.target[0], to: task.target[1] })}
            />
            <div role="radiogroup" aria-label={t("task.fix.options")} className="flex flex-col gap-2">
                {task.options.map((option, index) => {
                    const picked = answer.index === index;
                    return (
                        <button
                            key={index}
                            type="button"
                            role="radio"
                            aria-checked={picked}
                            disabled={locked}
                            onClick={() => onChange({ kind: "fix", index })}
                            className={`${OPTION} ${optionTone(picked, grade, locked)} !py-2`}>
                            {option.code === "" ? (
                                <span className="text-gm-ink-soft text-sm font-medium">{t("task.fix.delete")}</span>
                            ) : (
                                <SnippetLines code={option.code} />
                            )}
                        </button>
                    );
                })}
            </div>
        </div>
    );
}

/** A few lines of code without the panel around them, for options. */
function SnippetLines({ code }: { code: string }) {
    return (
        <span className="rs-code block overflow-x-auto">
            {code.split("\n").map((line, index) => (
                <span key={index} className="block whitespace-pre">
                    {tokenize(line).map((token, tokenIndex) => (
                        <span key={tokenIndex} className={TOKEN_CLASS[token.kind]}>
                            {token.text}
                        </span>
                    ))}
                    {line === "" ? " " : null}
                </span>
            ))}
        </span>
    );
}

function ArrangeWidget({
    task,
    answer,
    onChange,
    locked,
    grade,
}: WidgetProps<ArrangeTask, Extract<Answer, { kind: "arrange" }>>) {
    const { t } = useI18n();
    const move = (position: number, delta: -1 | 1) => {
        const target = position + delta;
        if (target < 0 || target >= answer.order.length) return;
        const next = [...answer.order];
        [next[position], next[target]] = [next[target]!, next[position]!];
        onChange({ kind: "arrange", order: next });
    };
    const tone = grade ? (grade.correct ? "border-gm-lime-edge" : "border-gm-coral-edge") : "border-gm-line";
    return (
        <ol aria-label={t("task.arrange.list")} className={`gm-inset rounded-[0.85rem] border-2 p-2 ${tone}`}>
            {answer.order.map((lineIndex, position) => {
                const text = task.lines[lineIndex] ?? "";
                return (
                    <li key={lineIndex} className="flex items-center gap-2 rounded-lg px-1 py-0.5">
                        <span className="flex shrink-0 flex-col">
                            <ArrowButton
                                direction="up"
                                disabled={locked || position === 0}
                                label={t("task.arrange.up", { n: position + 1 })}
                                onClick={() => move(position, -1)}
                            />
                            <ArrowButton
                                direction="down"
                                disabled={locked || position === answer.order.length - 1}
                                label={t("task.arrange.down", { n: position + 1 })}
                                onClick={() => move(position, 1)}
                            />
                        </span>
                        <code className="rs-code min-w-0 overflow-x-auto whitespace-pre">
                            {tokenize(text).map((token, index) => (
                                <span key={index} className={TOKEN_CLASS[token.kind]}>
                                    {token.text}
                                </span>
                            ))}
                            {text === "" ? " " : null}
                        </code>
                    </li>
                );
            })}
        </ol>
    );
}

function ArrowButton({
    direction,
    disabled,
    label,
    onClick,
}: {
    direction: "up" | "down";
    disabled: boolean;
    label: string;
    onClick: () => void;
}) {
    const Icon = direction === "up" ? ArrowUp : ArrowDown;
    return (
        <button
            type="button"
            disabled={disabled}
            onClick={onClick}
            aria-label={label}
            title={label}
            className="text-gm-ink-soft hover:text-gm-cyan focus-visible:outline-gm-cyan flex h-5 w-8 cursor-pointer items-center justify-center rounded focus-visible:outline-2 disabled:cursor-default disabled:opacity-25">
            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
    );
}

function BlankWidget({
    task,
    answer,
    onChange,
    locked,
    grade,
}: WidgetProps<BlankTask, Extract<Answer, { kind: "blank" }>>) {
    const { t } = useI18n();
    const wrong = grade && !grade.correct ? new Set(wrongBlanks(task, answer.values)) : new Set<number>();
    const set = (index: number, value: string) => {
        const values = [...answer.values];
        values[index] = value;
        onChange({ kind: "blank", values });
    };
    const control = (number: number): ReactNode => {
        const index = number - 1;
        const spec = task.blanks[index];
        if (!spec) return `__${number}__`;
        const tone = grade?.correct
            ? "border-gm-lime-edge"
            : wrong.has(index)
              ? "border-gm-coral-edge"
              : "border-gm-cyan-edge";
        const className = `rs-code bg-gm-void text-gm-ink focus-visible:outline-gm-cyan mx-0.5 rounded-md border-2 px-1.5 py-0.5 focus-visible:outline-2 ${tone}`;
        const label = t("task.blank.label", { n: number });
        if (spec.choices) {
            return (
                <select
                    aria-label={label}
                    disabled={locked}
                    value={answer.values[index] ?? ""}
                    onChange={event => set(index, event.target.value)}
                    className={className}>
                    <option value="">…</option>
                    {spec.choices.map(choice => (
                        <option key={choice} value={choice}>
                            {choice}
                        </option>
                    ))}
                </select>
            );
        }
        return (
            <input
                aria-label={label}
                disabled={locked}
                value={answer.values[index] ?? ""}
                onChange={event => set(index, event.target.value)}
                spellCheck={false}
                autoCapitalize="off"
                autoComplete="off"
                autoCorrect="off"
                size={Math.max(6, (spec.accept[0]?.length ?? 6) + 2)}
                className={className}
            />
        );
    };
    return (
        <div className="gm-inset overflow-x-auto rounded-[0.85rem] py-2">
            <div className="rs-code min-w-max">
                {task.code.split("\n").map((line, lineIndex) => (
                    <div key={lineIndex} className="flex items-baseline px-4">
                        <span
                            aria-hidden="true"
                            className="text-gm-ink-dim/70 w-9 shrink-0 pe-3 text-end tabular-nums select-none">
                            {lineIndex + 1}
                        </span>
                        <span className="whitespace-pre">
                            {line.split(/(__\d+__)/).map((part, partIndex) => {
                                const match = /^__(\d+)__$/.exec(part);
                                if (match) return <span key={partIndex}>{control(Number(match[1]))}</span>;
                                return tokenize(part).map((token, tokenIndex) => (
                                    <span key={`${partIndex}-${tokenIndex}`} className={TOKEN_CLASS[token.kind]}>
                                        {token.text}
                                    </span>
                                ));
                            })}
                            {line === "" ? " " : null}
                        </span>
                    </div>
                ))}
            </div>
        </div>
    );
}

/** The input of a task, whatever its kind. Grading lives in lib/check.ts; this only collects the answer. */
export function TaskWidget(props: {
    task: Task;
    answer: Answer;
    onChange: (answer: Answer) => void;
    locked: boolean;
    grade: Grade | null;
}) {
    const { task, answer } = props;
    if (answer.kind !== task.kind) return null;
    const common = { locked: props.locked, grade: props.grade };
    switch (task.kind) {
        case "choice":
            return (
                <div className="flex flex-col gap-3">
                    {task.code && <CodeBlock code={task.code} playground={false} />}
                    <ChoiceWidget
                        task={task}
                        answer={answer as Extract<Answer, { kind: "choice" }>}
                        onChange={props.onChange}
                        {...common}
                    />
                </div>
            );
        case "lines":
            return (
                <LinesWidget
                    task={task}
                    answer={answer as Extract<Answer, { kind: "lines" }>}
                    onChange={props.onChange}
                    {...common}
                />
            );
        case "fix":
            return (
                <FixWidget
                    task={task}
                    answer={answer as Extract<Answer, { kind: "fix" }>}
                    onChange={props.onChange}
                    {...common}
                />
            );
        case "arrange":
            return (
                <ArrangeWidget
                    task={task}
                    answer={answer as Extract<Answer, { kind: "arrange" }>}
                    onChange={props.onChange}
                    {...common}
                />
            );
        case "blank":
            return (
                <BlankWidget
                    task={task}
                    answer={answer as Extract<Answer, { kind: "blank" }>}
                    onChange={props.onChange}
                    {...common}
                />
            );
    }
}
