import type { Metadata } from "next";

import { LabPage } from "~/components/lab/LabPage";
import { PageTitle } from "~/contexts/LanguageContext";

export const metadata: Metadata = { title: "Lab · Robotics Mastery" };

export default function LabRoute() {
    return (
        <>
            <PageTitle id="lab.title" />
            <LabPage />
        </>
    );
}
