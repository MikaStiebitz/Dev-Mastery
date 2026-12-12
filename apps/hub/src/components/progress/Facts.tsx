"use client";

import { Award, Cloud, Flame, HardDrive, History } from "lucide-react";
import type { ReactNode } from "react";

import { useI18n } from "~/contexts/LanguageContext";
import { formatAgo } from "~/lib/format";
import { GAMES } from "~/lib/games";
import type { AppOverview, Overview } from "~/lib/overview";

/** A short fact with an icon in front: the streak, the certificates, the last session. */
export function Fact({ icon, children }: { icon: ReactNode; children: ReactNode }) {
    return (
        <span className="text-gm-ink-soft inline-flex items-center gap-2 text-sm font-semibold">
            <span className="text-gm-lime shrink-0" aria-hidden="true">
                {icon}
            </span>
            <span>{children}</span>
        </span>
    );
}

/** The streak, the certificates and the last game, as plain sentences. Shared by the board and the page. */
export function OverviewFacts({ overview }: { overview: Overview }) {
    const { t, language } = useI18n();
    const { streak } = overview;
    const lastGame = GAMES.find(game => game.id === overview.lastApp);

    return (
        <div className="flex flex-wrap gap-x-6 gap-y-2">
            <Fact icon={<Flame className="h-4 w-4" />}>
                {streak.current === 0
                    ? t("progress.streak.none")
                    : t(streak.current === 1 ? "progress.streak.one" : "progress.streak.other", {
                          count: streak.current,
                      })}
            </Fact>
            <Fact icon={<Award className="h-4 w-4" />}>
                {t("progress.certs", { count: overview.certificates, total: overview.certificatesTotal })}
            </Fact>
            {lastGame && overview.lastAt > 0 ? (
                <Fact icon={<History className="h-4 w-4" />}>
                    {t("progress.last", {
                        when: t("progress.lastIn", {
                            game: lastGame.name,
                            when: formatAgo(overview.lastAt, overview.now, language),
                        }),
                    })}
                </Fact>
            ) : null}
        </div>
    );
}

/** Beginner, advanced and pro side by side: levels done of total, and a mark for an earned certificate. */
export function TierFacts({ app }: { app: AppOverview }) {
    const { t } = useI18n();
    return (
        <dl className="grid grid-cols-3 gap-2">
            {app.tiers.map(tier => (
                <div key={tier.tier} className="min-w-0">
                    <dt className="text-gm-ink-dim truncate text-xs font-semibold">
                        {t(`progress.tier.${tier.tier}`)}
                    </dt>
                    <dd className="text-gm-ink flex items-center gap-1.5 text-sm font-bold tabular-nums">
                        {tier.done}
                        <span className="text-gm-ink-dim font-semibold">/ {tier.total}</span>
                        {tier.certificatesTotal > 0 && tier.certificates === tier.certificatesTotal ? (
                            <span title={t("progress.certificate")} className="text-gm-gold inline-flex">
                                <Award className="h-3.5 w-3.5" aria-hidden="true" />
                                <span className="sr-only">{t("progress.certificate")}</span>
                            </span>
                        ) : null}
                    </dd>
                </div>
            ))}
        </dl>
    );
}

/** Where an app's numbers came from. */
export function SourceNote({ source }: { source: AppOverview["source"] }) {
    const { t } = useI18n();
    if (!source) return null;
    const Icon = source === "device" ? HardDrive : Cloud;
    return (
        <span className="text-gm-ink-dim inline-flex items-center gap-1.5 text-xs">
            <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {t(
                source === "device"
                    ? "progress.sync.device"
                    : source === "account"
                      ? "progress.sync.account"
                      : "progress.sync.both",
            )}
        </span>
    );
}
