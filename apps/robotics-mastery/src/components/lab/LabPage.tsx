"use client";

import type { DemoId } from "~/content/types";
import { useI18n } from "~/contexts/LanguageContext";
import type { TranslationKey } from "~/translations/en";

import { DEMOS } from "../demos/Demos";
import { PageLayout } from "../layout/PageLayout";
import { Calculator } from "../widgets/Calculator";

const STATIONS: readonly { demo: DemoId; title: TranslationKey }[] = [
    { demo: "arm-ik", title: "lab.arm2" },
    { demo: "arm-3", title: "lab.arm3" },
    { demo: "pid", title: "lab.pid" },
    { demo: "diffdrive", title: "lab.drive" },
    { demo: "filter", title: "lab.filter" },
    { demo: "hbridge", title: "lab.bridge" },
];

/** The lab: every big model from the courses on one page, ungraded, plus the calculator. */
export function LabPage() {
    const { t } = useI18n();
    return (
        <PageLayout>
            <div className="mx-auto grid w-full max-w-5xl gap-8 px-4 py-10 sm:px-6">
                <header className="grid gap-3">
                    <h1 className="font-display text-gm-ink text-3xl tracking-wide sm:text-4xl">{t("lab.title")}</h1>
                    <p className="text-gm-ink-soft max-w-2xl leading-relaxed">{t("lab.intro")}</p>
                </header>
                <Calculator />
                {STATIONS.map(station => {
                    const Widget = DEMOS[station.demo];
                    return (
                        <section
                            key={station.demo}
                            id={station.demo}
                            className="border-gm-line bg-gm-night grid scroll-mt-24 gap-4 rounded-[1.25rem] border-2 p-4 sm:p-6"
                        >
                            <h2 className="text-gm-ink text-xl font-bold">{t(station.title)}</h2>
                            <Widget />
                        </section>
                    );
                })}
            </div>
        </PageLayout>
    );
}
