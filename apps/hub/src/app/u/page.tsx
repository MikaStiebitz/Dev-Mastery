import type { Metadata } from "next";

import { ProfileView } from "~/components/profile/ProfileView";
import { PageTitle } from "~/contexts/LanguageContext";
import { en } from "~/translations/en";

// What people write about themselves and their links: not for search engines, which also takes away
// the reason to fill a profile with links for them.
export const metadata: Metadata = {
    title: en["profile.public.meta"],
    robots: { index: false, follow: false },
};

export default function Page() {
    return (
        <>
            <PageTitle id="profile.public.meta" />
            <ProfileView />
        </>
    );
}
