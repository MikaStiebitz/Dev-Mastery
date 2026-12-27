import type { Metadata } from "next";

import { Playground } from "~/components/Playground";
import { PageTitle } from "~/contexts/LanguageContext";

export const metadata: Metadata = { title: "Playground · Python Mastery" };

export default function PlaygroundPage() {
    return (
        <>
            <PageTitle id="playground.title" />
            <Playground />
        </>
    );
}
