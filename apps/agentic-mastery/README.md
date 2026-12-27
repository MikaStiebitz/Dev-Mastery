# Agentic Mastery

Prompting, agentic coding, MCP servers, skills and orchestration, learned with interactive exercises. Built on `@mastery/app` (see `docs/new-app.md`). Served at `devmastery.org/agentic`.

```bash
npm run dev -w agentic-mastery        # http://localhost:3009
npm run test:run -w agentic-mastery   # content checks, exercise UI tests, share/palette checks
```

## Content

- Five courses in `src/content/{beginner,advanced,pro,toolbox,review}.ts`. The first three are named after their tier; `toolbox` ("The agent toolbox", advanced tier, opens after Advanced) covers choosing an agent, popular MCP servers, skills, plugins, hooks and headless/CI runs. `review` ("Reviewing AI code", advanced tier, Dev Mastery Pro from level 4, open without a prerequisite) practises checking an agent's changes, mostly with the `diff` exercise. Achievement "Human in the loop" means the first three, so a new course never takes it away. Level kinds: `lesson`, `quiz` and `exercise` (rewrite, builder, spot, diff, order, match). Texts are `L(en, de)`, the other five languages are in `src/locales` (see `docs/translations.md`).
- Level ids and course ids are permanent: saves, accounts and the Worker key on them. A new level needs its id in `worker/src/catalogs/agentic.ts` (`src/test/worker-catalog.test.ts` fails otherwise).
- `src/test/content.test.ts` is the authoring contract: every rubric passes its model answer and fails the weak prompt, every builder's `ok` options form a valid file and every wrong option is rejected by the validator, every exercise has a solution, de and en exist everywhere. `src/test/exercises.test.tsx` solves every exercise through the real UI.
- Rewrite exercises are graded by `lib/rubric.ts` (lowercase, accent-folded substring and regex rules, no AI call). The rules sit in `src/content/rubrics.ts` (lowercase, English and German words), the words of the other five languages in `src/content/rubricPatterns/`; `src/test/rubric/` holds prompts that must pass or fail in each. Builders (`lib/builders.ts`) assemble a real file from picks and run a real validator (`mcpServers` JSON, SKILL.md frontmatter).
- `/directory/` (`src/content/directory.ts`, `src/lib/directory.ts`): popular agents, MCP servers, skills, plugins and where to find more, with search, type/topic filters and `?kind=&topic=&q=` links. Only official sources; `DIRECTORY_CHECKED` is shown on the page. Re-check links, install lines and the order when touching it (`src/test/directory.test.ts` checks shape, not that links work).
- Facts about tools (permission modes, MCP spec revision, skills format) change. Each lesson links its official sources; re-check them when a course is touched.

## Look

Palette "Aurora" (`--color-gm-*` in `src/styles/theme.css`; deep teal ground, orchid signature, green for "go"). The share card palette in `src/lib/share/palette.ts` is a hex copy, kept in step by `src/test/app.test.ts`. `themeColor`, manifest and `public/icon*.png` follow the same colours.

## Not wired on purpose

- Exam results sync through the account's extras (`src/lib/extrasSync.ts`); the name on a certificate stays on the device.
- No funnel events and no classes UI yet (the Worker already accepts `?app=agentic` classes).
