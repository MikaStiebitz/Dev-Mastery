"use client";

import { RotateCcw } from "lucide-react";
import { useMemo, useState } from "react";

import { SubnetCalculator } from "~/components/demos/Demos";
import { Workbench } from "~/components/net/Workbench";
import { SANDBOXES } from "~/content/sandboxes";
import { useI18n } from "~/contexts/LanguageContext";
import { buildNetwork } from "~/lib/net/scenario";

import { PageLayout } from "../layout/PageLayout";

/** The lab: free networks to configure, nothing graded, plus the subnet calculator. */
export function LabPage() {
    const { t, pick } = useI18n();
    const [chosen, setChosen] = useState(SANDBOXES[0]!.id);
    const [run, setRun] = useState(0);
    const [version, setVersion] = useState(0);
    const sandbox = SANDBOXES.find(item => item.id === chosen)!;
    const network = useMemo(() => buildNetwork(sandbox.network), [sandbox, run]);

    return (
        <PageLayout>
            <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-10 sm:px-6">
                <header className="grid gap-3">
                    <h1 className="font-display text-gm-ink text-3xl tracking-wide sm:text-4xl">{t("lab.title")}</h1>
                    <p className="text-gm-ink-soft max-w-2xl leading-relaxed">{t("lab.intro")}</p>
                </header>
                <section className="border-gm-line bg-gm-night grid gap-4 rounded-[1.25rem] border-2 p-4 sm:p-6" aria-labelledby="sandbox-title">
                    <div role="tablist" aria-label={t("lab.networks")} className="flex flex-wrap gap-2">
                        {SANDBOXES.map(item => (
                            <button
                                key={item.id}
                                type="button"
                                role="tab"
                                aria-selected={item.id === chosen}
                                onClick={() => {
                                    setChosen(item.id);
                                    setVersion(0);
                                }}
                                className={`min-h-11 cursor-pointer rounded-full border-2 px-4 text-sm font-bold transition-colors ${
                                    item.id === chosen ? "border-gm-cyan bg-gm-deep text-gm-ink" : "border-gm-line text-gm-ink-soft hover:border-gm-grape-hi"
                                }`}>
                                {pick(item.title)}
                            </button>
                        ))}
                    </div>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                            <h2 id="sandbox-title" className="text-gm-ink text-xl font-bold">
                                {pick(sandbox.title)}
                            </h2>
                            <p className="text-gm-ink-soft mt-1 max-w-3xl leading-relaxed">{pick(sandbox.text)}</p>
                        </div>
                        <button
                            type="button"
                            onClick={() => {
                                setRun(value => value + 1);
                                setVersion(0);
                            }}
                            className="btn-arcade btn-arcade-night btn-arcade-sm">
                            <RotateCcw className="h-4 w-4" aria-hidden="true" />
                            {t("lab.reset")}
                        </button>
                    </div>
                    <Workbench
                        key={`${chosen}-${run}`}
                        network={network}
                        version={version}
                        onChange={() => setVersion(value => value + 1)}
                    />
                </section>
                <section id="subnet-calc" className="border-gm-line bg-gm-night grid scroll-mt-24 gap-4 rounded-[1.25rem] border-2 p-4 sm:p-6">
                    <h2 className="text-gm-ink text-xl font-bold">{t("lab.calc")}</h2>
                    <SubnetCalculator />
                </section>
            </div>
        </PageLayout>
    );
}
