import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Button } from "~/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "~/components/ui/dialog";
import {
    Coins,
    Heart,
    Trophy,
    GitBranch,
    Terminal,
    BookCopy,
    Home,
    Code,
    Languages,
    Menu,
    X,
    Github,
    Star,
    Download,
    HelpCircle,
    Settings,
    Check,
    ChevronDown,
    Ellipsis,
    Joystick,
    ShoppingCart,
    UserRound,
    ListOrdered,
    LifeBuoy,
    School,
    MessagesSquare,
    GitPullRequest,
} from "lucide-react";
import { AppSwitcher } from "@mastery/app/AppSwitcher";
import { HubButton } from "@mastery/app/HubButton";
import { NavTip } from "@mastery/app/NavTip";
import { hubHref } from "@mastery/app/registry";
import { Menu as DropdownMenu, MenuItem, MenuLabel, MenuSeparator } from "@mastery/ui/menu";
import { useGameContext } from "~/contexts/GameContext";
import { useLanguage } from "~/contexts/LanguageContext";
import { LANGUAGES, type Language } from "~/lib/languages";
import { ClientOnly } from "~/components/ClientOnly";
import { BadgeDisplay } from "~/components/BadgeDisplay";
import { DebugModal } from "~/components/DebugModal";
import { cn } from "~/lib/utils";
import { useSponsor } from "~/components/SponsorDialog";
import { useSupporter } from "~/lib/supporter/store";
import { useShop } from "~/components/Shop";
import { useAuth } from "~/contexts/AuthContext";
import { useAccountDialog } from "~/components/account/AccountDialog";
import { ProgressManager } from "~/models/ProgressManager";
import { useSeasonalEvent } from "~/hooks/useSeasonalEvent";
import { CoinMultiplierMark } from "~/components/seasonal/CoinMultiplierMark";
import { eventName } from "~/components/seasonal/seasonMeta";
import { SEASONAL_COIN_MULTIPLIER } from "~/lib/seasonalEvents";
import { env } from "~/env";
import { OfflineNotice } from "~/components/pwa/OfflineNotice";
import { HUB_URL, SQL_MASTERY_URL } from "~/lib/site";
import { toStageKey } from "~/lib/stageIds";

interface NavbarProps {
    showLevelInfo?: boolean;
}

export function Navbar({ showLevelInfo = false }: NavbarProps) {
    const pathname = usePathname();
    const router = useRouter();
    const {
        currentStage,
        currentLevel,
        progressManager,
        debugGiveMoney,
        debugUnlockAllLevels,
        debugLockAllLevels,
        debugCompleteCurrentLevel,
    } = useGameContext();
    const { language, setLanguage, t } = useLanguage();
    const { openSponsor } = useSponsor();
    // A supporter's heart is filled, and its label says thanks instead of asking.
    const isSupporter = useSupporter() !== null;
    const sponsorLabel = isSupporter ? t("support.badge.label") : t("sponsor.action");
    const { openShop } = useShop();
    const auth = useAuth();
    const { openAccount } = useAccountDialog();
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [repoStars, setRepoStars] = useState<number | null>(null);
    const [debugModalOpen, setDebugModalOpen] = useState(false);
    const [languageDialogOpen, setLanguageDialogOpen] = useState(false);
    const [purse, setPurse] = useState({ score: 0, coins: 0 });
    const { live: season } = useSeasonalEvent();
    const seasonMarker = season ? t("season.marker").replace("{event}", eventName(t, season.event.id)) : null;
    // Where "Start learning" goes: the level the player is on. A real link, read from the save
    // after mount like the purse, so it opens in a new tab too and the classroom's unsaved-changes
    // guard sees it like every other link in the bar.
    const [learnHref, setLearnHref] = useState("/intro?stage=Intro&level=1");

    // Determine which page we're on
    const normalizedPathname = pathname === "/" ? "/" : pathname.replace(/\/+$/, "");
    const isHomePage = normalizedPathname === "/";
    const isPlaygroundPage = normalizedPathname === "/playground";
    const isInstallationPage = normalizedPathname === "/installation";
    const isFaqPage = normalizedPathname === "/faq";
    const isRescuePage = normalizedPathname === "/rescue" || normalizedPathname.startsWith("/rescue/");
    const isArcadePage = normalizedPathname === "/arcade";
    const isLeaderboardPage = normalizedPathname === "/leaderboard";
    // The hub and everything under it: a class page or an invite is still "in the classroom".
    const isClassroomPage = normalizedPathname === "/classroom" || normalizedPathname.startsWith("/classroom/");
    const isGitHubPage = normalizedPathname === "/github" || normalizedPathname.startsWith("/github/");
    const isSimulationPage = normalizedPathname === "/simulation" || normalizedPathname.startsWith("/simulation/");
    const isExamPage = normalizedPathname.startsWith("/exam/");

    const handleLanguageSelect = (langCode: Language) => {
        setLanguage(langCode);
        setLanguageDialogOpen(false);
    };

    // Toggle mobile menu
    const toggleMobileMenu = () => {
        setMobileMenuOpen(!mobileMenuOpen);
    };

    // The arcade readout: points earned and coins left to spend. ProgressManager announces
    // every write, so clearing a level or buying in the shop updates the bar immediately.
    useEffect(() => {
        const read = () => {
            const progress = progressManager.getProgress();
            setPurse({ score: progress.score, coins: progressManager.getCoins() });
            // The save can hold a lowercase stage id from an old link; the URL always carries the key.
            const stageKey = toStageKey(progress.currentStage);
            setLearnHref(`/${stageKey.toLowerCase()}?stage=${stageKey}&level=${progress.currentLevel}`);
        };
        read();
        window.addEventListener(ProgressManager.CHANGE_EVENT, read);
        window.addEventListener("storage", read);
        return () => {
            window.removeEventListener(ProgressManager.CHANGE_EVENT, read);
            window.removeEventListener("storage", read);
        };
    }, [progressManager, pathname]);

    // A route change always closes the drawer; otherwise it stays open over the new page.
    useEffect(() => {
        setMobileMenuOpen(false);
    }, [pathname]);

    // Escape closes the drawer, like every other dismissible surface in the app.
    useEffect(() => {
        if (!mobileMenuOpen) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") setMobileMenuOpen(false);
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [mobileMenuOpen]);

    // Debug functions
    const handleDebugNavigateToLevel = (stage: string, level: number) => {
        // Convert stage names to lowercase for URL routing
        const stageMap: { [key: string]: string } = {
            Intro: "intro",
            Files: "files",
            Branches: "branches",
            Workflow: "workflow",
            TeamWork: "teamwork",
            Merge: "merge",
            Reset: "reset",
            Stash: "stash",
            Advanced: "advanced",
            Archaeology: "archaeology",
            Mastery: "mastery",
        };

        const urlStage = stageMap[stage] || stage.toLowerCase();
        router.push(`/${urlStage}?stage=${stage}&level=${level}`);
    };

    const handleDebugGiveMoney = (amount: number) => {
        debugGiveMoney(amount);
    };

    const handleDebugUnlockAllLevels = () => {
        debugUnlockAllLevels();
    };

    const handleDebugLockAllLevels = () => {
        debugLockAllLevels();
    };

    const handleDebugResetProgress = () => {
        progressManager.resetProgress();
        console.log("Debug: Reset all progress");
    };

    const handleDebugCompleteCurrentLevel = () => {
        debugCompleteCurrentLevel();
    };

    // Fetch GitHub star count for repository chip
    useEffect(() => {
        const controller = new AbortController();

        const fetchStars = async () => {
            // Offline (the installed app on a train) the request can only fail, and Chrome logs every
            // failed request as a console error. The chip simply shows no count then.
            if (!navigator.onLine) return;
            try {
                const response = await fetch("https://api.github.com/repos/MikaStiebitz/Dev-Mastery", {
                    signal: controller.signal,
                    headers: {
                        Accept: "application/vnd.github+json",
                    },
                });

                if (!response.ok) {
                    return;
                }

                const data: { stargazers_count?: number } = await response.json();

                if (typeof data.stargazers_count === "number") {
                    setRepoStars(data.stargazers_count);
                }
            } catch {
                // Keep chip usable even if API call fails/rate-limits.
            }
        };

        void fetchStars();

        return () => {
            controller.abort();
        };
    }, []);

    const formattedRepoStars =
        repoStars === null
            ? "--"
            : new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(repoStars);

    const pageLabel = isPlaygroundPage
        ? t("nav.playground")
        : isInstallationPage
          ? t("nav.installation")
          : isFaqPage
            ? t("nav.faq")
            : isRescuePage
              ? t("nav.rescue")
              : isArcadePage
                ? t("nav.arcade")
                : isLeaderboardPage
                  ? t("nav.leaderboard")
                  : isClassroomPage
                    ? t("classroom.nav")
                    : isSimulationPage
                      ? t("nav.simulation")
                      : isGitHubPage
                        ? t("nav.github")
                        : isExamPage
                          ? t("exam.title")
                          : null;

    // One definition per destination, so the desktop bar and the mobile drawer can never
    // drift apart.
    //
    // The split is by kind, not by importance alone: the first three are places you play and carry
    // labels as soon as they fit, while the rest are reference pages that stay icon-only and sit
    // with the other utilities. Five equally-weighted icons in a row read as a wall of glyphs with
    // nothing to tell them apart — which is what this bar used to be between 1024px and 1536px.
    const primaryLinks = [
        { href: "/", label: t("nav.home"), icon: Home, current: isHomePage },
        { href: "/playground", label: t("nav.playground"), icon: BookCopy, current: isPlaygroundPage },
        { href: "/arcade", label: t("nav.arcade"), icon: Joystick, current: isArcadePage },
        { href: "/simulation", label: t("nav.simulation"), icon: MessagesSquare, current: isSimulationPage },
    ];

    const referenceLinks = [
        { href: "/github", label: t("nav.github"), icon: GitPullRequest, current: isGitHubPage },
        { href: "/installation", label: t("nav.installation"), icon: Download, current: isInstallationPage },
        { href: "/faq", label: t("nav.faq"), icon: HelpCircle, current: isFaqPage },
        { href: "/rescue", label: t("nav.rescue"), icon: LifeBuoy, current: isRescuePage },
        // The board needs accounts, so it only exists in builds that have them. Icon-only like the
        // other reference pages: a fourth labelled destination does not fit the bar at xl.
        ...(auth.enabled
            ? [{ href: "/leaderboard", label: t("nav.leaderboard"), icon: ListOrdered, current: isLeaderboardPage }]
            : []),
        // Classes live on accounts too, so the same rule applies, and the same place in the bar:
        // icon-only beside the board, with its label in the drawer and on hover.
        ...(auth.enabled
            ? [{ href: "/classroom", label: t("classroom.nav"), icon: School, current: isClassroomPage }]
            : []),
    ];

    const navLinks = [...primaryLinks, ...referenceLinks];

    const starChip = (className = "") => (
        <a
            href="https://github.com/MikaStiebitz/Dev-Mastery"
            target="_blank"
            rel="noopener noreferrer"
            className={cn(
                "group border-gm-line bg-gm-night text-gm-ink hover:border-gm-grape-hi inline-flex h-10 shrink-0 items-center gap-2 rounded-full border-2 px-3 transition-colors duration-150",
                className,
            )}
            aria-label={t("nav.starOnGithub")}>
            <Github
                className="text-gm-ink-soft group-hover:text-gm-ink h-4 w-4 transition-colors duration-150"
                aria-hidden="true"
            />
            <span className="flex items-center gap-1 text-xs font-bold tabular-nums">
                {formattedRepoStars}
                <Star className="fill-gm-gold text-gm-gold h-3.5 w-3.5" aria-hidden="true" />
            </span>
        </a>
    );

    /**
     * The way to the hub and the other Mastery apps (SQL Mastery and the ones to come): one labelled
     * "Apps" chip beside the logo, the same in every app's bar (@mastery/app). It replaced the lone
     * database icon that used to stand for SQL Mastery among the utilities.
     */
    const switcherMessages = {
        "switcher.label": t("nav.apps"),
        "switcher.title": t("nav.appsTitle"),
        "switcher.hub": t("nav.hub"),
        "switcher.hubHint": t("nav.hubHint"),
        "switcher.current": t("nav.appsCurrent"),
        "switcher.soon": t("nav.appsSoon"),
    };

    /**
     * Everything that is not a place to play, behind one labelled "More" button: the reference pages,
     * the board and the classroom, the language, support and the repository. Each entry carries its
     * name next to its icon, so nothing in the bar has to be guessed from a glyph.
     */
    const moreMenu = (
        <DropdownMenu
            label={t("nav.more")}
            triggerClassName="text-gm-ink-soft hover:bg-gm-deep hover:text-gm-ink focus-visible:outline-gm-cyan aria-expanded:bg-gm-deep aria-expanded:text-gm-ink inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-[0.85rem] px-3 text-sm font-semibold transition-colors duration-150 focus-visible:outline-3 focus-visible:outline-offset-2"
            trigger={
                <>
                    <Ellipsis className="h-4 w-4 shrink-0" aria-hidden="true" />
                    {/* Between lg and xl the bar is 1024px wide however wide the window is (the
                        container steps), and an account build's bar does not fit its labels there:
                        measured up to 128px too wide, with "Start learning" pushed off screen. The
                        label returns at xl; the menu keeps its name for screen readers throughout. */}
                    <span className={cn(auth.enabled && "hidden xl:inline")}>{t("nav.more")}</span>
                    <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-70" aria-hidden="true" />
                </>
            }>
            <MenuLabel>{t("nav.menuHelp")}</MenuLabel>
            {referenceLinks.map(({ href, label, icon: Icon, current }) => (
                <MenuItem key={href} asChild current={current}>
                    <Link href={href}>
                        <Icon className="text-gm-ink-dim h-4 w-4 shrink-0" aria-hidden="true" />
                        {label}
                    </Link>
                </MenuItem>
            ))}
            <MenuSeparator />
            <MenuItem onClick={() => setLanguageDialogOpen(true)}>
                <Languages className="text-gm-cyan h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="flex-1">{t("nav.language")}</span>
                <span className="text-gm-ink-dim text-xs">
                    {LANGUAGES.find(l => l.code === language)?.nativeName ?? language.toUpperCase()}
                </span>
            </MenuItem>
            <MenuSeparator />
            <MenuLabel>{t("nav.menuCommunity")}</MenuLabel>
            <MenuItem onClick={openSponsor}>
                <Heart
                    className={`text-gm-gold h-4 w-4 shrink-0 ${isSupporter ? "fill-current" : ""}`}
                    aria-hidden="true"
                />
                {sponsorLabel}
            </MenuItem>
            <MenuItem asChild>
                <a href="https://github.com/MikaStiebitz/Dev-Mastery" target="_blank" rel="noopener noreferrer">
                    <Github className="text-gm-ink-dim h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="flex-1">{t("nav.starOnGithub")}</span>
                    <span className="flex items-center gap-1 text-xs font-bold tabular-nums">
                        {formattedRepoStars}
                        <Star className="fill-gm-gold text-gm-gold h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                </a>
            </MenuItem>
        </DropdownMenu>
    );

    /**
     * The cabinet readout, and the way into the shop.
     *
     * Coins are the spendable currency and carry the gold; points are the running total and stay
     * quiet. It used to be an inert div, which made the balance a dead end — the one number telling
     * you what you can spend was the one thing you could not click. Opening the shop from here is
     * the obvious next move, so the chip is a button everywhere the bar appears.
     */
    /**
     * The way in to an optional account.
     *
     * Absent entirely when this build has no account API configured, rather than present and
     * broken. Signed in, it shows the name; signed out, it is an icon that says "save your
     * progress" on hover — never a wall, and never in the way of playing.
     */
    const accountButton = (className = "") => {
        if (!auth.enabled) return null;

        return (
            <ClientOnly fallback={<div className={cn("h-10 w-10 shrink-0", className)} aria-hidden="true" />}>
                <NavTip
                    label={auth.signedIn ? (auth.username ?? t("account.account")) : t("account.title")}
                    align="end">
                    <button
                        type="button"
                        onClick={openAccount}
                        aria-label={auth.signedIn ? `${t("account.account")}: ${auth.username}` : t("account.signIn")}
                        className={cn(
                            "border-gm-line bg-gm-night hover:border-gm-grape-hi hover:bg-gm-deep focus-visible:outline-gm-cyan flex h-10 shrink-0 cursor-pointer items-center gap-2 rounded-full border-2 px-3 transition-colors duration-150 focus-visible:outline-3 focus-visible:outline-offset-2",
                            className,
                        )}>
                        <UserRound
                            className={cn("h-4 w-4 shrink-0", auth.signedIn ? "text-gm-lime" : "text-gm-ink-dim")}
                            aria-hidden="true"
                        />
                        {/* The name only joins the bar at 2xl. Below that the destinations' labels take
                        the width (measured: up to 56px too wide in Turkish at 1280px, and more than
                        100px between 1024px and 1279px). The lime icon still says you're signed in,
                        and the name is on its tooltip. */}
                        {auth.signedIn && (
                            <span className="text-gm-ink-soft hidden max-w-[10ch] truncate text-xs font-semibold 2xl:block">
                                {auth.username}
                            </span>
                        )}
                    </button>
                </NavTip>
            </ClientOnly>
        );
    };

    const purseChip = (className = "") => (
        <ClientOnly
            fallback={<div className={cn("h-10 w-[92px] shrink-0 sm:w-[140px]", className)} aria-hidden="true" />}>
            <NavTip label={t("shop.title")}>
                <button
                    type="button"
                    onClick={openShop}
                    aria-label={`${t("shop.title")}: ${purse.coins} ${t("shop.coins")}${seasonMarker ? `, ${seasonMarker}` : ""}`}
                    className={cn(
                        "border-gm-gold-edge bg-gm-night hover:border-gm-gold hover:bg-gm-deep focus-visible:outline-gm-gold relative flex h-10 shrink-0 cursor-pointer items-center gap-2 rounded-full border-2 px-3 transition-colors duration-150 focus-visible:outline-3 focus-visible:outline-offset-2",
                        className,
                    )}>
                    <span className="text-gm-gold flex items-center gap-1.5 text-xs font-bold tabular-nums">
                        <Coins className="h-4 w-4" aria-hidden="true" />
                        {purse.coins}
                        <span className="sr-only">{t("shop.coins")}</span>
                    </span>
                    {/* While a seasonal event runs, the purse says so: every coin pays double. A sticker
                    on the corner, out of the flow, because the season is only known after hydration
                    and an inline mark would shove the whole right side of the bar sideways. */}
                    {seasonMarker && (
                        <CoinMultiplierMark
                            multiplier={SEASONAL_COIN_MULTIPLIER}
                            label={seasonMarker}
                            variant="corner"
                            className="pointer-events-none absolute -end-2 -top-2"
                        />
                    )}
                    {/* Coins are the actionable number, so they stay on a phone; the running
                    total joins them once there is room. An account build's desktop bar has none
                    to spare below 2xl: it also carries the board, the classroom and the account. */}
                    <span
                        className={cn(
                            "bg-gm-line hidden h-4 w-px shrink-0 sm:block",
                            auth.enabled && "lg:hidden 2xl:block",
                        )}
                        aria-hidden="true"></span>
                    <span
                        className={cn(
                            "text-gm-ink-soft hidden items-center gap-1 text-xs font-semibold sm:flex",
                            auth.enabled && "lg:hidden 2xl:flex",
                        )}>
                        <Trophy className="text-gm-ink-dim h-3.5 w-3.5" aria-hidden="true" />
                        <span className="tabular-nums">{purse.score}</span>
                        <span className="text-gm-ink-dim" aria-hidden="true">
                            XP
                        </span>
                        <span className="sr-only">{t("home.points")}</span>
                    </span>
                    {/* The cart is what says "this opens something" — it stays at every width, because
                    a phone needs the affordance more than a desktop does, not less. */}
                    <ShoppingCart className="text-gm-gold-edge h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                </button>
            </NavTip>
        </ClientOnly>
    );

    return (
        <header data-mastery-nav className="border-gm-line bg-gm-void sticky top-0 z-(--z-sticky) border-b-2">
            <nav className="container mx-auto flex min-h-16 items-center gap-3 px-4" aria-label={t("nav.main")}>
                {/* The way home to devmastery.org, read as "Dev Mastery › Git Mastery". A phone reaches
                    the hub through the Apps chip and the drawer instead. */}
                <HubButton language={language} hubUrl={HUB_URL} className="-me-1 max-sm:hidden" />

                {/* Logo and brand */}
                <Link
                    href="/"
                    className="group focus-visible:outline-gm-cyan flex shrink-0 items-center gap-2 rounded-lg focus-visible:outline-3 focus-visible:outline-offset-4">
                    <span className="border-gm-grape-edge bg-gm-grape text-gm-ink group-hover:border-gm-lime-edge group-hover:bg-gm-lime group-hover:text-gm-void flex h-9 w-9 items-center justify-center rounded-[0.7rem] border-2 transition-colors duration-150">
                        <GitBranch className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="font-display text-gm-ink hidden text-lg sm:inline">Git Mastery</span>
                </Link>

                <AppSwitcher
                    current="git"
                    language={language}
                    hubUrl={HUB_URL}
                    overrides={{ sql: SQL_MASTERY_URL }}
                    messages={switcherMessages}
                    labelClassName="hidden md:inline lg:hidden xl:inline"
                />

                {/* Which page you're on. The level you're playing is deliberately NOT repeated here:
                    the level page's own header already states "Level 4 · Remote Repositories" directly
                    above the content, and a second truncated copy of it ("L4 Remote Repositori…") only
                    cost the bar its scarcest resource — width — to say something already on screen.
                    For the same reason the label shows whole or not at all: it takes the room the
                    links leave, and a word cut to "Leaderb…" or a sliver says nothing. The empty
                    first item is the trick: a label wider than the room wraps onto a second line,
                    which the one-line box clips, so no width has to be measured in any language. */}
                {!showLevelInfo && pageLabel && (
                    <span className="hidden h-5 min-w-0 flex-1 flex-wrap overflow-hidden md:flex">
                        <span className="h-5" aria-hidden="true"></span>
                        <span className="text-gm-ink-soft text-sm leading-5 font-semibold whitespace-nowrap">
                            {pageLabel}
                        </span>
                    </span>
                )}

                {/* The bar in three groups: where to play (labelled), "More" for everything else
                    (labelled entries in a menu), and what you have (purse, account, next level). */}
                <div className="ms-auto flex items-center gap-2">
                    {/* Empty until the first badge is earned, and an empty box would still take a gap. */}
                    <div className="hidden 2xl:block 2xl:empty:hidden">
                        <BadgeDisplay />
                    </div>

                    {/* Where you can go: the three places to play, with their names. Home is the
                        logo; the page you're on stays in the bar as a pressed key. */}
                    <ul className="hidden items-center gap-1 lg:flex">
                        {primaryLinks
                            .filter(link => link.href !== "/")
                            .map(({ href, label, icon: Icon, current }) => (
                                <li key={href}>
                                    <Button variant={current ? "secondary" : "ghost"} className="px-3" asChild>
                                        <Link href={href} aria-current={current ? "page" : undefined}>
                                            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                                            <span>{label}</span>
                                        </Link>
                                    </Button>
                                </li>
                            ))}
                    </ul>

                    <div className="hidden lg:block">{moreMenu}</div>

                    {/* What you have, and what to do next. */}
                    <span className="bg-gm-line hidden h-6 w-px shrink-0 lg:block" aria-hidden="true" />

                    {purseChip()}

                    {accountButton()}

                    {/* Phones: keep the language switch in the header, not only inside the menu */}
                    <NavTip label={t("nav.language")} className="lg:hidden">
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setLanguageDialogOpen(true)}
                            aria-label={t("nav.language")}>
                            <Languages className="text-gm-cyan h-4 w-4" aria-hidden="true" />
                        </Button>
                    </NavTip>

                    <NavTip
                        label={t("nav.startLearning")}
                        align="end"
                        className="max-lg:hidden"
                        tipClassName="xl:hidden">
                        <Button asChild className="px-3 xl:px-4">
                            <Link href={learnHref}>
                                <Code className="h-4 w-4 shrink-0" aria-hidden="true" />
                                <span className="hidden xl:inline">{t("nav.startLearning")}</span>
                                <span className="sr-only xl:hidden">{t("nav.startLearning")}</span>
                            </Link>
                        </Button>
                    </NavTip>

                    {/* Mobile menu button */}
                    <Button
                        variant="outline"
                        size="icon"
                        className="lg:hidden"
                        onClick={toggleMobileMenu}
                        aria-expanded={mobileMenuOpen}
                        aria-controls="mobile-nav"
                        aria-label={mobileMenuOpen ? t("nav.closeMenu") : t("nav.openMenu")}>
                        {mobileMenuOpen ? (
                            <X className="h-5 w-5" aria-hidden="true" />
                        ) : (
                            <Menu className="h-5 w-5" aria-hidden="true" />
                        )}
                    </Button>
                </div>
            </nav>

            <OfflineNotice stripHidden={mobileMenuOpen} />

            {/* Mobile navigation menu */}
            {mobileMenuOpen && (
                <div
                    id="mobile-nav"
                    className={`gm-scroll border-gm-line bg-gm-void max-h-[calc(100svh-4rem)] overflow-y-auto border-t-2 lg:hidden`}>
                    <div className="container mx-auto flex flex-col gap-2 px-4 py-4">
                        <div className="mb-1 flex flex-wrap items-center justify-center gap-2">
                            <BadgeDisplay className="justify-center" />
                            {starChip("sm:hidden")}
                        </div>

                        <Button
                            variant="outline"
                            className="w-full justify-start"
                            onClick={() => {
                                setLanguageDialogOpen(true);
                                setMobileMenuOpen(false);
                            }}>
                            <Languages className="text-gm-cyan h-4 w-4" aria-hidden="true" />
                            {t("nav.language")}:{" "}
                            {LANGUAGES.find(l => l.code === language)?.nativeName ?? language.toUpperCase()}
                        </Button>

                        {navLinks.map(({ href, label, icon: Icon, current: isCurrent }) => (
                            <Button
                                key={href}
                                variant={isCurrent ? "secondary" : "ghost"}
                                className="w-full justify-start"
                                asChild>
                                <Link
                                    href={href}
                                    aria-current={isCurrent ? "page" : undefined}
                                    onClick={() => setMobileMenuOpen(false)}>
                                    <Icon className="h-4 w-4" aria-hidden="true" />
                                    {label}
                                </Link>
                            </Button>
                        ))}

                        <Button variant="ghost" className="w-full justify-start" asChild>
                            <Link href="/level" onClick={() => setMobileMenuOpen(false)}>
                                <Terminal className="h-4 w-4" aria-hidden="true" />
                                {t("nav.terminal")}
                            </Link>
                        </Button>

                        {/* The way home to the hub, set apart from this app's own pages by its border and
                            the line that says what it is. The other apps are in the Apps chip. */}
                        <Button variant="outline" className="h-auto min-h-11 w-full justify-start py-2" asChild>
                            <a href={hubHref(HUB_URL)} onClick={() => setMobileMenuOpen(false)}>
                                <Home className="text-gm-lime h-4 w-4" aria-hidden="true" />
                                <span className="flex min-w-0 flex-col items-start leading-tight">
                                    <span>{t("nav.hub")}</span>
                                    <span className="text-gm-ink-dim text-xs font-medium whitespace-normal">
                                        {t("nav.hubHint")}
                                    </span>
                                </span>
                            </a>
                        </Button>

                        <Button
                            variant="ghost"
                            className="w-full justify-start"
                            onClick={() => {
                                openSponsor();
                                setMobileMenuOpen(false);
                            }}>
                            <Heart
                                className={`text-gm-gold h-4 w-4 ${isSupporter ? "fill-current" : ""}`}
                                aria-hidden="true"
                            />
                            {sponsorLabel}
                        </Button>

                        <Button asChild className="mt-2 w-full">
                            <Link href={learnHref} onClick={() => setMobileMenuOpen(false)}>
                                <Code className="h-4 w-4" aria-hidden="true" />
                                {t("nav.startLearning")}
                            </Link>
                        </Button>
                    </div>
                </div>
            )}

            {/* Debug Modal - only show in debug mode */}
            {env.NEXT_PUBLIC_DEBUG_MODE && (
                <>
                    {/* Debug Button - fixed position */}
                    <Button
                        onClick={() => setDebugModalOpen(true)}
                        variant="secondary"
                        size="icon"
                        className="fixed end-4 bottom-4 z-(--z-dropdown)"
                        aria-label="Debug menu">
                        <Settings className="h-4 w-4" aria-hidden="true" />
                    </Button>

                    {/* Debug Modal */}
                    <DebugModal
                        isOpen={debugModalOpen}
                        onClose={() => setDebugModalOpen(false)}
                        onNavigateToLevel={handleDebugNavigateToLevel}
                        onGiveMoney={handleDebugGiveMoney}
                        onUnlockAllLevels={handleDebugUnlockAllLevels}
                        onLockAllLevels={handleDebugLockAllLevels}
                        onResetProgress={handleDebugResetProgress}
                        onCompleteCurrentLevel={handleDebugCompleteCurrentLevel}
                        currentStage={currentStage}
                        currentLevel={currentLevel}
                        availableStages={[
                            "Intro",
                            "Files",
                            "Branches",
                            "Workflow",
                            "TeamWork",
                            "Merge",
                            "Reset",
                            "Stash",
                            "Advanced",
                            "Archaeology",
                            "Mastery",
                        ]}
                        availableLevels={{
                            Intro: [1, 2, 3, 4, 5],
                            Files: [1, 2, 3, 4, 5],
                            Branches: [1, 2, 3, 4, 5],
                            Workflow: [1, 2, 3, 4, 5],
                            TeamWork: [1, 2, 3, 4, 5],
                            Merge: [1, 2, 3, 4, 5],
                            Reset: [1, 2, 3, 4, 5],
                            Stash: [1, 2, 3, 4, 5],
                            Advanced: [1, 2, 3, 4, 5],
                            Archaeology: [1, 2, 3, 4, 5],
                            Mastery: [1, 2, 3, 4, 5],
                        }}
                    />
                </>
            )}

            {/* Language Selection Dialog */}
            <Dialog open={languageDialogOpen} onOpenChange={setLanguageDialogOpen}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle>{t("nav.language")}</DialogTitle>
                        <DialogDescription>{t("nav.selectLanguage")}</DialogDescription>
                    </DialogHeader>
                    <div className="mt-5 flex flex-col gap-2">
                        {LANGUAGES.map(lang => {
                            const isActive = language === lang.code;
                            return (
                                <Button
                                    key={lang.code}
                                    variant={isActive ? "default" : "outline"}
                                    onClick={() => handleLanguageSelect(lang.code)}
                                    aria-current={isActive}
                                    className="h-auto w-full justify-between py-3">
                                    <span className="flex flex-col items-start gap-0.5">
                                        <span className="font-bold">{lang.nativeName}</span>
                                        <span className="text-xs font-medium opacity-80">{lang.name}</span>
                                    </span>
                                    {isActive && <Check className="h-4 w-4" strokeWidth={3} aria-hidden="true" />}
                                </Button>
                            );
                        })}
                    </div>
                </DialogContent>
            </Dialog>
        </header>
    );
}
