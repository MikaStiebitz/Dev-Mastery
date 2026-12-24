import type { ShareAdapter } from "@mastery/ui/share/adapter";
import { renderShareImage } from "~/lib/share/renderShareCard";
import {
    formatsFor,
    getShareFilename,
    getShareText,
    getShareUrl,
    type ShareCard,
    type ShareFormat,
} from "~/lib/share/shareCard";

/** What the shared share dialog needs to know about Git Mastery's cards. */
export const gitShareAdapter: ShareAdapter<ShareCard> = {
    formats: card => formatsFor(card),
    text: (card, t, language) => getShareText(card, t, language),
    url: card => getShareUrl(card),
    filename: (card, format) => getShareFilename(card, format as ShareFormat),
    render: (card, format, context) => renderShareImage(card, format as ShareFormat, context),
    titleKey: card => `share.dialog.title.${card.kind}`,
    descriptionKey: card =>
        card.kind === "level" ? "share.dialog.description.level" : "share.dialog.description.default",
};
