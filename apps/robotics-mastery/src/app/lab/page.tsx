import type { Metadata } from "next";

import { LabPage } from "~/components/lab/LabPage";

export const metadata: Metadata = { title: "Lab · Robotics Mastery" };

export default function LabRoute() {
    return <LabPage />;
}
