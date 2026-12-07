"use client";

import { AppIcon } from "@mastery/app/AppIcon";
import { fuller, type ProgressSnapshot } from "@mastery/app/hubProgress";
import { ArrowRight, Cloud, HardDrive } from "lucide-react";

import { AccountPanel } from "~/components/account/AccountPanel";
import { useAccount } from "~/components/account/HubAccountProvider";
import { useI18n } from "~/contexts/LanguageContext";
import { GAMES } from "~/lib/games";
import type { SavedProgress } from "~/lib/progress";

/**
 * Every app's progress in one place, next to the account. Without an account it is what this browser
 * saved under the hub; signed in, the account's copy joins it and the fuller of the two is shown, with
 * a mark saying where it came from.
 */
export function ProgressBoard({ local }: { local: SavedProgress }) {
    const { t } = useI18n();
    const account = useAccount();

    const rows = GAMES.map(game => {
        const device = local[game.id] ?? null;
        const remote = account.progress?.[game.id] ?? null;
        const shown = fuller(device, remote);
        return { game, shown, fromAccount: shown !== null && shown === remote && shown !== device };
    });
    const played = rows.filter(row => row.shown);
    const totalLevels = played.reduce((sum, row) => sum + (row.shown?.levels ?? 0), 0);

    const describe = (snapshot: ProgressSnapshot) =>
        snapshot.levels === 1 && snapshot.points === 0
            ? t("games.progressOne")
            : t(snapshot.pointsKind === "coins" ? "games.progressGit" : "games.progressSql", {
                  count: snapshot.levels,
                  coins: snapshot.points,
                  stars: snapshot.points,
              });

    return (
        <section id="progress" aria-labelledby="progress-title" className="mx-auto max-w-6xl scroll-mt-20 px-4 pb-24 sm:px-6">
            <div className="grid gap-8 lg:grid-cols-[3fr_2fr] lg:items-start">
                <div>
                    <h2
                        id="progress-title"
                        className="font-display text-gm-ink text-[clamp(1.6rem,4vw,2.6rem)] leading-[1.05] text-balance max-sm:[overflow-wrap:anywhere]">
                        {t("progress.title")}
                    </h2>
                    <p className="text-gm-ink-soft mt-4 max-w-[36rem] leading-relaxed">{t("progress.intro")}</p>
                    <p className="text-gm-ink mt-5 text-sm font-semibold" aria-live="polite">
                        {played.length > 0
                            ? t("progress.total", { count: totalLevels, apps: played.length })
                            : t("progress.none")}
                    </p>

                    <ul className="mt-5 grid gap-3">
                        {rows.map(({ game, shown, fromAccount }) => (
                            <li key={game.id} className={`${game.palette} gm-panel flex flex-wrap items-center gap-4 p-4`}>
                                <span className="border-gm-grape-edge bg-gm-grape text-gm-ink flex h-11 w-11 shrink-0 items-center justify-center rounded-[0.8rem] border-2">
                                    <AppIcon name={game.icon} className="h-5 w-5" />
                                </span>
                                <span className="flex min-w-[9rem] flex-1 flex-col gap-1">
                                    <span className="font-display text-gm-ink text-lg leading-tight">{game.name}</span>
                                    {shown ? (
                                        <span className="text-gm-ink-soft flex flex-wrap items-center gap-x-2 text-sm">
                                            <span className="text-gm-ink font-semibold">{describe(shown)}</span>
                                            <span className="text-gm-ink-dim inline-flex items-center gap-1 text-xs">
                                                {fromAccount ? (
                                                    <Cloud className="h-3.5 w-3.5" aria-hidden="true" />
                                                ) : (
                                                    <HardDrive className="h-3.5 w-3.5" aria-hidden="true" />
                                                )}
                                                {t(fromAccount ? "progress.fromAccount" : "progress.fromDevice")}
                                            </span>
                                        </span>
                                    ) : (
                                        <span className="text-gm-ink-dim text-sm">{t("games.fresh")}</span>
                                    )}
                                </span>
                                <a href={game.path} className="btn-arcade btn-arcade-sm btn-arcade-night">
                                    {t(shown ? "games.continue" : "games.play", { game: game.name })}
                                    <ArrowRight className="text-gm-lime h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                                </a>
                            </li>
                        ))}
                    </ul>
                    {account.session && account.status === "offline" ? (
                        <p className="text-gm-ink-dim mt-3 text-xs">{t("account.offline")}</p>
                    ) : null}
                    {account.session && account.status === "loading" ? (
                        <p className="text-gm-ink-dim mt-3 text-xs" role="status">
                            {t("account.loading")}
                        </p>
                    ) : null}
                </div>

                <AccountPanel />
            </div>
        </section>
    );
}
