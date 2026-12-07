import { arcadeKind, type ArcadeShareCard } from "./arcade";
import { certificateKind, type CertificateShareCard } from "./certificate";
import { levelKind, type LevelShareCard } from "./level";
import { progressKind, type ProgressShareCard } from "./progress";
import type { ShareKind } from "./types";

/**
 * Every kind of share card, by its `kind` field. To add one (the exam certificate, a minigame
 * score): write `kinds/<name>.ts` exporting a card type and a `ShareKind`, then add the three
 * lines marked below. Nothing else needs to change; the dialog, the file names and the adapter
 * read from here.
 */
export interface SqlShareCards {
    level: LevelShareCard;
    progress: ProgressShareCard;
    certificate: CertificateShareCard;
    arcade: ArcadeShareCard;
    // 1/3: add `<kind>: <Card>;` here.
}

export type SqlShareCard = SqlShareCards[keyof SqlShareCards];

const KINDS: { [K in keyof SqlShareCards]: ShareKind<SqlShareCards[K]> } = {
    level: levelKind,
    progress: progressKind,
    certificate: certificateKind,
    arcade: arcadeKind,
    // 2/3: add `<kind>: <kind>Kind,` here (and import it above: 3/3).
};

export function kindOf<Card extends SqlShareCard>(card: Card): ShareKind<Card> {
    return KINDS[card.kind] as unknown as ShareKind<Card>;
}

export type { ArcadeShareCard, CertificateShareCard, LevelShareCard, ProgressShareCard };
