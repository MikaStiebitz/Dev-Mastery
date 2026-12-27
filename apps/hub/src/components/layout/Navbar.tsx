"use client";

import { AppIcon } from "@mastery/app/AppIcon";
import { GithubStarChip, RepoStarCount } from "@mastery/app/GithubStarChip";
import { LanguageMenu } from "@mastery/app/LanguageMenu";
import { useProAccess } from "@mastery/account/Pro";
import { NavTip } from "@mastery/app/NavTip";
import { groupAppsByCategory, localize } from "@mastery/app/registry";
import { REPOSITORY_URL } from "@mastery/app/repoStars";
import { Menu, MenuItem, MenuLabel, MenuSeparator } from "@mastery/ui/menu";
import { ChevronDown, Gem, Github, Heart, LayoutGrid, UserRound } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";

import { useAccountDialog } from "~/components/account/AccountDialog";
import { useAccount } from "~/components/account/HubAccountProvider";
import { useSponsor } from "~/components/support/SupportRoot";
import { useI18n } from "~/contexts/LanguageContext";
import { GAMES, UPCOMING } from "~/lib/games";
import { isLanguage, LANGUAGES } from "~/lib/languages";
import { combineProgress, useSavedProgress } from "~/lib/progress";
import { useSupporter } from "~/lib/support";

import { Mark } from "./Mark";

const CHIP =
    "border-gm-line bg-gm-night text-gm-ink-soft hover:border-gm-grape-hi hover:text-gm-ink focus-visible:outline-gm-cyan inline-flex h-10 shrink-0 cursor-pointer items-center gap-2 rounded-full border-2 text-xs font-bold transition-colors duration-150 focus-visible:outline-3 focus-visible:outline-offset-2";

/**
 * Every app in one menu: on a desktop a two-column panel under the chip, on a phone or tablet a
 * sheet across the screen under the bar (the chip sits too far from the edge there for a panel to
 * hang off it). Each app shows its icon in its own colour, its name, what it teaches and how far
 * this device got; announced apps follow as a quiet line, and the repository closes the list.
 */
function AppsMenu() {
    const { t, language } = useI18n();
    const account = useAccount();
    const device = useSavedProgress();
    const progress = useMemo(() => combineProgress(device, account.progress), [device, account.progress]);
    // The bar has no room for a long word ("Uygulamalar") on most phones, for a short one only on the narrowest
    const hideLabel = t("nav.apps").length > 10 ? "max-[389px]:sr-only" : "max-[359px]:sr-only";

    return (
        <Menu
            label={t("nav.appsMenu")}
            align="end"
            triggerClassName={`${CHIP} aria-expanded:border-gm-grape-hi aria-expanded:bg-gm-deep aria-expanded:text-gm-ink px-3`}
            panelClassName="grid w-[38rem] grid-cols-2 gap-1 p-2 [&>[role=separator]]:col-span-full max-h-[calc(100svh-5.5rem)] max-lg:fixed max-lg:inset-x-4 max-lg:top-[4.5rem] max-lg:mx-auto max-lg:w-auto max-lg:max-w-xl max-sm:grid-cols-1"
            trigger={
                <>
                    <LayoutGrid className="text-gm-lime h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className={hideLabel}>{t("nav.apps")}</span>
                    <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-70" aria-hidden="true" />
                </>
            }>
            <MenuLabel className="col-span-full">{t("nav.appsTitle")}</MenuLabel>
            {groupAppsByCategory(GAMES).map(({ category, apps }) => (
                <div
                    key={category.id}
                    role="group"
                    aria-label={localize(category.label, language)}
                    className="flex flex-col gap-1">
                    <MenuLabel>{localize(category.label, language)}</MenuLabel>
                    {apps.map(game => {
                        const played = progress[game.id]?.levels ?? 0;
                        return (
                            <MenuItem key={game.id} asChild className="items-start py-2.5">
                                {/* A plain link: every app is its own deploy on this domain, not a page of the hub. */}
                                <a href={game.path}>
                                    <span
                                        className={`${game.palette} border-gm-line bg-gm-deep text-gm-lime flex h-10 w-10 shrink-0 items-center justify-center rounded-[0.7rem] border-2`}>
                                        <AppIcon name={game.icon} className="h-5 w-5" />
                                    </span>
                                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                                        <span className="text-gm-ink">{game.name}</span>
                                        <span className="text-gm-ink-dim line-clamp-2 text-xs leading-snug font-medium">
                                            {localize(game.tagline, language)}
                                        </span>
                                        {played > 0 && (
                                            <span className="text-gm-lime text-[0.7rem] font-bold tabular-nums">
                                                {t("nav.appsPlayed", { count: played })}
                                            </span>
                                        )}
                                    </span>
                                </a>
                            </MenuItem>
                        );
                    })}
                </div>
            ))}
            {UPCOMING.length > 0 && (
                <>
                    <MenuSeparator />
                    <div className="col-span-full flex flex-wrap items-center gap-1.5 px-3 py-2">
                        <span className="text-gm-ink-dim me-1 text-xs font-bold tracking-wide uppercase">
                            {t("nav.appsSoon")}
                        </span>
                        {UPCOMING.map(app => (
                            <span
                                key={app.id}
                                className="border-gm-line text-gm-ink-dim inline-flex items-center gap-1.5 rounded-full border border-dashed px-2.5 py-1 text-xs font-semibold">
                                <AppIcon name={app.icon} className="h-3.5 w-3.5" />
                                {app.name}
                            </span>
                        ))}
                    </div>
                </>
            )}
            <MenuSeparator />
            <MenuItem asChild className="col-span-full">
                <a href={REPOSITORY_URL} target="_blank" rel="noopener noreferrer">
                    <Github className="text-gm-ink-dim h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="flex-1">{t("nav.github")}</span>
                    <RepoStarCount />
                </a>
            </MenuItem>
        </Menu>
    );
}

/** The heart: opens the sponsor dialog, filled in gold for a supporter. Labelled once there is room. */
function SupportButton() {
    const { t } = useI18n();
    const sponsor = useSponsor();
    const supporter = useSupporter();
    if (!sponsor) return null;
    const isSupporter = supporter !== null;
    const tip = isSupporter ? t("support.nav.supporter") : t("support.nav.tip");
    return (
        <NavTip label={tip}>
            <button
                type="button"
                onClick={sponsor.openSponsor}
                aria-label={tip}
                className={`${CHIP} hover:border-gm-gold-edge w-10 justify-center lg:w-auto lg:px-3`}>
                <Heart
                    className={`text-gm-gold h-4 w-4 shrink-0 ${isSupporter ? "fill-current" : ""}`}
                    aria-hidden="true"
                />
                <span className="hidden lg:inline">{t("support.nav")}</span>
            </button>
        </NavTip>
    );
}

/**
 * Dev Mastery Pro: a way to the offer, and for an account that has it the supporter badge, in gold.
 */
function ProChip() {
    const { t } = useI18n();
    const account = useAccount();
    const { pro } = useProAccess();
    const owned = pro && account.session !== null;
    const tip = owned ? t("nav.pro.owned") : t("nav.pro.tip");
    // Not on the narrowest phones, where the bar has no room: the locks and the account dialog lead there too.
    return (
        <span className="hidden sm:inline-flex">
            <NavTip label={tip}>
                <Link
                    href="/pro"
                    aria-label={tip}
                    className={`${CHIP} hover:border-gm-gold-edge w-10 justify-center lg:w-auto lg:px-3 ${
                        owned ? "border-gm-gold-edge text-gm-gold" : ""
                    }`}>
                    <Gem
                        className={`text-gm-gold h-4 w-4 shrink-0 ${owned ? "fill-current" : ""}`}
                        aria-hidden="true"
                    />
                    <span className="hidden lg:inline">{t("nav.pro")}</span>
                </Link>
            </NavTip>
        </span>
    );
}

/**
 * The account chip: "Sign in" while nobody is, the username once someone is. It opens the account
 * dialog; without one around it (a test) it falls back to the account panel on the home page.
 */
function AccountChip({ tip }: { tip: string }) {
    const { t } = useI18n();
    const account = useAccount();
    const dialog = useAccountDialog();
    const className = `${CHIP} w-10 justify-center sm:w-auto sm:px-3`;
    const content = (
        <>
            <UserRound
                className={`h-4 w-4 shrink-0 ${account.session ? "text-gm-lime" : "text-gm-ink-dim"}`}
                aria-hidden="true"
            />
            <span className="hidden max-w-[12ch] truncate sm:inline">
                {account.session ? account.session.username : t("nav.signIn")}
            </span>
        </>
    );
    return dialog ? (
        <button
            type="button"
            onClick={dialog.openAccount}
            aria-label={tip}
            aria-haspopup="dialog"
            className={className}>
            {content}
        </button>
    ) : (
        <a href="/#progress" aria-label={tip} className={className}>
            {content}
        </a>
    );
}

/**
 * The hub's bar: the mark on the left; on the right the apps menu, the visitor's progress, support,
 * the repository and the language. Nothing is an unexplained icon: chips carry a label once there
 * is room, and a tooltip until then.
 */
export function Navbar() {
    const { t, language, setLanguage } = useI18n();
    const account = useAccount();
    const accountTip = account.session ? t("nav.account", { name: account.session.username }) : t("nav.signIn");

    return (
        <header data-mastery-nav className="border-gm-line bg-gm-void sticky top-0 z-(--z-sticky) border-b-2">
            <a
                href="#main"
                className="bg-gm-lime text-gm-void sr-only rounded-b-lg font-semibold focus:not-sr-only focus:absolute focus:start-4 focus:top-0 focus:z-10 focus:px-4 focus:py-2.5">
                {t("nav.skip")}
            </a>
            <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 max-[359px]:gap-2 max-[359px]:px-3 sm:px-6">
                <Link
                    href="/"
                    aria-label={t("nav.home")}
                    className="group focus-visible:outline-gm-cyan inline-flex min-h-10 min-w-10 shrink-0 items-center justify-center gap-2.5 rounded-lg focus-visible:outline-3 focus-visible:outline-offset-4">
                    <Mark />
                    <span className="font-display text-gm-ink hidden text-lg whitespace-nowrap sm:inline">
                        Dev Mastery
                    </span>
                </Link>

                <nav
                    aria-label={t("nav.label")}
                    className="ms-auto flex items-center gap-1.5 max-[359px]:gap-1 sm:gap-2">
                    <AppsMenu />

                    {account.enabled ? (
                        // The way in: opens the account dialog, and says who is signed in once someone is.
                        <NavTip label={accountTip}>
                            <AccountChip tip={accountTip} />
                        </NavTip>
                    ) : null}

                    {account.enabled ? <ProChip /> : null}

                    <SupportButton />

                    <GithubStarChip language={language} className="hidden md:inline-flex" />

                    <LanguageMenu
                        languages={LANGUAGES}
                        language={language}
                        label={t("nav.language")}
                        onLanguageChange={code => isLanguage(code) && setLanguage(code)}
                    />
                </nav>
            </div>
        </header>
    );
}
