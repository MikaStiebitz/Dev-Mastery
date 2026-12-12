"use client";

// The dialog lives in the shared design system (packages/ui); this file keeps existing imports
// working and adds the one thing the shared primitive cannot know: this app's translations.
import * as React from "react";
import { DialogContent as SharedDialogContent } from "@mastery/ui/dialog";
import { useLanguage } from "~/contexts/LanguageContext";

export * from "@mastery/ui/dialog";

/** The close button's name in the visitor's language, or null outside the app's providers. */
function useCloseLabel(): string | null {
    try {
        // One hook call on every render either way, so catching is safe here: a dialog rendered
        // without the language provider (a unit test) simply keeps the primitive's own label.
        // eslint-disable-next-line react-hooks/rules-of-hooks
        return useLanguage().t("minigame.close");
    } catch {
        return null;
    }
}

/**
 * The shared dialog, with its X button named in the visitor's language. The primitive's default is
 * the English "Close", which is what a screen reader used to announce in every language on any
 * dialog that did not pass `closeLabel` itself.
 */
export const DialogContent = React.forwardRef<
    React.ElementRef<typeof SharedDialogContent>,
    React.ComponentPropsWithoutRef<typeof SharedDialogContent>
>(({ closeLabel, ...props }, ref) => {
    const translated = useCloseLabel();
    return <SharedDialogContent ref={ref} closeLabel={closeLabel ?? translated ?? undefined} {...props} />;
});
DialogContent.displayName = "DialogContent";
