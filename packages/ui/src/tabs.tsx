import * as React from "react";
import { cn } from "./cn";

/**
 * Tabs with the semantics a screen reader needs: the list is a `tablist`, each trigger a `tab` that
 * says whether it is selected, each panel a `tabpanel` named by its tab. Only the selected tab is in
 * the tab order; the arrow keys, Home and End move between the tabs and select them.
 *
 * Everything a caller passes wins over these defaults (`role`, `id`, `aria-selected`, `tabIndex`,
 * `onKeyDown`), so a caller that keeps the selection itself and wires its own semantics still can.
 */

interface TabsContextType {
    activeTab: string;
    setActiveTab: (value: string) => void;
    /** The stem of the ids that tie a tab to its panel. */
    baseId: string;
}

const TabsContext = React.createContext<TabsContextType | undefined>(undefined);

/** A value as part of an id: anything but letters, digits, `-` and `_` becomes `_`. */
function idPart(value: string): string {
    return value.replace(/[^A-Za-z0-9_-]/g, "_");
}

interface TabsProps {
    defaultValue: string;
    children: React.ReactNode;
    className?: string;
}

const Tabs = React.forwardRef<HTMLDivElement, TabsProps>(({ defaultValue, children, className, ...props }, ref) => {
    const [activeTab, setActiveTab] = React.useState(defaultValue);
    const baseId = React.useId();
    const context = React.useMemo(() => ({ activeTab, setActiveTab, baseId }), [activeTab, baseId]);

    return (
        <TabsContext.Provider value={context}>
            <div ref={ref} className={cn("w-full", className)} {...props}>
                {children}
            </div>
        </TabsContext.Provider>
    );
});
Tabs.displayName = "Tabs";

/** Moves the focus to the next, previous, first or last tab of the list and selects it (a click). */
function onTabListKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    const tabs = [...event.currentTarget.querySelectorAll<HTMLElement>('[role="tab"]:not(:disabled)')];
    const index = tabs.indexOf(document.activeElement as HTMLElement);
    if (index < 0) return;
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    const forward = rtl ? "ArrowLeft" : "ArrowRight";
    const back = rtl ? "ArrowRight" : "ArrowLeft";
    let next: HTMLElement | undefined;
    if (event.key === forward) next = tabs[(index + 1) % tabs.length];
    else if (event.key === back) next = tabs[(index - 1 + tabs.length) % tabs.length];
    else if (event.key === "Home") next = tabs[0];
    else if (event.key === "End") next = tabs[tabs.length - 1];
    if (!next || next === tabs[index]) return;
    event.preventDefault();
    next.focus();
    next.click();
}

const TabsList = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
    ({ className, ...props }, ref) => (
        <div
            ref={ref}
            role="tablist"
            onKeyDown={onTabListKeyDown}
            className={cn("gm-inset text-gm-ink-dim inline-flex items-center justify-center gap-1 p-1.5", className)}
            {...props}
        />
    ),
);
TabsList.displayName = "TabsList";

interface TabsTriggerProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    value: string;
}

const TabsTrigger = React.forwardRef<HTMLButtonElement, TabsTriggerProps>(({ className, value, ...props }, ref) => {
    const context = React.useContext(TabsContext);
    if (!context) {
        throw new Error("TabsTrigger must be used within a Tabs component");
    }

    const { activeTab, setActiveTab, baseId } = context;
    const isActive = activeTab === value;

    return (
        <button
            ref={ref}
            type="button"
            role="tab"
            id={`${baseId}-tab-${idPart(value)}`}
            aria-selected={isActive}
            // Only the selected panel is mounted, so only its tab may point at one.
            aria-controls={isActive ? `${baseId}-panel-${idPart(value)}` : undefined}
            tabIndex={isActive ? 0 : -1}
            className={cn(
                "focus-visible:outline-gm-cyan inline-flex cursor-pointer items-center justify-center gap-2 rounded-[0.7rem] px-3.5 py-2 text-sm font-semibold whitespace-nowrap transition-colors duration-150 focus-visible:outline-3 focus-visible:outline-offset-2 disabled:pointer-events-none disabled:opacity-50",
                isActive ? "bg-gm-grape text-gm-ink" : "text-gm-ink-dim hover:bg-gm-deep hover:text-gm-ink",
                className,
            )}
            onClick={() => setActiveTab(value)}
            {...props}
        />
    );
});
TabsTrigger.displayName = "TabsTrigger";

interface TabsContentProps extends React.HTMLAttributes<HTMLDivElement> {
    value: string;
}

const TabsContent = React.forwardRef<HTMLDivElement, TabsContentProps>(({ className, value, ...props }, ref) => {
    const context = React.useContext(TabsContext);
    if (!context) {
        throw new Error("TabsContent must be used within a Tabs component");
    }

    const { activeTab, baseId } = context;
    const isActive = activeTab === value;

    if (!isActive) {
        return null;
    }

    return (
        <div
            ref={ref}
            role="tabpanel"
            id={`${baseId}-panel-${idPart(value)}`}
            aria-labelledby={`${baseId}-tab-${idPart(value)}`}
            className={cn(
                "focus-visible:outline-gm-cyan mt-4 focus-visible:outline-3 focus-visible:outline-offset-2",
                className,
            )}
            {...props}
        />
    );
});
TabsContent.displayName = "TabsContent";

export { Tabs, TabsList, TabsTrigger, TabsContent };
