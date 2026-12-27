# Translating Robotics Mastery

The app teaches robotics to people who like to build and calculate: 20 beginner levels on electronics, an
advanced course on geometry and robot arms, a pro course on control, dynamics and planning. Readers know school
maths, no engineering. A level is a lesson, a quiz, a calculation or a drawing to operate. The technical words
are in the robotics section of docs/translation-glossary: use exactly one word per part.

## Words that are buttons and labels

- `arm.move` ("Move and check") is what "press Move" means in "No sliders this time …": use its first word.
- `calc.deg` and `calc.rad` are the keys DEG and RAD. Texts name them ("the DEG/RAD switch"), so they stay.
- `bridge.s1` to `bridge.s4` keep the names S1 to S4, which are printed in the drawing.
- The lesson words for overshoot, rise time, settling time, setpoint and duty cycle are also the labels
  `pid.overshoot`, `pid.rise`, `pid.settling`, `pid.setpoint` and `pwm.duty`. Keep them the same.
- Short labels: `kind.order` is "put in order", `kind.match` and `match.right` are about pairs, `kind.diffdrive`
  and `drive.run` are the robot driving, `number.given` heads the known values, `calc.clear` is the AC key.

## What stays as it is

- HIGH, LOW, GPIO, PWM, ADC, LED, MOSFET, IMU, LiDAR, SLAM, PID, E12, Arduino, ESP32 and the frames W and T.
  The glossary decides about words such as setpoint, windup, encoder and pull-up.
- Letters in formulas: U, I, R, P, Uf, Kp, θ1, L1, x, b, v, ω. U is voltage, also where a school book writes V;
  V is only the unit. Units stay symbols (mA, kΩ, rpm, N·s/m, °), and code in backticks stays code.

## Numbers and points

- Spanish, Portuguese and Turkish write 3,3 V and, like German, points with a semicolon: (1,5; 0). Persian and
  Hindi keep 3.3 V and (1.5, 0) with the digits 0 to 9. A test looks for the wrong decimal sign.
- Calculations in backticks may follow the German one: `343*0,0058/2`. The calculator reads both.
- Lines of the formula sheet that stand in code type keep the decimal point in every language.
- Values without words ("4.5 V") are not in the catalog; the app writes them the way your language does.

## Markup

- `` `code` `` and `**bold**`, nothing else. No `$…$`: formulas are plain characters such as θ², √ and ≈.
- `{name}` in interface texts is filled in. `{px}; {py}` is a point and keeps its semicolon.
- Formulas with words ("runtime ≈ capacity / current") are texts. Keep operators, line breaks and runs of spaces,
  because they align the columns. Join words of one name with `_`, as in U_supply.
- Texts that explain code ("pressed pulls it LOW") are comments in a code block: one line, lower case, short.
- The parts of the control loop (setpoint, controller, motor …) stand alone in a drawing: one short word each.

## Room

- `pid.setpoint` and `pwm.average` are written into the charts: up to 30 characters.
- `bridge.s1` to `s4`, the `drive.left` row and the readouts under a drawing are narrow: shorten before you explain.

## Persian

- Formulas, values and points keep their order by themselves, also as an answer that is nothing but a formula.
  Write them from left to right as in English and never type direction marks.
- Drawings, sliders and the calculator stay left to right. The two columns of a matching task do not: the first
  one is on the right, so `match.instruction` says right first, then left.

## Easy to get wrong

- The certificate prints one line each: `certificate.awardedTo`, the name, `certificate.completed`, `certificate.in`.
  Where the verb comes last, let `certificate.completed` read well alone ("has completed this course:").
- Open-loop and closed-loop control are two words in German (Steuerung, Regelung). If your language has one word,
  always add open or closed. "Current" is electric, "power" is watts or the supply, "frame" is a coordinate system.
- Answers of one question, pairs of one task and names of achievements must differ from each other. A test checks it.
