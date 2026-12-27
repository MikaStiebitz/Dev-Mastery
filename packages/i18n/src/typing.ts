import { latinDigits } from "./numbers";

/**
 * The text of a field that is rewritten while the learner types, such as ۱۲ to 12. React moves the caret
 * to the end when the text it is given differs from the one in the field, and the next digit would land
 * there. So the field gets the new text here, in the change handler, with the caret where it was.
 */
export function plainValue(
    field: HTMLInputElement | HTMLTextAreaElement,
    plain: (text: string) => string = latinDigits,
): string {
    const next = plain(field.value);
    if (next !== field.value) {
        // Measured on the new text: "—" becomes the two signs "--".
        const caret = plain(field.value.slice(0, field.selectionStart ?? field.value.length)).length;
        field.value = next;
        field.setSelectionRange(caret, caret);
    }
    return next;
}
