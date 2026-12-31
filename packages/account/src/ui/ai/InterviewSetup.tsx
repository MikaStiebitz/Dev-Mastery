"use client";

import { useId, useState } from "react";
import { ArrowRight, Briefcase, Check, Code2, Network, Users, Shuffle, Presentation, Wrench } from "lucide-react";

import { Button } from "@mastery/ui/button";
import { cn } from "@mastery/ui/cn";

import { INTERVIEW_FOCUSES, INTERVIEW_LEVELS, INTERVIEW_ROLE_LIMIT, type InterviewSetup as Setup } from "../../ai";
import type { AiStringKey, AiTranslate } from "../../aiStrings";
import { baseLanguage, SPOKEN_LANGUAGES } from "../../voice/languages";

const FOCUS_LABELS = {
    mixed: "interviewMixed",
    technical: "interviewTechnical",
    design: "interviewDesign",
    behavioral: "interviewBehavioral",
    scenario: "interviewScenario",
    leadership: "interviewLeadership",
} satisfies Record<Setup["focus"], AiStringKey>;

const FOCUS_ICONS = {
    mixed: Shuffle,
    technical: Code2,
    design: Network,
    behavioral: Users,
    scenario: Wrench,
    leadership: Presentation,
};

const LEVEL_LABELS = {
    entry: "interviewEntry",
    mid: "interviewMid",
    senior: "interviewSenior",
} satisfies Record<Setup["level"], AiStringKey>;

const CONTROL =
    "border-gm-line bg-gm-night text-gm-ink focus-visible:outline-gm-cyan min-h-11 w-full rounded-lg border px-3 text-sm focus-visible:outline-2 focus-visible:outline-offset-2";
const ROLE_TITLE = /^[\p{L}\p{M}\p{N}\u200c\u200d .+#&(),'’/-]{1,80}$/u;

export function InterviewSetup({
    t,
    language,
    disabled,
    onStart,
    onLanguageChange,
}: {
    t: AiTranslate;
    language: string;
    disabled: boolean;
    onStart(setup: Setup): void;
    onLanguageChange?(language: string): void;
}) {
    const id = useId();
    const [role, setRole] = useState("");
    const [focus, setFocus] = useState<Setup["focus"]>("mixed");
    const [level, setLevel] = useState<Setup["level"]>("entry");
    const [spoken, setSpoken] = useState(() => {
        const base = baseLanguage(language);
        return SPOKEN_LANGUAGES.some(([key]) => key === base) ? base : "en";
    });
    const [roleError, setRoleError] = useState(false);

    return (
        <form
            className="space-y-5 motion-safe:transition-[opacity,translate] motion-safe:duration-200 motion-safe:starting:translate-y-1 motion-safe:starting:opacity-60"
            onSubmit={event => {
                event.preventDefault();
                if (disabled) return;
                const title = role.trim();
                if (!ROLE_TITLE.test(title) || !/\p{L}/u.test(title)) {
                    setRoleError(true);
                    return;
                }
                onStart({ role: title, focus, level, language: spoken });
            }}>
            <div className="space-y-1.5">
                <label htmlFor={`${id}-role`} className="text-gm-ink block text-sm font-semibold">
                    {t("interviewRole")}
                </label>
                <input
                    id={`${id}-role`}
                    value={role}
                    onChange={event => {
                        setRole(event.target.value);
                        setRoleError(false);
                    }}
                    className={cn(CONTROL, "placeholder:text-gm-ink-dim")}
                    placeholder={t("interviewRolePlaceholder")}
                    dir="auto"
                    required
                    maxLength={INTERVIEW_ROLE_LIMIT}
                    aria-invalid={roleError || undefined}
                    aria-describedby={`${id}-role-hint`}
                />
                <p
                    id={`${id}-role-hint`}
                    className={cn("text-xs leading-relaxed", roleError ? "text-gm-coral" : "text-gm-ink-dim")}
                    role={roleError ? "alert" : undefined}>
                    {t(roleError ? "interviewRoleInvalid" : "interviewPrivacy")}
                </p>
            </div>
            <fieldset>
                <legend className="text-gm-ink pb-2 text-sm font-semibold">{t("interviewFocus")}</legend>
                <div className="grid grid-cols-2 gap-2">
                    {INTERVIEW_FOCUSES.map(key => {
                        const Icon = FOCUS_ICONS[key];
                        return (
                            <label
                                key={key}
                                className={cn(
                                    "has-focus-visible:outline-gm-cyan flex min-h-11 cursor-pointer items-center justify-between gap-1.5 rounded-lg border px-2.5 py-1.5 text-sm transition-colors duration-200 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 motion-reduce:transition-none",
                                    focus === key
                                        ? "border-gm-lime-edge bg-gm-deep text-gm-ink"
                                        : "border-gm-line text-gm-ink-soft hover:border-gm-grape-hi",
                                )}>
                                <input
                                    type="radio"
                                    name={`${id}-focus`}
                                    checked={focus === key}
                                    onChange={() => setFocus(key)}
                                    className="sr-only"
                                />
                                <Icon
                                    className={cn(
                                        "size-3.5 shrink-0 motion-safe:transition-transform",
                                        focus === key && "text-gm-lime motion-safe:scale-110",
                                    )}
                                    aria-hidden="true"
                                />
                                <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{t(FOCUS_LABELS[key])}</span>
                                <Check
                                    className={cn(
                                        "text-gm-lime size-4 shrink-0 transition-[opacity,scale] duration-200 motion-reduce:transition-none",
                                        focus === key ? "scale-100 opacity-100" : "scale-75 opacity-0",
                                    )}
                                    aria-hidden="true"
                                />
                            </label>
                        );
                    })}
                </div>
            </fieldset>
            <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,8.5rem),1fr))] gap-3">
                <label className="text-gm-ink space-y-1.5 text-sm font-semibold">
                    <span className="block">{t("interviewLanguage")}</span>
                    <select
                        className={CONTROL}
                        value={spoken}
                        onChange={event => {
                            setSpoken(event.target.value);
                            onLanguageChange?.(event.target.value);
                        }}>
                        {SPOKEN_LANGUAGES.map(([key, title]) => (
                            <option key={key} value={key} lang={key}>
                                {title}
                            </option>
                        ))}
                    </select>
                </label>
                <label className="text-gm-ink space-y-1.5 text-sm font-semibold">
                    <span className="block">{t("interviewLevel")}</span>
                    <select
                        className={CONTROL}
                        value={level}
                        onChange={event => {
                            const choice = INTERVIEW_LEVELS.find(key => key === event.target.value);
                            if (choice) setLevel(choice);
                        }}>
                        {INTERVIEW_LEVELS.map(key => (
                            <option key={key} value={key}>
                                {t(LEVEL_LABELS[key])}
                            </option>
                        ))}
                    </select>
                </label>
            </div>
            <Button type="submit" className="w-full" disabled={disabled}>
                <Briefcase className="size-4" aria-hidden="true" />
                {t("interviewStart")}
                <ArrowRight className="size-4 rtl:-scale-x-100" aria-hidden="true" />
            </Button>
        </form>
    );
}
