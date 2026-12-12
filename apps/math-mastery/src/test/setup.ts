import "@testing-library/jest-dom/vitest";

// jsdom gives MathML elements no `style`, so its getComputedStyle throws on KaTeX output. Testing
// Library asks for the style of everything inside a button to work out its name; give MathML the
// style of a plain element instead.
if (typeof window !== "undefined") {
    const computed = window.getComputedStyle.bind(window);
    window.getComputedStyle = ((element: Element, pseudo?: string | null) =>
        computed(
            element instanceof HTMLElement || element instanceof SVGElement ? element : document.createElement("span"),
            pseudo,
        )) as typeof window.getComputedStyle;
}
