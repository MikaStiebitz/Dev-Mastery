import type { Metadata } from "next";

import { PlaygroundPage } from "~/components/playground/PlaygroundPage";
import { PageTitle } from "~/contexts/LanguageContext";

export const metadata: Metadata = {
    title: "Playground · API Mastery",
    description:
        "Send any request to the practice server: books, authors, users, login, webhooks and GraphQL. Nothing leaves your browser.",
};

export default function Page() {
    return (
        <>
            <PageTitle id="playground.title" />
            <PlaygroundPage />
        </>
    );
}
