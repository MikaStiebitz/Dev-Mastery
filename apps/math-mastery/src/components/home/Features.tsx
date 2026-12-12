"use client";

import { Calculator, CheckCheck, LineChart } from "lucide-react";

import { useI18n } from "~/contexts/LanguageContext";

export function Features() {
    const { t } = useI18n();
    const items = [
        { icon: LineChart, title: t("features.graphs.title"), body: t("features.graphs.body") },
        { icon: CheckCheck, title: t("features.check.title"), body: t("features.check.body") },
        { icon: Calculator, title: t("features.fresh.title"), body: t("features.fresh.body") },
    ];
    return (
        <section className="container mx-auto px-4 pb-16" aria-labelledby="features-heading">
            <h2 id="features-heading" className="sr-only">
                {t("features.heading")}
            </h2>
            <ul className="grid gap-4 md:grid-cols-3">
                {items.map(({ icon: Icon, title, body }) => (
                    <li key={title} className="gm-panel flex flex-col gap-2 rounded-[1rem] p-5">
                        <Icon className="text-gm-cyan h-6 w-6" aria-hidden="true" />
                        <h3 className="text-gm-ink font-semibold">{title}</h3>
                        <p className="text-gm-ink-soft text-sm leading-relaxed">{body}</p>
                    </li>
                ))}
            </ul>
        </section>
    );
}
