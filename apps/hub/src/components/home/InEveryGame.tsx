"use client";

import { Award, Check, Github, Laptop, Smartphone, TrainFront, UserRound, WifiOff } from "lucide-react";
import type { ReactNode } from "react";

import { useAccountDialog } from "~/components/account/AccountDialog";
import { useAccount } from "~/components/account/HubAccountProvider";
import { useI18n } from "~/contexts/LanguageContext";
import { REPOSITORY_URL } from "~/lib/site";
import type { TranslationKey } from "~/translations/en";

function Cell({
    title,
    body,
    className = "",
    picture,
    children,
}: {
    title: TranslationKey;
    body: TranslationKey;
    className?: string;
    picture: ReactNode;
    children?: ReactNode;
}) {
    const { t } = useI18n();
    return (
        <li className={`bento ${className}`}>
            <div aria-hidden="true" className="bento-picture">
                {picture}
            </div>
            <div className="bento-text">
                <h3 className="text-gm-ink text-lg leading-tight font-bold text-balance">{t(title)}</h3>
                <p className="text-gm-ink-soft mt-1.5 text-[0.95rem] leading-relaxed text-pretty">{t(body)}</p>
                {children}
            </div>
        </li>
    );
}

/** The ladder of difficulties, and a marker that finds its step. */
function PlacementPicture() {
    const { t } = useI18n();
    return (
        <div className="flex w-full items-end gap-2">
            {(["beginner", "advanced", "pro"] as const).map((tier, index) => (
                <div key={tier} className="relative min-w-0 flex-1">
                    {index === 1 ? (
                        <span className="placement-marker">
                            <UserRound className="h-4 w-4" strokeWidth={3} />
                        </span>
                    ) : null}
                    <div className={`placement-step placement-step-${index}`} />
                    <p className="text-gm-ink-soft -mx-3 mt-2 text-center text-xs font-semibold whitespace-nowrap">
                        {t(`progress.tier.${tier}`)}
                    </p>
                </div>
            ))}
        </div>
    );
}

function CertificatePicture() {
    return (
        <div dir="ltr" className="certificate">
            <span className="bg-gm-void/70 h-2.5 w-3/5 rounded-full" />
            <span className="bg-gm-void/25 mt-3 h-1.5 w-4/5 rounded-full" />
            <span className="bg-gm-void/25 mt-1.5 h-1.5 w-2/3 rounded-full" />
            <span className="mt-auto flex w-full items-end justify-between">
                <svg viewBox="0 0 90 26" className="h-6 w-20">
                    <path
                        d="M3 18 C 12 2, 18 2, 16 16 S 26 24, 32 10 S 42 6, 44 16 S 58 22, 62 12 S 74 8, 87 14"
                        pathLength={1}
                        fill="none"
                        strokeWidth="2.6"
                        strokeLinecap="round"
                        className="signature stroke-gm-grape-edge"
                    />
                </svg>
                <span className="seal">
                    <Award className="h-7 w-7" strokeWidth={2.4} />
                </span>
            </span>
        </div>
    );
}

function AccountPicture() {
    return (
        <div dir="ltr" className="text-gm-ink flex items-center gap-3 max-sm:flex-col max-sm:gap-4">
            <Laptop className="h-16 w-16 max-sm:h-12 max-sm:w-12" strokeWidth={1.3} />
            <span className="sync-line">
                {[0, 1, 2].map(index => (
                    <span key={index} style={{ animationDelay: `${index * 0.5}s` }} />
                ))}
            </span>
            <Smartphone className="h-12 w-12 max-sm:h-9 max-sm:w-9" strokeWidth={1.5} />
        </div>
    );
}

function OfflinePicture() {
    return (
        <div dir="ltr" className="train">
            <WifiOff className="text-gm-coral absolute end-3 top-0 h-6 w-6" strokeWidth={2.4} />
            <TrainFront className="train-front text-gm-ink h-14 w-14" strokeWidth={1.5} />
            <span className="train-track" />
        </div>
    );
}

/** What every game has in common, shown rather than listed. Compact: one look on a laptop. */
export function InEveryGame() {
    const { t } = useI18n();
    const account = useAccount();
    const dialog = useAccountDialog();

    return (
        <section aria-labelledby="inside-title" className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:py-16">
            <h2
                id="inside-title"
                className="font-display text-gm-ink text-[clamp(1.4rem,5vw,2.1rem)] leading-tight text-balance">
                {t("inside.title")}
            </h2>
            <ul className="mt-6 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-[1.05fr_1fr_1fr]">
                <Cell
                    title="inside.exam.title"
                    body="inside.exam.body"
                    className="bento-tall lg:row-span-2"
                    picture={<CertificatePicture />}
                />
                <Cell
                    title="inside.placement.title"
                    body="inside.placement.body"
                    className="bento-wide lg:col-span-2"
                    picture={<PlacementPicture />}
                />
                <Cell
                    title="inside.account.title"
                    body="inside.account.body"
                    className="bento-row"
                    picture={<AccountPicture />}>
                    {account.session ? (
                        <p className="text-gm-lime mt-3 flex items-center gap-1.5 text-sm font-semibold">
                            <Check className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
                            {t("account.signedInAs", { name: account.session.username })}
                        </p>
                    ) : account.enabled && dialog ? (
                        <button
                            type="button"
                            onClick={dialog.openAccount}
                            className="btn-arcade btn-arcade-sm btn-arcade-grape mt-4 self-start">
                            <UserRound className="h-4 w-4" aria-hidden="true" />
                            {t("nav.signIn")}
                        </button>
                    ) : null}
                </Cell>
                <Cell
                    title="inside.offline.title"
                    body="inside.offline.body"
                    className="bento-row"
                    picture={<OfflinePicture />}
                />
            </ul>
            <p className="text-gm-ink-soft mt-5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                {t("inside.source")}
                <a
                    href={REPOSITORY_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-gm-ink inline-flex items-center gap-1.5 font-semibold underline underline-offset-4">
                    <Github className="h-4 w-4" aria-hidden="true" />
                    {t("inside.source.link")}
                </a>
            </p>
        </section>
    );
}
