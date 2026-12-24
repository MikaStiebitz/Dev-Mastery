/** 84% in English and German, %84 in Turkish, ۸۴٪ in Persian. */
export function percentText(percent: number, language: string, digits = 0): string {
    return (percent / 100)
        .toLocaleString(language, { style: "percent", minimumFractionDigits: digits, maximumFractionDigits: digits })
        .replace(/\s/g, "");
}
