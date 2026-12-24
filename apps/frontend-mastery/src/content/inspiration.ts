import type { Localized } from "./types";

/** Curated places to look at: every URL was opened and answered before it was added (`scripts/check-links.mjs`). */

export type LinkKind = "awards" | "gallery" | "ui-kit" | "headless" | "tailwind" | "learn" | "tools" | "type-color";

export interface LinkEntry {
    id: string;
    name: string;
    /** https URL of the site's front page or the relevant section. */
    url: string;
    kind: LinkKind;
    /** One line: what you find there and why it is worth the visit. */
    blurb: Localized;
}

export const LINKS: readonly LinkEntry[] = [
    // Awards and galleries: visual inspiration
    {
        id: "awwwards",
        name: "Awwwards",
        url: "https://www.awwwards.com/",
        kind: "awards",
        blurb: {
            en: "The big jury-rated showcase of striking sites, with daily winners and filters by technique.",
            de: "Die große Showcase-Seite mit Jury-Bewertung: tägliche Gewinner und Filter nach Technik.",
        },
    },
    {
        id: "css-design-awards",
        name: "CSS Design Awards",
        url: "https://www.cssdesignawards.com/",
        kind: "awards",
        blurb: {
            en: "Awarded sites judged on UI, UX and innovation, a good place to see what polished front-end work looks like.",
            de: "Prämierte Websites, bewertet nach UI, UX und Innovation: so sieht saubere Frontend-Arbeit aus.",
        },
    },
    {
        id: "httpster",
        name: "Httpster",
        url: "https://httpster.net/",
        kind: "gallery",
        blurb: {
            en: "A hand-picked gallery of bold, contemporary sites with a strong eye for typography.",
            de: "Handverlesene Galerie mutiger, moderner Websites mit viel Gespür für Typografie.",
        },
    },
    {
        id: "one-page-love",
        name: "One Page Love",
        url: "https://onepagelove.com/",
        kind: "gallery",
        blurb: {
            en: "Single-page sites and landing pages, sorted by industry and style: ideal for layout ideas.",
            de: "One-Pager und Landingpages, sortiert nach Branche und Stil: ideal für Layout-Ideen.",
        },
    },
    {
        id: "minimal-gallery",
        name: "Minimal Gallery",
        url: "https://minimal.gallery/",
        kind: "gallery",
        blurb: {
            en: "Clean, minimal websites: learn how much a layout can do with whitespace and one typeface.",
            de: "Aufgeräumte, minimalistische Websites: sieh, wie viel Layout mit Weißraum und einer Schrift geht.",
        },
    },

    // Component libraries and kits
    {
        id: "shadcn-ui",
        name: "shadcn/ui",
        url: "https://ui.shadcn.com/",
        kind: "ui-kit",
        blurb: {
            en: "Copy-paste React components built on Base UI (or Radix) and Tailwind that you own and can edit freely.",
            de: "Kopierbare React-Komponenten auf Basis von Base UI (oder Radix) und Tailwind, die dir gehören und frei anpassbar sind.",
        },
    },
    {
        id: "daisyui",
        name: "daisyUI",
        url: "https://daisyui.com/",
        kind: "ui-kit",
        blurb: {
            en: "A Tailwind plugin with semantic class names like btn and card, plus themes out of the box.",
            de: "Ein Tailwind-Plugin mit sprechenden Klassen wie btn und card und fertigen Themes.",
        },
    },
    {
        id: "aceternity-ui",
        name: "Aceternity UI",
        url: "https://ui.aceternity.com/",
        kind: "ui-kit",
        blurb: {
            en: "Eye-catching animated components for landing pages: heroes, cards, backgrounds, text effects.",
            de: "Auffällige animierte Komponenten für Landingpages: Heroes, Cards, Hintergründe, Texteffekte.",
        },
    },
    {
        id: "magic-ui",
        name: "Magic UI",
        url: "https://magicui.design/",
        kind: "ui-kit",
        blurb: {
            en: "Polished animated components and effects for React, Tailwind and Motion.",
            de: "Hübsch animierte Komponenten und Effekte für React, Tailwind und Motion.",
        },
    },
    {
        id: "flowbite",
        name: "Flowbite",
        url: "https://flowbite.com/",
        kind: "ui-kit",
        blurb: {
            en: "A big set of Tailwind components, blocks and page templates, usable with plain HTML.",
            de: "Große Sammlung an Tailwind-Komponenten, Blöcken und Seitenvorlagen, auch mit reinem HTML nutzbar.",
        },
    },
    {
        id: "hyperui",
        name: "HyperUI",
        url: "https://www.hyperui.dev/",
        kind: "ui-kit",
        blurb: {
            en: "Free Tailwind snippets for marketing and application pages: copy the HTML and go.",
            de: "Kostenlose Tailwind-Snippets für Marketing- und App-Seiten: HTML kopieren und loslegen.",
        },
    },
    {
        id: "twenty-first-dev",
        name: "21st.dev",
        url: "https://21st.dev/",
        kind: "ui-kit",
        blurb: {
            en: "A community gallery of React and Tailwind components, many built on shadcn/ui.",
            de: "Community-Galerie mit React- und Tailwind-Komponenten, viele auf Basis von shadcn/ui.",
        },
    },

    // Headless primitives
    {
        id: "radix-ui",
        name: "Radix UI",
        url: "https://www.radix-ui.com/",
        kind: "headless",
        blurb: {
            en: "Unstyled, accessible primitives (dialog, menu, tabs) that handle focus and keyboard for you.",
            de: "Ungestylte, barrierefreie Bausteine (Dialog, Menü, Tabs), die Fokus und Tastatur für dich lösen.",
        },
    },
    {
        id: "headless-ui",
        name: "Headless UI",
        url: "https://headlessui.com/",
        kind: "headless",
        blurb: {
            en: "Unstyled accessible components from the Tailwind team for React and Vue.",
            de: "Ungestylte, barrierefreie Komponenten vom Tailwind-Team für React und Vue.",
        },
    },
    {
        id: "react-aria",
        name: "React Aria",
        url: "https://react-aria.adobe.com/",
        kind: "headless",
        blurb: {
            en: "Adobe's hooks and components with some of the most thorough accessibility and i18n work around.",
            de: "Adobes Hooks und Komponenten mit einer der gründlichsten Umsetzungen von Barrierefreiheit und i18n.",
        },
    },
    {
        id: "ark-ui",
        name: "Ark UI",
        url: "https://ark-ui.com/",
        kind: "headless",
        blurb: {
            en: "Headless component state machines for React, Vue, Solid and Svelte: one API across frameworks.",
            de: "Headless-Komponenten als State Machines für React, Vue, Solid und Svelte: eine API für alle Frameworks.",
        },
    },

    // Tailwind
    {
        id: "tailwind-css",
        name: "Tailwind CSS",
        url: "https://tailwindcss.com/",
        kind: "tailwind",
        blurb: {
            en: "The official docs: search any utility, see the CSS it generates and learn the theme system.",
            de: "Die offizielle Doku: Such dir jede Utility, sieh das erzeugte CSS und lerne das Theme-System kennen.",
        },
    },
    {
        id: "tweakcn",
        name: "tweakcn",
        url: "https://tweakcn.com/",
        kind: "tailwind",
        blurb: {
            en: "A visual theme editor for shadcn/ui and Tailwind: tweak colours, radius and fonts, then copy the CSS variables.",
            de: "Visueller Theme-Editor für shadcn/ui und Tailwind: Farben, Radius und Schrift anpassen, CSS-Variablen kopieren.",
        },
    },
    {
        id: "uicolors",
        name: "UI Colors",
        url: "https://uicolors.app/generate",
        kind: "tailwind",
        blurb: {
            en: "Generate a full Tailwind-style 50 to 950 colour scale from a single brand colour.",
            de: "Erzeugt aus einer Markenfarbe eine komplette Farbskala von 50 bis 950 im Tailwind-Stil.",
        },
    },

    // Learning
    {
        id: "mdn-css",
        name: "MDN: CSS",
        url: "https://developer.mozilla.org/en-US/docs/Web/CSS",
        kind: "learn",
        blurb: {
            en: "The reference for every property, value and selector, with live examples and browser support.",
            de: "Die Referenz für jede Property, jeden Wert und Selektor, mit Live-Beispielen und Browser-Support.",
        },
    },
    {
        id: "web-dev-learn-css",
        name: "web.dev: Learn CSS",
        url: "https://web.dev/learn/css",
        kind: "learn",
        blurb: {
            en: "A free, structured CSS course from the Chrome team, from the cascade to modern layout.",
            de: "Kostenloser, strukturierter CSS-Kurs vom Chrome-Team: von der Kaskade bis zum modernen Layout.",
        },
    },
    {
        id: "css-tricks",
        name: "CSS-Tricks",
        url: "https://css-tricks.com/",
        kind: "learn",
        blurb: {
            en: "Long-running articles and guides, including the classic complete guides to Flexbox and Grid.",
            de: "Langjähriges Archiv an Artikeln und Guides, darunter die klassischen Komplettanleitungen zu Flexbox und Grid.",
        },
    },
    {
        id: "josh-comeau-css",
        name: "Josh W. Comeau: CSS",
        url: "https://www.joshwcomeau.com/css/",
        kind: "learn",
        blurb: {
            en: "Interactive, beautifully explained articles that finally make the mental model behind CSS click.",
            de: "Interaktive, wunderbar erklärte Artikel, bei denen das Denkmodell hinter CSS endlich klick macht.",
        },
    },
    {
        id: "kevin-powell",
        name: "Kevin Powell",
        url: "https://www.kevinpowell.co/",
        kind: "learn",
        blurb: {
            en: "Friendly, practical CSS videos and courses on layout, responsive design and modern features.",
            de: "Freundliche, praxisnahe CSS-Videos und Kurse zu Layout, Responsive Design und neuen Features.",
        },
    },
    {
        id: "smashing-magazine",
        name: "Smashing Magazine",
        url: "https://www.smashingmagazine.com/category/css/",
        kind: "learn",
        blurb: {
            en: "In-depth CSS articles on real-world problems, from fluid type to accessible components.",
            de: "Ausführliche CSS-Artikel zu echten Problemen, von fluider Typografie bis zu barrierefreien Komponenten.",
        },
    },
    {
        id: "modern-css-solutions",
        name: "Modern CSS Solutions",
        url: "https://moderncss.dev/",
        kind: "learn",
        blurb: {
            en: "Short tutorials that replace old hacks with modern CSS, such as grid, clamp() and logical properties.",
            de: "Kurze Tutorials, die alte Hacks durch modernes CSS ersetzen, etwa Grid, clamp() und logische Properties.",
        },
    },
    {
        id: "every-layout",
        name: "Every Layout",
        url: "https://every-layout.dev/",
        kind: "learn",
        blurb: {
            en: "Layout primitives like the Stack and the Sidebar, explained as flexible, intrinsic CSS.",
            de: "Layout-Bausteine wie Stack und Sidebar, erklärt als flexibles, intrinsisches CSS.",
        },
    },

    // Tools
    {
        id: "can-i-use",
        name: "Can I use",
        url: "https://caniuse.com/",
        kind: "tools",
        blurb: {
            en: "Check browser support for any CSS or web feature before you rely on it.",
            de: "Prüfe den Browser-Support für jedes CSS- oder Web-Feature, bevor du dich darauf verlässt.",
        },
    },
    {
        id: "web-status",
        name: "Web Platform Status",
        url: "https://webstatus.dev/",
        kind: "tools",
        blurb: {
            en: "Baseline status of web features: see at a glance what is safe to use in every major browser.",
            de: "Baseline-Status der Web-Features: auf einen Blick sehen, was in allen großen Browsern sicher nutzbar ist.",
        },
    },
    {
        id: "open-props",
        name: "Open Props",
        url: "https://open-props.style/",
        kind: "tools",
        blurb: {
            en: "A set of ready-made CSS custom properties for colours, shadows, easings and sizes.",
            de: "Fertige CSS-Custom-Properties für Farben, Schatten, Easings und Größen.",
        },
    },
    {
        id: "webaim-contrast",
        name: "WebAIM Contrast Checker",
        url: "https://webaim.org/resources/contrastchecker/",
        kind: "tools",
        blurb: {
            en: "Type two colours and see the contrast ratio plus a pass or fail for WCAG AA and AAA.",
            de: "Gib zwei Farben ein und sieh das Kontrastverhältnis samt Bestanden oder Durchgefallen für WCAG AA und AAA.",
        },
    },

    // Type and colour
    {
        id: "fontshare",
        name: "Fontshare",
        url: "https://www.fontshare.com/",
        kind: "type-color",
        blurb: {
            en: "Free, high-quality fonts for personal and commercial use, with a handy CSS embed.",
            de: "Kostenlose, hochwertige Schriften für private und kommerzielle Nutzung, mit praktischem CSS-Embed.",
        },
    },
    {
        id: "google-fonts",
        name: "Google Fonts",
        url: "https://fonts.google.com/",
        kind: "type-color",
        blurb: {
            en: "The largest free font library, with variable fonts and filters for style and language.",
            de: "Die größte kostenlose Schriftbibliothek, mit Variable Fonts und Filtern für Stil und Sprache.",
        },
    },
    {
        id: "realtime-colors",
        name: "Realtime Colors",
        url: "https://www.realtimecolors.com/",
        kind: "type-color",
        blurb: {
            en: "Try a palette and font pair on a real-looking page and see contrast and mood instantly.",
            de: "Teste Palette und Schriftpaar auf einer echt wirkenden Seite und sieh Kontrast und Stimmung sofort.",
        },
    },
    {
        id: "oklch-picker",
        name: "OKLCH Color Picker",
        url: "https://oklch.com/",
        kind: "type-color",
        blurb: {
            en: "Pick colours in OKLCH, where lightness really behaves, and copy the CSS.",
            de: "Wähle Farben in OKLCH, wo sich die Helligkeit wirklich vorhersehbar verhält, und kopiere das CSS.",
        },
    },
    {
        id: "utopia",
        name: "Utopia",
        url: "https://utopia.fyi/",
        kind: "type-color",
        blurb: {
            en: "Generate fluid type and spacing scales as clamp() values instead of breakpoint jumps.",
            de: "Erzeugt fluide Schrift- und Abstandsskalen als clamp()-Werte statt Sprüngen an Breakpoints.",
        },
    },
];
