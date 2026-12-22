"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { DifficultySelector } from "~/components/DifficultySelector";

/**
 * The first-visit question, asked on whatever page a new learner lands on: which difficulty
 * (beginner, advanced or pro) fits them. Asked until a difficulty was chosen; the home page's own
 * selector stays for changing it later. Mounted once in the root layout, inside the providers.
 *
 * Not on the emergency finder: whoever lands there has a broken repository and wants the fix, not a
 * question. It is asked on the next page instead.
 */
export function FirstVisitDifficulty() {
    const [open, setOpen] = useState(false);
    const emergency = usePathname()?.startsWith("/rescue") === true;

    useEffect(() => {
        if (emergency) {
            setOpen(false);
            return;
        }
        try {
            if (localStorage.getItem("gitgud-difficulty")) return;
            localStorage.setItem("gitgud-has-visited", "true");
        } catch {
            return;
        }
        setOpen(true);
    }, [emergency]);

    return <DifficultySelector isOpen={open} onClose={() => setOpen(false)} isInitialSelection />;
}
