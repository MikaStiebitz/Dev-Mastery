# Robotics Mastery

The theory behind robots, hands-on: electronics, the maths of frames and arms, and control. Built on `@mastery/app` (see `docs/new-app.md`). Served at `devmastery.org/robotics`.

```bash
npm run dev -w robotics-mastery        # http://localhost:3011
npm run test:run -w robotics-mastery   # content checks, every exercise solved in the UI, model tests
```

## Content

- Three courses in `src/content/{beginner,advanced,pro}.ts`: electronics (Ohm, dividers, LEDs, PWM, H-bridge, ADC, batteries), maths and kinematics (trig, rotations, homogeneous transforms, FK, IK, differential drive), control (PID, Jacobian, trajectories, torque, sensor fusion, planning). Every string is `{ en, de }`.
- Exercise kinds: numeric (with the calculator from the Advanced course on), circuit (pick E12 resistors), PWM, H-bridge, frame, arm (sliders or typed angles), differential drive, PID tuning, complementary filter, order, match.
- The maths lives in `src/lib/robotics.ts` and the calculator in `src/lib/calc.ts` (own parser, no `eval`). Grading is in `src/lib/exercises.ts`.
- Level and course ids are permanent. A new level needs its id in `worker/src/catalogs/robotics.ts` too (`src/test/worker-catalog.test.ts` fails otherwise).
- `src/test/content.test.ts` checks that every exercise is solvable (E12 choice exists, IK target reachable, PID and filter references pass and the start values do not) and recomputes the typed-in answers from the models. `src/test/exercises.test.tsx` solves every exercise through the real UI. Drive levels need a reference program in `src/test/solutions.ts`.

## Look

Palette "Leiterplatte" (circuit-board green, signal yellow, mint) in `src/styles/theme.css`. The share-card palette in `src/lib/share/palette.ts` and the hub's `.palette-robotics` are copies, so change all three together.

## Not wired yet

No funnel events and no classes UI (the Worker already accepts `?app=robotics` classes).
