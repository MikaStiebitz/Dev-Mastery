"use client";

import { useMemo, useState } from "react";

import { PageLayout } from "~/components/layout/PageLayout";
import { WorkbenchView } from "~/components/workbench/Workbench";
import { useI18n } from "~/contexts/LanguageContext";
import { useWorkbench } from "~/lib/useWorkbench";
import type { ServerConfig } from "~/sim/server";

interface Options {
    writes: boolean;
    rateLimit: boolean;
    flaky: boolean;
    ifMatch: boolean;
}

function Bench({ server }: { server: ServerConfig }) {
    const wb = useWorkbench({ server, starter: { method: "GET", url: "/books" } });
    return <WorkbenchView wb={wb} clock />;
}

/** The whole practice API with every endpoint, no task: try things, change the server's rules. */
export function PlaygroundPage() {
    const { t } = useI18n();
    const [options, setOptions] = useState<Options>({ writes: false, rateLimit: false, flaky: false, ifMatch: false });
    const [run, setRun] = useState(0);

    const server = useMemo<ServerConfig>(
        () => ({
            writes: options.writes ? "auth" : "open",
            rateLimit: options.rateLimit ? { limit: 5, windowSec: 60 } : undefined,
            flakyFailures: options.flaky ? 1 : 0,
            requireIfMatch: options.ifMatch,
        }),
        [options],
    );

    const toggles: [keyof Options, string][] = [
        ["writes", t("playground.writes")],
        ["rateLimit", t("playground.rateLimit")],
        ["flaky", t("playground.flaky")],
        ["ifMatch", t("playground.ifMatch")],
    ];

    return (
        <PageLayout>
            <div className="container mx-auto px-4 py-8 sm:py-12">
                <div className="mx-auto max-w-6xl">
                    <h1 className="font-display text-gm-ink text-[clamp(1.7rem,4vw,2.75rem)] leading-[1.05]">{t("playground.title")}</h1>
                    <p className="text-gm-ink-soft mt-2 max-w-2xl">{t("playground.intro")}</p>

                    <fieldset className="gm-panel mt-6 mb-6 flex flex-wrap items-center gap-x-6 gap-y-3 p-4">
                        <legend className="text-gm-ink-dim px-2 text-xs font-bold tracking-wide uppercase">{t("playground.options")}</legend>
                        {toggles.map(([key, label]) => (
                            <label key={key} className="text-gm-ink flex min-h-10 cursor-pointer items-center gap-2 text-sm">
                                <input
                                    type="checkbox"
                                    checked={options[key]}
                                    onChange={event => setOptions({ ...options, [key]: event.target.checked })}
                                    className="accent-gm-cyan h-4 w-4 shrink-0"
                                />
                                {label}
                            </label>
                        ))}
                        <button type="button" onClick={() => setRun(value => value + 1)} className="btn-arcade btn-arcade-night btn-arcade-sm ms-auto">
                            {t("playground.restart")}
                        </button>
                    </fieldset>

                    <Bench key={`${run}-${JSON.stringify(server)}`} server={server} />
                </div>
            </div>
        </PageLayout>
    );
}
