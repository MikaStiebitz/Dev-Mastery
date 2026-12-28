"use client";

import { useEffect, useState } from "react";

import { localize } from "../registry";
import { buildYear, currentYear, STILL_WORTH_IT, STILL_WORTH_IT_YES } from "../stillWorthIt";

const BUILT = buildYear(process.env.NEXT_PUBLIC_BUILD_YEAR);

export interface StillWorthItProps {
    /** An app id of the registry, or `hub`. */
    app: string;
    language: string;
    /** The outer box; every app has its own page width. */
    className?: string;
}

/**
 * The question a visitor brings along, "is learning this yourself still a thing?", and the short
 * answer. It is part of the static HTML with the year of the build; in the browser the year is the
 * visitor's, so the page turns to the next year on New Year without a deploy.
 */
export function StillWorthIt({ app, language, className = "container mx-auto px-4" }: StillWorthItProps) {
    const [year, setYear] = useState(BUILT);
    useEffect(() => setYear(currentYear(BUILT)), []);

    const text = STILL_WORTH_IT[app];
    if (!text) return null;
    const headingId = `still-worth-it-${app}`;

    return (
        <section aria-labelledby={headingId} className={className}>
            <div className="gm-panel grid gap-5 p-5 text-start sm:p-7 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:items-center lg:gap-10">
                <h2
                    id={headingId}
                    className="font-display text-gm-ink text-[clamp(1.4rem,4vw,2.25rem)] leading-[1.12] text-balance [overflow-wrap:anywhere] sm:[overflow-wrap:normal]">
                    {localize(text.question(year), language)}
                </h2>
                <div>
                    <p className="text-gm-ink text-base leading-relaxed text-pretty sm:text-lg">
                        <strong className="bg-gm-lime text-gm-void font-display me-2 inline-block -rotate-3 rounded-[0.4em] px-[0.45em] py-[0.05em] font-normal">
                            {localize(STILL_WORTH_IT_YES, language)}
                        </strong>
                        {localize(text.why, language)}
                    </p>
                    <p className="text-gm-ink-soft mt-3 text-sm leading-relaxed text-pretty sm:text-base">
                        {localize(text.here, language)}
                    </p>
                </div>
            </div>
        </section>
    );
}
