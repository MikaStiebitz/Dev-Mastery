"use client";

import { Share2 } from "lucide-react";
import { useRef, useState } from "react";

import { Button, type ButtonProps } from "../button";
import { cn } from "../cn";
import type { ShareAdapter, ShareTranslate } from "./adapter";
import { ShareDialog } from "./ShareDialog";

export interface ShareTriggerProps<Card> extends Omit<ButtonProps, "onClick" | "children"> {
    adapter: ShareAdapter<Card>;
    t: ShareTranslate;
    language: string;
    label: string;
    /** Icon only, with the label for assistive tech and as a tooltip. */
    iconOnly?: boolean;
    /** Builds the card at the moment the button is pressed: a snapshot of the state right then. */
    build: () => Card | null;
    /** See ShareDialog: issues the card the first time its image is shared. */
    commit?: () => Card | null;
}

/** A share button that owns its dialog, so a screen only places the button. */
export function ShareTrigger<Card>({
    adapter,
    t,
    language,
    label,
    iconOnly = false,
    build,
    commit,
    className,
    variant = "outline",
    size,
    ...rest
}: ShareTriggerProps<Card>) {
    const [card, setCard] = useState<Card | null>(null);
    const buttonRef = useRef<HTMLButtonElement>(null);

    return (
        <>
            <Button
                {...rest}
                ref={buttonRef}
                variant={variant}
                size={iconOnly ? "icon" : size}
                className={cn(className)}
                aria-label={iconOnly ? label : undefined}
                title={iconOnly ? label : undefined}
                aria-haspopup="dialog"
                onClick={() => setCard(build())}>
                <Share2 className="h-4 w-4" aria-hidden="true" />
                {!iconOnly && <span className="truncate">{label}</span>}
            </Button>
            <ShareDialog
                adapter={adapter}
                t={t}
                language={language}
                card={card}
                open={card !== null}
                onOpenChange={open => !open && setCard(null)}
                commit={commit}
                returnFocusRef={buttonRef}
            />
        </>
    );
}
