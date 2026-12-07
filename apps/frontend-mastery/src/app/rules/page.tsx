import type { Metadata } from "next";

import { RulesPage } from "~/components/pages/RulesPage";

export const metadata: Metadata = {
    title: "Frontend rules · Frontend Mastery",
    description:
        "Short, current rules for accessibility, contrast, spacing, type, motion and performance, with live before and after demos.",
};

export default function Route() {
    return <RulesPage />;
}
