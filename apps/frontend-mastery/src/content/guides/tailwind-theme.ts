import type { Guide } from "@mastery/app/guide";

export const tailwindThemeGuide: Guide = {
    slug: "tailwind-theme-colors-fonts",
    title: "Tailwind theme: add your own colors and fonts with @theme (v4)",
    description:
        "Build a Tailwind v4 theme in CSS: @theme variables become classes like bg-brand, replace the default palette, and switch themes with CSS variables.",
    levelId: "tw-theme",
    intro: [
        "**In Tailwind v4 the theme lives in your CSS, not in `tailwind.config.js`.** You write an `@theme` block with CSS variables, and every variable with a known prefix becomes utility classes. `--color-brand` gives you `bg-brand`, `text-brand` and `border-brand`, `--font-display` gives you `font-display`.",
        "This guide shows how to add colors, fonts and spacing, how to replace the default palette, and how to switch between several themes such as light and dark, which is the part the `@theme` block alone does not do.",
    ],
    sections: [
        {
            id: "theme-block",
            heading: "Your first @theme block",
            blocks: [
                {
                    kind: "p",
                    text: "Import Tailwind, then declare your design tokens. The name of the variable decides which utilities appear.",
                },
                {
                    kind: "code",
                    lang: "css",
                    code: `@import "tailwindcss";

@theme {
  --color-brand: #4f46e5;
  --color-brand-light: #818cf8;
  --font-display: "Inter", sans-serif;
  --spacing-gutter: 1.5rem;
  --radius-card: 0.75rem;
}`,
                },
                {
                    kind: "p",
                    text: "You can use them at once: `bg-brand`, `text-brand-light/80` for 80% opacity, `font-display`, `px-gutter` and `rounded-card`. Tokens are also real CSS variables, so `var(--color-brand)` works in your own CSS.",
                },
                {
                    kind: "code",
                    lang: "html",
                    code: `<button class="rounded-card bg-brand px-gutter py-2 font-display text-white hover:bg-brand-light">
  Buy
</button>`,
                },
            ],
        },
        {
            id: "namespaces",
            heading: "Which prefix makes which class",
            blocks: [
                {
                    kind: "list",
                    items: [
                        "`--color-*` for colors: `bg-*`, `text-*`, `border-*`, `fill-*`, `ring-*`",
                        "`--font-*` for font families, `--text-*` for font sizes",
                        "`--spacing-*` for padding, margin, gap, width and height",
                        "`--radius-*` for `rounded-*`, `--shadow-*` for `shadow-*`",
                        "`--breakpoint-*` for responsive prefixes like `3xl:`",
                    ],
                },
                {
                    kind: "p",
                    text: "A variable with another name, such as `--my-gap`, is still a CSS variable but does not create a class. Put it in `:root` instead of `@theme` if you do not want a utility for it.",
                },
            ],
        },
        {
            id: "replace",
            heading: "Replacing the default palette",
            blocks: [
                {
                    kind: "p",
                    text: "New tokens are added to the defaults. To start from nothing, reset a namespace with `initial`. After this, `bg-red-500` no longer exists and only your colors do:",
                },
                {
                    kind: "code",
                    lang: "css",
                    code: `@theme {
  --color-*: initial;
  --color-white: #fff;
  --color-ink: #0f172a;
  --color-brand: #4f46e5;
}`,
                },
                {
                    kind: "p",
                    text: "To overwrite a single default, use its exact name, for example `--color-blue-500: #2563eb;`.",
                },
            ],
        },
        {
            id: "switching",
            heading: "Several themes: light, dark and brand variants",
            blocks: [
                {
                    kind: "p",
                    text: "`@theme` defines one set of values. To switch values at runtime, keep the changing values in plain CSS variables and point the theme at them with `@theme inline`.",
                },
                {
                    kind: "code",
                    lang: "css",
                    code: `:root {
  --surface: #ffffff;
  --text: #0f172a;
}
[data-theme="dark"] {
  --surface: #0f172a;
  --text: #f8fafc;
}

@theme inline {
  --color-surface: var(--surface);
  --color-text: var(--text);
}`,
                },
                {
                    kind: "p",
                    text: "Now `bg-surface text-text` follows the `data-theme` attribute on `<html>`. With `inline`, the utility reads `var(--surface)` directly at each element, so a theme set on a nested element, such as one card in dark mode, works too. Without it, the value is resolved once on the root.",
                },
                {
                    kind: "p",
                    text: "For the `dark:` prefix itself, Tailwind follows the system setting by default. To drive it with a class or attribute instead, declare the variant: `@custom-variant dark (&:where([data-theme=dark], [data-theme=dark] *));`.",
                },
            ],
        },
    ],
    faq: [
        {
            q: "Where is tailwind.config.js in Tailwind v4?",
            a: "It is optional now. The theme is configured in CSS with `@theme`. You can still load an old config file with `@config`, but new projects do not need one.",
        },
        {
            q: "How do I add a custom color in Tailwind?",
            a: "Add `--color-name: value;` inside `@theme`. You can then use `bg-name`, `text-name` and `border-name`, with opacity such as `bg-name/50`.",
        },
        {
            q: "How do I add a custom font?",
            a: 'Load the font (for example with `@font-face` or a link tag) and set `--font-display: "Name", sans-serif;` in `@theme`. The class is `font-display`.',
        },
        {
            q: "What is the difference between @theme and :root?",
            a: "Variables in `@theme` also generate utility classes. Variables in `:root` are only CSS variables, which is what you want for values that change at runtime.",
        },
        {
            q: "Is there a Tailwind theme generator?",
            a: "You do not need one for a first theme: a handful of `--color-*` lines is the whole theme. Generators only help to pick a color scale.",
        },
    ],
    related: [
        "tailwind-responsive-design-breakpoints",
        "tailwind-padding-margin-spacing",
        "tailwind-border-radius-and-borders",
    ],
    updated: "2026-12-27",
};
