import { latinDigits } from "@mastery/i18n/numbers";

/**
 * What a learner typed, in the signs the parsers read. Persian and Hindi keyboards write their own
 * digits, comma, full stop and slash, and an address copied from a right-to-left page brings
 * invisible direction marks along.
 */
export const typedText = (input: string): string =>
    latinDigits(input)
        .replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, "")
        .replace(/\u060c/g, ",")
        .replace(/[\u06d4\u0964\uff0e]/g, ".")
        .replace(/[\u2044\u2215\uff0f]/g, "/");

/**
 * An address, a mask, a prefix. A comma counts as a dot: the number pad of a phone set to German,
 * Spanish, Portuguese or Turkish has no other sign to offer.
 */
export const typedAddress = (input: string): string =>
    typedText(input)
        .replace(/[\u200b-\u200d\u2060]/g, "")
        .replace(/,/g, ".")
        .trim();

/** The `?` of the console, on a Latin or a Persian keyboard. */
export const isHelpSign = (sign: string): boolean => sign === "?" || sign === "\u061f";
