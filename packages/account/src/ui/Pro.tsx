"use client";

import { useEffect, useId, useState, type ReactNode } from "react";
import { Check, Gem, Heart, Loader2, Lock, Palette } from "lucide-react";

import { localize } from "@mastery/i18n/text";
import { Button } from "@mastery/ui/button";
import { cn } from "@mastery/ui/cn";

import { currentReturnTo, formatPrice, type Catalog } from "../billing";
import { PRO_SKU } from "../entitlements";
import { useOptionalAccountServices, type AccountServices } from "../services";
import { useShopOpen } from "../shopOpen";
import { applyProSkin, PRO_SKINS, readProSkin, writeProSkin } from "../skins";
import { describeAccountError } from "../strings";
import { useEntitlements } from "../useEntitlements";
import { useProPrice } from "../useProPrice";
import { useOptionalAccountDialog } from "./AccountDialog";
import { ProCelebration } from "./ProCelebration";

/**
 * Dev Mastery Pro in the apps: the lock in front of a pro level, the small "Pro" mark in lists, the
 * Pro section of the account dialog with the skin picker, and the buying card the hub's /pro page
 * shows. One product for every app, sold in one place: the locks link to the hub's Pro page, where
 * the account is the same on every app under devmastery.org.
 */

const HUB_PRO_URL = "https://devmastery.org/pro";

/**
 * Where the Pro page is from here: on devmastery.org (the hub and every app under it) a path on the
 * same origin, so the session is the same; anywhere else the hub's public address.
 */
export function proPageHref(back?: string): string {
    const onHub = typeof window !== "undefined" && /(^|\.)devmastery\.org$/.test(window.location.hostname);
    const base = onHub ? "/pro" : HUB_PRO_URL;
    if (!onHub || !back) return base;
    return `${base}?back=${encodeURIComponent(back)}`;
}

/** A path on this origin to send someone back to from the Pro page, or null. */
export function safeBackPath(raw: string | null | undefined): string | null {
    if (!raw || !raw.startsWith("/") || raw.startsWith("//") || raw.includes("\\")) return null;
    return raw.length <= 300 ? raw : null;
}

/** Does the signed-in account have Pro? Cached per device, so an owner sees no lock flash. */
export function useProAccess(): { pro: boolean; loading: boolean } {
    const { pro, loading } = useEntitlements();
    return { pro, loading };
}

/** The small "Pro" mark next to a locked level or course in a list. */
export function ProBadge({ className, label = "Pro" }: { className?: string; label?: string }) {
    return (
        <span
            className={cn(
                "border-gm-gold-edge bg-gm-gold/15 text-gm-gold inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[0.7rem] font-semibold tracking-wide uppercase",
                className,
            )}>
            <Gem className="h-3 w-3" aria-hidden="true" />
            {label}
        </span>
    );
}

/**
 * The line under a course that is partly Pro: how many levels are free, or that Pro has unlocked it.
 * `freeLevels` is `app.proFreeLevels(course.id)`; null (a free course) renders nothing.
 */
export function ProCourseNote({ freeLevels, className }: { freeLevels: number | null; className?: string }) {
    const services = useOptionalAccountServices();
    const { pro } = useProAccess();
    const shop = useShopOpen();
    const [mounted, setMounted] = useState(false);
    useEffect(() => setMounted(true), []);
    if (freeLevels === null || !services || shop.open !== true) return null;
    const { t } = services;
    return (
        <span className={cn("text-gm-ink-dim flex flex-wrap items-center gap-2 text-xs leading-relaxed", className)}>
            <ProBadge label={t("proBadge")} />
            <span>{mounted && pro ? t("proCourseOwned") : t("proCourseHint", { count: freeLevels })}</span>
        </span>
    );
}

function PerkList({ t }: { t: AccountServices["t"] }) {
    const perks = [
        t("proPerkCourses"),
        t("proPerkAi"),
        t("proPerkPresets"),
        t("proPerkSkins"),
        t("proPerkBadge"),
        t("proPerkSupport"),
    ];
    return (
        <ul className="space-y-1.5">
            {perks.map(perk => (
                <li key={perk} className="text-gm-ink-soft flex items-start gap-2 text-sm leading-relaxed">
                    <Check className="text-gm-lime mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    {perk}
                </li>
            ))}
        </ul>
    );
}

/**
 * What a locked pro level shows instead of itself: what Pro is, a link to get it, and a way to sign
 * in for someone who already bought it on another device.
 */
export function ProLock({
    className,
    href,
    onSignIn,
    exam = false,
    text,
}: {
    className?: string;
    href?: string;
    /** An exam is locked, not a level. */
    exam?: boolean;
    /** Opens an app's own sign-in, where it does not use the shared account dialog (Git Mastery). */
    onSignIn?: () => void;
    /** What the lock calls the thing behind it, where that is not a level. */
    text?: { label: string; title: string };
}) {
    const services = useOptionalAccountServices();
    const dialog = useOptionalAccountDialog();
    const titleId = useId();
    const price = useProPrice();
    const [target, setTarget] = useState(href ?? HUB_PRO_URL);
    useEffect(() => {
        if (!href) setTarget(proPageHref(window.location.pathname + window.location.search));
    }, [href]);
    if (!services) return null;
    const { t, signedIn } = services;

    return (
        <section className={cn("gm-panel mx-auto max-w-xl space-y-4 p-6", className)} aria-labelledby={titleId}>
            <div className="space-y-2">
                <ProBadge label={text?.label ?? t(exam ? "proExamLabel" : "proLevelLabel")} />
                <h2 id={titleId} className="text-gm-ink flex items-center gap-2 text-lg font-semibold">
                    <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
                    {text?.title ?? t(exam ? "proExamTitle" : "proTitle")}
                </h2>
                <p className="text-gm-ink-dim text-sm leading-relaxed">{t("proBody")}</p>
            </div>
            <PerkList t={t} />
            {price && <p className="text-gm-gold text-sm font-semibold">{t("proPriceLine", { price })}</p>}
            <div className="flex flex-wrap items-center gap-2 pt-1">
                <Button asChild>
                    <a href={target}>
                        <Gem className="h-4 w-4" aria-hidden="true" />
                        {t("proUnlock")}
                    </a>
                </Button>
                {!signedIn && services.enabled && (onSignIn || dialog) && (
                    <Button type="button" variant="ghost" onClick={onSignIn ?? (() => dialog?.openAccount())}>
                        {t("proHaveIt")}
                    </Button>
                )}
            </div>
        </section>
    );
}

/**
 * Whether something Pro may be shown: "open" (free, owned, or Pro not on sale yet, when nothing is
 * locked), "locked", or "pending" before the page knows the account, so an owner sees no lock flash.
 */
export function useProLock(locked: boolean): "open" | "locked" | "pending" {
    const { pro } = useProAccess();
    const shop = useShopOpen();
    const [mounted, setMounted] = useState(false);
    useEffect(() => setMounted(true), []);
    if (!locked || pro || shop.open === false) return "open";
    return mounted && (shop.settled || shop.open === true) ? "locked" : "pending";
}

/**
 * The pro part of an app: `children` when the level is free or the account has Pro, the lock
 * otherwise. Before the page has mounted nothing is known about the account (the static page is the
 * same for everyone), so a pro level shows an empty frame for that moment instead of flashing the
 * lock at someone who owns Pro. `frame` puts the lock into the app's page layout.
 */
export function ProGate({
    locked,
    children,
    className,
    href,
    frame,
    onSignIn,
    exam,
    text,
}: {
    onSignIn?: () => void;
    /** Is this level (or exam) a pro one? A free one renders straight through. */
    locked: boolean;
    children: ReactNode;
    className?: string;
    href?: string;
    frame?: (lock: ReactNode) => ReactNode;
    /** Passed to the lock, see `ProLock`. */
    exam?: boolean;
    text?: { label: string; title: string };
}) {
    const state = useProLock(locked);
    if (state === "open") return <>{children}</>;
    const body =
        state === "locked" ? (
            <ProLock className={className} href={href} exam={exam} text={text} onSignIn={onSignIn} />
        ) : (
            <div className="min-h-[40vh]" aria-busy="true" />
        );
    return <>{frame ? frame(body) : body}</>;
}

export function ProSkinPicker({
    enabled,
    t,
    language,
    preview = false,
}: {
    enabled: boolean;
    t: AccountServices["t"];
    language: string;
    /** Without Pro: let the skins be tried on this page (not saved, gone on leaving). */
    preview?: boolean;
}) {
    const [current, setCurrent] = useState<string | null>(null);
    const [previewing, setPreviewing] = useState<string | null>(null);
    useEffect(() => setCurrent(readProSkin()), []);
    const canPreview = preview && !enabled;
    // A preview never outlives the picker, and stops the moment Pro (and the real skin) arrives.
    useEffect(() => {
        if (!canPreview || previewing === null) return;
        applyProSkin(previewing);
        return () => applyProSkin(null);
    }, [canPreview, previewing]);
    const choose = (id: string | null) => {
        if (canPreview) {
            setPreviewing(id);
            return;
        }
        writeProSkin(id);
        setCurrent(id);
    };
    const selected = canPreview ? previewing : current;
    const name = (skin: (typeof PRO_SKINS)[number]) => localize(skin.name, language);

    return (
        <div className="space-y-2">
            <p className="text-gm-ink flex items-center gap-2 text-sm font-semibold">
                <Palette className="h-4 w-4" aria-hidden="true" />
                {t("proSkins")}
            </p>
            <div role="radiogroup" aria-label={t("proSkins")} className="flex flex-wrap gap-2">
                <SkinButton
                    label={t("proSkinDefault")}
                    selected={selected === null}
                    disabled={!enabled && !canPreview}
                    onSelect={() => choose(null)}
                />
                {PRO_SKINS.map(skin => (
                    <SkinButton
                        key={skin.id}
                        label={name(skin)}
                        swatch={skin.swatch}
                        selected={selected === skin.id}
                        disabled={!enabled && !canPreview}
                        onSelect={() => choose(skin.id)}
                    />
                ))}
            </div>
            {!enabled && (
                <p className="text-gm-ink-dim text-xs" aria-live="polite">
                    {canPreview ? (previewing ? t("proSkinPreviewing") : t("proSkinPreview")) : t("proSkinLocked")}
                </p>
            )}
        </div>
    );
}

function SkinButton({
    label,
    swatch,
    selected,
    disabled,
    onSelect,
}: {
    label: string;
    swatch?: readonly [string, string, string];
    selected: boolean;
    disabled: boolean;
    onSelect: () => void;
}) {
    return (
        <button
            type="button"
            role="radio"
            aria-checked={selected}
            disabled={disabled}
            onClick={onSelect}
            className={cn(
                "border-gm-line bg-gm-deep text-gm-ink-soft pro-lift flex min-h-11 items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition-colors",
                "focus-visible:outline-gm-cyan hover:border-gm-ink-dim focus-visible:outline-2 focus-visible:outline-offset-2",
                "disabled:cursor-not-allowed disabled:opacity-50",
                selected && "border-gm-cyan text-gm-ink shadow-[0_0_0_1px_var(--color-gm-cyan)]",
            )}>
            <span className="flex" aria-hidden="true">
                {(swatch ?? ["var(--color-gm-void)", "var(--color-gm-cyan)", "var(--color-gm-lime)"]).map(
                    (color, index) => (
                        <span
                            key={index}
                            className="border-gm-void -ms-1 h-4 w-4 rounded-full border first:ms-0"
                            style={{ background: color }}
                        />
                    ),
                )}
            </span>
            {label}
        </button>
    );
}

/** The account dialog's Pro section: active or not, the skins, and a link to the offer. */
export function ProSection({ href }: { href?: string }) {
    const services = useOptionalAccountServices();
    const { pro } = useProAccess();
    const [target, setTarget] = useState(href ?? HUB_PRO_URL);
    useEffect(() => {
        if (!href) setTarget(proPageHref());
    }, [href]);
    if (!services?.enabled) return null;
    const { t, language } = services;

    return (
        <div className="space-y-3">
            <p className="text-gm-ink flex items-center gap-2 text-sm font-semibold">
                <Gem className="text-gm-gold h-4 w-4" aria-hidden="true" />
                {t("proSection")}
                {pro && <ProBadge />}
            </p>
            <p className="text-gm-ink-dim text-xs leading-relaxed">{pro ? t("proActive") : t("proInactive")}</p>
            <ProSkinPicker enabled={pro} t={t} language={language} />
            {!pro && (
                <Button asChild variant="outline">
                    <a href={target}>{t("proSeeOffer")}</a>
                </Button>
            )}
        </div>
    );
}

function Notice({ tone, children }: { tone: "ok" | "bad"; children: string }) {
    return (
        <p
            role={tone === "ok" ? "status" : "alert"}
            className={cn("text-sm leading-relaxed", tone === "ok" ? "text-gm-lime" : "text-gm-coral")}>
            {children}
        </p>
    );
}

/** "31 January 2027": the last day of the launch price, from the moment it ends. */
function launchEndDate(iso: string | null | undefined, language: string): string | null {
    if (!iso) return null;
    const end = Date.parse(iso);
    if (!Number.isFinite(end)) return null;
    try {
        return new Intl.DateTimeFormat(language, { day: "numeric", month: "long", year: "numeric" }).format(
            new Date(end - 1),
        );
    } catch {
        return null;
    }
}

/**
 * The buying card of the Pro page: the price, then sign in or straight to Stripe. `onSignIn` opens
 * the page's own sign-in (the hub has its own dialog). Back from a purchase it opens the thank-you;
 * `continueHref` is where that sends the buyer on (the level they came from).
 */
export function ProCheckout({
    onSignIn,
    className,
    continueHref,
}: {
    onSignIn: () => void;
    className?: string;
    continueHref?: string | null;
}) {
    const services = useOptionalAccountServices();
    const { pro, loading } = useProAccess();
    const [catalog, setCatalog] = useState<Catalog | null | "failed">(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [celebrating, setCelebrating] = useState(false);
    const billing = services?.billing;
    const enabled = services?.enabled ?? false;
    const purchase = services?.returnSignal?.kind === "purchase" ? services.returnSignal.outcome : null;

    useEffect(() => {
        if (!enabled || !billing) return;
        let live = true;
        void billing.catalog().then(result => {
            if (live) setCatalog(result.ok && result.enabled ? result : "failed");
        });
        return () => {
            live = false;
        };
    }, [enabled, billing]);

    useEffect(() => {
        if (purchase === "done") setCelebrating(true);
    }, [purchase]);

    if (!services) return null;
    const { t, language, signedIn } = services;

    const buy = async () => {
        setBusy(true);
        setError(null);
        const result = await services.authed(token => services.billing.checkout(token, PRO_SKU, currentReturnTo()));
        if (result.ok) {
            window.location.assign(result.url);
            return;
        }
        setBusy(false);
        setError(describeAccountError(t, result.code));
    };

    const regular =
        catalog && catalog !== "failed" ? formatPrice(catalog.pro.regularAmount, catalog.currency, language) : "";
    const until = catalog && catalog !== "failed" ? launchEndDate(catalog.pro.earlyBirdUntil, language) : null;

    return (
        <div className={cn("space-y-4", className)}>
            <ProCelebration
                open={celebrating}
                onClose={() => setCelebrating(false)}
                t={t}
                continueHref={continueHref}
                skins={<ProSkinPicker enabled={pro} t={t} language={language} />}
            />
            <div aria-live="polite">
                {purchase === "done" && <Notice tone="ok">{pro ? t("purchaseDone") : t("purchasePending")}</Notice>}
                {purchase === "cancelled" && <Notice tone="bad">{t("purchaseCancelled")}</Notice>}
            </div>
            {!enabled || catalog === "failed" ? (
                <p className="text-gm-ink-dim text-sm">{t("billingOff")}</p>
            ) : catalog === null ? (
                <Loader2
                    className="text-gm-ink-dim h-5 w-5 animate-spin motion-reduce:animate-none"
                    aria-hidden="true"
                />
            ) : (
                <>
                    <div className="space-y-1">
                        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                            <span className="text-gm-ink font-display text-4xl">
                                {formatPrice(catalog.pro.amount, catalog.currency, language)}
                            </span>
                            <span className="text-gm-ink-dim text-sm">{t("inclVat")}</span>
                            {catalog.pro.earlyBird && <ProBadge label={t("earlyBird")} />}
                        </div>
                        {catalog.pro.earlyBird && (
                            <p className="text-gm-ink-soft text-sm">
                                {until
                                    ? t("proPriceUntil", { date: until, price: regular })
                                    : t("proPriceLater", { price: regular })}
                            </p>
                        )}
                        <p className="text-gm-ink-dim text-sm">{t("oneTime")}</p>
                    </div>
                    {pro ? (
                        <div className="border-gm-gold-edge bg-gm-gold/10 space-y-1 rounded-xl border p-4">
                            <p className="text-gm-gold flex items-center gap-2 text-sm font-semibold">
                                <Heart className="pro-beat fill-gm-coral text-gm-coral h-4 w-4" aria-hidden="true" />
                                {t("owned")}
                            </p>
                            <p className="text-gm-ink-soft text-sm leading-relaxed">{t("ownedThanks")}</p>
                        </div>
                    ) : !signedIn ? (
                        <div className="space-y-2">
                            <Button type="button" size="lg" className="pro-shine" onClick={onSignIn}>
                                {t("signInToBuy")}
                            </Button>
                            <p className="text-gm-ink-dim text-xs leading-relaxed">{t("signInToBuyHint")}</p>
                        </div>
                    ) : (
                        <div className="space-y-2">
                            <Button
                                type="button"
                                size="lg"
                                className="pro-shine group"
                                disabled={busy || loading}
                                onClick={buy}>
                                {busy ? (
                                    <Loader2
                                        className="h-4 w-4 animate-spin motion-reduce:animate-none"
                                        aria-hidden="true"
                                    />
                                ) : (
                                    <Gem
                                        className="h-4 w-4 transition-transform group-hover:scale-125 group-hover:rotate-12"
                                        aria-hidden="true"
                                    />
                                )}
                                {t("toCheckout")}
                            </Button>
                            <p className="text-gm-ink-dim text-xs leading-relaxed">{t("toCheckoutHint")}</p>
                        </div>
                    )}
                    {error && <Notice tone="bad">{error}</Notice>}
                </>
            )}
        </div>
    );
}
