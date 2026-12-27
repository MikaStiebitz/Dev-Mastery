import type { Metadata } from "next";

import { WithdrawalPage } from "~/components/legal/WithdrawalPage";
import { PageTitle } from "~/contexts/LanguageContext";
import { en } from "~/translations/en";

// The title is the English one; <PageTitle> translates it in the browser.
export const metadata: Metadata = {
    title: en["legal.withdraw.meta"],
    alternates: { canonical: "/widerruf/" },
};

export default function Page() {
    return (
        <>
            <PageTitle id="legal.withdraw.meta" />
            <WithdrawalPage />
        </>
    );
}
