"use client";

import { Slot } from "@radix-ui/react-slot";
import * as React from "react";

import { cn } from "./cn";

/**
 * A small dropdown menu: a button that opens a list of labelled entries, for the overflow of a nav
 * bar and the app switcher. Every entry has a visible label, so an icon never has to explain itself.
 *
 * Keyboard: Enter, Space or ArrowDown open it and focus the first entry; ArrowUp/ArrowDown, Home and
 * End move, a letter jumps to the next entry that starts with it; Escape closes and returns focus to
 * the button, wherever the focus is; Tab closes and moves on. A click outside or on an entry closes it.
 */

interface MenuContextValue {
    close: (refocus?: boolean) => void;
}

const MenuContext = React.createContext<MenuContextValue | null>(null);

export interface MenuProps {
    /** What the button shows. */
    trigger: React.ReactNode;
    /** The button's accessible name, when its content is not text (an icon). */
    label?: string;
    title?: string;
    /** On the wrapper, e.g. to show the menu only from a breakpoint on. */
    className?: string;
    triggerClassName?: string;
    panelClassName?: string;
    /** Which edge of the button the panel lines up with. "end" is right in LTR, left in RTL. */
    align?: "start" | "end";
    children: React.ReactNode;
}

/** The least room between an open panel and the edge of the screen, in px. */
const EDGE = 8;

function items(panel: HTMLElement | null): HTMLElement[] {
    if (!panel) return [];
    return [...panel.querySelectorAll<HTMLElement>('[role="menuitem"]:not([aria-disabled="true"])')];
}

export function Menu({
    trigger,
    label,
    title,
    className,
    triggerClassName,
    panelClassName,
    align = "end",
    children,
}: MenuProps) {
    const [open, setOpen] = React.useState(false);
    const rootRef = React.useRef<HTMLDivElement>(null);
    const buttonRef = React.useRef<HTMLButtonElement>(null);
    const panelRef = React.useRef<HTMLDivElement>(null);
    const focusFirst = React.useRef<"first" | "last" | null>(null);
    const panelId = React.useId();

    const close = React.useCallback((refocus = false) => {
        setOpen(false);
        if (refocus) buttonRef.current?.focus();
    }, []);

    // A button in the middle of a phone's bar has too little room on either side: the panel moves in.
    React.useLayoutEffect(() => {
        const panel = panelRef.current;
        if (!open || !panel) return;
        const { left, right } = panel.getBoundingClientRect();
        const over = right - (document.documentElement.clientWidth - EDGE);
        if (left < EDGE) panel.style.translate = `${EDGE - left}px`;
        else if (over > 0) panel.style.translate = `${-over}px`;
    }, [open]);

    React.useEffect(() => {
        if (!open) return;
        const target = focusFirst.current;
        focusFirst.current = null;
        if (target) {
            const list = items(panelRef.current);
            (target === "first" ? list[0] : list[list.length - 1])?.focus();
        }
        const onPointer = (event: PointerEvent) => {
            if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
        };
        // Escape also has to work when the focus is not on an entry: after a click on a heading in
        // the panel it sits on the page, and on the button itself the panel's handler never hears it.
        const onKey = (event: KeyboardEvent) => {
            if (event.key !== "Escape" || event.defaultPrevented) return;
            if (panelRef.current?.contains(event.target as Node)) return;
            const active = document.activeElement;
            const ours = !active || active === document.body || rootRef.current?.contains(active);
            if (!ours) return;
            event.preventDefault();
            close(true);
        };
        document.addEventListener("pointerdown", onPointer);
        document.addEventListener("keydown", onKey);
        return () => {
            document.removeEventListener("pointerdown", onPointer);
            document.removeEventListener("keydown", onKey);
        };
    }, [open, close]);

    const onButtonKey = (event: React.KeyboardEvent) => {
        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            focusFirst.current = event.key === "ArrowDown" ? "first" : "last";
            if (open) {
                const list = items(panelRef.current);
                (event.key === "ArrowDown" ? list[0] : list[list.length - 1])?.focus();
            } else setOpen(true);
        }
    };

    const onPanelKey = (event: React.KeyboardEvent) => {
        const list = items(panelRef.current);
        const index = list.indexOf(document.activeElement as HTMLElement);
        let next: HTMLElement | undefined;
        if (event.key === "ArrowDown") next = list[(index + 1) % list.length];
        else if (event.key === "ArrowUp") next = list[(index - 1 + list.length) % list.length];
        else if (event.key === "Home") next = list[0];
        else if (event.key === "End") next = list[list.length - 1];
        else if (event.key === "Escape") {
            event.preventDefault();
            close(true);
            return;
        } else if (event.key === "Tab") {
            setOpen(false);
            return;
        } else if (event.key.length === 1 && event.key !== " " && !event.ctrlKey && !event.metaKey && !event.altKey) {
            // A letter: the next entry whose name starts with it, from the one after the focus on.
            const letter = event.key.toLocaleLowerCase();
            const ordered = [...list.slice(index + 1), ...list.slice(0, index + 1)];
            next = ordered.find(entry => (entry.textContent ?? "").trim().toLocaleLowerCase().startsWith(letter));
            if (!next) return;
        }
        if (next) {
            event.preventDefault();
            next.focus();
        }
    };

    const context = React.useMemo(() => ({ close }), [close]);

    return (
        <div ref={rootRef} className={cn("relative", className)}>
            <button
                ref={buttonRef}
                type="button"
                aria-haspopup="menu"
                aria-expanded={open}
                aria-controls={open ? panelId : undefined}
                aria-label={label}
                title={title}
                onClick={() => {
                    focusFirst.current = open ? null : "first";
                    setOpen(value => !value);
                }}
                onKeyDown={onButtonKey}
                className={triggerClassName}>
                {trigger}
            </button>
            {open && (
                <MenuContext.Provider value={context}>
                    <div
                        ref={panelRef}
                        id={panelId}
                        role="menu"
                        aria-label={label ?? title}
                        onKeyDown={onPanelKey}
                        className={cn(
                            "border-gm-line bg-gm-night absolute top-[calc(100%+0.5rem)] z-(--z-dropdown) flex max-h-[min(70vh,36rem)] w-72 max-w-[calc(100vw-2rem)] flex-col gap-0.5 overflow-y-auto rounded-[1rem] border-2 p-1.5 shadow-[0_6px_0_var(--color-gm-void)]",
                            align === "end" ? "end-0" : "start-0",
                            panelClassName,
                        )}>
                        {children}
                    </div>
                </MenuContext.Provider>
            )}
        </div>
    );
}

export interface MenuItemProps extends React.HTMLAttributes<HTMLElement> {
    /** Render the child (a link) as the entry instead of a button. */
    asChild?: boolean;
    disabled?: boolean;
    /** Marks the entry for the page or app you are on. */
    current?: boolean;
}

export const menuItemClass =
    "flex min-h-11 w-full shrink-0 cursor-pointer items-center gap-3 rounded-[0.7rem] px-3 py-2 text-start text-sm font-semibold text-gm-ink-soft transition-colors duration-150 outline-none hover:bg-gm-deep hover:text-gm-ink focus-visible:bg-gm-deep focus-visible:text-gm-ink focus-visible:outline-2 focus-visible:outline-gm-cyan aria-disabled:cursor-default aria-disabled:opacity-60 aria-disabled:hover:bg-transparent aria-[current=page]:bg-gm-deep aria-[current=page]:text-gm-ink";

export function MenuItem({
    asChild = false,
    disabled = false,
    current = false,
    className,
    onClick,
    ...props
}: MenuItemProps) {
    const context = React.useContext(MenuContext);
    const Component = asChild ? Slot : "button";
    return (
        <Component
            role="menuitem"
            tabIndex={-1}
            aria-disabled={disabled || undefined}
            aria-current={current ? "page" : undefined}
            {...(asChild ? {} : { type: "button" as const })}
            className={cn(menuItemClass, className)}
            onClick={(event: React.MouseEvent<HTMLElement>) => {
                if (disabled) {
                    event.preventDefault();
                    return;
                }
                onClick?.(event);
                // Back to the button, as after Escape: an entry that opens a dialog then has
                // something to return the focus to, and a link that stays on the page keeps a place.
                context?.close(true);
            }}
            {...props}
        />
    );
}

export function MenuSeparator() {
    return <div role="separator" className="bg-gm-line mx-2 my-1 h-0.5 shrink-0 rounded-full" />;
}

export function MenuLabel({ children, className }: { children: React.ReactNode; className?: string }) {
    return (
        <div className={cn("text-gm-ink-dim px-3 pt-2 pb-1 text-xs font-bold tracking-wide uppercase", className)}>
            {children}
        </div>
    );
}
