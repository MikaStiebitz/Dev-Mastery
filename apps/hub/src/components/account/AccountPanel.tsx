"use client";

import { createAccountTranslator, describeAccountError, type ApiResult } from "@mastery/account";
import { AccountSecurity, ForgotPassword, ReturnNotice, useProfile } from "@mastery/account/AccountExtras";
import { ProviderSignIn } from "@mastery/account/ProviderSignIn";
import { PasswordInput } from "@mastery/account/PasswordInput";
import { IdCard, LoaderCircle, LogOut, RefreshCw, UserRound } from "lucide-react";
import { useId, useState, type FormEvent } from "react";

import { useI18n } from "~/contexts/LanguageContext";

import { useAccount } from "./HubAccountProvider";

type Mode = "signIn" | "register";

/**
 * The account on the hub: sign in or create one, then manage it. The wording of every field and
 * every error comes from `@mastery/account`, so the hub says exactly what the apps' dialogs say.
 *
 * `embedded` is for the account dialog, which supplies the frame and the title itself.
 */
export function AccountPanel({ embedded = false }: { embedded?: boolean }) {
    const { t, language } = useI18n();
    const account = useAccount();
    const ta = createAccountTranslator(language);
    const passwordLabels = {
        show: ta("showPassword"),
        hide: ta("hidePassword"),
        copy: ta("copyPassword"),
        copied: ta("passwordCopied"),
    };

    const [mode, setMode] = useState<Mode>("signIn");
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [notice, setNotice] = useState<string | null>(null);
    const [newPassword, setNewPassword] = useState("");
    const [deletePassword, setDeletePassword] = useState("");
    const ids = useId();
    // A Google-only account has no password to type: deleting it needs a fresh sign-in instead.
    const { profile } = useProfile();
    const needsPassword = profile?.hasPassword !== false;

    if (!account.enabled) {
        return (
            <div className="gm-panel p-5">
                <h3 className="font-display text-gm-ink text-xl">{t("account.title")}</h3>
                <p className="text-gm-ink-soft mt-2 text-sm leading-relaxed">{t("account.disabled")}</p>
            </div>
        );
    }

    async function run(action: () => Promise<ApiResult<unknown>>, success?: string) {
        setBusy(true);
        setError(null);
        setNotice(null);
        const result = await action();
        setBusy(false);
        if (result.ok) {
            setPassword("");
            setNewPassword("");
            setDeletePassword("");
            if (success) setNotice(success);
        } else {
            setError(describeAccountError(ta, result.code, result.reason));
        }
    }

    const submit = (event: FormEvent) => {
        event.preventDefault();
        void run(() => (mode === "signIn" ? account.signIn : account.register)(username, password));
    };

    const frame = embedded ? "" : "gm-panel p-5";
    const heading = embedded ? null : <h3 className="font-display text-gm-ink text-xl">{t("account.title")}</h3>;
    const field = "gm-field";
    const label = "text-gm-ink-soft text-sm font-semibold";

    if (!account.session) {
        return (
            <div className={`@container ${frame}`} id={embedded ? undefined : "account"}>
                {heading}
                <p className={`text-gm-ink-soft text-sm leading-relaxed ${embedded ? "" : "mt-2"}`}>
                    {t("account.intro")}
                </p>
                <div className="mt-3">
                    <ReturnNotice />
                </div>
                <div className="mt-4 grid items-start gap-x-8 @xl:auto-cols-fr @xl:grid-flow-col">
                    <ProviderSignIn />
                    <div className="min-w-0">
                        <div role="group" aria-label={ta("tabsLabel")} className="gm-inset grid grid-cols-2 gap-1 p-1">
                            {(["signIn", "register"] as const).map(option => (
                                <button
                                    key={option}
                                    type="button"
                                    aria-pressed={mode === option}
                                    onClick={() => {
                                        setMode(option);
                                        setError(null);
                                        setNotice(null);
                                    }}
                                    className={`focus-visible:outline-gm-cyan min-h-10 cursor-pointer rounded-[0.7rem] text-sm font-semibold transition-colors duration-150 focus-visible:outline-2 ${
                                        mode === option
                                            ? "bg-gm-grape text-gm-ink"
                                            : "text-gm-ink-dim hover:text-gm-ink"
                                    }`}>
                                    {ta(option === "signIn" ? "tabSignIn" : "tabRegister")}
                                </button>
                            ))}
                        </div>

                        <form className="mt-4 flex flex-col gap-3" onSubmit={submit}>
                            <label className="flex flex-col gap-1.5" htmlFor={`${ids}-user`}>
                                <span className={label}>{ta("username")}</span>
                                <input
                                    id={`${ids}-user`}
                                    className={field}
                                    autoComplete="username"
                                    value={username}
                                    onChange={event => setUsername(event.target.value)}
                                    required
                                />
                                {mode === "register" ? (
                                    <span className="text-gm-ink-dim text-xs">{ta("usernameHint")}</span>
                                ) : null}
                            </label>
                            <label className="flex flex-col gap-1.5" htmlFor={`${ids}-password`}>
                                <span className={label}>{ta("password")}</span>
                                <PasswordInput
                                    id={`${ids}-password`}
                                    autoComplete={mode === "signIn" ? "current-password" : "new-password"}
                                    value={password}
                                    onChange={event => setPassword(event.target.value)}
                                    labels={passwordLabels}
                                    required
                                />
                                {mode === "register" ? (
                                    <span className="text-gm-ink-dim text-xs">{ta("passwordHint")}</span>
                                ) : null}
                            </label>
                            {mode === "register" ? (
                                <p className="text-gm-gold text-xs leading-relaxed">{ta("noRecoveryWarning")}</p>
                            ) : (
                                <p className="text-gm-ink-dim text-xs leading-relaxed">{t("account.sharedNote")}</p>
                            )}
                            {/* What just happened to the account that was signed in here: "Account deleted." */}
                            {notice ? (
                                <p role="status" className="text-gm-lime text-sm">
                                    {notice}
                                </p>
                            ) : null}
                            {error ? (
                                <p role="alert" className="text-gm-coral text-sm">
                                    {error}
                                </p>
                            ) : null}
                            <button
                                type="submit"
                                disabled={busy}
                                aria-busy={busy}
                                className="btn-arcade btn-arcade-sm btn-arcade-lime self-start">
                                {busy ? (
                                    <LoaderCircle className="h-4 w-4 motion-safe:animate-spin" aria-hidden="true" />
                                ) : (
                                    <UserRound className="h-4 w-4" aria-hidden="true" />
                                )}
                                {ta(mode === "signIn" ? "signInAction" : "registerAction")}
                            </button>
                        </form>
                        {mode === "signIn" ? (
                            <div className="mt-3">
                                <ForgotPassword />
                            </div>
                        ) : null}
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className={`@container ${frame}`} id={embedded ? undefined : "account"}>
            {heading}
            <p className={`text-gm-ink flex items-center gap-2 text-sm font-semibold ${embedded ? "" : "mt-2"}`}>
                <UserRound className="text-gm-lime h-4 w-4" aria-hidden="true" />
                {t("account.signedInAs", { name: account.session.username })}
            </p>
            <p className="text-gm-ink-soft mt-2 text-sm leading-relaxed">{t("account.adoptNote")}</p>
            <p className="text-gm-ink-dim mt-2 text-xs leading-relaxed">{t("account.gitNote")}</p>

            <div className="mt-4 grid grid-cols-2 gap-3 @xl:flex @xl:flex-wrap">
                {/* A plain link: the dialog closes with the page it leaves. */}
                <a
                    href="/profile/"
                    className="btn-arcade btn-arcade-sm btn-arcade-lime col-span-2"
                    title={t("profile.nav.help")}>
                    <IdCard className="h-4 w-4" aria-hidden="true" />
                    {t("profile.nav")}
                </a>
                <button
                    type="button"
                    onClick={() => void account.refresh()}
                    disabled={account.status === "loading"}
                    className="btn-arcade btn-arcade-sm btn-arcade-night">
                    <RefreshCw className="text-gm-cyan h-4 w-4" aria-hidden="true" />
                    {t("account.refresh")}
                </button>
                <button
                    type="button"
                    onClick={() => void account.signOut()}
                    title={t("account.signOutHint")}
                    className="btn-arcade btn-arcade-sm btn-arcade-night">
                    <LogOut className="text-gm-coral h-4 w-4" aria-hidden="true" />
                    {ta("signOut")}
                </button>
            </div>
            <p className="text-gm-ink-dim mt-2 text-xs">{t("account.signOutHint")}</p>

            {notice ? (
                <p role="status" className="text-gm-lime mt-3 text-sm">
                    {notice}
                </p>
            ) : null}
            {error ? (
                <p role="alert" className="text-gm-coral mt-3 text-sm">
                    {error}
                </p>
            ) : null}

            <div className="mt-5 space-y-3">
                <ReturnNotice />
                <AccountSecurity />
            </div>

            <div className="border-gm-line mt-5 grid items-start gap-3 border-t pt-5 @xl:grid-cols-2 @xl:gap-x-8">
                <details className="gm-inset p-3">
                    <summary className="text-gm-ink-soft cursor-pointer text-sm leading-9 font-semibold">
                        {ta("changePassword")}
                    </summary>
                    <form
                        className="mt-3 flex flex-col gap-2"
                        onSubmit={event => {
                            event.preventDefault();
                            void run(() => account.changePassword(newPassword), ta("passwordChanged"));
                        }}>
                        <label className="flex flex-col gap-1.5" htmlFor={`${ids}-new`}>
                            <span className={label}>{ta("newPassword")}</span>
                            <PasswordInput
                                id={`${ids}-new`}
                                autoComplete="new-password"
                                value={newPassword}
                                onChange={event => setNewPassword(event.target.value)}
                                labels={passwordLabels}
                                required
                            />
                        </label>
                        <p className="text-gm-ink-dim text-xs">{ta("passwordChangeHint")}</p>
                        <button
                            type="submit"
                            disabled={busy}
                            className="btn-arcade btn-arcade-sm btn-arcade-night self-start">
                            {ta("save")}
                        </button>
                    </form>
                </details>

                <details className="gm-inset p-3">
                    <summary className="text-gm-coral cursor-pointer text-sm leading-9 font-semibold">
                        {ta("deleteAccount")}
                    </summary>
                    <form
                        className="mt-3 flex flex-col gap-2"
                        onSubmit={event => {
                            event.preventDefault();
                            void run(() => account.deleteAccount(deletePassword), ta("deleted"));
                        }}>
                        <p className="text-gm-ink text-sm font-semibold">{ta("deleteWarningTitle")}</p>
                        <p className="text-gm-ink-soft text-xs leading-relaxed">{ta("deleteWarningBody")}</p>
                        {needsPassword ? (
                            <label className="flex flex-col gap-1.5" htmlFor={`${ids}-delete`}>
                                <span className={label}>{ta("deletePasswordLabel")}</span>
                                <PasswordInput
                                    id={`${ids}-delete`}
                                    autoComplete="current-password"
                                    value={deletePassword}
                                    onChange={event => setDeletePassword(event.target.value)}
                                    labels={passwordLabels}
                                    required
                                />
                            </label>
                        ) : null}
                        <button
                            type="submit"
                            disabled={busy}
                            className="btn-arcade btn-arcade-sm btn-arcade-coral self-start">
                            {ta("deleteForever")}
                        </button>
                    </form>
                </details>
            </div>
        </div>
    );
}
