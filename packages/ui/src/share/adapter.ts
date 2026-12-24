export type ShareTranslate = (key: string) => string;

export interface ShareContext {
    t: ShareTranslate;
    language: string;
}

/**
 * What the shared dialog needs to know about an app's cards. The dialog draws, previews, copies,
 * downloads and posts; the adapter says what a card is called, what it says, where its link goes
 * and how its image is drawn.
 *
 * Translation keys the dialog itself reads (all under `share.`): dialog.title.<kind> (via
 * `titleKey`), dialog.description.*, preview.*, format.<id> and format.hint.<id>, action.*,
 * caption.label, platforms.label, tip, status.* — `SHARE_UI_KEYS` lists the fixed ones.
 */
export interface ShareAdapter<Card> {
    /** Formats offered for a card; the first one is shown first. */
    formats(card: Card): string[];
    /** The caption without the link. The dialog names the language, for the numbers in it. */
    text(card: Card, t: ShareTranslate, language?: string): string;
    /** Where the card's link leads. */
    url(card: Card): string;
    filename(card: Card, format: string): string;
    render(card: Card, format: string, context: ShareContext): Promise<Blob>;
    /** Key of the dialog's title. */
    titleKey(card: Card): string;
    /** Key of the dialog's description. */
    descriptionKey(card: Card): string;
}

/** Caption and link in one block, for places that take a single text: the clipboard, WhatsApp. */
export function shareMessage(text: string, url: string): string {
    return `${text.trim()}\n${url}`;
}

/** The fixed keys of the dialog's own strings; an app's parity test can check its dictionaries against these. */
export const SHARE_UI_KEYS = [
    "share.preview.alt",
    "share.preview.error",
    "share.preview.retry",
    "share.preview.loading",
    "share.format.label",
    "share.action.native",
    "share.action.download",
    "share.action.copyImage",
    "share.action.copyText",
    "share.action.copyLink",
    "share.action.platform",
    "share.caption.label",
    "share.platforms.label",
    "share.tip",
    "share.status.cardUpdated",
    "share.status.shareFailed",
    "share.status.downloaded",
    "share.status.imageCopied",
    "share.status.textCopied",
    "share.status.linkCopied",
    "share.status.copyFailed",
    "share.status.platformCopied",
    "share.status.platformDownload",
] as const;
