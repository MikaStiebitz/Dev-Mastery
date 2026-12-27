# Adding a new Mastery app

Every Mastery app (Terminal, API, Frontend, Python, Rust, Agentic, …) is its own Next.js static
export in `apps/<id>-mastery`, served on its own path under the hub (`devmastery.org/<id>/`). What
they all do the same way lives in **`@mastery/app`** (`packages/app`). What makes an app that app
(the engine that checks a command, or the lesson and quiz screens of a content app) stays in the app.

| Need                                           | Where it comes from                                          |
| ---------------------------------------------- | ------------------------------------------------------------ |
| Listed on the hub, in every app switcher       | `packages/app/src/registry.ts` (`MASTERY_APPS`)              |
| Courses in three tiers, levels, unlocking      | `defineApp` (`@mastery/app/defineApp`) + `progress.ts`       |
| Progress on the device, queued for the account | `createProgressStore` (`@mastery/app/store`)                 |
| Account: sign-in dialog, background sync       | `@mastery/account` (`AuthProvider`, `AccountDialog`)         |
| One sign-in under the hub                      | `adoptHubSession` (`@mastery/app/hubSession`)                |
| Level question on the first visit, on any page | `<PlacementDialog>` (`@mastery/app/PlacementDialog`)         |
| Offline and install                            | `@mastery/pwa` (see its README)                              |
| Achievements, certificates                     | `achievementStates`, `courseCertificate` (`@mastery/app`)    |
| Share cards                                    | `@mastery/ui/share` (`ShareDialog`, `ShareTrigger`)          |
| Classes                                        | `@mastery/account/classes` (`?app=<id>` on the class routes) |
| Way back to the hub, app switcher              | `<AppSwitcher>`, `<HubLink>` (`@mastery/app`)                |
| Arcade look, buttons, menus, dialogs           | `@mastery/ui` (`tokens.css`, `button`, `menu`, `dialog`)     |
| Seven languages ([how](./translations.md))     | `@mastery/i18n/createI18n`; framework strings are built in   |
| "New version" notice without a service worker  | `useUpdateAvailable` (`@mastery/app/updateCheck`)            |

SQL Mastery is the reference app: its save format is the framework's, and its account wiring
(`src/lib/accountSync.ts`, `src/components/account/AccountRoot.tsx`) is what the steps below
describe. Git Mastery is older and keeps its own ledger, sign-in and progress model; only its
navigation uses the framework.

## 1. Register the app

In `packages/app/src/registry.ts` the app most likely exists already as `status: "soon"` (that is
what puts it on the hub as an empty slot). When it ships:

```ts
{
    id: "terminal",
    status: "live",
    // ...
    progress: { key: "terminal-mastery-progress", format: "levels" },
    accountApp: "terminal",
}
```

The progress key is `defineApp`'s default (`<id>-mastery-progress`). `accountApp: null` keeps the
account out until the Worker knows the app (step 6).

## 2. Describe the app with `defineApp`

`apps/terminal-mastery/src/app.config.ts`:

```ts
import { defineApp } from "@mastery/app/defineApp";

export const terminalApp = defineApp({
    id: "terminal",
    name: "Terminal Mastery",
    brand: { icon: "terminal", palette: "palette-terminal" },
    courses: [
        {
            id: "beginner",
            tier: "beginner",
            title: { en: "Shell basics", de: "Shell-Grundlagen" },
            levels: [
                { id: "pwd-and-ls", title: { en: "Where am I?", de: "Wo bin ich?" } },
                { id: "cd", title: { en: "Moving around", de: "Navigieren" } },
            ],
        },
        {
            id: "advanced",
            tier: "advanced",
            title: { en: "Pipes", de: "Pipes" },
            levels: [
                /* ... */
            ],
        },
        {
            id: "pro",
            tier: "pro",
            title: { en: "Scripting", de: "Skripte" },
            levels: [
                /* ... */
            ],
        },
    ],
    placement: {
        questions: [
            {
                id: "pipes",
                prompt: { en: "What does `ls | wc -l` print?", de: "Was gibt `ls | wc -l` aus?" },
                answers: [
                    { label: { en: "No idea", de: "Keine Ahnung" }, tier: "beginner" },
                    { label: { en: "The number of entries", de: "Die Anzahl der Einträge" }, tier: "advanced" },
                ],
            },
        ],
    },
    achievements: [
        {
            id: "first-command",
            title: { en: "Hello, shell", de: "Hallo, Shell" },
            description: { en: "…", de: "…" },
            rule: { kind: "levels", count: 1 },
        },
        {
            id: "beginner-done",
            title: { en: "…", de: "…" },
            description: { en: "…", de: "…" },
            rule: { kind: "course", course: "beginner" },
        },
    ],
    exams: [{ course: "beginner", passPercent: 70 }],
});
```

Rules `defineApp` enforces when the module loads (so a test fails, not a learner's session):
course and level ids are lowercase slugs, unique, and **never renamed** (saves, accounts and classes
key on them; add a new level instead of renaming one). A course requires the one before it unless it
says `requires: null` or names another.

**Content apps** (Agentic Mastery: prompting, agentic coding, MCP servers, skills, orchestration)
need no engine. Give levels `kind: "lesson"` or `kind: "quiz"`; complete a lesson with 3 stars when
it was read to the end, a quiz with `starsFor(wrongAnswers)`. Link lists and setup recommendations
are just lesson content.

## 3. Progress

```ts
// src/lib/progress.ts
import { createProgressStore } from "@mastery/app/store";
import { terminalApp } from "~/app.config";
import { ACCOUNT_API_URL } from "~/env";

export const progressStore = createProgressStore(terminalApp, { accountsEnabled: ACCOUNT_API_URL.length > 0 });
```

In components: `useAppProgress(progressStore)` for the save, `progressStore.complete(levelId, starsFor(mistakes))`
when a level is solved, and the pure helpers from `@mastery/app/progress`: `isLevelUnlocked`,
`nextOpenLevel`, `continueLevel`, `summarize`. Never write the save yourself.

## 4. Account (optional, recommended)

```tsx
// src/components/account/AccountRoot.tsx
import { AuthProvider } from "@mastery/account/AuthProvider";
import { AccountDialogProvider } from "@mastery/account/AccountDialog";
import { adoptHubSession } from "@mastery/app/hubSession";

// Under the hub, a sign-in made on devmastery.org carries over.
if (typeof window !== "undefined") adoptHubSession("terminal", progressStore.session);

<AuthProvider
    baseUrl={ACCOUNT_API_URL}
    app="terminal"
    appName="Terminal Mastery"
    progress={progressStore.source}
    outbox={progressStore.outbox}
    language={language}>
    <AccountDialogProvider>{children}</AccountDialogProvider>
</AuthProvider>;
```

The engine uploads what the store queued, merges the account's levels into the device on sign-in
(higher stars, earlier time) and never deletes anything silently.

The account dialog already brings Google sign-in, "forgot password", the email address and
"restore purchases". Paid content is Dev Mastery Pro, one product for every app (prices and the free
tier: [pricing.md](pricing.md)). Mark the app's Pro course in `app.config.ts`; its first levels stay
free to try:

```ts
pro: [{ course: "pro", freeLevels: 3 }],
```

Then put the level and exam routes behind the shared lock, inside the app's page frame (see
`src/components/account/ProFrame.tsx` in any app), and show the note under the course:

```tsx
<ProFrame locked={terminalApp.isProLevel(id)}>
    <LevelView levelId={id} />
</ProFrame>

<ProCourseNote freeLevels={terminalApp.proFreeLevels(course.id)} />
```

The lock links to devmastery.org/pro, where Pro is bought. Git and SQL Mastery have no Pro levels.
For your own checks, `useProAccess()` from `@mastery/account/Pro`.

## 5. Navigation, placement, achievements

- Navbar: `<AppSwitcher current="terminal" language={language} hubUrl={HUB_URL} />` next to the
  logo. Footer: `<HubLink language={language} hubUrl={HUB_URL} />`. `HUB_URL` is
  `process.env.NEXT_PUBLIC_HUB_URL` ("/" in the build under the hub, empty on an own domain, which
  links to https://devmastery.org).
- Keep the bar to labelled destinations; put everything else in a `Menu` from `@mastery/ui/menu`
  with labelled entries (see Git Mastery's "More" menu).
- First visit: mount `<PlacementDialog store={progressStore} language={language} levelHref={id => \`/levels/${id}/\`} Link={Link} />`once in the root layout (a small client component, like`PlacementRoot`in Rust Mastery), so it asks "what is your
level?" on whatever page a new learner lands on.`<PlacementCard>` is the same question inline.
- Achievements: `achievementStates(app, progress)`; after a completion, `newlyEarned(app, before, after)`
  says what to celebrate. Certificates: `courseCertificate(app, progress, course)`; draw the card with
  `@mastery/ui/share`.
- Tailwind only scans the app: add `@source "../../../../packages/app/src";` (and `ui`, `account`)
  to the app's `globals.css`, and `@mastery/app` to `transpilePackages` in `next.config.js`.

## 6. The account Worker (deploy needed)

Progress for every app but Git goes through `/v1/apps/:app/*`. The Worker only stores levels it
knows:

1. `worker/src/catalogs/terminal.ts`: `export const TERMINAL_LEVEL_IDS = [...]` in teaching order
   (a test should compare it with the app config, like `worker/test/apps.test.ts` does for SQL).
2. `worker/src/apps.ts`: add `["terminal", { id: "terminal", levelIds: new Set(TERMINAL_LEVEL_IDS), levels: TERMINAL_LEVEL_IDS }]`
   to `APPS`. Classes for the app work from then on (`?app=terminal`).

No migration: `app_progress` and `app_cursor` take any app id. After `main` is pushed:
`cd worker && npx wrangler deploy` (with a D1 backup first if a migration is part of the change).

## 7. Serving it under the hub

1. Build with a base path: `TERMINAL_MASTERY_BASE_PATH=/terminal` (copy `apps/sql-mastery/next.config.js`).
2. `apps/terminal-mastery/wrangler.hub.jsonc` with routes `devmastery.org/terminal` and
   `devmastery.org/terminal/*` (copy SQL's; `apps/hub/src/test/deploy.test.ts` checks every live app).
3. A job in `.github/workflows/deploy-hub.yml` (build, `stage-subpath.mjs apps/terminal-mastery terminal --indexable`,
   deploy). Add `--indexable` for an app without a domain of its own: without it the copy sends `noindex`
   and Google drops every page (a test checks this against the registry). Also put
   `alternates: { canonical: "./" }` in the root layout, so each page names itself as canonical.
   The `metadata` title of a page is English for everyone; `<PageTitle id="…" />` beside the page's
   content translates the browser tab (a test asks for one on every page).
   Also the app in `.github/scripts/changed-areas.sh` and a CI job in `ci.yml`.
4. A palette for its cabinet in `apps/hub/src/styles/palettes.css` (`.palette-terminal`, with
   `--cabinet-accent` and the ink that reads on it), a demo of its own for the big screen in
   `apps/hub/src/components/home/demos/` (a test asks for one per live app; `parts.tsx` explains how
   they are built) and a pitch in `apps/hub/src/lib/games.ts` and `translations/home.ts`, two lines at
   most. Its tile on the wall comes from the registry.

## Checklist

- [ ] Registry entry `live`, with `progress` and `accountApp`
- [ ] Seven languages: `src/locales/` with its catalogs and README, and `src/test/translations.test.ts`
      (copy Terminal Mastery's; `npm run i18n -- sync <app>`, see [translations](./translations.md))
- [ ] `defineApp` config with beginner, advanced and pro courses
- [ ] Progress store, account root with `adoptHubSession`
- [ ] App switcher in the bar, hub link in the footer, `<PlacementDialog>` in the root layout
- [ ] Worker catalog + `APPS` entry, Worker deployed
- [ ] `wrangler.hub.jsonc`, deploy job, CI area, hub palette
- [ ] `npm run typecheck` and `npm run test:run` green
