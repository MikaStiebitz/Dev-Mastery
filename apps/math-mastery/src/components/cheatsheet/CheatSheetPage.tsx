"use client";

import { entryName, searchCheatSheet } from "@mastery/app/cheatsheet";
import { createAppTranslator } from "@mastery/app/strings";
import { Search } from "lucide-react";
import { useMemo, useState } from "react";

import { Tex } from "~/components/math/Tex";
import { RichText } from "~/components/RichText";
import { FORMULA_GROUPS } from "~/content/cheatsheet";
import { useI18n } from "~/contexts/LanguageContext";

import { PageLayout } from "../layout/PageLayout";

/**
 * The formula collection. The data has the framework's cheat-sheet shape (so its validator and
 * search apply), but `syntax`, the parts' labels and the examples are LaTeX, typeset with KaTeX.
 */
export function CheatSheetPage() {
    const { t, language, pick } = useI18n();
    const [query, setQuery] = useState("");
    const groups = useMemo(() => searchCheatSheet(FORMULA_GROUPS, query, language), [query, language]);
    return (
        <PageLayout>
            <div className="container mx-auto flex flex-col gap-6 px-4 py-10">
                <header className="flex max-w-3xl flex-col gap-2">
                    <h1 className="font-display text-gm-ink text-3xl">{t("cheatsheet.title")}</h1>
                    <p className="text-gm-ink-soft">{t("cheatsheet.intro")}</p>
                </header>
                <label className="bg-gm-night border-gm-line focus-within:border-gm-cyan flex max-w-md items-center gap-2 rounded-[0.8rem] border-2 px-3">
                    <Search className="text-gm-ink-dim h-4 w-4" aria-hidden="true" />
                    <input
                        type="search"
                        value={query}
                        onChange={event => setQuery(event.target.value)}
                        // Empty, it follows the page, so the placeholder does too
                        dir={query ? "auto" : undefined}
                        placeholder={t("cheatsheet.search.placeholder")}
                        aria-label={t("cheatsheet.search")}
                        className="text-gm-ink placeholder:text-gm-ink-dim min-h-11 w-full bg-transparent outline-none"
                    />
                </label>
                <nav className="flex flex-wrap gap-2" aria-label={t("cheatsheet.title")}>
                    {groups.map(group => (
                        <a
                            key={group.id}
                            href={`#group-${group.id}`}
                            className="border-gm-line bg-gm-night text-gm-ink-soft hover:border-gm-cyan hover:text-gm-ink focus-visible:outline-gm-cyan rounded-full border-2 px-3 py-1 text-sm font-semibold focus-visible:outline-2">
                            {pick(group.title)}
                        </a>
                    ))}
                </nav>
                <p role="status" className={groups.length === 0 ? "text-gm-ink-soft" : "sr-only"}>
                    {groups.length === 0 ? createAppTranslator(language)("cheat.empty") : ""}
                </p>
                {groups.map(group => (
                    <section key={group.id} id={`group-${group.id}`} className="flex scroll-mt-24 flex-col gap-3">
                        <h2 className="font-display text-gm-ink text-xl">{pick(group.title)}</h2>
                        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                            {group.entries.map(entry => (
                                <article
                                    key={entry.id}
                                    id={`entry-${entry.id}`}
                                    className="gm-panel flex flex-col gap-2 rounded-[1rem] p-4">
                                    <h3 className="text-gm-cyan font-semibold">{entryName(entry.name, language)}</h3>
                                    <p className="text-gm-ink-soft text-sm leading-relaxed">
                                        <RichText text={pick(entry.summary)} />
                                    </p>
                                    {entry.syntax && <Tex tex={entry.syntax} display className="text-gm-ink" />}
                                    {entry.parts && (
                                        <dl className="grid grid-cols-[auto_1fr] items-baseline gap-x-3 gap-y-1 text-sm">
                                            {entry.parts.map(([label, meaning], index) => (
                                                <div key={index} className="contents">
                                                    <dt className="text-gm-ink">
                                                        <Tex tex={label} />
                                                    </dt>
                                                    <dd className="text-gm-ink-soft">
                                                        <RichText text={pick(meaning)} />
                                                    </dd>
                                                </div>
                                            ))}
                                        </dl>
                                    )}
                                    <ul className="border-gm-line mt-1 flex flex-col gap-1 border-t pt-2 text-sm">
                                        {entry.examples.map(([tex, meaning], index) => (
                                            <li key={index} className="flex flex-col">
                                                <Tex tex={tex} className="text-gm-ink" />
                                                <span className="text-gm-ink-dim text-xs">
                                                    <RichText text={pick(meaning)} />
                                                </span>
                                            </li>
                                        ))}
                                    </ul>
                                </article>
                            ))}
                        </div>
                    </section>
                ))}
            </div>
        </PageLayout>
    );
}
