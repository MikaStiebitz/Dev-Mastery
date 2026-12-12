import type { Metadata } from "next";

import { NotFoundPage } from "~/components/layout/NotFoundPage";
import { en } from "~/translations/en";

// The English title; the page translates it in the browser (lib/pageTitle.ts).
export const metadata: Metadata = {
    title: en["notFound.meta"],
    robots: { index: false, follow: true },
};

/** Served as out/404.html for every path the hub (or a game's route) does not know. */
export default function NotFound() {
    return <NotFoundPage />;
}
