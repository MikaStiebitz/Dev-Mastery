import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ErrorDetail } from "~/components/errors/ErrorDetail";
import { PageTitle } from "~/contexts/LanguageContext";
import { ERROR_ENTRIES, findEntry } from "~/lib/errors/entries";
import { ERROR_TEXT } from "~/translations/errorFinder";

interface ErrorPageProps {
    params: Promise<{ slug: string }>;
}

// Every entry is a static page; there is nothing to render for an unknown one.
export const dynamicParams = false;

export function generateStaticParams() {
    return ERROR_ENTRIES.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: ErrorPageProps): Promise<Metadata> {
    const { slug } = await params;
    const entry = findEntry(slug);
    if (!entry) return {};
    const prose = ERROR_TEXT[slug]!;
    return {
        title: `${entry.message ?? prose.title.en} · SQL Mastery`,
        description: `${prose.summary.en.replace(/`/g, "")} ${prose.fix.en.replace(/`/g, "")}`,
    };
}

export default async function ErrorEntryPage({ params }: ErrorPageProps) {
    const { slug } = await params;
    const entry = findEntry(slug);
    if (!entry) notFound();
    return (
        <>
            <PageTitle texts={[entry.message ?? ERROR_TEXT[slug]!.title]} />
            <ErrorDetail slug={slug} />
        </>
    );
}
