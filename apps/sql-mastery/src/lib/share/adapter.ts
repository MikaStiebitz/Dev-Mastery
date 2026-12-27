import type { ShareAdapter } from "@mastery/ui/share/adapter";
import { renderPosterBlob, type ShareFormatId } from "@mastery/ui/share/poster";

import { kindOf, type SqlShareCard } from "./kinds";
import { SOCIAL_FORMATS } from "./kinds/types";
import { SQL_POSTER_THEME } from "./theme";

const isSocial = (format: string): format is ShareFormatId => (SOCIAL_FORMATS as readonly string[]).includes(format);

/** What the shared share dialog needs to know about SQL Mastery's cards: it asks each card's kind. */
export const sqlShareAdapter: ShareAdapter<SqlShareCard> = {
    formats: card => kindOf(card).formats?.(card) ?? [...SOCIAL_FORMATS],
    text: (card, t, language) => kindOf(card).text(card, t, language),
    url: card => kindOf(card).url(card),
    filename: (card, format) => {
        const subject = kindOf(card).filenameSubject(card);
        // A format that is not a social shape is the card itself ("certificate"), named by the subject alone.
        return isSocial(format) ? `sqlmastery-${subject}-${format}.png` : `sqlmastery-${subject}.png`;
    },
    render: async (card, format, context) => {
        const kind = kindOf(card);
        if (!isSocial(format)) {
            if (!kind.render) throw new Error(`Card kind ${card.kind} has no "${format}" format`);
            return kind.render(card, format, context);
        }
        return renderPosterBlob(kind.hero(card, context), format, SQL_POSTER_THEME, context);
    },
    titleKey: card => kindOf(card).titleKey,
    descriptionKey: card => kindOf(card).descriptionKey ?? "share.dialog.description.default",
};
