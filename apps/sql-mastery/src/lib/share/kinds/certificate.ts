import { outOf } from "@mastery/i18n/numbers";
import { localize } from "@mastery/i18n/text";
import type { PosterHero } from "@mastery/ui/share/poster";
import { fillTemplate } from "@mastery/ui/share/platforms";

import { canvasToBlob, certificateText, renderCertificate, type CertificateFacts } from "~/lib/certificate";
import { SITE_URL } from "~/lib/site";

import { SHARE_COLORS as C } from "../palette";
import { SOCIAL_FORMATS, type ShareKind } from "./types";

/** A course certificate: the certificate itself as an image, or a social card about it. */
export interface CertificateShareCard extends CertificateFacts {
    kind: "certificate";
    /** The certificate's title in the language the card was made in, for the caption. */
    courseName: string;
}

export const certificateKind: ShareKind<CertificateShareCard> = {
    titleKey: "share.dialog.title.certificate",
    descriptionKey: "share.dialog.description.certificate",
    // The certificate sheet first: that is what someone sharing a certificate wants to show.
    formats: () => ["certificate", ...SOCIAL_FORMATS],
    text: (card, t, language) =>
        fillTemplate(
            t("share.text.certificate"),
            {
                course: card.courseName,
                levels: card.levelsTotal,
                solved: card.examSolved,
                total: card.examTotal,
            },
            language,
        ),
    url: () => `${SITE_URL}/`,
    filenameSubject: card => `certificate-${card.courseId}`,
    hero: (card, { t, language }): PosterHero => {
        const number = (value: number) => value.toLocaleString(language);
        return {
            kicker: t("share.card.certificateKicker"),
            title: localize(card.title, language),
            subtitle: card.name,
            stats: [
                { value: number(card.levelsTotal), label: t("share.card.levels"), tone: C.lime },
                {
                    value: outOf(card.examSolved, card.examTotal, language),
                    label: t("share.card.examTasks"),
                    tone: C.gold,
                },
            ],
            ticker: t("share.card.tagline"),
            art: {
                kind: "score",
                path: `~/certificates/${card.courseId}.db`,
                scoreLabel: t("share.card.examScore"),
                score: outOf(card.examSolved, card.examTotal, language),
                best: null,
            },
        };
    },
    render: async (card, _format, { t, language }) =>
        canvasToBlob(await renderCertificate(certificateText(card, t, language))),
};
