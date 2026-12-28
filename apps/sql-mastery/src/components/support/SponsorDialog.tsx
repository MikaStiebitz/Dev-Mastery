"use client";

import { ProSupportOffer, useProSupport } from "@mastery/account/ProSupport";
import type { RedeemResult } from "@mastery/supporter/store";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@mastery/ui/dialog";
import { Coffee, Heart, Palette, Server, Sparkles, Terminal, Unlock } from "lucide-react";
import { useId, useState, type FormEvent } from "react";

import { RichText } from "~/components/RichText";
import { useI18n } from "~/contexts/LanguageContext";
import { forgetSupporter, redeemSupporterCode, supporterCodesConfigured, useSupporter } from "~/lib/support/store";

import { SupportLinks } from "./SupportLinks";

/** Which sentence explains each way a redeem can fail; a mangled or forged code reads the same to the learner. */
const FAILURE_KEYS = {
    "not-configured": "support.redeem.error.invalid",
    malformed: "support.redeem.error.invalid",
    invalid: "support.redeem.error.invalid",
    unsupported: "support.redeem.error.unsupported",
    storage: "support.redeem.error.storage",
} as const;

function Reasons({ items, compact = false }: { items: { icon: typeof Heart; label: string }[]; compact?: boolean }) {
    return (
        <ul className="flex flex-col gap-2">
            {items.map(({ icon: Icon, label }) => (
                <li
                    key={label}
                    className={`text-gm-ink-soft flex items-start gap-3 text-sm leading-snug ${
                        compact ? "" : "gm-inset px-3.5 py-3"
                    }`}>
                    <Icon className="text-gm-gold mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>
                        <RichText text={label} />
                    </span>
                </li>
            ))}
        </ul>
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
                className="text-gm-gold hover:text-gm-ink focus-visible:outline-gm-cyan mt-3 cursor-pointer rounded text-sm font-semibold underline underline-offset-4 focus-visible:outline-3 focus-visible:outline-offset-2">
                {t("support.redeem.toggle")}
            </button>
        );
    }

    return (
        <form onSubmit={submit} className="mt-3 flex flex-col gap-2">
            <label htmlFor={inputId} className="text-gm-ink text-sm font-semibold">
                {t("support.redeem.label")}
            </label>
            <div className="flex gap-2">
                <input
                    id={inputId}
                    value={code}
                    onChange={event => setCode(event.target.value)}
                    autoComplete="off"
                    autoCapitalize="off"
                    autoCorrect="off"
                    spellCheck={false}
                    placeholder="GM1.…"
                    aria-invalid={failure !== null}
                    aria-describedby={failure ? errorId : undefined}
                    className="gm-field h-11 min-w-0 flex-1 [font-family:var(--font-code)] text-sm"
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
                    <span
                        className="border-gm-gold-edge bg-gm-gold text-gm-void mb-1 flex h-14 w-14 items-center justify-center rounded-[1rem] border-2"
                        aria-hidden="true">
                        <Heart className="h-7 w-7 fill-current" />
                    </span>
                    <DialogTitle>
                        {supporter.name
                            ? t("support.thanks.title.named", { name: supporter.name })
                            : t("support.thanks.title")}
                    </DialogTitle>
                    <DialogDescription className="text-base">{t("support.thanks.lead")}</DialogDescription>
                </DialogHeader>
                <div className="mt-5">
                    <Reasons
                        items={[
                            { icon: Palette, label: t("support.perk.theme") },
                            { icon: Terminal, label: t("support.perk.command") },
                            { icon: Heart, label: t("support.perk.badge") },
                        ]}
                    />
                    <p className="text-gm-ink-dim mt-3 text-xs">{t("support.perks.note")}</p>
                </div>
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
                <span
                    className="border-gm-gold-edge bg-gm-gold text-gm-void mb-1 flex h-14 w-14 items-center justify-center rounded-[1rem] border-2"
                    aria-hidden="true">
                    <Heart className="h-7 w-7 fill-current" />
                </span>
                <DialogTitle>{t("support.title")}</DialogTitle>
                <DialogDescription className="text-base">{proOffer?.costs ?? t("support.lead")}</DialogDescription>
            </DialogHeader>
            {proOffer ? (
                <ProSupportOffer className="mt-5" />
            ) : (
                <div className="mt-5">
                    <Reasons
                        compact
                        items={[
                            { icon: Server, label: t("support.hosting") },
                            { icon: Sparkles, label: t("support.development") },
                            { icon: Unlock, label: t("support.openSource") },
                        ]}
                    />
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

/** The sponsor dialog: the ask for everyone, the thank-you and the perks for a supporter. */
export function SponsorDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
    const { t } = useI18n();
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-md" closeLabel={t("support.dialog.close")}>
                <SponsorContent />
            </DialogContent>
        </Dialog>
    );
}
