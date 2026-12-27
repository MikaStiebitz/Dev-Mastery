"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { BadgeCheck, Loader2, Mail, Receipt, RotateCcw } from "lucide-react";

import { Button } from "@mastery/ui/button";
import { cn } from "@mastery/ui/cn";
import { Input } from "@mastery/ui/input";
import { Label } from "@mastery/ui/label";

import { useAccountServices, useOptionalAccountServices } from "../services";
import {
    currentReturnTo,
    OAUTH_PROVIDERS,
    OAUTH_PROVIDER_NAMES,
    type AccountProfile,
    type OAuthProvider,
} from "../billing";
import { describeAccountError } from "../strings";
import { useEntitlements } from "../useEntitlements";
import { PasswordInput } from "./PasswordInput";
import { ProSection } from "./Pro";
import { ProviderMark, useAuthProviders } from "./ProviderSignIn";

/**
 * The newer parts of the account dialog: "forgot password" and, in the signed-in view, the email,
 * sign-in providers, Pro and purchases sections (the provider buttons of the signed-out view are in
 * ProviderSignIn.tsx). Kept apart from AccountDialog.tsx so that file
 * stays about the username-and-password account it was built around, and written against the
 * account services only, so Git Mastery and the hub show the very same sections in their dialogs.
 */

function Notice({ tone, children }: { tone: "ok" | "bad"; children: string }) {
    return (
        <p
            role={tone === "ok" ? "status" : "alert"}
            className={cn("text-sm leading-relaxed", tone === "ok" ? "text-gm-lime" : "text-gm-coral")}>
            {children}
        </p>
    );
}

/** What came back from a provider, said once in the dialog: an error, or that linking worked. */
function ReturnNoticeBody() {
    const { returnSignal, t } = useAccountServices();
    if (returnSignal?.kind === "auth-error")
        return <Notice tone="bad">{describeAccountError(t, returnSignal.code)}</Notice>;
    if (returnSignal?.kind === "linked") {
        const provider = OAUTH_PROVIDER_NAMES[returnSignal.provider];
        return <Notice tone="ok">{t("providerLinkedNotice", { provider })}</Notice>;
    }
    return null;
}

/** "Forgot your password?": asks for the confirmed address and sends a link. */
function ForgotPasswordBody() {
    const { billing, t } = useAccountServices();
    const ids = useId();
    const [open, setOpen] = useState(false);
    const [email, setEmail] = useState("");
    const [busy, setBusy] = useState(false);
    const [notice, setNotice] = useState<{ tone: "ok" | "bad"; text: string } | null>(null);

    if (!open) {
        return (
            <button
                type="button"
                className="text-gm-cyan text-start text-sm underline-offset-4 hover:underline"
                onClick={() => setOpen(true)}>
                {t("forgotPassword")}
            </button>
        );
    }

    const submit = async (event: FormEvent) => {
        event.preventDefault();
        setBusy(true);
        setNotice(null);
        const result = await billing.requestPasswordReset(email.trim());
        setBusy(false);
        setNotice(
            result.ok
                ? { tone: "ok", text: t("resetSent") }
                : { tone: "bad", text: describeAccountError(t, result.code) },
        );
    };

    return (
        <form className="gm-inset space-y-3 p-4" onSubmit={submit} noValidate aria-labelledby={`${ids}-title`}>
            <p id={`${ids}-title`} className="text-gm-ink text-sm font-semibold">
                {t("resetTitle")}
            </p>
            <p className="text-gm-ink-dim text-xs leading-relaxed">{t("resetHint")}</p>
            <Label htmlFor={`${ids}-email`}>{t("resetEmailLabel")}</Label>
            <Input
                id={`${ids}-email`}
                type="email"
                autoComplete="email"
                value={email}
                onChange={event => setEmail(event.target.value)}
            />
            {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}
            <div className="flex flex-wrap gap-2">
                <Button type="submit" disabled={busy || email.trim().length === 0}>
                    {busy && <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />}
                    {t("resetSend")}
                </Button>
                <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                    {t("back")}
                </Button>
            </div>
        </form>
    );
}

/** Every part of the settings starts with the same line and the same space. */
const SECTION = "border-gm-line space-y-3 border-t pt-5";

/** Loads the account's profile (email, providers, password) for the signed-in view. */
export function useProfile(): { profile: AccountProfile | null; reload: () => Promise<void> } {
    const account = useOptionalAccountServices();
    const [profile, setProfile] = useState<AccountProfile | null>(null);
    const username = account?.enabled ? account.username : null;
    const authed = account?.authed;
    const billing = account?.billing;

    const reload = async () => {
        if (!authed || !billing) return;
        const result = await authed(token => billing.profile(token));
        if (result.ok) setProfile(result);
    };

    useEffect(() => {
        if (!username || !authed || !billing) return;
        let live = true;
        void authed(token => billing.profile(token)).then(result => {
            if (live && result.ok) setProfile(result);
        });
        return () => {
            live = false;
        };
    }, [username, authed, billing]);

    return { profile, reload };
}

/** Which providers sign this account in, and the way to add or remove one. */
function SignInProviders({
    profile,
    reload,
    onError,
}: {
    profile: AccountProfile;
    reload: () => Promise<void>;
    onError: (code: string) => void;
}) {
    const { t, billing, authed, signInWith, returnSignal } = useAccountServices();
    const available = useAuthProviders(billing);
    const [busy, setBusy] = useState(false);
    const linked: readonly OAuthProvider[] = profile.providers ?? (profile.google ? ["google"] : []);
    const shown = OAUTH_PROVIDERS.filter(id => available.includes(id) || linked.includes(id));
    // Without a password, the last provider is the only way in.
    const removable = profile.hasPassword || linked.length > 1;

    // A link that has just been finished is not in the profile read before it.
    const justLinked = returnSignal?.kind === "linked" ? returnSignal.provider : null;
    const reloadRef = useRef(reload);
    reloadRef.current = reload;
    useEffect(() => {
        if (justLinked) void reloadRef.current();
    }, [justLinked]);

    if (shown.length === 0) return null;

    const change = async (action: () => Promise<{ ok: true } | { ok: false; code: string }>) => {
        setBusy(true);
        const result = await action();
        setBusy(false);
        if (!result.ok) onError(result.code);
        return result.ok;
    };

    return (
        <div className={SECTION}>
            <p className="text-gm-ink text-sm font-semibold">{t("providersSection")}</p>
            <ul className="gm-inset divide-gm-line divide-y">
                {shown.map(provider => {
                    const on = linked.includes(provider) || justLinked === provider;
                    const name = OAUTH_PROVIDER_NAMES[provider];
                    return (
                        <li key={provider} className="flex min-h-15 items-center gap-3 px-3 py-2">
                            <ProviderMark provider={provider} className="text-gm-ink" />
                            <span className="min-w-0 flex-1">
                                <span className="text-gm-ink block text-sm font-semibold">{name}</span>
                                <span className={cn("block text-xs", on ? "text-gm-lime" : "text-gm-ink-dim")}>
                                    {t(on ? "providerLinked" : "providerNotLinked")}
                                </span>
                            </span>
                            {!on && (
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    className="min-w-28 shrink-0"
                                    disabled={busy}
                                    aria-label={t("providerLinkLabel", { provider: name })}
                                    onClick={() => void change(() => signInWith(provider, { link: true }))}>
                                    {t("providerLink")}
                                </Button>
                            )}
                            {on && removable && (
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="ghost"
                                    className="min-w-28 shrink-0"
                                    disabled={busy}
                                    aria-label={t("providerUnlinkLabel", { provider: name })}
                                    onClick={async () => {
                                        const done = await change(() =>
                                            authed(token => billing.unlinkProvider(token, provider)),
                                        );
                                        if (done) await reload();
                                    }}>
                                    {t("providerUnlink")}
                                </Button>
                            )}
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}

/** The signed-in view's email, sign-in providers and purchases sections. */
function AccountSecurityBody() {
    const { t, billing, authed } = useAccountServices();
    const { profile, reload } = useProfile();
    const { restore } = useEntitlements();
    const ids = useId();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [busy, setBusy] = useState(false);
    const [notice, setNotice] = useState<{ tone: "ok" | "bad"; text: string } | null>(null);

    useEffect(() => {
        if (profile) setEmail(profile.email ?? "");
    }, [profile]);

    if (!profile) return null;

    const labels = {
        show: t("showPassword"),
        hide: t("hidePassword"),
        copy: t("copyPassword"),
        copied: t("passwordCopied"),
    };
    const fail = (code: string) => setNotice({ tone: "bad", text: describeAccountError(t, code) });

    const saveEmail = async (event: FormEvent) => {
        event.preventDefault();
        setBusy(true);
        setNotice(null);
        const next = email.trim() === "" ? null : email.trim();
        const result = await authed(token => billing.setEmail(token, next, password));
        setBusy(false);
        if (!result.ok) return fail(result.code);
        setPassword("");
        if (result.sent && result.email) setNotice({ tone: "ok", text: t("emailSent", { email: result.email }) });
        await reload();
    };

    const emailChanged = (email.trim().toLowerCase() || null) !== profile.email;

    return (
        <div className="@container">
            <div aria-live="polite">
                {notice && (
                    <div className="pb-4">
                        <Notice tone={notice.tone}>{notice.text}</Notice>
                    </div>
                )}
            </div>

            {/* One column in a narrow dialog, two once it is wide: signing in on the left, Pro on the right. */}
            <div className="grid items-start gap-x-8 gap-y-5 @xl:grid-cols-2">
                <div className="min-w-0 space-y-5">
                    <form className={SECTION} noValidate onSubmit={saveEmail} aria-labelledby={`${ids}-email-title`}>
                        <p
                            id={`${ids}-email-title`}
                            className="text-gm-ink flex flex-wrap items-center gap-2 text-sm font-semibold">
                            <Mail className="h-4 w-4" aria-hidden="true" />
                            {t("emailSection")}
                            {profile.emailVerified && (
                                <span className="text-gm-lime inline-flex items-center gap-1 text-xs font-medium">
                                    <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
                                    {t("emailVerified")}
                                </span>
                            )}
                        </p>
                        <Label htmlFor={`${ids}-email`} className="sr-only">
                            {t("emailSection")}
                        </Label>
                        <Input
                            id={`${ids}-email`}
                            type="email"
                            autoComplete="email"
                            value={email}
                            onChange={event => setEmail(event.target.value)}
                        />
                        {emailChanged && profile.hasPassword && (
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
                        <p className="text-gm-ink-dim text-xs leading-relaxed">
                            {profile.email && !profile.emailVerified ? t("emailUnverified") : t("emailHint")}
                        </p>
                        <div className="flex flex-wrap gap-2">
                            {emailChanged && (
                                <Button type="submit" disabled={busy || (profile.hasPassword && password.length === 0)}>
                                    {email.trim() === "" ? t("emailRemove") : t("emailSave")}
                                </Button>
                            )}
                            {!emailChanged && profile.email && !profile.emailVerified && (
                                <Button
                                    type="button"
                                    variant="outline"
                                    disabled={busy}
                                    onClick={async () => {
                                        setBusy(true);
                                        const result = await authed(token => billing.resendVerification(token));
                                        setBusy(false);
                                        if (!result.ok) return fail(result.code);
                                        setNotice({ tone: "ok", text: t("emailSent", { email: profile.email ?? "" }) });
                                    }}>
                                    {t("emailResend")}
                                </Button>
                            )}
                        </div>
                    </form>

                    <SignInProviders profile={profile} reload={reload} onError={fail} />
                </div>

                <div className="min-w-0 space-y-5">
                    <div className="border-gm-line border-t pt-5 empty:hidden">
                        <ProSection />
                    </div>

                    <div className={SECTION}>
                        <p className="text-gm-ink text-sm font-semibold">{t("purchasesSection")}</p>
                        <div className="grid gap-3">
                            <Button
                                type="button"
                                variant="outline"
                                disabled={busy}
                                onClick={async () => {
                                    setBusy(true);
                                    const restored = await restore();
                                    setBusy(false);
                                    if (restored === null) return fail("network_error");
                                    setNotice({
                                        tone: "ok",
                                        text: restored > 0 ? t("restored", { count: restored }) : t("nothingToRestore"),
                                    });
                                }}>
                                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                                {t("restorePurchases")}
                            </Button>
                            <Button
                                type="button"
                                variant="outline"
                                disabled={busy}
                                onClick={async () => {
                                    const result = await authed(token => billing.portal(token, currentReturnTo()));
                                    if (!result.ok) return fail(result.code);
                                    window.location.assign(result.url);
                                }}>
                                <Receipt className="h-4 w-4" aria-hidden="true" />
                                {t("manageBilling")}
                            </Button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

/** {@link ReturnNoticeBody}, or nothing outside an account provider (or in a build without accounts). */
export function ReturnNotice() {
    const services = useOptionalAccountServices();
    return services?.enabled ? <ReturnNoticeBody /> : null;
}

/** {@link ForgotPasswordBody}, or nothing outside an account provider (or in a build without accounts). */
export function ForgotPassword() {
    const services = useOptionalAccountServices();
    return services?.enabled ? <ForgotPasswordBody /> : null;
}

/** {@link AccountSecurityBody}, or nothing outside an account provider (or in a build without accounts). */
export function AccountSecurity() {
    const services = useOptionalAccountServices();
    return services?.enabled ? <AccountSecurityBody /> : null;
}
