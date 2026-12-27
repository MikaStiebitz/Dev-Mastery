import { evaluate, tryParse, type AngleMode } from "./math/expr";

/**
 * The scientific calculator's logic without React: Ans, degree or radian mode, and how a result is
 * shown (ten significant digits, scientific notation for the very large and very small).
 */

export interface CalcResult {
    ok: boolean;
    value: number;
    /** As shown: "0.3333333333", "1.5e-7"; empty when there is no result. */
    text: string;
}

/** Shows a value with up to 10 significant digits, the way a pocket calculator does. */
export function formatResult(value: number): string {
    if (!Number.isFinite(value)) return "";
    if (value === 0) return "0";
    const magnitude = Math.abs(value);
    if (magnitude >= 1e10 || magnitude < 1e-6) {
        const [mantissa, exponent] = value.toExponential(9).split("e");
        return `${String(Number(mantissa))}e${Number(exponent)}`;
    }
    return String(Number(value.toPrecision(10)));
}

/** Replaces "Ans" with the last result, then evaluates. */
export function calculate(input: string, ans: number, angle: AngleMode): CalcResult {
    const text = input.replace(/ans/gi, `(${Number.isFinite(ans) ? ans : 0})`);
    const node = tryParse(text);
    if (!node) return { ok: false, value: Number.NaN, text: "" };
    const value = evaluate(node, {}, { angle });
    return Number.isFinite(value)
        ? { ok: true, value, text: formatResult(value) }
        : { ok: false, value: Number.NaN, text: "" };
}
