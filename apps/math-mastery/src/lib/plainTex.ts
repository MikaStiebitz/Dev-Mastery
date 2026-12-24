/** The commands a label or a figure's caption uses, as the sign a screen reader can say. */
const SIGNS: Readonly<Record<string, string>> = {
    alpha: "α",
    approx: "≈",
    beta: "β",
    cdot: "·",
    circ: "°",
    delta: "δ",
    div: "÷",
    gamma: "γ",
    ge: "≥",
    in: "∈",
    infty: "∞",
    int: "∫",
    lambda: "λ",
    ldots: "…",
    le: "≤",
    left: "",
    mid: "|",
    mu: "μ",
    ne: "≠",
    neq: "≠",
    phi: "φ",
    pi: "π",
    pm: "±",
    quad: " ",
    qquad: " ",
    right: "",
    Rightarrow: "⇒",
    sigma: "σ",
    sum: "Σ",
    theta: "θ",
    times: "×",
    to: "→",
    varphi: "φ",
};
const RAISED: Readonly<Record<string, string>> = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", n: "ⁿ" };
const LOWERED: Readonly<Record<string, string>> = { "0": "₀", "1": "₁", "2": "₂", "3": "₃", "4": "₄" };

/** "a + b" needs brackets where a fraction bar or a root held it together. */
const held = (part: string) => (/[\s+\-−·]/.test(part.trim()) ? `(${part.trim()})` : part.trim());

function plainFormula(tex: string): string {
    let text = tex.replace(/\\(?:text|operatorname|mathrm|mathbb)\{([^{}]*)\}/g, "$1").replace(/\{,\}/g, ",");
    for (let before = ""; before !== text; ) {
        before = text;
        text = text
            .replace(/\\bar\{([^{}]*)\}/g, "$1\u0304")
            .replace(/\\vec\{([^{}]*)\}/g, "$1\u20d7")
            .replace(/\\sqrt\{([^{}]*)\}/g, (_, root: string) => `√${held(root)}`)
            .replace(/\\binom\{([^{}]*)\}\{([^{}]*)\}/g, "($1 $2)")
            .replace(/\\[dt]?frac\{([^{}]*)\}\{([^{}]*)\}/g, (_, top: string, under: string) => `${held(top)}/${held(under)}`)
            .replace(/\^\{?([0-5n])\}?(?![\d.])/g, (_, sign: string) => RAISED[sign]!)
            .replace(/_\{?([0-4])\}?(?!\d)/g, (_, sign: string) => LOWERED[sign]!)
            .replace(/([\^_])\{([^{}\\]*)\}/g, (_, sign: string, part: string) => sign + held(part));
    }
    return text
        .replace(/\\([A-Za-z]+)/g, (_, name: string) => SIGNS[name] ?? name)
        .replace(/\\([%{}$|])/g, "$1")
        .replace(/\\[,;:! ]/g, " ")
        .replace(/(?<!\\)[{}]/g, "");
}

/** A text with $math$ in it as plain signs, for `aria-label`: nobody wants to hear "backslash frac". */
export function plainTex(text: string): string {
    return text
        .replace(/(?<!\\)\$([^$]+?)(?<!\\)\$/g, (_, tex: string) => plainFormula(tex))
        .replace(/\*\*|`/g, "")
        .replace(/ {2,}/g, " ")
        .trim();
}
