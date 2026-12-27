import type { PosterHero } from "@mastery/ui/share/poster";

export type ShareTranslate = (key: string) => string;

export interface ShareContext {
    t: ShareTranslate;
    language: string;
}

/** The three social shapes every card can be drawn in. */
export const SOCIAL_FORMATS = ["landscape", "square", "story"] as const;

/**
 * One kind of share card (a level, the progress, an exam certificate, a minigame score). A kind is
 * one file in this folder plus three lines in `kinds/index.ts`; nothing else in the share code has
 * to know it exists.
 *
 * Strings: put the kind's own `share.*` texts (caption, card words, dialog title) in the
 * translation file of its feature and spread that into en.ts and de.ts like any other, not into
 * translations/share.ts, which holds only what the dialog and the first two kinds need.
 */
export interface ShareKind<Card> {
    /** Key of the dialog's title. */
    titleKey: string;
    /** Key of the dialog's description; default `share.dialog.description.default`. */
    descriptionKey?: string;
    /** Formats offered for the card; default the three social ones. */
    formats?: (card: Card) => string[];
    /** The caption without the link. */
    text: (card: Card, t: ShareTranslate, language: string) => string;
    /** Where the link leads. Must be a page that exists in the static export. */
    url: (card: Card) => string;
    /** The subject part of the file name, e.g. `level-1-03`. Letters, digits and dashes. */
    filenameSubject: (card: Card) => string;
    /** The words and the art of the poster. */
    hero: (card: Card, context: ShareContext) => PosterHero;
    /** For a format that is not a poster (a certificate sheet): draws it. Called for any format that is not social. */
    render?: (card: Card, format: string, context: ShareContext) => Promise<Blob>;
}
