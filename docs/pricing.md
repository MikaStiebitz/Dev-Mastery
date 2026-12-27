# Pricing: what stays free, what costs money

Dev Mastery stays a free way to learn. Money pays for the extra mile, never for the basics, and
never every month.

## The free tier (for good)

- **Git Mastery and SQL Mastery**, every level.
- Every **beginner and advanced course** in every other app, with its levels, hints, exam,
  certificate and achievements.
- The first levels of every Pro course, to try it.
- The **account**: progress sync across devices, leaderboard, classrooms for teachers and students.

## Dev Mastery Pro (one product, one-time)

`pro`: **15 €**, launch price **5 €** through the day in the Worker var `PRO_EARLY_BIRD_UNTIL` (for example
`2027-01-31`, the last launch day). The Pro page shows "launch price until …, then 15 €" and no struck-through
price. Prices include VAT. It unlocks, in every app:

| App      | Pro part (`pro` in the app's `app.config.ts`)          | Free levels |
| -------- | ------------------------------------------------------ | ----------- |
| Terminal | Processes and scripts                                  | 3           |
| Python   | Python Pro                                             | 3           |
| Rust     | Systems Rust                                           | 2           |
| Agentic  | MCP, skills and orchestration (the toolbox stays free) | 3           |
| Frontend | Modern CSS, and CSS battles 7 to 12                    | 3 / 6       |
| API      | Webhooks, GraphQL and the browser                      | 3           |
| Math     | University mathematics                                 | 2           |
| Robotics | Control, dynamics, planning                            | 3           |
| Network  | Services and security                                  | 3           |

That is about a fifth of all levels. A Pro course's exam needs Pro too. In Agentic Mastery, Pro also
opens the agent presets (`/presets/`): five starters are free, the rest of the library and the bundle
generator are Pro. On top: five Pro skins that
recolor every app (`packages/ui/src/styles/pro-skins.css`), the supporter badge in the hub, and every
supporter perk in Git and SQL Mastery (Barista look, coffee command), as if a supporter code was
redeemed.

The **AI tutor** is in every app, Git and SQL included: 30 questions a day with Pro, 2 answers for good on a
free account. Practice rounds, mock interviews, "you explain, I check", looking at the learner's own code and
the natural voice are Pro only (worker/README.md has the modes and what each counts). The natural voice costs
nothing to run: it is a download that speaks on the learner's computer (voice/README.md).

The locks only switch on once the Worker sells (a live Stripe key, see worker/README.md); until
then every level stays open.

GitHub sponsors from $8 a month get Pro granted by hand (worker/README.md, "Granting by hand"). The
old `hub-pass` grant still counts as Pro.

Nothing a learner already had for free before Pro moved behind it except the hardest course of the
apps above, and those apps were days old when Pro launched.

## Why one-time and not a subscription

| Platform               | Model                | Price (Dec 2026, list)                        |
| ---------------------- | -------------------- | --------------------------------------------- |
| Codecademy Pro         | subscription         | $19.99/month billed yearly, $39.99 monthly    |
| Boot.dev               | subscription         | $59/month or $399/year                        |
| Scrimba Pro            | subscription         | about $24.50/month billed yearly, $49 monthly |
| DataCamp               | subscription         | from about $14/month billed yearly (promo)    |
| freeCodeCamp, Exercism | free, donations      | 0                                             |
| **Dev Mastery**        | free tier + one-time | 15 € once for everything (5 € at launch)      |

- The subscription platforms sell a whole curriculum and career path; Dev Mastery is a set of focused,
  game-like apps. A monthly fee for that would feel like a toll, and the audience (students, school
  classes, hobbyists) is the most subscription-averse there is.
- The fully free platforms prove people will learn here without paying, which is why the beginner and
  advanced courses must stay free: they are what brings people in and what schools use.
- One price for everything, below one month of a competitor's subscription, is the simple "yes"
  for anyone who likes the apps. One product also means one page to explain it and no question
  about which pack covers what. The launch price rewards the first buyers.

## How it is sold

Stripe Checkout with **Stripe Managed Payments**: Sold through Link (a Stripe company) is the merchant of
record, so it collects and files VAT in the countries Stripe lists (Germany and the EU among them, Brazil not),
sends receipts and handles disputes. It is **not** the seller of record: Stripe's terms name the business as the
seller, so consumer law (withdrawal notice and button, /widerruf) is Mikkon Studios' duty. That costs more per sale than
plain Stripe, but for a one-person project selling small amounts across the EU, not having to do
OSS VAT returns is worth it. `STRIPE_MANAGED_PAYMENTS=false` switches to plain Stripe without
changing anything else.

Sources: [Codecademy Pro](https://try.codecademy.com/pro-demo),
[Boot.dev on alternatives](https://www.boot.dev/blog/education/code-academy-alternatives),
[Scrimba comparison 2026](https://scrimba.com/articles/best-online-coding-courses-and-classes-compared-2026/),
[DataCamp vs Codecademy](https://www.datacamp.com/blog/datacamp-vs-codecademy),
[Stripe Managed Payments](https://docs.stripe.com/payments/managed-payments/how-it-works).
Competitor prices change often; check before quoting them publicly.
