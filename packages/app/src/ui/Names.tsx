export interface NamesProps {
    text: string;
    language: string;
}

/** Names with an i, the keyword `with`, and calls such as `min()`: the i in them never becomes the Turkish capital İ. */
const NAMES = /(\b(?:GitHub|JavaScript|LinkedIn|SQLite|Tailwind|TypeScript|Wi-Fi|with)\b|\b\w+\(\))/;

/**
 * A heading in the display face, which is all capitals. Turkish writes i as İ there, and that is right for
 * its own words only: "SQLITE NASIL ARAR?", not "SQLİTE". Other languages get the text as it is.
 */
export function Names({ text, language }: NamesProps) {
    if (language !== "tr") return text;
    return text.split(NAMES).map((part, index) =>
        index % 2 === 1 ? (
            <span key={index} lang="en">
                {part}
            </span>
        ) : (
            part
        ),
    );
}
