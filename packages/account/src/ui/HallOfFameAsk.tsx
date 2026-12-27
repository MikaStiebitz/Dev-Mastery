"use client";

import { useEffect, useId, useState, type FormEvent } from "react";
import { Gem, Loader2, X } from "lucide-react";

import { textDirection } from "@mastery/i18n/languages";
import { Button } from "@mastery/ui/button";

import { isExamPath, looksLikeLevelPath, useAiPageState } from "../aiContext";
import { hallOfFameAsked, rememberHallOfFameAsked, useHallOfFameEntry, type HallOfFameEntry } from "../hallOfFame";
import { useOptionalAccountServices } from "../services";
import { useEntitlements } from "../useEntitlements";
import { usePathname } from "./usePathname";

/**
 * "Do you want to be in the Hall of Fame?", asked of everyone with Pro. Right after buying it stands in
 * the thank-you (`ProCelebration.tsx`); those who bought before it was asked get the card below once,
 * away from levels and exams. Buying puts nobody on the board: only sending a name does.
 */

/** Where the board is: a path on devmastery.org, the hub's address anywhere else. */
function boardHref(): string {
    const onHub = typeof window !== "undefined" && /(^|\.)devmastery\.org$/.test(window.location.hostname);
    return `${onHub ? "" : "https://devmastery.org"}/#pro`;
}

export function HallOfFameQuestion({
    entry,
    onNo,
}: {
    entry: HallOfFameEntry;
    /** Offers "No thanks". */
    onNo?: () => void;
}) {
    const services = useOptionalAccountServices()!;
    const { t, username } = services;
    // A Google sign-in starts with a made-up "learner1234": nobody wants that on a board.
    const [name, setName] = useState(username && !/^learner\d*$/i.test(username) ? username : "");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<"wallBadName" | "wallFailed" | null>(null);
    const titleId = useId();
    const textId = useId();

    const submit = async (event: FormEvent) => {
        event.preventDefault();
        if (busy) return;
        setBusy(true);
        setError(null);
        const code = await entry.enter(name);
        setBusy(false);
        if (code) setError(code === "bad_name" ? "wallBadName" : "wallFailed");
    };

    return (
        <section className="space-y-2" aria-labelledby={titleId}>
            <h3 id={titleId} className="text-gm-ink flex items-center gap-2 text-sm font-semibold">
                <Gem className="text-gm-gold h-4 w-4 shrink-0" aria-hidden="true" />
                {t("wallAsk")}
            </h3>
            {entry.state === "entered" ? (
                <p className="text-gm-lime text-sm" role="status">
                    {t("wallDone")}{" "}
                    <a href={boardHref()} className="text-gm-ink font-semibold underline underline-offset-4">
                        {t("wallSee")}
                    </a>
                </p>
            ) : (
                <form onSubmit={submit} className="space-y-2">
                    <p id={textId} className="text-gm-ink-soft text-sm leading-relaxed">
                        {t("wallText")}
                    </p>
                    <label className="flex flex-col gap-1">
                        <span className="text-gm-ink-soft text-xs font-semibold">{t("wallName")}</span>
                        <input
                            className="gm-field"
                            value={name}
                            maxLength={32}
                            autoComplete="nickname"
                            aria-describedby={textId}
                            onChange={event => setName(event.target.value)}
                            required
                        />
                    </label>
                    <p className="text-gm-ink-dim text-xs leading-relaxed">{t("wallConsent")}</p>
                    <div className="flex flex-wrap items-center gap-2">
                        <Button type="submit" disabled={busy} aria-busy={busy}>
                            {busy && (
                                <Loader2
                                    className="h-4 w-4 animate-spin motion-reduce:animate-none"
                                    aria-hidden="true"
                                />
                            )}
                            {t("wallEnter")}
                        </Button>
                        {onNo && (
                            <Button type="button" variant="ghost" onClick={onNo}>
                                {t("wallNo")}
                            </Button>
                        )}
                    </div>
                    {error && (
                        <p role="alert" className="text-gm-coral text-sm">
                            {t(error)}
                        </p>
                    )}
                </form>
            )}
        </section>
    );
}

/** Mounted once per app by the account providers. Shows nothing unless there is someone to ask. */
export function HallOfFameCard() {
    const services = useOptionalAccountServices();
    const { pro } = useEntitlements();
    const { level, off } = useAiPageState();
    const path = usePathname();
    const username = services?.username ?? null;
    const [answered, setAnswered] = useState(true);
    useEffect(() => setAnswered(username === null || hallOfFameAsked(username)), [username]);
    // Back from buying, the thank-you asks.
    const buying = services?.returnSignal?.kind === "purchase" && services.returnSignal.outcome === "done";
    const busy = path === "" || level !== null || off > 0 || looksLikeLevelPath(path) || isExamPath(path);
    const wanted = Boolean(services?.enabled) && pro && !answered && !buying;
    const entry = useHallOfFameEntry(wanted);

    if (!services || !wanted || busy || entry.state === "none" || username === null) return null;
    const { t, language } = services;
    const close = () => {
        rememberHallOfFameAsked(username);
        setAnswered(true);
    };

    return (
        <aside
            data-ai-ignore=""
            lang={language}
            dir={textDirection(language)}
            className="gm-panel fixed inset-x-2 bottom-20 z-(--z-dropdown) max-h-[calc(100dvh-6rem)] overflow-y-auto rounded-[1.2rem] p-4 [&_h3]:pe-9 shadow-[0_18px_60px_rgb(0_0_0/0.5)] sm:start-6 sm:end-auto sm:bottom-6 sm:w-[22rem]">
            <HallOfFameQuestion key={username} entry={entry} onNo={close} />
            <Button
                type="button"
                variant="ghost"
                size="icon"
                className="absolute end-2 top-2 h-8 w-8"
                title={t("close")}
                aria-label={t("close")}
                onClick={close}>
                <X className="h-4 w-4" aria-hidden="true" />
            </Button>
        </aside>
    );
}
