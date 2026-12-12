"use client";

import { useRef } from "react";

import { useI18n } from "~/contexts/LanguageContext";
import type { Workbench as WorkbenchState } from "~/lib/useWorkbench";
import type { Exchange } from "~/sim/session";

import { ClockControl } from "./ClockControl";
import { DataPanel } from "./DataPanel";
import { DocsPanel } from "./DocsPanel";
import { ExchangeDiagram } from "./ExchangeDiagram";
import { HistoryList } from "./HistoryList";
import { RequestEditor } from "./RequestEditor";
import { ResponsePanel } from "./ResponsePanel";

/**
 * The API client: the request editor, the answer, a picture of the exchange, the history, the
 * docs and the server's data. Two columns on a wide screen (work on the left, reference on the
 * right), one column on a phone.
 */
export function WorkbenchView({
    wb,
    docIds,
    clock,
}: {
    wb: WorkbenchState;
    /** The docs a task shows; all of them when omitted (the playground). */
    docIds?: readonly string[];
    /** Show the simulated clock and its wait buttons. */
    clock?: boolean;
}) {
    const { t } = useI18n();
    const answer = useRef<HTMLDivElement>(null);
    // The answer is the point of sending: bring it into view when the editor has pushed it off screen.
    const send = () => {
        const exchange = wb.send();
        window.requestAnimationFrame(() => {
            const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
            answer.current?.scrollIntoView({ block: "nearest", behavior: calm ? "auto" : "smooth" });
        });
        return exchange;
    };
    const follow = (location: string) => wb.setDraft({ ...wb.draft, method: "GET", url: location, body: "" });
    const reuse = ({ request }: Exchange) =>
        wb.setDraft({ method: request.method, url: request.url, headers: Object.entries(request.headers), body: request.body });

    return (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:items-start">
            <div className="grid min-w-0 gap-4">
                <RequestEditor draft={wb.draft} onChange={wb.setDraft} onSend={send} onReset={wb.reset} />
                <div ref={answer} className="min-w-0 scroll-mt-20 scroll-mb-24">
                    <ResponsePanel exchange={wb.shown} onFollow={follow} />
                </div>
                <ExchangeDiagram exchange={wb.shown} />
            </div>
            <div className="grid min-w-0 gap-4">
                {clock && <ClockControl elapsed={wb.session.elapsed} onWait={wb.wait} />}
                <section className="gm-panel p-4" aria-label={t("history.title")}>
                    <h2 className="text-gm-ink-dim mb-2 text-xs font-bold tracking-wide uppercase">{t("history.title")}</h2>
                    <HistoryList
                        history={wb.session.history}
                        shownId={wb.shown?.id ?? null}
                        onSelect={wb.select}
                        onRestore={reuse}
                    />
                </section>
                <DocsPanel ids={docIds} />
                <DataPanel world={wb.session.world} version={wb.version} />
            </div>
        </div>
    );
}
