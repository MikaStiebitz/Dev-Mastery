"use client";

import type { CSSProperties } from "react";

import { useAttractLoop } from "./useAttractLoop";

const at = (ms: number, extra: Record<string, string | number> = {}) =>
    ({ "--at": `${ms}ms`, ...extra }) as CSSProperties;
const typed = (ms: number, chars: number) => at(ms, { "--steps": chars, "--dur": `${Math.max(500, chars * 38)}ms` });

const QUERY = ["SELECT name, price FROM products", "WHERE price < 20 ORDER BY price;"];
const ROWS = [
    ["Webcam cover", "4.99"],
    ["USB-C cable", "9.90"],
    ["Mouse pad", "12.50"],
];
const RESULT_AT = 2900;

/**
 * SQL Mastery's attract mode: a query typed into the editor, then its result grid row by row.
 * Decorative; the cabinet's text says what the game is.
 */
export function SqlDemo() {
    const ref = useAttractLoop<HTMLDivElement>(8000);
    return (
        <div ref={ref} aria-hidden="true" className="gm-inset overflow-hidden">
            <div className="border-gm-line bg-gm-deep flex items-center gap-2 border-b-2 px-3 py-2">
                <span className="bg-gm-cyan h-2 w-2 rounded-full" />
                <span className="font-code text-gm-ink-dim text-[0.7rem]">byte_shop.sqlite</span>
                <span
                    className="demo-show bg-gm-lime text-gm-void font-code ms-auto rounded-md px-1.5 py-0.5 text-[0.65rem] font-bold"
                    style={at(RESULT_AT - 300)}>
                    RUN ▸
                </span>
            </div>
            <div className="grid gap-3 p-3 sm:grid-cols-[1fr_11rem] sm:items-start">
                <div className="font-code min-h-[3.5rem] text-[0.75rem] leading-relaxed">
                    <div className="flex gap-2 whitespace-nowrap">
                        <span className="text-gm-cyan">sql&gt;</span>
                        <span
                            className="demo-type text-gm-ink inline-block overflow-hidden"
                            style={typed(0, QUERY[0]!.length)}>
                            <span className="text-gm-cyan">SELECT</span> name, price{" "}
                            <span className="text-gm-cyan">FROM</span> products
                        </span>
                    </div>
                    <div className="flex gap-2 ps-[2.6rem] whitespace-nowrap">
                        <span
                            className="demo-type text-gm-ink inline-block overflow-hidden"
                            style={typed(1350, QUERY[1]!.length)}>
                            <span className="text-gm-cyan">WHERE</span> price &lt;{" "}
                            <span className="text-gm-gold">20</span> <span className="text-gm-cyan">ORDER BY</span>{" "}
                            price;
                        </span>
                    </div>
                </div>

                <table className="font-code w-full border-separate border-spacing-0 text-[0.72rem]">
                    <thead>
                        <tr className="demo-show" style={at(RESULT_AT)}>
                            <th className="border-gm-line text-gm-cyan border-b-2 py-1 text-start font-semibold">
                                name
                            </th>
                            <th className="border-gm-line text-gm-cyan border-b-2 py-1 text-end font-semibold">
                                price
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {ROWS.map(([name, price], index) => (
                            <tr key={name} className="demo-show" style={at(RESULT_AT + 250 + index * 220)}>
                                <td className="border-gm-line/60 text-gm-ink border-b py-1">{name}</td>
                                <td className="border-gm-line/60 text-gm-ink border-b py-1 text-end tabular-nums">
                                    {price}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                    <tfoot>
                        <tr className="demo-show" style={at(RESULT_AT + 1000)}>
                            <td colSpan={2} className="text-gm-lime pt-1.5">
                                ✓ 3 rows
                            </td>
                        </tr>
                    </tfoot>
                </table>
            </div>
        </div>
    );
}
