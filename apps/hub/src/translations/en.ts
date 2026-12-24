import { certificatesEn } from "./certificates";
import { overviewEn } from "./overview";

/**
 * The hub's English strings, which are also the fallback and the source of the key type. German
 * (de.ts) must have exactly the same keys; src/test/translations.test.ts checks that.
 *
 * Product names (Git Mastery, SQL Mastery, Dev Mastery) and Git/SQL vocabulary stay as they are in
 * every language.
 */
export const en = {
    ...overviewEn,
    ...certificatesEn,
    "meta.title": "Dev Mastery: learn Git, SQL and more by playing",
    "meta.description":
        "Browser games that teach real developer tools: type real Git commands, write real SQL against SQLite. Free, no install, no account needed.",

    "nav.label": "Main",
    "nav.skip": "Skip to content",
    "nav.games": "Games",
    "nav.source": "Source code",
    "nav.language": "Language",
    "nav.home": "Dev Mastery home",
    "nav.progress": "Progress",
    "nav.signIn": "Sign in",
    "nav.account": "Your account: {name}",
    "nav.apps": "Apps",
    "nav.appsMenu": "All Mastery apps",
    "nav.appsTitle": "Pick an app",
    "nav.appsSoon": "Coming soon",
    "nav.appsPlayed": "Levels solved: {count}",
    "nav.appsNew": "Not started",
    "nav.github": "Source code on GitHub",

    "support.nav": "Support",
    "support.nav.tip": "Support Dev Mastery",
    "support.nav.supporter": "You support Dev Mastery. Thank you!",
    "support.title": "Support Dev Mastery",
    "support.lead":
        "Almost everything here is free and has no ads. One person builds the apps and pays for the domains and servers. If they helped you, a coffee keeps them going.",
    "support.hosting": "**Hosting:** domains, servers and the account backend for every app",
    "support.development": "**New apps and levels:** time to build the next one",
    "support.openSource": "**Source-available:** all the code stays readable on GitHub",
    "support.github": "GitHub Sponsors",
    "support.coffee": "Buy me a coffee",
    "support.note":
        "Entirely optional. All Git and SQL levels and the beginner and advanced courses stay free either way.",
    "support.dialog.close": "Close",
    "support.redeem.toggle": "I already support: enter my code",
    "support.redeem.label": "Your supporter code",
    "support.redeem.submit": "Redeem",
    "support.redeem.checking": "Checking…",
    "support.redeem.hint": "The code from your thank-you mail. It works in every Mastery app.",
    "support.redeem.error.invalid": "That code does not look right. Copy it once more from the mail.",
    "support.redeem.error.unsupported": "This browser cannot check the code. Try a current Chrome, Firefox or Safari.",
    "support.redeem.error.storage": "The code is fine, but this browser does not let us save it (private mode?).",
    "support.thanks.title": "Thank you for your support!",
    "support.thanks.title.named": "Thank you, {name}!",
    "support.thanks.lead": "You keep Dev Mastery going. Your code works in every Mastery app.",
    "support.thanks.more": "Want to give again?",
    "support.thanks.forget": "Forget my code on this device",
    "support.nudge.title": "Enjoying Dev Mastery?",
    "support.nudge.body.early":
        "You have solved {count} levels so far. If the apps help you, a small coffee keeps them going.",
    "support.nudge.body.late": "{count} solved levels: you clearly like it here. A small coffee keeps the apps going.",
    "support.nudge.later": "Maybe later",
    "support.nudge.already": "I already support",
    "support.nudge.note": "This question comes back rarely, and never while you play.",

    "hero.lede":
        "Real commands, real databases, right in your browser. No install, no account. Pick a game and type your first command in seconds.",
    "hero.pick": "Pick a game",
    "hero.continue": "Continue {game}",
    "hero.allGames": "All games",

    "games.title": "Pick your game",
    "games.intro": "Every game runs on its own, right here on devmastery.org. Your account works in all of them.",
    "games.play": "Play {game}",
    "games.continue": "Continue {game}",
    "games.ownDomain": "Also at {domain}",
    "games.levels.one": "1 level cleared",
    "games.levels.other": "{count} levels cleared",
    "games.coins.one": "1 coin",
    "games.coins.other": "{count} coins",
    "games.stars.one": "1 star",
    "games.stars.other": "{count} stars",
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
    "terminal.facts":
        "Simulated Bash in the browser · files, pipes, permissions, scripts · 3 courses · exam + certificate",
    "rust.pitch":
        "Think like the compiler. Predict what a program prints, find the line the borrow checker rejects and pick the fix; every wrong answer shows the real rustc message. No download, it works offline.",
    "rust.facts": "Ownership and borrowing puzzles · rustc messages · 3 courses · exam + certificate",
    "math.pitch":
        "From fractions to eigenvalues. Drag points and graphs in real coordinate systems, every task comes with fresh numbers and is checked by computing, and the calculator joins in once the math gets serious.",
    "math.facts": "Grade 5 to university · interactive graphs · calculator · 10 courses · exams + certificates",
    "python.pitch":
        "Real Python runs in your browser. Write programs from your first print to classes and generators, and every solution is checked by running it.",
    "python.facts": "Python in the browser · code editor · 3 courses · exam + certificate",
    "agentic.pitch":
        "Learn to prompt well and to work with coding agents without losing control: plan first, small steps, check the diff, MCP servers, skills and orchestration. Rewrite prompts, build real config files and spot the risky step.",
    "agentic.facts":
        "Prompting to orchestration · rubric and builder exercises · 4 courses · tool directory · exam + certificate",
    "robotics.pitch":
        "The theory behind robots, hands-on: pick resistors for real circuits, drive an H-bridge, rotate coordinate frames, steer a robot arm and solve its inverse kinematics, program a wheeled robot and tune a PID controller on a live simulation. A built-in calculator for the maths.",
    "robotics.facts":
        "Electronics to inverse kinematics and PID · live simulations · calculator · 3 courses · exam + certificate",
    "network.pitch":
        "Build networks in your browser: type commands into simulated routers and switches, plug in PCs, set up VLANs, trunks, OSPF, DHCP, ACLs and NAT, and watch the topology change. Every lab is checked against the live network, and subnetting drills train the maths until it is quick.",
    "network.facts":
        "Simulated router and switch consoles · live topology · subnetting drills · 3 courses · exam + certificate",
    "api.pitch":
        "Send real-looking HTTP requests to a practice server that lives in your browser. Read status codes, headers and JSON, log in with tokens, page through lists, handle retries and webhooks and ask for exactly the data you need with GraphQL. Tasks are checked against the server's data, and a hidden second dataset catches copied answers.",
    "api.facts": "Practice server in the browser · request and response side by side · 3 courses · exam + certificate",

    "next.title": "Next in the cabinet",
    "next.intro": "The next apps on the way. They will live right here, at devmastery.org, with the same account.",
    "next.idea": "Coming",

    "progress.title": "Your progress",
    "progress.intro":
        "Every app at a glance: how far you are, per difficulty, and what you played last. Without an account this is what this browser saved; signed in, your account joins in, on every device.",
    "progress.none": "Nothing played yet. Pick an app and type your first command.",
    "progress.fromDevice": "on this device",
    "progress.fromAccount": "in your account",
    "account.title": "Your account",
    "account.intro":
        "Optional, and one for every Mastery app. Sign in here once and you are signed in to every app on this site.",
    "account.sharedNote": "Already have an account from one of the apps? Sign in with it here.",
    "account.signedInAs": "Signed in as {name}",
    "account.adoptNote": "Every app on devmastery.org uses this sign-in automatically.",
    "account.gitNote":
        "If this device has Git Mastery progress that is not in your account yet, Git Mastery asks once how to combine them.",
    "account.refresh": "Refresh",
    "account.loading": "Loading your progress…",
    "account.offline": "Could not reach the server. Showing the progress on this device.",
    "account.signOutHint": "Signs you out on this site, in every app.",
    "account.disabled": "Accounts are not available in this build. Your progress stays in your browser.",
    "account.close": "Close",

    "rules.title": "House rules",
    "rules.intro":
        "One arcade, one account. Play without signing in, or sign in once here to keep your progress on every device.",
    "rules.file": "house-rules.txt",
    "rules.1": "Ad-free, and almost everything is free. Pro is an optional one-time purchase.",
    "rules.2": "No account needed. Your progress stays in your browser.",
    "rules.3": "One optional account for every game, synced across devices.",
    "rules.4": "Source-available: all the code is readable on GitHub.",
    "rules.repo": "View the code",

    "footer.tagline": "Learn developer tools by playing them.",
    "footer.nav": "Footer",
    "footer.imprint": "Legal notice",
    "legal.imprint.meta": "Legal notice",
    "legal.privacy.meta": "Privacy policy",
    "legal.terms.meta": "Pro terms",
    "footer.privacy": "Privacy",
    "footer.proTerms": "Pro terms",
    "footer.source": "Source code",

    "update.title": "New version available",
    "update.body": "Reload to get it. Your progress is kept.",
    "update.reload": "Reload",
    "update.dismiss": "Later",

    "notFound.meta": "Page not found",
    "notFound.title": "Game over",
    "notFound.body": "This page does not exist. Maybe it is a game that is not in the cabinet yet.",
    "notFound.home": "Back to the arcade",
    "nav.pro": "Pro",
    "nav.pro.tip": "Dev Mastery Pro",
    "nav.pro.owned": "You have Dev Mastery Pro. Thank you!",

    "pro.page.meta": "Dev Mastery Pro",
    "pro.back": "Back to where you were",
    "pro.kicker": "One purchase, every app",
    "pro.title": "Dev Mastery Pro",
    "pro.lead":
        "Every level in Git and SQL Mastery and the first courses of every app stay free. Pro gives you an AI tutor for when you are stuck, opens the hardest courses and brings skins to every app. You pay once, no subscription.",
    "pro.highlight.ai.title": "AI tutor",
    "pro.highlight.ai.body": "Hints, practice rounds and conversations, in every app",
    "pro.highlight.courses.title": "10 pro courses",
    "pro.highlight.courses.body": "The hardest course of each app with its exam, and GitHub and Actions in Git",
    "pro.highlight.skins.title": "5 skins",
    "pro.highlight.skins.body": "They recolor every app",
    "pro.highlight.badge.title": "Supporter badge",
    "pro.highlight.badge.body": "Shows in the hub that you back Dev Mastery",
    "pro.buy.title": "Get Pro",
    "pro.ai.kicker": "New with Pro",
    "pro.ai.title": "A tutor for when you are stuck",
    "pro.ai.lead":
        "The tutor knows which level you are on and what you just tried. It gives you the next small step, never the finished solution, so you still solve it yourself.",
    "pro.ai.point.hint": "A hint that fits your last attempt",
    "pro.ai.point.explain": "The task explained another way",
    "pro.ai.point.plan": "A practice plan from your progress, with links to the right levels",
    "pro.ai.point.chat": "A chat on every page, in Git and SQL Mastery too. Type or dictate",
    "pro.ai.point.language": "Answers in the language you ask in",
    "pro.ai.point.limit": "30 questions a day",
    "pro.ai.demo.label": "What it looks like (example)",
    "pro.ai.demo.listen": "Hear it",
    "pro.ai.demo.pause": "Pause",
    "pro.ai.demo.voice": "This is the natural AI voice that runs on your computer with Pro.",
    "pro.ai.demo.you": "You",
    "pro.ai.demo.tutor": "Tutor",
    "pro.ai.demo.question": "I ran git commit but it says: nothing added to commit.",
    "pro.ai.demo.answer":
        "Git only commits what is in the staging area. Run git status and look at the files listed in red. Which command moves them there?",
    "pro.practice.title": "Practise with the tutor",
    "pro.practice.lead": "All of this comes with Pro and works in every app.",
    "pro.practice.round.title": "Practice rounds",
    "pro.practice.round.body":
        "Five questions on your level, or on what was hard for you. What you missed comes back after one, three and seven days.",
    "pro.practice.interview.title": "Mock job interview",
    "pro.practice.interview.body":
        "Five questions like the ones in a real interview. Then the tutor tells you what went well and what to practise.",
    "pro.practice.teach.title": "You explain, the tutor checks",
    "pro.practice.teach.body": "Explain a topic in your own words. The tutor asks where something is missing.",
    "pro.practice.code.title": "Your own code",
    "pro.practice.code.body":
        "Paste code or an error message from your project. The tutor explains what is going wrong.",
    "pro.practice.talk.title": "Talking",
    "pro.practice.talk.body":
        "Ask out loud, hear the answer, ask on. The tutor listens again after each answer, in the mock interview too.",
    "pro.practice.voice.title": "Natural voice",
    "pro.practice.voice.body":
        "An AI voice in 31 languages that runs on your computer. Download 160 MB once and it stays in your browser.",
    "pro.courses.title": "Pro courses in ten apps",
    "pro.courses.note": "The first levels of every pro course stay free, so you can try them first.",
    "pro.app.git": "GitHub and Actions, from lesson 4",
    "pro.app.terminal": "Processes and scripts, from level 4, and its exam",
    "pro.app.python": "Python Pro, from level 4, and its exam",
    "pro.app.rust": "Systems Rust, from level 3, and its exam",
    "pro.app.agentic": "MCP, skills and orchestration, from level 4, and its exam",
    "pro.app.frontend": "Modern CSS from level 4 with its exam, and CSS battles 7 to 12",
    "pro.app.api": "Webhooks, GraphQL and the browser, from level 4, and its exam",
    "pro.app.math": "University mathematics, from level 3, and its exam",
    "pro.app.robotics": "Control, dynamics and planning, from level 4, and its exam",
    "pro.app.network": "Services and security, from level 4, and its exam",
    "pro.skins.title": "Skins for every app",
    "pro.skins.lead": "Try them on right here. With Pro your skin stays, in every app.",
    "pro.free.title": "Stays free",
    "pro.free.git": "Git Mastery and SQL Mastery, every level",
    "pro.free.courses": "The beginner and advanced courses in every app, with their exams and certificates",
    "pro.free.account": "Your account, progress sync and the leaderboards",
    "pro.plus.title": "With Pro on top",
    "pro.plus.ai": "The AI tutor in every app, with practice rounds, mock interviews and talking",
    "pro.plus.courses": "The pro course of each app, with its exam and certificate",
    "pro.plus.certificates": "A public page for each certificate, to share or add to LinkedIn",
    "pro.plus.presets": "Agent presets: the full library and the bundle generator in Agentic Mastery",
    "pro.plus.skins": "Five skins and the supporter badge",
    "pro.plus.perks": "The supporter perks in Git and SQL Mastery: the Barista look, the coffee command and the rest",
    "pro.faq.title": "Quick questions",
    "pro.faq.once.q": "Is it a subscription?",
    "pro.faq.once.a": "No. You pay once and keep Pro, on every device you are signed in on.",
    "pro.faq.refund.q": "What if it is not for me?",
    "pro.faq.refund.a": "Write to {email} within 14 days and you get the full price back, no reason needed.",
    "pro.faq.try.q": "Can I try the tutor first?",
    "pro.faq.try.a": "Yes. With a free account it answers two questions for you.",
    "pro.faq.voice.q": "Does the natural voice run on a phone?",
    "pro.faq.voice.a":
        "No, it needs a reasonably fast computer. On a phone the best voice your device has reads aloud. Everything else works there just the same.",
    "pro.faq.pay.q": "How do I pay?",
    "pro.faq.pay.a": "Checkout runs through Link, Stripe's payment service. We never see your card details.",
    "pro.faq.free.q": "Does Git Mastery stay free?",
    "pro.faq.free.a":
        "Yes. Every Git and SQL level stays free. Only the extra course GitHub and Actions is Pro from lesson 4, plus the tutor and the skins.",
    "pro.cta.title": "Ready?",
    "pro.cta.body":
        "With Pro you get the tutor and the hardest courses, and you help new apps and levels get built here.",
    "pro.cta.button": "Get Pro",
    "pro.help": "Questions about a purchase? Write to {email}.",
    "pro.legal": "The {terms} apply to the purchase. How we handle data: {privacy}.",
} as const;

export type TranslationKey = keyof typeof en;
