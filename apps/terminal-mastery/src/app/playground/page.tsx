import type { Metadata } from "next";

import { Playground } from "~/components/playground/Playground";

export const metadata: Metadata = {
    title: "Playground · Terminal Mastery",
    description: "A free simulated Linux shell with a small project to explore. Nothing here touches your computer.",
};

export default function PlaygroundPage() {
    return <Playground />;
}
