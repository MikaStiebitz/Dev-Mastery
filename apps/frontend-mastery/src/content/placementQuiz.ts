import type { QuizQuestion } from "@mastery/app/quiz";

/**
 * The one-minute placement quiz (`@mastery/app/quiz`): spot checks across the courses. Advanced
 * questions name their course (layout or Tailwind), so the result can skip the one already known.
 * The right option comes first here; the quiz shuffles. The CSS answers were checked in Chromium.
 */

const L = (en: string, de: string) => ({ en, de });
const same = (text: string) => ({ en: text, de: text });

export const FRONTEND_PLACEMENT_QUIZ: readonly QuizQuestion[] = [
    {
        id: "border-box",
        tier: "beginner",
        topic: L("box-sizing", "box-sizing"),
        prompt: L(
            "How wide is this box on screen (no border, no margin)?",
            "Wie breit ist diese Box auf dem Bildschirm (ohne Rahmen und Außenabstand)?",
        ),
        code: "width: 200px;\npadding: 20px;\nbox-sizing: border-box;",
        options: [same("200px"), same("240px"), same("220px"), same("160px")],
        answer: 0,
    },
    {
        id: "specificity",
        tier: "beginner",
        topic: L("The cascade", "Die Kaskade"),
        prompt: L(
            "Both rules set the colour of the same link. Which one wins?",
            "Beide Regeln setzen die Farbe desselben Links. Welche gewinnt?",
        ),
        code: "#nav a { color: red; }\n.menu a.active { color: blue; }",
        options: [
            L("#nav a (red)", "#nav a (rot)"),
            L(".menu a.active (blue)", ".menu a.active (blau)"),
            L("Whichever comes last", "Die, die weiter unten steht"),
            L("Neither, they cancel out", "Keine, sie heben sich auf"),
        ],
        answer: 0,
    },
    {
        id: "rem",
        tier: "beginner",
        topic: L("Units", "Einheiten"),
        prompt: L(
            "With the browser's default font size, how big is 2rem?",
            "Wie groß ist 2rem bei der Standard-Schriftgröße des Browsers?",
        ),
        options: [same("32px"), same("2px"), same("20px"), same("16px")],
        answer: 0,
    },
    {
        id: "padding",
        tier: "beginner",
        topic: L("Box model", "Box-Modell"),
        prompt: L(
            "Which property is the space between the content and the border?",
            "Welche Eigenschaft ist der Abstand zwischen Inhalt und Rahmen?",
        ),
        options: [same("padding"), same("margin"), same("gap"), same("outline")],
        answer: 0,
    },
    {
        id: "absolute",
        tier: "beginner",
        topic: L("Positioning", "Positionierung"),
        prompt: L(
            "position: absolute places an element relative to…",
            "position: absolute platziert ein Element relativ zu …",
        ),
        options: [
            L("its nearest positioned ancestor", "seinem nächsten positionierten Vorfahren"),
            L("the browser window, always", "immer dem Browserfenster"),
            L("the spot where it would normally be", "der Stelle, an der es normalerweise stünde"),
            L("its direct parent, always", "immer seinem direkten Elternelement"),
        ],
        answer: 0,
    },
    {
        id: "justify",
        tier: "advanced",
        course: "css-layout",
        topic: L("Flexbox", "Flexbox"),
        prompt: L(
            "In a flex container with flex-direction: row, what centres the items horizontally?",
            "Was zentriert die Elemente in einem Flex-Container mit flex-direction: row waagerecht?",
        ),
        options: [
            same("justify-content: center"),
            same("align-items: center"),
            same("text-align: center"),
            same("vertical-align: middle"),
        ],
        answer: 0,
    },
    {
        id: "fr",
        tier: "advanced",
        course: "css-layout",
        topic: L("Grid and fr", "Grid und fr"),
        prompt: L(
            "The grid is 300px wide, no gap. How wide are the columns?",
            "Das Grid ist 300px breit, ohne Lücke. Wie breit sind die Spalten?",
        ),
        code: "grid-template-columns: 1fr 2fr;",
        options: [
            L("100px and 200px", "100px und 200px"),
            L("150px and 150px", "150px und 150px"),
            L("1px and 2px", "1px und 2px"),
            L("100px and 300px", "100px und 300px"),
        ],
        answer: 0,
    },
    {
        id: "mobile-first",
        tier: "advanced",
        course: "css-layout",
        topic: L("Media queries", "Media Queries"),
        prompt: L(
            "Mobile first: which query adds styles from a 768px wide viewport up?",
            "Mobile first: Welche Query ergänzt Styles ab 768px Viewport-Breite?",
        ),
        options: [
            same("@media (min-width: 768px)"),
            same("@media (max-width: 768px)"),
            same("@media (width: 768px)"),
            same("@media (min-height: 768px)"),
        ],
        answer: 0,
    },
    {
        id: "auto-fit",
        tier: "advanced",
        course: "css-layout",
        topic: L("Responsive grids", "Responsive Grids"),
        prompt: L("What does this column template do?", "Was macht diese Spaltenvorlage?"),
        code: "repeat(auto-fit, minmax(200px, 1fr))",
        options: [
            L(
                "As many columns of at least 200px as fit, stretched to fill the row",
                "So viele Spalten von mindestens 200px, wie passen, gestreckt auf die ganze Zeile",
            ),
            L("Columns of exactly 200px", "Spalten von genau 200px"),
            L("Always one column", "Immer eine Spalte"),
            L("200 columns", "200 Spalten"),
        ],
        answer: 0,
    },
    {
        id: "tw-spacing",
        tier: "advanced",
        course: "tailwind",
        topic: L("Tailwind spacing", "Tailwind-Abstände"),
        prompt: L(
            "With Tailwind's default theme, what padding does p-4 give?",
            "Welches Padding gibt p-4 mit dem Standard-Theme von Tailwind?",
        ),
        options: [same("1rem (16px)"), same("4px"), same("4rem"), same("0.4rem")],
        answer: 0,
    },
    {
        id: "tw-responsive",
        tier: "advanced",
        course: "tailwind",
        topic: L("Tailwind breakpoints", "Tailwind-Breakpoints"),
        prompt: L("What does this class list mean?", "Was bedeutet diese Klassenliste?"),
        code: 'class="text-sm md:text-lg"',
        options: [
            L("Small text, large from the md breakpoint up", "Kleiner Text, ab dem Breakpoint md groß"),
            L("Large text on small screens", "Großer Text auf kleinen Bildschirmen"),
            L("Large only at exactly the md width", "Groß nur genau bei der Breite md"),
            L("Both sizes at once", "Beide Größen gleichzeitig"),
        ],
        answer: 0,
    },
    {
        id: "tw-hover",
        tier: "advanced",
        course: "tailwind",
        topic: L("Tailwind states", "Tailwind-Zustände"),
        prompt: L(
            "Which class changes the background only on hover?",
            "Welche Klasse ändert den Hintergrund nur beim Hovern?",
        ),
        options: [
            same("hover:bg-blue-500"),
            same("bg-blue-500:hover"),
            same("on-hover-bg-blue-500"),
            same("bg-hover-blue-500"),
        ],
        answer: 0,
    },
    {
        id: "clamp",
        tier: "pro",
        topic: L("clamp()", "clamp()"),
        prompt: L(
            "How big is the text in a 1000px wide viewport?",
            "Wie groß ist die Schrift in einem 1000px breiten Viewport?",
        ),
        code: "font-size: clamp(1rem, 2.5vw, 2rem);",
        options: [same("25px"), same("16px"), same("32px"), same("2.5px")],
        answer: 0,
    },
    {
        id: "has",
        tier: "pro",
        topic: L(":has()", ":has()"),
        prompt: L("What does .card:has(img) select?", "Was wählt .card:has(img) aus?"),
        options: [
            L("Cards that contain an image", "Karten, die ein Bild enthalten"),
            L("Images inside cards", "Bilder in Karten"),
            L("Cards right after an image", "Karten direkt nach einem Bild"),
            L("Every card, if the page has any image", "Jede Karte, sobald die Seite irgendein Bild hat"),
        ],
        answer: 0,
    },
    {
        id: "where",
        tier: "pro",
        topic: L(":where() and specificity", ":where() und Spezifität"),
        prompt: L("How specific is this selector?", "Wie spezifisch ist dieser Selektor?"),
        code: ":where(#main .nav) a",
        options: [
            L("Like a plain a", "Wie ein einfaches a"),
            L("Like #main .nav a", "Wie #main .nav a"),
            L("More than any ID", "Mehr als jede ID"),
            L("It never matches", "Er trifft nie"),
        ],
        answer: 0,
    },
    {
        id: "container-query",
        tier: "pro",
        topic: L("Container queries", "Container Queries"),
        prompt: L(
            "@container (min-width: 400px) checks the width of…",
            "@container (min-width: 400px) prüft die Breite …",
        ),
        options: [
            L(
                "the nearest ancestor set up as a container",
                "des nächsten Vorfahren, der als Container eingerichtet ist",
            ),
            L("the viewport", "des Viewports"),
            L("the element itself", "des Elements selbst"),
            L("the body", "des body"),
        ],
        answer: 0,
    },
    {
        id: "logical",
        tier: "pro",
        topic: L("Logical properties", "Logische Eigenschaften"),
        prompt: L(
            'On a right-to-left page (dir="rtl"), margin-inline-start is…',
            'Auf einer Seite von rechts nach links (dir="rtl") ist margin-inline-start …',
        ),
        options: [
            L("the right margin", "der rechte Außenabstand"),
            L("the left margin", "der linke Außenabstand"),
            L("the top margin", "der obere Außenabstand"),
            L("the bottom margin", "der untere Außenabstand"),
        ],
        answer: 0,
    },
];
