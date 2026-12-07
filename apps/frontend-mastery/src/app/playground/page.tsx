import type { Metadata } from "next";

import { Playground } from "~/components/pages/Playground";

export const metadata: Metadata = {
    title: "Playground · Frontend Mastery",
    description: "Write HTML and CSS or Tailwind v4 and see it live, on a phone, tablet and desktop width.",
};

export default function PlaygroundRoute() {
    return <Playground />;
}
