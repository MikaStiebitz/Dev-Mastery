"use client";

import { useState } from "react";

import { useI18n } from "~/contexts/LanguageContext";
import type { World } from "~/sim/world";

import { TabBar } from "./Tabs";

type Table = "books" | "authors" | "loans" | "users" | "webhooks" | "deliveries";

type Cell = string | number | boolean;

function rowsOf(world: World, table: Table): { columns: string[]; rows: Cell[][] } {
    switch (table) {
        case "books":
            return {
                columns: ["id", "title", "author_id", "genre", "year", "rating", "copies", "available"],
                rows: world.books.map(b => [b.id, b.title, b.author_id, b.genre, b.year, b.rating, b.copies, b.available]),
            };
        case "authors":
            return { columns: ["id", "name", "born"], rows: world.authors.map(a => [a.id, a.name, a.born]) };
        case "loans":
            return { columns: ["id", "user_id", "book_id", "status", "created_at"], rows: world.loans.map(l => [l.id, l.user_id, l.book_id, l.status, l.created_at]) };
        case "users":
            return { columns: ["id", "name", "email", "role"], rows: world.users.map(u => [u.id, u.name, u.email, u.role]) };
        case "webhooks":
            return { columns: ["id", "url", "events", "active"], rows: world.webhooks.map(w => [w.id, w.url, w.events.join(", "), w.active]) };
        case "deliveries":
            return {
                columns: ["id", "webhook_id", "event", "status", "attempts", "response_status"],
                rows: world.deliveries.map(d => [d.id, d.webhook_id, d.event, d.status, d.attempts, d.response_status]),
            };
    }
}

/**
 * What the server holds right now, like the tables panel of the SQL app. A real API hides its
 * database; here you may look, so you can check that a POST really created something.
 */
export function DataPanel({ world, version }: { world: World; version: number }) {
    const { t } = useI18n();
    const [table, setTable] = useState<Table>("books");
    const { columns, rows } = rowsOf(world, table);
    const tabs = (["books", "authors", "loans", "users", "webhooks", "deliveries"] as const).map(id => ({ id, label: t(`data.${id}`) }));
    return (
        <details className="gm-panel group p-4" data-version={version}>
            <summary className="text-gm-ink-dim focus-visible:outline-gm-cyan min-h-10 cursor-pointer text-xs font-bold tracking-wide uppercase focus-visible:outline-3 focus-visible:outline-offset-2">
                {t("data.title")}
            </summary>
            <p className="text-gm-ink-dim mt-2 text-xs">{t("data.hint")}</p>
            <TabBar tabs={tabs} value={table} onChange={setTable} label={t("data.title")} className="mt-3" />
            <div dir="ltr" className="bg-gm-void border-gm-line mt-3 max-h-72 overflow-auto rounded-xl border-2">
                {rows.length === 0 ? (
                    <p dir="auto" className="text-gm-ink-dim p-3 text-sm">
                        {t("data.empty")}
                    </p>
                ) : (
                    <table className="w-full border-collapse text-start font-[family-name:var(--font-code)] text-xs">
                        <thead>
                            <tr>
                                {columns.map(column => (
                                    <th key={column} scope="col" className="bg-gm-deep text-gm-cyan sticky top-0 px-2 py-1.5 text-start font-bold whitespace-nowrap">
                                        {column}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {rows.map((row, index) => (
                                <tr key={index} className="border-gm-line border-t">
                                    {row.map((cell, position) => (
                                        <td key={position} className="text-gm-ink px-2 py-1 align-top">
                                            {String(cell)}
                                        </td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
        </details>
    );
}
