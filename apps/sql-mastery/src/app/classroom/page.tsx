import type { Metadata } from "next";

import { ClassroomHub } from "~/components/classroom/ClassroomHub";
import { PageTitle } from "~/contexts/LanguageContext";
import { en } from "~/translations/en";

export const metadata: Metadata = {
    title: `${en["classroom.title"]} · SQL Mastery`,
    description: en["classroom.lead.signedOut"],
};

export default function ClassroomPage() {
    return (
        <>
            <PageTitle id="classroom.title" />
            <ClassroomHub />
        </>
    );
}
