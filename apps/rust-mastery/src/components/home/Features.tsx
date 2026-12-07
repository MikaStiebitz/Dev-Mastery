"use client";

import { Compass, ShieldCheck, TerminalSquare } from "lucide-react";

import { useI18n } from "~/contexts/LanguageContext";

export function Features() {
    const { t } = useI18n();
    const items = [
        { icon: TerminalSquare, title: t("features.errors.title"), body: t("features.errors.body") },
        { icon: Compass, title: t("features.tasks.title"), body: t("features.tasks.body") },
        { icon: ShieldCheck, title: t("features.local.title"), body: t("features.local.body") },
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
