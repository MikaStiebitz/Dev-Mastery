/**
 * The hub's English strings, which are also the fallback and the source of the key type. German
 * (de.ts) must have exactly the same keys; src/test/translations.test.ts checks that.
 *
 * Product names (Git Mastery, SQL Mastery, Dev Mastery) and Git/SQL vocabulary stay as they are in
 * every language.
 */
export const en = {
    "meta.title": "Dev Mastery: learn Git, SQL and more by playing",
    "meta.description":
        "Browser games that teach real developer tools: type real Git commands, write real SQL against SQLite. Free, no install, no account needed.",

    "nav.label": "Main",
    "nav.games": "Games",
    "nav.source": "Source code",
    "nav.language": "Language",
    "nav.home": "Dev Mastery home",
    "nav.progress": "Progress",
    "nav.signIn": "Sign in",
    "nav.account": "Your account: {name}",

    "hero.lede":
        "Real commands, real databases, right in your browser. No install, no account. Pick a game and type your first command in seconds.",
    "hero.pick": "Pick a game",
    "hero.continue": "Continue {game}",
    "hero.allGames": "All games",

    "games.title": "Pick your game",
    "games.intro": "Every game runs on its own, here and on its own domain. Your account works in all of them.",
    "games.play": "Play {game}",
    "games.continue": "Continue {game}",
    "games.ownDomain": "Also at {domain}",
    "games.progressGit": "{count} levels cleared · {coins} coins",
    "games.progressSql": "{count} levels cleared · {stars} stars",
    "games.progressOne": "1 level cleared",
    "games.fresh": "Not started yet",

    "git.pitch":
        "Type real Git commands into a terminal and watch the commit graph react. Branch, merge, rebase and rescue without breaking anything.",
    "git.facts": "Terminal · commit graph · 7 languages · exam + certificate",
    "sql.pitch":
        "Real SQLite runs in your browser. Write queries, change tables and see every row the moment you press run.",
    "sql.facts": "SQLite in the browser · query editor · exam + certificate",
    "frontend.pitch":
        "Learn CSS and Tailwind v4 by writing it. Tasks are checked against the page the browser really renders, plus CSS battles scored by pixels, a component gallery and a final exam.",
    "frontend.facts": "Live preview · CSS and Tailwind v4 · CSS battles · exam + certificate",
    "terminal.pitch":
        "Learn the Linux shell in a terminal that lives in your browser. Navigate folders, chain commands with pipes, search with grep and find, set permissions, manage processes and write scripts. Every level checks what your commands did, not what you typed.",
    "terminal.facts": "Simulated Bash in the browser · files, pipes, permissions, scripts · 3 courses · exam + certificate",
    "python.pitch":
        "Real Python runs in your browser. Write programs from your first print to classes and generators, and every solution is checked by running it.",
    "python.facts": "Python in the browser · code editor · 3 courses · exam + certificate",
    "agentic.pitch":
        "Learn to prompt well and to work with coding agents without losing control: plan first, small steps, check the diff, MCP servers, skills and orchestration. Rewrite prompts, build real config files and spot the risky step.",
    "agentic.facts": "Prompting to orchestration · rubric and builder exercises · 3 courses · exam + certificate",

    "next.title": "Next in the cabinet",
    "next.intro": "The next apps on the way. They will live right here, at devmastery.org, with the same account.",
    "next.idea": "Coming",

    "progress.title": "Your progress",
    "progress.intro":
        "Every app in one place. Without an account this is what this browser saved; signed in, your account joins in, on every device.",
    "progress.total": "{count} levels cleared in {apps} apps",
    "progress.none": "Nothing played yet. Pick an app and type your first command.",
    "progress.fromDevice": "on this device",
    "progress.fromAccount": "in your account",
    "account.title": "Your account",
    "account.intro":
        "Optional, and one for every Mastery app. Sign in here once: SQL Mastery and the apps to come pick it up on this site.",
    "account.sharedNote": "Already have an account from Git Mastery or SQL Mastery? Sign in with it here.",
    "account.signedInAs": "Signed in as {name}",
    "account.adoptNote": "SQL Mastery and the apps to come use this sign-in on devmastery.org automatically.",
    "account.gitNote":
        "Git Mastery asks you to sign in there once more, so it can merge this device's progress with your account.",
    "account.refresh": "Refresh",
    "account.loading": "Loading your progress…",
    "account.offline": "Could not reach the server. Showing the progress on this device.",
    "account.signOutHint": "Signs you out on this site, in every app.",
    "account.disabled": "Accounts are not available in this build. Your progress stays in your browser.",

    "rules.title": "House rules",
    "rules.intro":
        "One arcade, one account. Play without signing in, or sign in once here to keep your progress on every device.",
    "rules.file": "house-rules.txt",
    "rules.1": "The games are free and ad-free.",
    "rules.2": "No account needed. Your progress stays in your browser.",
    "rules.3": "One optional account for every game, synced across devices.",
    "rules.4": "Open source: all the code is on GitHub.",
    "rules.repo": "View the code",

    "footer.tagline": "Learn developer tools by playing them.",
    "footer.nav": "Footer",
    "footer.imprint": "Legal notice",
    "footer.source": "Source code",

    "update.title": "New version available",
    "update.body": "Reload to get it. Your progress is kept.",
    "update.reload": "Reload",
    "update.dismiss": "Later",

    "notFound.title": "Game over",
    "notFound.body": "This page does not exist. Maybe it is a game that is not in the cabinet yet.",
    "notFound.home": "Back to the arcade",
} as const;

export type TranslationKey = keyof typeof en;
