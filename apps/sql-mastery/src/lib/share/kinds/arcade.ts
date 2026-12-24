import type { PosterHero } from "@mastery/ui/share/poster";
import { fillTemplate } from "@mastery/ui/share/platforms";

import type { ArcadeGameId } from "~/lib/arcade/games";
import { SITE_URL } from "~/lib/site";

import { SHARE_COLORS as C } from "../palette";
import type { ShareKind } from "./types";

/** An arcade run: the score exactly as the result screen showed it. */
export interface ArcadeShareCard {
    kind: "arcade";
    gameId: ArcadeGameId;
    /** The game's name in the language the card was made in. */
    gameName: string;
    score: number;
    /** The best score before this run. */
    previousBest: number;
}

export const arcadeKind: ShareKind<ArcadeShareCard> = {
    titleKey: "share.dialog.title.arcade",
    text: (card, t, language) =>
        fillTemplate(t("share.text.arcade"), { score: card.score, game: card.gameName }, language),
    url: () => `${SITE_URL}/arcade/`,
    filenameSubject: card => `arcade-${card.gameId}`,
    hero: (card, { t, language }): PosterHero => {
        const number = (value: number) => value.toLocaleString(language);
        const best = Math.max(card.score, card.previousBest);
        const newBest = card.score > card.previousBest;
        return {
            kicker: t("share.card.arcadeKicker"),
            title: card.gameName,
            subtitle: newBest ? t("share.card.arcadeNewBest") : undefined,
            stats: [
                { value: number(card.score), label: t("share.card.arcadePoints"), tone: C.gold },
                { value: number(best), label: t("share.card.arcadeBestLabel"), tone: C.lime },
            ],
            ticker: t("share.card.arcadeChallenge"),
            art: {
                kind: "score",
                path: `~/arcade/${card.gameId}.db`,
                scoreLabel: t("share.card.arcadeScore"),
                score: number(card.score),
                best: newBest ? null : fillTemplate(t("share.card.arcadeBest"), { score: best }, language),
            },
        };
    },
};
