import type { Metadata } from "next";

import { InspirationPage } from "~/components/pages/InspirationPage";

export const metadata: Metadata = {
    title: "Inspiration · Frontend Mastery",
    description: "Award sites, galleries, component libraries and learning resources, each one checked.",
};

export default function Route() {
    return <InspirationPage />;
}
