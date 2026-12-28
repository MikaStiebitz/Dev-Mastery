# Paid course content

The paid Pro levels of a course that has moved are not in this repository. They live in the private
repository `dev-mastery-pro`, are built into one module per course, stored in a private R2 bucket and
given to accounts with Pro by the account Worker. So far: Rust Mastery, "Systems Rust".

## How it fits together

| Where | What |
| --- | --- |
| `apps/rust-mastery/src/content/proPaid.ts` | A stub per paid level: id, title, summary. |
| `dev-mastery-pro`, `packs/<app>/<course>/` | The levels (`src/index.ts` exports `levels`) and their translations (`src/locales`). |
| `packages/account/tools/pack.mjs` | Builds a pack folder into `pro/dist/packs/<app>/<course>.js`. |
| `GET /v1/content/:app/:course` (`worker/src/contentRoutes.ts`) | Hands the module to an account with Pro. |
| `packages/account/src/proPack.ts`, `ui/ProContent.tsx` | Loads it, keeps it for offline play, fills the stubs. |

## Working on paid content

Check the private repository out at `pro/` in this repository's root (it is git-ignored):

```bash
git clone <private repository> pro
npm run test:run -w rust-mastery          # now checks the paid levels too
npm run i18n -- sync pro/packs/rust/pro   # after changing an English text; then todo / apply
node packages/account/tools/pack.mjs pro/packs/rust/pro
```

A push to the private repository's `main` builds, tests and uploads the pack.

## Rules

- A new paid level needs its stub here (same id, title, summary and order) and its content there.
  The Worker catalog (`worker/src/catalogs`) lists the id as for any level.
- Upload the pack before the app that knows the new stub is deployed. The app downloads again when
  its copy lacks a level.
- What was public once stays in the git history and in forks. Only new or changed content is kept
  back for good.
