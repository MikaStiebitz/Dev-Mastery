/**
 * The letter of a shortcut such as Ctrl+L. On a Persian or Hindi keyboard layout the key reports its own
 * letter, so there its place on the keyboard counts.
 */
export function shortcutLetter(event: { key: string; code: string }): string {
    return (/^[a-z]$/i.test(event.key) ? event.key : event.code.replace(/^Key/, "")).toLowerCase();
}
