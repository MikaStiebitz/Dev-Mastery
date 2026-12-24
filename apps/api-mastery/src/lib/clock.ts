/** Seconds as "4:05", in the digits of the language. */
export function formatClock(seconds: number, language: string): string {
    const whole = Math.max(0, Math.round(seconds));
    const show = (value: number, minimumIntegerDigits: number) =>
        new Intl.NumberFormat(language, { minimumIntegerDigits, useGrouping: false }).format(value);
    return `${show(Math.floor(whole / 60), 1)}:${show(whole % 60, 2)}`;
}
