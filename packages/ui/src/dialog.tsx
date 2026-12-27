"use client";

import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { L, localize } from "@mastery/i18n/text";
import { X } from "lucide-react";

import { cn } from "./cn";

const CLOSE = L("Close", "Schließen", "button that closes a dialog");

/** The language of the page (`useDocumentLanguage` keeps it on <html>). A dialog only opens in the browser. */
const pageLanguage = () => (typeof document === "undefined" ? "" : document.documentElement.lang) || "en";

const Dialog = DialogPrimitive.Root;

const DialogTrigger = DialogPrimitive.Trigger;

const DialogPortal = DialogPrimitive.Portal;

const DialogClose = DialogPrimitive.Close;

const DialogOverlay = React.forwardRef<
    React.ElementRef<typeof DialogPrimitive.Overlay>,
    React.ComponentPropsWithoutRef<typeof DialogPrimitive.Overlay>
>(({ className, ...props }, ref) => (
    <DialogPrimitive.Overlay
        ref={ref}
        className={cn(
            "bg-gm-void/85 data-[state=closed]:animate-out data-[state=open]:animate-in data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 fixed inset-0 z-(--z-overlay)",
            className,
        )}
        {...props}
    />
));
DialogOverlay.displayName = DialogPrimitive.Overlay.displayName;

/**
 * One modal shape for the whole app: a raised night panel with the system's 2px border,
 * capped at the viewport height so long dialogs (shop, mini games) scroll inside
 * themselves instead of escaping the screen on a phone.
 *
 * `closeLabel` names the X button for screen readers; without one it says "Close" in the page's language.
 *
 * Closing hands the focus back to whatever had it when the dialog opened. Radix only does that for
 * its own `<DialogTrigger>`; most dialogs here are opened from state (the account button, a card, a
 * menu entry), and without this a keyboard user was dropped at the top of the page every time.
 */
const DialogContent = React.forwardRef<
    React.ElementRef<typeof DialogPrimitive.Content>,
    React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content> & {
        showClose?: boolean;
        closeLabel?: string;
    }
>(({ className, children, showClose = true, closeLabel, onOpenAutoFocus, onCloseAutoFocus, ...props }, ref) => {
    const openerRef = React.useRef<HTMLElement | null>(null);
    return (
        <DialogPortal>
            <DialogOverlay />
            <DialogPrimitive.Content
                ref={ref}
                onOpenAutoFocus={event => {
                    // Still the opener: the focus moves into the dialog after this event.
                    const active = document.activeElement;
                    openerRef.current = active instanceof HTMLElement && active !== document.body ? active : null;
                    onOpenAutoFocus?.(event);
                }}
                onCloseAutoFocus={event => {
                    onCloseAutoFocus?.(event);
                    const opener = openerRef.current;
                    openerRef.current = null;
                    if (event.defaultPrevented || !opener?.isConnected) return;
                    event.preventDefault();
                    opener.focus();
                }}
                className={cn(
                    // No ring on the panel itself: it holds the focus only in passing (on opening, or when
                    // the control that had it is gone), and a ring around the whole dialog says nothing.
                    "gm-panel gm-scroll data-[state=closed]:animate-out data-[state=open]:animate-in data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 fixed top-1/2 left-1/2 z-(--z-modal) flex max-h-[92svh] w-[calc(100vw-1.5rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 flex-col overflow-y-auto p-5 shadow-[0_0_0_4px_var(--color-gm-void),10px_10px_0_0_var(--color-gm-grape)] duration-200 outline-none sm:p-6",
                    className,
                )}
                {...props}>
                {children}
                {showClose && (
                    // The pseudo-element makes the 36px square a 44px target, as on the toasts.
                    <DialogPrimitive.Close
                        className="border-gm-line bg-gm-void text-gm-ink-soft hover:border-gm-coral hover:text-gm-coral focus-visible:outline-gm-cyan absolute end-4 top-4 z-10 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[0.7rem] border-2 transition-colors duration-150 after:absolute after:-inset-1 focus-visible:outline-3 focus-visible:outline-offset-2 disabled:pointer-events-none"
                        aria-label={closeLabel ?? localize(CLOSE, pageLanguage())}>
                        <X className="h-4 w-4" aria-hidden="true" />
                    </DialogPrimitive.Close>
                )}
            </DialogPrimitive.Content>
        </DialogPortal>
    );
});
DialogContent.displayName = DialogPrimitive.Content.displayName;

const DialogHeader = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
    <div className={cn("flex flex-col gap-1.5 pe-14 text-start", className)} {...props} />
);
DialogHeader.displayName = "DialogHeader";

const DialogFooter = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
    <div
        className={cn("mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-end", className)}
        {...props}
    />
);
DialogFooter.displayName = "DialogFooter";

const DialogTitle = React.forwardRef<
    React.ElementRef<typeof DialogPrimitive.Title>,
    React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>
>(({ className, ...props }, ref) => (
    <DialogPrimitive.Title
        ref={ref}
        className={cn("font-display text-gm-ink text-xl leading-tight break-words sm:text-2xl", className)}
        {...props}
    />
));
DialogTitle.displayName = DialogPrimitive.Title.displayName;

const DialogDescription = React.forwardRef<
    React.ElementRef<typeof DialogPrimitive.Description>,
    React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>
>(({ className, ...props }, ref) => (
    <DialogPrimitive.Description
        ref={ref}
        className={cn("text-gm-ink-soft text-sm leading-relaxed break-words", className)}
        {...props}
    />
));
DialogDescription.displayName = DialogPrimitive.Description.displayName;

export {
    Dialog,
    DialogPortal,
    DialogOverlay,
    DialogClose,
    DialogTrigger,
    DialogContent,
    DialogHeader,
    DialogFooter,
    DialogTitle,
    DialogDescription,
};
