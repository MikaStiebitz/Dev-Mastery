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

    "next.title": "Next in the cabinet",
    "next.intro": "Ideas for the next games. They will live right here, at devmastery.org.",
    "next.idea": "Idea",
    "next.terminal": "Shell basics: files, pipes, permissions, and the commands you use every day.",
    "next.regex": "Build patterns until they match, one test string at a time.",

    "rules.title": "House rules",
    "rules.intro":
        "One arcade, one account. Play without signing in, or sign in once per game to keep your progress on every device.",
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
