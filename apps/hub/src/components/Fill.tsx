"use client";

import { Fragment, type ReactNode } from "react";

import { useI18n } from "~/contexts/LanguageContext";
import type { TranslationKey } from "~/translations/en";

/**
 * A sentence with links or names in it: `<Fill id="pro.help" values={{ email: <Mail /> }} />`. Every
 * language puts them where its own word order wants them.
 */
export function Fill({ id, values }: { id: TranslationKey; values: Readonly<Record<string, ReactNode>> }) {
    const { t } = useI18n();
    const names = Object.keys(values);
    // Each value stands as one sign no text contains until the sentence is translated and cut up
    const sentence = t(id, Object.fromEntries(names.map((name, index) => [name, String.fromCharCode(index + 1)])));
    return sentence
        .split(/([\u0001-\u0008])/)
        .map((part, index) => (
            <Fragment key={index}>{index % 2 === 1 ? values[names[part.charCodeAt(0) - 1]!] : part}</Fragment>
        ));
}

/** The name of an app inside a translated line: it keeps its English capitals, in Turkish too. */
export function AppName({ children }: { children: string }) {
    return <bdi lang="en">{children}</bdi>;
}
