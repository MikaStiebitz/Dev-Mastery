# Translating Math Mastery

Math Mastery teaches school and first-year university maths: fractions in grade 5, functions and
trigonometry in the middle, calculus, linear algebra and proofs at the end. The learner is a pupil or
student reading alone, so write like the school books of your country: short sentences, the words a
teacher uses in class. The word lists are in `docs/translation-glossary/` under "Maths".

## Markup

- `$…$` is a formula, `**bold**` a new term, `` `code` `` something the learner types (`4.2*10^-4`,
  `sqrt(3)/2`, `nCr(49; 6)`). `{name}` and ⟦0⟧ stand for a value. Keep all of them; their order in the
  sentence is yours.
- Decimals in `$…$` and in code stay `2.5`. The app writes `2,5` where your language does. In prose
  write your own form: "Undo the multiplication by 1.19" → 1,19 in Spanish, Portuguese and Turkish.
- `10\,000` in a formula stays. In prose group thousands the way you do.
- Units stay: €, cm, kg, min.

## Words inside formulas

- `\gcd`, `\operatorname{lcm}`, `\text{opposite}`, `\text{adjacent}`, `\text{hypotenuse}`,
  `\text{distance}` and `\text{ of }` stay as they are. The app puts your word there; it stands in this
  catalog as a text of its own (with a note such as "in the formula …"). In prose write your word: MCD, mdc, EBOB.
- Any other `\text{…}` with a word is yours: `P(\text{not red})`, `P(\text{at least one})`,
  `P(\text{none})`, `P(\text{no head})`, `P(\text{both})`, `P(\text{tennis} \mid \text{football})`,
  `E(\text{payout})`, `(\text{trace})`, `\frac{\text{favourable}}{\text{possible}}`. Use the word the
  sentence around it uses.
- `\operatorname{tr}`, `\sin`, `\tan`, `\ln`, `\lim`, `\max`, `Re` and `Im` stay.

## Values

- A value holds a number, a formula or a text that is translated on its own ("a maximum", "rising").
  The comment `# values:` in the work file shows the code behind it.
- Counts can be 1. Where the English text says "there are ⟦0⟧ …", choose a form that also reads well with 1
  ("number of …: ⟦0⟧"). Never add an ending to a value.
- " Give a fraction or round to three decimals." and " Then it is shifted ⟦0⟧ up." are second sentences.
  They follow another text, so they start with a space. Keep it.

## Words that have to match

- "tick “no solution”" names the box `task.set.none`; "calculator" is the button `calc.toggle`. Use
  the same words. DEG and RAD are printed on the calculator and stay.
- The answers to a wrong attempt (`reason.*`: reduced, expanded, factored, like terms) use the same words as the
  lessons on fractions and algebra.
- One word per idea in the whole app: slope, zero, vertex, y-intercept, term, base and exponent come up in ten courses.
- The options of a question must stay different from each other: "falling" and "negative", "maximum" and
  "saddle point", "mean" and "median".

## What stays

- Letters drawn in a figure: A, B, P, Q, G and H (the sides of a triangle), Q₁, Q₃, the quadrants I to IV,
  T and N in the tree diagram (hit and miss; the sentence below the figure explains them).
- Matrix E is the identity matrix and $\mathbb{R}$, $\binom{n}{k}$, $\bar{x}$, $(2 \mid 1)$ are written this way everywhere.
- Names of people, "Q.E.D.", and names of methods (Newton, Gauss, Sarrus, Laplace) in the usual spelling of your language.

## Easy to get wrong

- Short texts have a note that says which meaning: "right" is a kind of angle, "straight" an angle of 180°,
  "base" the whole in percentages and the bottom side of a triangle, "range" the largest minus the smallest value.
- "vertex" is the turning point of a parabola, "leg" a side of a right triangle, "root" a square root, "zero" a zero of a function.
- "Expand" means multiply out brackets in algebra, but multiply top and bottom in a fraction.
- In German, prices once read "80.92 €" because the number stood outside `$…$`. If the
  Spanish, Portuguese or Turkish app shows a decimal with a point, the English source needs the dollar signs.
