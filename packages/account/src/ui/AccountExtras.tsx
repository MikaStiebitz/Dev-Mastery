"use client";

import { useEffect, useId, useState, type FormEvent } from "react";
import { BadgeCheck, Loader2, Mail, Receipt, RotateCcw } from "lucide-react";

import { Button } from "@mastery/ui/button";
import { cn } from "@mastery/ui/cn";
import { Input } from "@mastery/ui/input";
import { Label } from "@mastery/ui/label";

import { useAccountServices, useOptionalAccountServices } from "../services";
import { currentReturnTo, type AccountProfile } from "../billing";
import { describeAccountError } from "../strings";
import { useEntitlements } from "../useEntitlements";
import { PasswordInput } from "./PasswordInput";
import { ProSection } from "./Pro";

/**
 * The newer parts of the account dialog: Google sign-in, "forgot password", and in the signed-in
 * view the email, Google, Pro and purchases sections. Kept apart from AccountDialog.tsx so that file
 * stays about the username-and-password account it was built around, and written against the
 * account services only, so Git Mastery and the hub show the very same sections in their dialogs.
 */

function GoogleMark() {
    return (
        <svg viewBox="0 0 18 18" className="h-4 w-4" aria-hidden="true">
            <path
                fill="#4285F4"
                d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62z"
            />
            <path
                fill="#34A853"
                d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.8.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.03-3.7H.96v2.33A9 9 0 0 0 9 18z"
            />
            <path fill="#FBBC05" d="M3.97 10.72a5.4 5.4 0 0 1 0-3.44V4.95H.96a9 9 0 0 0 0 8.1l3.01-2.33z" />
            <path
                fill="#EA4335"
                d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.58A9 9 0 0 0 .96 4.95l3.01 2.33C4.68 5.16 6.66 3.58 9 3.58z"
            />
        </svg>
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

/** What came back from Google, said once in the dialog: an error, or that linking worked. */
function ReturnNoticeBody() {
    const { returnSignal, t } = useAccountServices();
    if (returnSignal?.kind === "auth-error")
        return <Notice tone="bad">{describeAccountError(t, returnSignal.code)}</Notice>;
    if (returnSignal?.kind === "linked") return <Notice tone="ok">{t("googleLinkedNotice")}</Notice>;
    return null;
}

/** "Continue with Google", and an "or" under it. */
function GoogleSignInBody() {
    const { signInWithGoogle, t } = useAccountServices();
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);

    return (
        <div className="mt-4 space-y-3">
            <Button
                type="button"
                variant="outline"
                className="w-full"
                disabled={busy}
                onClick={async () => {
                    setBusy(true);
                    setError(null);
                    const result = await signInWithGoogle();
                    // On success the browser is already leaving for Google.
                    if (!result.ok) {
                        setBusy(false);
                        setError(describeAccountError(t, result.code));
                    }
                }}>
                {busy ? (
                    <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
                ) : (
                    <GoogleMark />
                )}
                {t("googleSignIn")}
            </Button>
            {error && <Notice tone="bad">{error}</Notice>}
            <p className="text-gm-ink-dim flex items-center gap-3 text-xs uppercase" aria-hidden="true">
                <span className="bg-gm-line h-px flex-1" />
                {t("orDivider")}
                <span className="bg-gm-line h-px flex-1" />
            </p>
        </div>
    );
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

/** Loads the account's profile (email, Google, password) for the signed-in view. */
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

/** The signed-in view's email, Google and purchases sections. */
function AccountSecurityBody() {
    const account = useAccountServices();
    const { t, billing, authed } = account;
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
        <div className="space-y-6">
            <div aria-live="polite">{notice && <Notice tone={notice.tone}>{notice.text}</Notice>}</div>

            <form className="space-y-2" noValidate onSubmit={saveEmail} aria-labelledby={`${ids}-email-title`}>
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

            <div className="space-y-2">
                <p className="text-gm-ink text-sm font-semibold">{t("googleSection")}</p>
                {profile.google ? (
                    <div className="flex flex-wrap items-center gap-2">
                        <p className="text-gm-ink-dim text-xs leading-relaxed">{t("googleLinked")}</p>
                        {profile.hasPassword && (
                            <Button
                                type="button"
                                variant="ghost"
                                disabled={busy}
                                onClick={async () => {
                                    const result = await authed(token => billing.unlinkGoogle(token));
                                    if (!result.ok) return fail(result.code);
                                    await reload();
                                }}>
                                {t("googleUnlink")}
                            </Button>
                        )}
                    </div>
                ) : (
                    <Button
                        type="button"
                        variant="outline"
                        disabled={busy}
                        onClick={async () => {
                            const result = await account.signInWithGoogle({ link: true });
                            if (!result.ok) fail(result.code);
                        }}>
                        <GoogleMark />
                        {t("googleLink")}
                    </Button>
                )}
            </div>

            <ProSection />

            <div className="space-y-2">
                <p className="text-gm-ink text-sm font-semibold">{t("purchasesSection")}</p>
                <div className="flex flex-wrap gap-2">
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
                        variant="ghost"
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
    );
}

/** {@link ReturnNoticeBody}, or nothing outside an account provider (or in a build without accounts). */
export function ReturnNotice() {
    const services = useOptionalAccountServices();
    return services?.enabled ? <ReturnNoticeBody /> : null;
}

/** {@link GoogleSignInBody}, or nothing outside an account provider (or in a build without accounts). */
export function GoogleSignIn() {
    const services = useOptionalAccountServices();
    return services?.enabled ? <GoogleSignInBody /> : null;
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
