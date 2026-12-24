import { isRightToLeft } from "@mastery/i18n/languages";

/**
 * Between two facts in one line. Beside a Persian number the middle dot reads as its zero
 * ("۲۰ · " looks like ۲۰۰), so a line from right to left gets its comma.
 */
export const separator = (language: string): string => (isRightToLeft(language) ? "، " : " · ");
