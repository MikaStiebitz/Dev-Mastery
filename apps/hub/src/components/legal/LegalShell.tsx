"use client";

import type { ReactNode } from "react";

import { useI18n } from "~/contexts/LanguageContext";

/**
 * The frame of the legal pages (Impressum, Datenschutz, Pro-Bedingungen): a readable measure, plain
 * headings, no decoration. The texts are German first; the English version is a translation for
 * convenience, and the German one is the one that counts (said on each page). There is no other: in a
 * third language the page says so and shows the English text.
 */

export const OPERATOR = {
    name: "Mika Stiebitz",
    // The trade name of the registered small business. Spelling confirmed by Mika before launch.
    business: "Mikkon Studios",
    street: "Harmoniestraße 10",
    city: "90489 Nürnberg",
    country: "Deutschland",
    countryEn: "Germany",
    email: "support@devmastery.org",
    phone: "+49 1520 2998592",
} as const;

/** When the texts were last changed, shown under each title. */
export const LEGAL_UPDATED_DE = "Stand: Dezember 2026";
export const LEGAL_UPDATED_EN = "Last updated: December 2026";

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
    const { language, t } = useI18n();
    const known = language === "de" || language === "en";
    return (
        <>
            {known ? null : (
                <p className="text-gm-ink-soft mx-auto w-full max-w-3xl px-4 pt-10 text-sm sm:px-6 sm:pt-14">
                    {t("legal.languages")}
                </p>
            )}
            <div
                lang={language === "de" ? "de" : "en"}
                dir="ltr"
                className={`mx-auto w-full max-w-3xl px-4 pb-24 sm:px-6 ${known ? "pt-10 sm:pt-14" : "pt-6"}`}>
                <h1 className="font-display text-gm-ink text-[clamp(1.75rem,7.5vw,3rem)] leading-[1.05] text-balance break-words hyphens-auto">
                    {title}
                </h1>
                <p className="text-gm-ink-dim mt-3 text-sm">{updated}</p>
                {note && <p className="text-gm-ink-dim mt-1 text-sm">{note}</p>}
                <div className="text-gm-ink-soft [&_a]:text-gm-cyan [&_h2]:text-gm-ink [&_h3]:text-gm-ink mt-10 max-w-[68ch] space-y-4 leading-relaxed [&_a]:underline-offset-4 [&_a:hover]:underline [&_h2]:pt-6 [&_h2]:text-xl [&_h2]:font-bold [&_h3]:pt-2 [&_h3]:font-semibold [&_li]:ms-5 [&_li]:list-disc [&_ul]:space-y-1.5">
                    {children}
                </div>
            </div>
        </>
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
            {language === "de" ? OPERATOR.country : OPERATOR.countryEn}
        </p>
    );
}

export function Mail() {
    return <a href={`mailto:${OPERATOR.email}`}>{OPERATOR.email}</a>;
}

/** The second quick way to reach the operator that § 5 DDG asks for, next to email. */
export function Phone() {
    return <a href={`tel:${OPERATOR.phone.replace(/ /g, "")}`}>{OPERATOR.phone}</a>;
}
