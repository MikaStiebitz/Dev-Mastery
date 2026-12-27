"use client";

import { useId } from "react";
import { X } from "lucide-react";

import { separator } from "@mastery/i18n/languages";
import { Button } from "@mastery/ui/button";
import { cn } from "@mastery/ui/cn";

import type { AiTranslate } from "../../aiStrings";
import { codeLabel, detectCode, SNIPPET_LINES, snippetSize } from "../../code/snippet";
import { CodeField } from "./CodeBlock";

/** Where a learner puts the few lines their question is about. What is too much says so instead of being cut. */
export function SnippetEditor({
    code,
    onChange,
    onRemove,
    cost,
    affordable,
    language,
    t,
    className,
}: {
    code: string;
    onChange(code: string): void;
    onRemove?(): void;
    /** How many questions it counts as. */
    cost: number;
    /** Are that many left today? */
    affordable: boolean;
    language: string;
    t: AiTranslate;
    className?: string;
}) {
    const id = useId();
    const { lines, tooLong } = snippetSize(code);
    const label = codeLabel(detectCode(code));
    return (
        <div className="space-y-1.5">
            <div className="flex min-h-8 items-center gap-2">
                <p className="text-gm-ink-dim min-w-0 flex-1 text-xs font-semibold">
                    {label && lines > 0 && (
                        <>
                            <bdi>{label}</bdi>
                            {separator(language)}
                        </>
                    )}
                    <bdi className={cn(tooLong && "text-gm-coral")}>
                        {t("snippetLines", { count: lines, max: SNIPPET_LINES })}
                    </bdi>
                    {separator(language)}
                    <bdi className={cn(!affordable && "text-gm-coral")}>{t("costs", { count: cost })}</bdi>
                </p>
                {onRemove && (
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        title={t("snippetRemove")}
                        aria-label={t("snippetRemove")}
                        onClick={onRemove}>
                        <X className="h-4 w-4" aria-hidden="true" />
                    </Button>
                )}
            </div>
            <CodeField
                value={code}
                onChange={onChange}
                label={t("reviewField")}
                invalid={tooLong}
                describedBy={`${id}-hint`}
                className={className}
            />
            <p
                id={`${id}-hint`}
                role={tooLong ? "alert" : undefined}
                className={cn("text-xs leading-relaxed", tooLong ? "text-gm-coral" : "text-gm-ink-dim")}>
                {tooLong ? t("snippetTooLong", { max: SNIPPET_LINES }) : t("snippetHint")}
            </p>
        </div>
    );
}
