import type { Metadata } from "next";

import { ProfileEditor } from "~/components/profile/ProfileEditor";
import { PageTitle } from "~/contexts/LanguageContext";
import { en } from "~/translations/en";

export const metadata: Metadata = {
    title: en["profile.meta"],
    robots: { index: false, follow: false },
};

export default function Page() {
    return (
        <>
            <PageTitle id="profile.meta" />
            <ProfileEditor />
        </>
    );
}
