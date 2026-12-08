"use client";

import { useEffect, useId, useState, type FormEvent, type ReactNode } from "react";
import { BadgeCheck, Loader2, Lock } from "lucide-react";

import { Button } from "@mastery/ui/button";
import { cn } from "@mastery/ui/cn";
import { Input } from "@mastery/ui/input";
import { Label } from "@mastery/ui/label";

import { useOptionalAccount, type AccountContextValue } from "../AuthProvider";
import { currentReturnTo, formatPrice, type AccountProfile, type Catalog } from "../billing";
import { certSku, proSku } from "../entitlements";
import { describeAccountError } from "../strings";
import { useEntitlements } from "../useEntitlements";
import { useOptionalAccountDialog } from "./AccountDialog";
import { PasswordInput } from "./PasswordInput";

/**
 * The one paywall every app shows in front of paid content: an app's pro course, or a course's
 * verified certificate. It offers that one product and the Hub-Pass next to it, then walks a
 * learner through what buying needs (an account, a confirmed email, their password once more)
 * and hands them to Stripe's page. Owned content renders `children` instead.
 *
 * Without accounts in this build, or when buying is switched off, it says so and offers nothing,
 * so an app can mount it unconditionally.
 */

export type PaywallProduct = { kind: "pro" } | { kind: "cert"; course: string };

export interface PaywallProps {
    product: PaywallProduct;
    /** What the product unlocks; shown once the account owns it. */
    children?: ReactNode;
    className?: string;
}

type Step = { name: "offers" } | { name: "email"; sku: string } | { name: "confirm"; sku: string };

function Notice({ tone, children }: { tone: "ok" | "bad"; children: string }) {
    return (
        <p
            role={tone === "ok" ? "status" : "alert"}
            className={cn("text-sm leading-relaxed", tone === "ok" ? "text-gm-lime" : "text-gm-coral")}>
            {children}
        </p>
    );
}

function Spinner() {
    return <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />;
}

export function Paywall({ product, children, className }: PaywallProps) {
    const account = useOptionalAccount();
    const { has, loading } = useEntitlements();
    if (!account) return null;
    const sku = product.kind === "pro" ? proSku(account.app) : certSku(account.app, product.course);
    // While the first answer is out, a cached "owned" already counts; an empty cache waits quietly
    // rather than flashing an offer at someone who bought it on another device.
    if (has(sku)) return <>{children}</>;
    if (loading && account.signedIn) return null;
    return <PaywallCard account={account} product={product} sku={sku} className={className} />;
}

function PaywallCard({
    account,
    product,
    sku,
    className,
}: {
    account: AccountContextValue;
    product: PaywallProduct;
    sku: string;
    className?: string;
}) {
    const { t, billing, appName, language, signedIn, returnSignal } = account;
    const dialog = useOptionalAccountDialog();
    const titleId = useId();
    const [catalog, setCatalog] = useState<Catalog | null | "failed">(null);
    const [step, setStep] = useState<Step>({ name: "offers" });

    useEffect(() => {
        if (!account.enabled) return;
        let live = true;
        void billing.catalog().then(result => {
            if (live) setCatalog(result.ok && result.enabled ? result : "failed");
        });
        return () => {
            live = false;
        };
    }, [account.enabled, billing]);

    const purchase = returnSignal?.kind === "purchase" ? returnSignal.outcome : null;

    return (
        <section className={cn("gm-inset space-y-4 p-5", className)} aria-labelledby={titleId}>
            <div className="space-y-1">
                <h2 id={titleId} className="text-gm-ink flex items-center gap-2 text-base font-semibold">
                    <Lock className="h-4 w-4" aria-hidden="true" />
                    {product.kind === "pro" ? t("paywallTitle") : t("paywallCertTitle")}
                </h2>
                <p className="text-gm-ink-dim text-sm leading-relaxed">{t("paywallBody")}</p>
            </div>

            <div aria-live="polite">
                {purchase === "done" && <Notice tone="ok">{t("purchasePending")}</Notice>}
                {purchase === "cancelled" && <Notice tone="bad">{t("purchaseCancelled")}</Notice>}
            </div>

            {!account.enabled || catalog === "failed" ? (
                <p className="text-gm-ink-dim text-sm">{t("billingOff")}</p>
            ) : catalog === null ? (
                <Spinner />
            ) : step.name === "offers" ? (
                <Offers
                    catalog={catalog}
                    language={language}
                    product={product}
                    sku={sku}
                    appName={appName}
                    t={t}
                    signedIn={signedIn}
                    onChoose={choice => (signedIn ? setStep({ name: "confirm", sku: choice }) : dialog?.openAccount())}
                />
            ) : (
                <BuyFlow account={account} step={step} onStep={setStep} onBack={() => setStep({ name: "offers" })} />
            )}
        </section>
    );
}

function Offers({
    catalog,
    language,
    product,
    sku,
    appName,
    t,
    signedIn,
    onChoose,
}: {
    catalog: Catalog;
    language: string;
    product: PaywallProduct;
    sku: string;
    appName: string;
    t: AccountContextValue["t"];
    signedIn: boolean;
    onChoose: (sku: string) => void;
}) {
    const price = (amount: number) => formatPrice(amount, catalog.currency, language);
    const single =
        product.kind === "pro"
            ? { title: t("offerPro", { app: appName }), detail: t("offerProDetail"), amount: catalog.proCourse.amount }
            : { title: t("offerCert"), detail: t("offerCertDetail"), amount: catalog.verifiedCertificate.amount };
    const offers = [
        { sku, ...single, regular: null as number | null, badge: null as string | null },
        {
            sku: "hub-pass",
            title: t("offerHubPass"),
            detail: t("offerHubPassDetail"),
            amount: catalog.hubPass.amount,
            regular: catalog.hubPass.earlyBird ? catalog.hubPass.regularAmount : null,
            badge: catalog.hubPass.earlyBird ? t("earlyBird") : null,
        },
    ];

    return (
        <div className="space-y-3">
            <ul className="grid gap-3 sm:grid-cols-2">
                {offers.map(offer => (
                    <li key={offer.sku} className="border-gm-line flex flex-col gap-2 rounded-md border p-4">
                        <p className="text-gm-ink text-sm font-semibold">
                            {offer.title}
                            {offer.badge && (
                                <span className="text-gm-lime ml-2 text-xs font-medium">{offer.badge}</span>
                            )}
                        </p>
                        <p className="text-gm-ink-dim flex-1 text-xs leading-relaxed">{offer.detail}</p>
                        <p className="text-gm-ink text-lg font-semibold">
                            {price(offer.amount)}
                            {offer.regular !== null && (
                                <s className="text-gm-ink-dim ml-2 text-sm font-normal">{price(offer.regular)}</s>
                            )}
                            <span className="text-gm-ink-dim ml-2 text-xs font-normal">{t("oneTime")}</span>
                        </p>
                        {signedIn && (
                            <Button
                                type="button"
                                variant={offer.sku === "hub-pass" ? "default" : "outline"}
                                onClick={() => onChoose(offer.sku)}
                                aria-label={`${t("choose")}: ${offer.title}`}>
                                {t("choose")}
                            </Button>
                        )}
                    </li>
                ))}
            </ul>
            {!signedIn && (
                <div className="space-y-2">
                    <Button type="button" onClick={() => onChoose(sku)}>
                        {t("signInToBuy")}
                    </Button>
                    <p className="text-gm-ink-dim text-xs leading-relaxed">{t("signInToBuyHint")}</p>
                </div>
            )}
        </div>
    );
}

/** After an offer is chosen: a confirmed email if there is none yet, then the password, then Stripe. */
function BuyFlow({
    account,
    step,
    onStep,
    onBack,
}: {
    account: AccountContextValue;
    step: Exclude<Step, { name: "offers" }>;
    onStep: (step: Step) => void;
    onBack: () => void;
}) {
    const { t, billing, authed } = account;
    const ids = useId();
    const [profile, setProfile] = useState<AccountProfile | null>(null);
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [sentTo, setSentTo] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);
    const [notice, setNotice] = useState<{ tone: "ok" | "bad"; text: string } | null>(null);
    const labels = {
        show: t("showPassword"),
        hide: t("hidePassword"),
        copy: t("copyPassword"),
        copied: t("passwordCopied"),
    };
    const fail = (code: string) => setNotice({ tone: "bad", text: describeAccountError(t, code) });

    const loadProfile = async (): Promise<AccountProfile | null> => {
        const result = await authed(token => billing.profile(token));
        if (!result.ok) {
            fail(result.code);
            return null;
        }
        setProfile(result);
        return result;
    };

    useEffect(() => {
        let live = true;
        void authed(token => billing.profile(token)).then(result => {
            if (!live) return;
            if (!result.ok) return fail(result.code);
            setProfile(result);
            if (!result.emailVerified) {
                setEmail(result.email ?? "");
                if (result.email) setSentTo(result.email);
                onStep({ name: "email", sku: step.sku });
            }
        });
        return () => {
            live = false;
        };
        // Once per chosen offer; the step it may move to keeps the same sku.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [step.sku]);

    if (!profile) return notice ? <Notice tone={notice.tone}>{notice.text}</Notice> : <Spinner />;

    const back = (
        <Button type="button" variant="ghost" onClick={onBack}>
            {t("back")}
        </Button>
    );

    if (step.name === "email") {
        const sendAddress = async (event: FormEvent) => {
            event.preventDefault();
            setBusy(true);
            setNotice(null);
            const result = await authed(token => billing.setEmail(token, email.trim(), password));
            setBusy(false);
            if (!result.ok) return fail(result.code);
            setPassword("");
            setSentTo(result.email);
            if (result.emailVerified) onStep({ name: "confirm", sku: step.sku });
        };
        const recheck = async () => {
            setBusy(true);
            setNotice(null);
            const next = await loadProfile();
            setBusy(false);
            if (!next) return;
            if (next.emailVerified) onStep({ name: "confirm", sku: step.sku });
            else setNotice({ tone: "bad", text: t("stillUnconfirmed") });
        };

        return (
            <div className="space-y-3">
                <p className="text-gm-ink text-sm font-semibold">{t("needEmailTitle")}</p>
                <p className="text-gm-ink-dim text-xs leading-relaxed">{t("needEmailBody")}</p>
                {sentTo ? (
                    <>
                        <p className="text-gm-ink-dim text-sm leading-relaxed">{t("checkInbox", { email: sentTo })}</p>
                        <div aria-live="polite">{notice && <Notice tone={notice.tone}>{notice.text}</Notice>}</div>
                        <div className="flex flex-wrap gap-2">
                            <Button type="button" disabled={busy} onClick={recheck}>
                                {busy && <Spinner />}
                                {t("iConfirmed")}
                            </Button>
                            <Button
                                type="button"
                                variant="outline"
                                disabled={busy}
                                onClick={async () => {
                                    const result = await authed(token => billing.resendVerification(token));
                                    if (!result.ok) return fail(result.code);
                                    setNotice({ tone: "ok", text: t("emailSent", { email: sentTo }) });
                                }}>
                                {t("emailResend")}
                            </Button>
                            {back}
                        </div>
                    </>
                ) : (
                    <form className="space-y-2" noValidate onSubmit={sendAddress}>
                        <Label htmlFor={`${ids}-email`}>{t("emailSection")}</Label>
                        <Input
                            id={`${ids}-email`}
                            type="email"
                            autoComplete="email"
                            value={email}
                            onChange={event => setEmail(event.target.value)}
                        />
                        {profile.hasPassword && (
                            <>
                                <Label htmlFor={`${ids}-email-password`}>{t("currentPassword")}</Label>
                                <PasswordInput
                                    id={`${ids}-email-password`}
                                    autoComplete="current-password"
                                    value={password}
                                    onChange={event => setPassword(event.target.value)}
                                    labels={labels}
                                />
                            </>
                        )}
                        <div aria-live="polite">{notice && <Notice tone={notice.tone}>{notice.text}</Notice>}</div>
                        <div className="flex flex-wrap gap-2">
                            <Button
                                type="submit"
                                disabled={busy || email.trim() === "" || (profile.hasPassword && password === "")}>
                                {busy && <Spinner />}
                                {t("emailSave")}
                            </Button>
                            {back}
                        </div>
                    </form>
                )}
            </div>
        );
    }

    const pay = async (event: FormEvent) => {
        event.preventDefault();
        setBusy(true);
        setNotice(null);
        const result = await authed(token => billing.checkout(token, step.sku, password, currentReturnTo()));
        if (!result.ok) {
            setBusy(false);
            return fail(result.code);
        }
        // Leaving for Stripe; the button stays busy until the page goes.
        window.location.assign(result.url);
    };

    return (
        <form className="space-y-3" noValidate onSubmit={pay}>
            <p className="text-gm-ink text-sm font-semibold">{t("confirmTitle")}</p>
            <p className="text-gm-ink-dim flex items-center gap-1 text-xs leading-relaxed">
                <BadgeCheck className="text-gm-lime h-3.5 w-3.5" aria-hidden="true" />
                {profile.email}
            </p>
            <p className="text-gm-ink-dim text-xs leading-relaxed">
                {profile.hasPassword ? t("confirmBody") : t("confirmBodyGoogle")}
            </p>
            {profile.hasPassword && (
                <>
                    <Label htmlFor={`${ids}-password`}>{t("currentPassword")}</Label>
                    <PasswordInput
                        id={`${ids}-password`}
                        autoComplete="current-password"
                        value={password}
                        onChange={event => setPassword(event.target.value)}
                        labels={labels}
                    />
                </>
            )}
            <div aria-live="polite">{notice && <Notice tone={notice.tone}>{notice.text}</Notice>}</div>
            <div className="flex flex-wrap gap-2">
                <Button type="submit" disabled={busy || (profile.hasPassword && password === "")}>
                    {busy && <Spinner />}
                    {t("toCheckout")}
                </Button>
                {back}
            </div>
        </form>
    );
}
