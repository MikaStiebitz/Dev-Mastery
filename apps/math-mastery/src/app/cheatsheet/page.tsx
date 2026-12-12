import type { Metadata } from "next";

import { CheatSheetPage } from "~/components/cheatsheet/CheatSheetPage";

export const metadata: Metadata = { title: "Formulas · Math Mastery" };

export default function CheatSheetRoute() {
    return <CheatSheetPage />;
}
