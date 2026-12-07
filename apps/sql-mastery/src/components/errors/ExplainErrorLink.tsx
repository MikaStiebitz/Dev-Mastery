"use client";

import { Search } from "lucide-react";
import Link from "next/link";

import { errorSearchPath } from "~/lib/errors/links";

import { useErrorText } from "./useErrorText";

/** Under an error in the console: a link that opens the error finder with the message filled in. */
export function ExplainErrorLink({ error }: { error: string }) {
    const { text } = useErrorText();
    return (
        <Link
            href={errorSearchPath(error)}
            className="text-gm-cyan hover:text-gm-ink focus-visible:outline-gm-cyan ms-2 inline-flex items-center gap-1 rounded-[0.4rem] font-semibold underline underline-offset-2 focus-visible:outline-3 focus-visible:outline-offset-2">
            <Search className="h-3 w-3" aria-hidden="true" />
            {text("finder.console.explain")}
        </Link>
    );
}
