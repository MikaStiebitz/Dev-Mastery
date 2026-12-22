"use client";

import type { ReactNode } from "react";

/**
 * The frame of the legal pages (Impressum, Datenschutz, Pro-Bedingungen): a readable measure, plain
 * headings, no decoration. The texts are German first; the English version is a translation for
 * convenience, and the German one is the one that counts (said on each page).
 */

export const OPERATOR = {
    name: "Mika Stiebitz",
    // The trade name of the registered small business. Spelling confirmed by Mika before launch.
    business: "Mikkon Studios",
    street: "Harmoniestraße 10",
    city: "90489 Nürnberg",
    country: { de: "Deutschland", en: "Germany" },
    email: "support@devmastery.org",
} as const;

/** When the texts were last changed, shown under each title. */
export const LEGAL_UPDATED = { de: "Stand: Dezember 2026", en: "Last updated: December 2026" } as const;

export function LegalShell({
    title,
    updated,
    note,
    children,
}: {
    title: string;
    updated: string;
    /** "The German version is binding", on the English page. */
    note?: string;
    children: ReactNode;
}) {
    return (
        <div className="mx-auto w-full max-w-3xl px-4 pt-10 pb-24 sm:px-6 sm:pt-14">
            <h1 className="font-display text-gm-ink text-[clamp(1.75rem,7.5vw,3rem)] leading-[1.05] text-balance break-words hyphens-auto">
                {title}
            </h1>
            <p className="text-gm-ink-dim mt-3 text-sm">{updated}</p>
            {note && <p className="text-gm-ink-dim mt-1 text-sm">{note}</p>}
            <div className="text-gm-ink-soft [&_a]:text-gm-cyan [&_h2]:text-gm-ink [&_h3]:text-gm-ink mt-10 max-w-[68ch] space-y-4 leading-relaxed [&_a]:underline-offset-4 [&_a:hover]:underline [&_h2]:pt-6 [&_h2]:text-xl [&_h2]:font-bold [&_h3]:pt-2 [&_h3]:font-semibold [&_li]:ms-5 [&_li]:list-disc [&_ul]:space-y-1.5">
                {children}
            </div>
        </div>
    );
}

export function Address({ language }: { language: "de" | "en" }) {
    return (
        <p>
            {OPERATOR.business}
            <br />
            {language === "de" ? "Inhaber" : "Owner"}: {OPERATOR.name}
            <br />
            {OPERATOR.street}
            <br />
            {OPERATOR.city}
            <br />
            {OPERATOR.country[language]}
        </p>
    );
}

export function Mail() {
    return <a href={`mailto:${OPERATOR.email}`}>{OPERATOR.email}</a>;
}
