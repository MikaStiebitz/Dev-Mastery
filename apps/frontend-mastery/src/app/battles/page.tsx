import type { Metadata } from "next";

import { BattleIndex } from "~/components/battles/BattleIndex";
import { PageTitle } from "~/contexts/LanguageContext";

export const metadata: Metadata = {
    title: "CSS battles · Frontend Mastery",
    description: "Rebuild a picture with HTML and CSS alone. Scored by pixels, with a size to beat.",
};

export default function BattlesRoute() {
    return (
        <>
            <PageTitle id="battles.title" />
            <BattleIndex />
        </>
    );
}
