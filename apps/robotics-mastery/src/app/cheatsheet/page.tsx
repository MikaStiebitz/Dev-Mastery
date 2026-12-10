import type { Metadata } from "next";

import { CheatSheetPage } from "~/components/cheatsheet/CheatSheetPage";

export const metadata: Metadata = { title: "Cheat sheet · Robotics Mastery" };

export default function CheatSheetRoute() {
    return <CheatSheetPage />;
}
