"use client";

import { AppIcon } from "@mastery/app/AppIcon";
import { Award, Gem, Heart } from "lucide-react";
import type { CSSProperties } from "react";

import { CourseName } from "~/components/certificates/CourseName";
import { AppName } from "~/components/Fill";
import { Meter } from "~/components/progress/Meter";
import { useI18n } from "~/contexts/LanguageContext";
import { CATALOG } from "~/lib/catalog.generated";
import { GAMES } from "~/lib/games";
import {
    ACCENT_COLORS,
    linkLabel,
    SITE_NAMES,
    type Accent,
    type LinkKind,
    type ProfileCertificate,
    type SolvedLevels,
} from "~/lib/profile";

import { LinkIcon } from "./LinkIcon";
import { PixelAvatar } from "./PixelAvatar";

export interface PlayerCardData {
    username: string;
    name: string | null;
    bio: string;
    accent: Accent;
    links: readonly { kind: LinkKind; url: string }[];
    certificates: readonly ProfileCertificate[] | null;
    progress: readonly SolvedLevels[] | null;
}

function levelTotal(app: string): number {
    return CATALOG[app]?.courses.reduce((sum, course) => sum + course.levels.length, 0) ?? 0;
}

/**
 * The profile as a visitor sees it. The editor shows the same card while it is being filled in, so
 * what is published holds no surprise; there the links are not clickable (`preview`).
 */
export function PlayerCard({
    player,
    pro = true,
    preview = false,
}: {
    player: PlayerCardData;
    pro?: boolean;
    preview?: boolean;
}) {
    const { t, language } = useI18n();
    const Heading = preview ? "h2" : "h1";
    const Badge = pro ? Gem : Heart;
    const siteName = (kind: LinkKind) => (kind === "website" ? t("profile.website") : SITE_NAMES[kind]);
    const progress = player.progress?.flatMap(entry => {
        const game = GAMES.find(candidate => candidate.id === entry.app);
        const total = levelTotal(entry.app);
        return game && total > 0 ? [{ game, total, levels: Math.min(entry.levels, total) }] : [];
    });

    return (
        <article
            className="player-card gm-panel overflow-hidden"
            style={{ "--accent": ACCENT_COLORS[player.accent] } as CSSProperties}>
            <header className="player-head">
                <span className="player-sprite">
                    <PixelAvatar seed={player.username} className="h-full w-full" />
                </span>
                <div className="min-w-0 flex-1">
                    <Heading className="font-display text-gm-ink text-[clamp(1.5rem,6vw,2.4rem)] leading-[1.08] [overflow-wrap:anywhere]">
                        <bdi>{player.name ?? player.username}</bdi>
                    </Heading>
                    <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5">
                        {player.name === null || player.name === player.username ? null : (
                            <bdi dir="ltr" className="text-gm-ink-dim font-code text-sm [overflow-wrap:anywhere]">
                                @{player.username}
                            </bdi>
                        )}
                        <span
                            className={`inline-flex items-center gap-1.5 text-xs font-bold ${pro ? "text-gm-gold" : "text-gm-cyan"}`}>
                            <Badge className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                            {t(pro ? "board.pro" : "board.supporter")}
                        </span>
                    </p>
                </div>
            </header>

            {player.bio === "" ? null : (
                <p
                    className="text-gm-ink px-5 pt-5 text-lg leading-relaxed [overflow-wrap:anywhere] sm:px-7"
                    dir="auto">
                    {player.bio}
                </p>
            )}

            {player.links.length === 0 ? null : (
                <ul className="flex flex-wrap gap-2.5 px-5 pt-5 sm:px-7">
                    {player.links.map(link => {
                        const content = (
                            <>
                                <LinkIcon kind={link.kind} className="h-4 w-4 shrink-0" />
                                <span className="sr-only">{siteName(link.kind)}: </span>
                                <bdi dir="ltr" className="truncate">
                                    {linkLabel(link.kind, link.url)}
                                </bdi>
                            </>
                        );
                        return (
                            <li key={link.kind} className="max-w-full">
                                {preview ? (
                                    <span className="player-link" title={siteName(link.kind)}>
                                        {content}
                                    </span>
                                ) : (
                                    <a
                                        href={link.url}
                                        title={siteName(link.kind)}
                                        target="_blank"
                                        rel="nofollow ugc noopener noreferrer"
                                        className="player-link">
                                        {content}
                                    </a>
                                )}
                            </li>
                        );
                    })}
                </ul>
            )}

            {player.certificates && player.certificates.length > 0 ? (
                <section className="px-5 pt-7 sm:px-7">
                    <h3 className="text-gm-ink text-base font-bold">{t("profile.certificates")}</h3>
                    <ul className="mt-3 grid grid-cols-[repeat(auto-fill,minmax(min(14rem,100%),1fr))] gap-2.5">
                        {player.certificates.map(certificate => (
                            <li key={`${certificate.app}-${certificate.course}`} className="gm-inset flex gap-3 p-3">
                                <Award className="text-gm-gold mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                                <span className="min-w-0">
                                    <span className="text-gm-ink block text-sm font-semibold">
                                        <CourseName app={certificate.app} course={certificate.course} />
                                    </span>
                                    {certificate.issuedAt ? (
                                        <span className="text-gm-ink-dim block text-xs">
                                            {new Date(certificate.issuedAt).toLocaleDateString(language)}
                                        </span>
                                    ) : null}
                                </span>
                            </li>
                        ))}
                    </ul>
                </section>
            ) : null}

            {progress && progress.length > 0 ? (
                <section className="px-5 pt-7 sm:px-7">
                    <h3 className="text-gm-ink text-base font-bold">{t("profile.progress")}</h3>
                    <ul className="mt-3 grid grid-cols-[repeat(auto-fill,minmax(min(16rem,100%),1fr))] gap-x-6 gap-y-4">
                        {progress.map(({ game, total, levels }) => (
                            <li key={game.id} className={`${game.palette} flex items-center gap-3`}>
                                <span className="border-gm-line bg-gm-deep text-gm-lime flex h-10 w-10 shrink-0 items-center justify-center rounded-[0.7rem] border-2">
                                    <AppIcon name={game.icon} className="h-5 w-5" />
                                </span>
                                <span className="min-w-0 flex-1">
                                    <span className="flex items-baseline justify-between gap-2">
                                        <span className="text-gm-ink truncate text-sm font-semibold">
                                            <AppName>{game.name}</AppName>
                                        </span>
                                        <span className="text-gm-ink-soft text-xs tabular-nums">
                                            {t("profile.solved", { done: levels, total })}
                                        </span>
                                    </span>
                                    <Meter
                                        size="sm"
                                        percent={Math.round((levels / total) * 100)}
                                        started
                                        label={game.name}
                                        className="mt-1.5"
                                    />
                                </span>
                            </li>
                        ))}
                    </ul>
                </section>
            ) : null}
            <div className="h-6 sm:h-7" />
        </article>
    );
}
