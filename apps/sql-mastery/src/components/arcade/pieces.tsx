"use client";

import type { ReactNode } from "react";

import { useI18n } from "~/contexts/LanguageContext";
import type { Cell, MiniTable } from "~/lib/arcade/types";

/** A cell as SQLite prints it, NULL dimmed and italic like in the result tables. */
function CellText({ value }: { value: Cell }) {
    const { t } = useI18n();
    if (value === null) return <span className="text-gm-ink-dim italic">{t("console.null")}</span>;
    return <>{String(value)}</>;
}

/** A mini table in the sheet grid's look, its name in an amber tab above it. */
export function MiniTableView({
    name,
    columns,
    rows,
    caption,
}: {
    name: string;
    columns: readonly string[];
    rows: readonly (readonly Cell[])[];
    caption?: ReactNode;
}) {
    return (
        <figure className="min-w-0">
            <figcaption className="text-gm-cyan mb-1 [font-family:var(--font-code)] text-xs font-semibold">
                {name}
            </figcaption>
            <div className="data-frame gm-scroll" dir="ltr">
                <table className="data-grid">
                    <thead>
                        <tr>
                            {columns.map(column => (
                                <th key={column} scope="col" className="text-start">
                                    {column}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((row, rowIndex) => (
                            <tr key={rowIndex}>
                                {row.map((cell, cellIndex) => (
                                    <td
                                        key={cellIndex}
                                        className={typeof cell === "number" ? "text-end" : "text-start"}>
                                        <CellText value={cell} />
                                    </td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            {caption && <p className="sheet-caption mt-1">{caption}</p>}
        </figure>
    );
}

export function TableView({ table }: { table: MiniTable }) {
    return <MiniTableView name={table.name} columns={table.columns} rows={table.rows} />;
}

/** The state of an answer button once the round is over. */
export type ChoiceState = "idle" | "right" | "wrong" | "missed";

/** One answer to pick. After the round the right one turns mint, a wrong pick coral. */
export function ChoiceButton({
    children,
    state,
    disabled,
    onClick,
    mono = true,
}: {
    children: ReactNode;
    state: ChoiceState;
    disabled: boolean;
    onClick: () => void;
    mono?: boolean;
}) {
    const tone =
        state === "right"
            ? "border-gm-lime-edge bg-gm-lime text-gm-void"
            : state === "wrong"
              ? "border-gm-coral-edge bg-gm-coral text-gm-void"
              : state === "missed"
                ? "border-gm-lime-edge text-gm-lime bg-gm-night"
                : "border-gm-line bg-gm-night text-gm-ink hover:border-gm-cyan hover:-translate-y-0.5";
    return (
        <button
            type="button"
            onClick={onClick}
            disabled={disabled}
            aria-pressed={state === "wrong" || state === "right" ? true : undefined}
            className={`focus-visible:outline-gm-cyan flex min-h-12 w-full cursor-pointer items-center justify-center rounded-[10px] border-2 px-4 py-2 text-base font-bold shadow-[0_3px_0_var(--color-gm-line)] transition-[transform,border-color,background-color] duration-150 focus-visible:outline-3 focus-visible:outline-offset-2 disabled:cursor-default motion-reduce:transition-none motion-reduce:hover:translate-y-0 ${
                mono ? "[font-family:var(--font-code)]" : ""
            } ${tone}`}>
            <span>{children}</span>
        </button>
    );
}

/** The tone of a choice after the round: the picked one right or wrong, the right one shown when missed. */
export function choiceState<T>(option: T, answer: T, picked: T | null, revealed: boolean): ChoiceState {
    if (!revealed) return "idle";
    if (option === answer) return picked === answer ? "right" : "missed";
    return option === picked ? "wrong" : "idle";
}
