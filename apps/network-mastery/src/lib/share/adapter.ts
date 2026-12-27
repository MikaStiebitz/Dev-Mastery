import type { ShareAdapter } from "@mastery/ui/share/adapter";
import { renderPosterBlob } from "@mastery/ui/share/poster";

import { filenameSubject, heroOf, shareText, shareUrl, SOCIAL_FORMATS, titleKey, type NetworkShareCard } from "./kinds";
import { NETWORK_POSTER_THEME } from "./theme";

/** What the shared share dialog needs to know about Network Mastery's two cards. */
export const networkShareAdapter: ShareAdapter<NetworkShareCard> = {
    formats: () => [...SOCIAL_FORMATS],
    text: (card, t, language) => shareText(card, t, language),
    url: () => shareUrl(),
    filename: (card, format) => `networkmastery-${filenameSubject(card)}-${format}.png`,
    render: (card, format, context) =>
        renderPosterBlob(
            heroOf(card, context),
            format as (typeof SOCIAL_FORMATS)[number],
            NETWORK_POSTER_THEME,
            context,
        ),
    titleKey: card => titleKey(card),
    descriptionKey: () => "share.dialog.description.default",
};
