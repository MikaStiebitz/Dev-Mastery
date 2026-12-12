# Math Mastery

Math from grade 5 to the first year of university, at devmastery.org/math.

- 10 courses, 89 levels: numbers, fractions, basic geometry, algebra, functions, geometry and trig,
  statistics, calculus, linear algebra, university topics.
- Tasks are generated with fresh numbers each time and graded by computing, not by comparing text.
  `2(x+1)` and `2x+2` are the same answer.
- Interactive coordinate systems: set points, steer graphs with sliders, a plotter for up to four
  functions. A scientific calculator opens from the algebra course on.
- Formula sheet, one exam per course, certificates, progress on the device with optional account sync.

## Work on it

```sh
npm run dev -w math-mastery          # http://localhost:3010
npm run test:run -w math-mastery     # content checks run every generator with 120 seeds
MATH_SEEDS=800 npm run test:run -w math-mastery   # the deeper run
```

Content lives in `src/content/<course>.ts`. Level ids are permanent: the Worker keeps a copy in
`worker/src/catalogs/math.ts` (a parity test fails when the two differ) and the hub's catalog is
regenerated with `npm run sync:catalog -w dev-mastery-hub`.

The expression parser (`src/lib/math/expr.ts`) never calls `eval`. A slider named like a constant
(`e` in `a(x-d)^2+e`) wins over the constant.
