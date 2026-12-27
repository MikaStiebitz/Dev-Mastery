"use client";

import { useEffect } from "react";

import { withoutMarks } from "./bidi";
import { isRightToLeft } from "./languages";

/**
 * What a learner selects on a right-to-left page is copied without the invisible marks around formulas
 * and code: pasted into an editor or a terminal they would be signs nobody can see.
 */
export function usePlainCopy(language: string): void {
    useEffect(() => {
        if (!isRightToLeft(language)) return;
        const onCopy = (event: ClipboardEvent) => {
            const selected = document.getSelection()?.toString() ?? "";
            const plain = withoutMarks(selected);
            if (event.defaultPrevented || !event.clipboardData || plain === selected) return;
            event.clipboardData.setData("text/plain", plain);
            event.preventDefault();
        };
        document.addEventListener("copy", onCopy);
        return () => document.removeEventListener("copy", onCopy);
    }, [language]);
}
