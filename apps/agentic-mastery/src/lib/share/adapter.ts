import type { ShareAdapter } from "@mastery/ui/share/adapter";
import { renderPosterBlob } from "@mastery/ui/share/poster";

import { filenameSubject, heroOf, shareText, shareUrl, SOCIAL_FORMATS, titleKey, type AgenticShareCard } from "./kinds";
import { AGENTIC_POSTER_THEME } from "./theme";

/** What the shared share dialog needs to know about Agentic Mastery's two cards. */
export const agenticShareAdapter: ShareAdapter<AgenticShareCard> = {
    formats: () => [...SOCIAL_FORMATS],
    text: (card, t, language) => shareText(card, t, language),
    url: () => shareUrl(),
    filename: (card, format) => `agenticmastery-${filenameSubject(card)}-${format}.png`,
    render: (card, format, context) =>
        renderPosterBlob(
            heroOf(card, context),
            format as (typeof SOCIAL_FORMATS)[number],
            AGENTIC_POSTER_THEME,
            context,
        ),
    titleKey: card => titleKey(card),
    descriptionKey: () => "share.dialog.description.default",
};
