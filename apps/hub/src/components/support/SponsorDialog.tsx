"use client";

import { ProSupportOffer, useProSupport } from "@mastery/account/ProSupport";
import { BUY_ME_A_COFFEE_URL, GITHUB_SPONSORS_URL } from "@mastery/supporter/links";
import type { RedeemResult } from "@mastery/supporter/store";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@mastery/ui/dialog";
import { Coffee, Github, Heart, Server, Sparkles, Unlock } from "lucide-react";
import { useId, useState, type FormEvent } from "react";

import { useI18n } from "~/contexts/LanguageContext";
import { forgetSupporter, redeemSupporterCode, supporterCodesConfigured, useSupporter } from "~/lib/support";
import type { TranslationKey } from "~/translations/en";

/** Which sentence explains each way a redeem can fail; a mangled or forged code reads the same to the visitor. */
const FAILURE_KEYS = {
    "not-configured": "support.redeem.error.invalid",
    malformed: "support.redeem.error.invalid",
    invalid: "support.redeem.error.invalid",
    unsupported: "support.redeem.error.unsupported",
    storage: "support.redeem.error.storage",
} as const satisfies Record<Extract<RedeemResult, { ok: false }>["reason"], TranslationKey>;

/** "**Hosting:** domains …" with the part between the stars in bold. */
function Strong({ text }: { text: string }) {
    return (
        <>
            {text.split("**").map((part, index) =>
                index % 2 === 1 ? (
                    <strong key={index} className="text-gm-ink font-semibold">
                        {part}
                    </strong>
                ) : (
                    part
                ),
            )}
        </>
    );
}

/** What a sponsorship pays for: the same three lines in the dialog and in the ask. */
export function SupportReasons() {
    const { t } = useI18n();
    const items = [
        { icon: Server, label: t("support.hosting") },
        { icon: Sparkles, label: t("support.development") },
        { icon: Unlock, label: t("support.openSource") },
    ];
    return (
        <ul className="flex flex-col gap-2">
            {items.map(({ icon: Icon, label }) => (
                <li key={label} className="text-gm-ink-soft flex items-start gap-3 text-sm leading-snug">
                    <Icon className="text-gm-gold mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>
                        <Strong text={label} />
                    </span>
                </li>
            ))}
        </ul>
    );
}

/** The two places to sponsor, as the arcade buttons every Mastery app uses. */
export function SupportLinks({
    onFollow,
    className = "",
    quiet = false,
}: {
    onFollow?: () => void;
    className?: string;
    /** Below the Pro offer: donating is the second choice, so neither button is the gold one. */
    quiet?: boolean;
}) {
    const { t } = useI18n();
    return (
        <div className={`flex flex-col gap-3 sm:flex-row ${className}`}>
            <a
                href={GITHUB_SPONSORS_URL}
                target="_blank"
                rel="noopener noreferrer"
                onClick={onFollow}
                className={`btn-arcade btn-arcade-sm flex-1 ${quiet ? "btn-arcade-night" : "btn-arcade-gold"}`}>
                <Github className="h-4 w-4" aria-hidden="true" />
                {t("support.github")}
            </a>
            <a
                href={BUY_ME_A_COFFEE_URL}
                target="_blank"
                rel="noopener noreferrer"
                onClick={onFollow}
                className="btn-arcade btn-arcade-night btn-arcade-sm flex-1">
                <Coffee className="text-gm-gold h-4 w-4" aria-hidden="true" />
                {t("support.coffee")}
            </a>
        </div>
    );
}

export function HeartBadge() {
    return (
        <span
            className="border-gm-gold-edge bg-gm-gold text-gm-void mb-1 flex h-14 w-14 items-center justify-center rounded-[1rem] border-2"
            aria-hidden="true">
            <Heart className="h-7 w-7 fill-current" />
        </span>
    );
}

/** Where a supporter's code is pasted. Collapsed by default: most visitors are here to learn, not to redeem. */
function RedeemForm() {
    const { t } = useI18n();
    const [open, setOpen] = useState(false);
    const [code, setCode] = useState("");
    const [busy, setBusy] = useState(false);
    const [failure, setFailure] = useState<Extract<RedeemResult, { ok: false }>["reason"] | null>(null);
    const inputId = useId();
    const errorId = useId();

    const submit = async (event: FormEvent) => {
        event.preventDefault();
        if (busy || code.trim() === "") return;
        setBusy(true);
        setFailure(null);
        const result = await redeemSupporterCode(code);
        setBusy(false);
        // A success needs no message here: the dialog re-renders as the thank-you.
        if (!result.ok) setFailure(result.reason);
    };

    if (!open) {
        return (
            <button
                type="button"
                onClick={() => setOpen(true)}
                className="text-gm-gold hover:text-gm-ink focus-visible:outline-gm-cyan mt-4 cursor-pointer self-start rounded text-sm font-semibold underline underline-offset-4 focus-visible:outline-3 focus-visible:outline-offset-2">
                {t("support.redeem.toggle")}
            </button>
        );
    }

    return (
        <form onSubmit={submit} className="mt-4 flex flex-col gap-2">
            <label htmlFor={inputId} className="text-gm-ink text-sm font-semibold">
                {t("support.redeem.label")}
            </label>
            <div className="flex gap-2">
                <input
                    id={inputId}
                    // The form replaces the button that opened it: the focus follows into the field.
                    autoFocus
                    value={code}
                    onChange={event => setCode(event.target.value)}
                    autoComplete="off"
                    autoCapitalize="off"
                    autoCorrect="off"
                    spellCheck={false}
                    placeholder="GM1.…"
                    aria-invalid={failure !== null}
                    aria-describedby={failure ? errorId : undefined}
                    className="gm-field font-code h-11 min-w-0 flex-1 text-sm"
                />
                <button
                    type="submit"
                    disabled={busy || code.trim() === ""}
                    className="btn-arcade btn-arcade-gold btn-arcade-sm disabled:cursor-not-allowed disabled:opacity-50">
                    {busy ? t("support.redeem.checking") : t("support.redeem.submit")}
                </button>
            </div>
            {failure ? (
                <p id={errorId} role="alert" className="text-gm-coral text-sm">
                    {t(FAILURE_KEYS[failure])}
                </p>
            ) : (
                <p className="text-gm-ink-dim text-xs">{t("support.redeem.hint")}</p>
            )}
        </form>
    );
}

function SponsorContent() {
    const { t } = useI18n();
    const supporter = useSupporter();
    const proOffer = useProSupport();

    if (supporter) {
        return (
            <>
                <DialogHeader>
                    <HeartBadge />
                    <DialogTitle>
                        {supporter.name
                            ? t("support.thanks.title.named", { name: supporter.name })
                            : t("support.thanks.title")}
                    </DialogTitle>
                    <DialogDescription className="text-base">{t("support.thanks.lead")}</DialogDescription>
                </DialogHeader>
                <p className="text-gm-ink mt-6 mb-2 text-sm font-semibold">{t("support.thanks.more")}</p>
                <SupportLinks />
                {!supporter.pro && (
                    <button
                        type="button"
                        onClick={forgetSupporter}
                        className="text-gm-ink-dim hover:text-gm-ink focus-visible:outline-gm-cyan mt-4 cursor-pointer self-start rounded text-xs underline underline-offset-4 focus-visible:outline-3 focus-visible:outline-offset-2">
                        {t("support.thanks.forget")}
                    </button>
                )}
            </>
        );
    }

    return (
        <>
            <DialogHeader>
                <HeartBadge />
                <DialogTitle>{t("support.title")}</DialogTitle>
                <DialogDescription className="text-base">{proOffer?.costs ?? t("support.lead")}</DialogDescription>
            </DialogHeader>
            {proOffer ? (
                <ProSupportOffer className="mt-5" />
            ) : (
                <div className="mt-5">
                    <SupportReasons />
                </div>
            )}
            <SupportLinks className={proOffer ? "mt-3" : "mt-6"} quiet={proOffer !== null} />
            {supporterCodesConfigured() && <RedeemForm />}
            <p className="text-gm-ink-dim mt-4 flex items-center justify-center gap-2 text-center text-xs">
                <Coffee className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {t("support.note")}
            </p>
        </>
    );
}

/** The sponsor dialog: the ask for everyone, the thank-you for a supporter. */
export function SponsorDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
    const { t } = useI18n();
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent
                className="flex max-w-md flex-col"
                closeLabel={t("support.dialog.close")}
                onOpenAutoFocus={event => {
                    // Radix skips links when it picks the first control, which landed on "I already
                    // support" at the bottom. Start on the first way to give instead (GitHub Sponsors).
                    const first = (event.currentTarget as HTMLElement | null)?.querySelector<HTMLElement>("a[href]");
                    if (!first) return;
                    event.preventDefault();
                    first.focus();
                }}>
                <SponsorContent />
            </DialogContent>
        </Dialog>
    );
}
