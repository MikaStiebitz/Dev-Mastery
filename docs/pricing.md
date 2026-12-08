# Pricing: what stays free, what costs money

Dev Mastery stays a free way to learn. Money pays for the extra mile, never for the basics, and
never every month.

## The free tier (for good)

- Every **beginner and advanced course** in every app, with its levels, hints, exam and achievements.
- The **account**: progress sync across devices, leaderboard, classrooms for teachers and students.
- The **printable certificate** after an exam (the one the apps already make).
- Supporter cosmetics stay a thank-you for sponsors, as today.

## Paid, one-time

| Product                                      | Price                  | What it unlocks                                                                      |
| -------------------------------------------- | ---------------------- | ------------------------------------------------------------------------------------ |
| Pro course (`pro:<app>`)                     | 12 €                   | The pro course of one app, with its exam                                             |
| Verified certificate (`cert:<app>:<course>`) | 6 €                    | A certificate with a public check link, per course                                   |
| **Hub-Pass** (`hub-pass`)                    | 29 € (19 € early bird) | Every pro course and every verified certificate, in every app, including future apps |
| Teacher plan (`teacher`)                     | 49 € per school year   | Every pro course for the teacher, plus the teacher extras that come later            |

GitHub sponsors from $8 a month get the Hub-Pass granted by hand (worker/README.md, "Granting by hand").

The clear limits of the free tier: pro courses, their exams, and certificates someone else can verify.
Nothing a learner already has today moves behind the paywall.

## Why one-time and not a subscription

| Platform               | Model                | Price (Dec 2026, list)                        |
| ---------------------- | -------------------- | --------------------------------------------- |
| Codecademy Pro         | subscription         | $19.99/month billed yearly, $39.99 monthly    |
| Boot.dev               | subscription         | $59/month or $399/year                        |
| Scrimba Pro            | subscription         | about $24.50/month billed yearly, $49 monthly |
| DataCamp               | subscription         | from about $14/month billed yearly (promo)    |
| freeCodeCamp, Exercism | free, donations      | 0                                             |
| **Dev Mastery**        | free tier + one-time | 12 € per pro course, 29 € for everything      |

- The subscription platforms sell a whole curriculum and career path; Dev Mastery is a set of focused,
  game-like apps. A monthly fee for that would feel like a toll, and the audience (students, school
  classes, hobbyists) is the most subscription-averse there is.
- The fully free platforms prove people will learn here without paying, which is why the beginner and
  advanced courses must stay free: they are what brings people in and what schools use.
- One price for everything (the Hub-Pass) at about one month of a competitor's subscription is the
  simple "yes" for anyone who likes the apps. The single course at 12 € is the small yes for someone
  who only wants SQL. The early-bird price rewards the first buyers and creates a launch moment.
- Schools budget per year and need an invoice, hence the teacher plan as a yearly one-time payment.

## How it is sold

Stripe Checkout with **Stripe Managed Payments**: Stripe is the merchant of record, so it collects
and files VAT in every country, sends receipts and handles disputes. That costs more per sale than
plain Stripe, but for a one-person project selling small amounts across the EU, not having to do
OSS VAT returns is worth it. `STRIPE_MANAGED_PAYMENTS=false` switches to plain Stripe without
changing anything else.

Sources: [Codecademy Pro](https://try.codecademy.com/pro-demo),
[Boot.dev on alternatives](https://www.boot.dev/blog/education/code-academy-alternatives),
[Scrimba comparison 2026](https://scrimba.com/articles/best-online-coding-courses-and-classes-compared-2026/),
[DataCamp vs Codecademy](https://www.datacamp.com/blog/datacamp-vs-codecademy),
[Stripe Managed Payments](https://docs.stripe.com/payments/managed-payments/how-it-works).
Competitor prices change often; check before quoting them publicly.
