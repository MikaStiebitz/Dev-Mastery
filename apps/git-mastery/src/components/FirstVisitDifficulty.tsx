"use client";

import { useEffect, useState } from "react";

import { DifficultySelector } from "~/components/DifficultySelector";

/**
 * The first-visit question, asked on whatever page a new learner lands on: which difficulty
 * (beginner, advanced or pro) fits them. Asked until a difficulty was chosen; the home page's own
 * selector stays for changing it later. Mounted once in the root layout, inside the providers.
 */
export function FirstVisitDifficulty() {
    const [open, setOpen] = useState(false);

    useEffect(() => {
        try {
            if (localStorage.getItem("gitgud-difficulty")) return;
            localStorage.setItem("gitgud-has-visited", "true");
        } catch {
            return;
        }
        setOpen(true);
    }, []);

    return <DifficultySelector isOpen={open} onClose={() => setOpen(false)} isInitialSelection />;
}
