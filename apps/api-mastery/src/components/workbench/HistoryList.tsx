"use client";

import { Clock } from "lucide-react";

import { useI18n } from "~/contexts/LanguageContext";
import { statusClass } from "~/sim/http";
import type { Exchange, HistoryEntry } from "~/sim/session";

import { STATUS_STYLE } from "./status";

export function formatClock(seconds: number): string {
    const minutes = Math.floor(seconds / 60);
    const rest = Math.round(seconds % 60);
    return `${minutes}:${String(rest).padStart(2, "0")}`;
}

/** Everything sent so far, newest at the bottom; pick one to look at its answer again. */
export function HistoryList({
    history,
    shownId,
    onSelect,
    onRestore,
}: {
    history: readonly HistoryEntry[];
    shownId: number | null;
    onSelect: (id: number) => void;
    onRestore: (exchange: Exchange) => void;
}) {
    const { t } = useI18n();
    if (history.length === 0) {
        return <p className="text-gm-ink-dim text-sm">{t("history.empty")}</p>;
    }
    return (
        <ol className="grid max-h-72 gap-1 overflow-auto" aria-label={t("history.title")}>
            {history.map((entry, index) => {
                if (entry.kind === "wait") {
                    return (
                        <li key={`wait-${index}`} className="text-gm-ink-dim flex items-center gap-2 px-2 py-1 text-xs">
                            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                            {t("history.wait", { seconds: entry.seconds })}
                        </li>
                    );
                }
                const style = STATUS_STYLE[statusClass(entry.status, entry.response.networkError)];
                const selected = entry.id === shownId;
                return (
                    <li key={entry.id} className="flex items-center gap-1">
                        <button
                            type="button"
                            onClick={() => onSelect(entry.id)}
                            aria-current={selected ? "true" : undefined}
                            className={`focus-visible:outline-gm-cyan flex min-h-9 min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-lg px-2 text-start text-xs transition-colors duration-150 focus-visible:outline-3 focus-visible:-outline-offset-2 ${
                                selected ? "bg-gm-deep" : "hover:bg-gm-night"
                            }`}>
                            <span className="text-gm-ink-dim w-5 shrink-0 tabular-nums">{entry.id}</span>
                            <span className="text-gm-ink min-w-0 flex-1 truncate font-[family-name:var(--font-code)]">
                                <strong>{entry.method}</strong> {entry.path}
                            </span>
                            <span className={`shrink-0 rounded-full border px-2 py-0.5 font-bold tabular-nums ${style.chip}`}>
                                {entry.status === 0 ? "—" : entry.status}
                            </span>
                        </button>
                        <button
                            type="button"
                            onClick={() => onRestore(entry)}
                            className="text-gm-ink-dim hover:text-gm-cyan focus-visible:outline-gm-cyan min-h-9 shrink-0 cursor-pointer rounded-lg px-2 text-xs font-bold focus-visible:outline-3 focus-visible:-outline-offset-2"
                            title={t("history.reuse")}>
                            {t("history.reuseShort")}
                        </button>
                    </li>
                );
            })}
        </ol>
    );
}
