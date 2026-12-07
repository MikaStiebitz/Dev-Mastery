"use client";

import type { RefObject } from "react";
import { ShareDialog as SharedShareDialog } from "@mastery/ui/share/ShareDialog";
import { useLanguage } from "~/contexts/LanguageContext";
import { gitShareAdapter } from "~/lib/share/shareAdapter";
import type { ShareCard } from "~/lib/share/shareCard";

interface ShareDialogProps {
    /** The card to share. Built by the caller when the player asks to share, so it is a snapshot. */
    card: ShareCard | null;
    open: boolean;
    onOpenChange: (open: boolean) => void;
    /**
     * Called once, right before the image first leaves the page. Returns the card as it is actually
     * issued. A certificate uses it to lock the name only when it is really shared.
     */
    commit?: () => ShareCard | null;
    /** Where focus goes when the dialog closes: the button that opened it. */
    returnFocusRef?: RefObject<HTMLElement | null>;
}

/** Git Mastery's share dialog: the shared one, with Git's cards. */
export function ShareDialog(props: ShareDialogProps) {
    const { t, language } = useLanguage();
    return <SharedShareDialog {...props} adapter={gitShareAdapter} t={t} language={language} />;
}
