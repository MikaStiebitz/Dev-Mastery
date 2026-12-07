import type { Metadata } from "next";

import { Playground } from "~/components/Playground";

export const metadata: Metadata = { title: "Playground · Python Mastery" };

export default function PlaygroundPage() {
    return <Playground />;
}
