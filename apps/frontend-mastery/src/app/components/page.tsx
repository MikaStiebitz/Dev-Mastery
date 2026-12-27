import type { Metadata } from "next";

import { ComponentGallery } from "~/components/pages/ComponentGallery";
import { PageTitle } from "~/contexts/LanguageContext";

export const metadata: Metadata = {
    title: "Component gallery · Frontend Mastery",
    description:
        "Copyable buttons, cards, forms and more in plain HTML and CSS and in Tailwind v4, with live previews.",
};

export default function Route() {
    return (
        <>
            <PageTitle id="components.title" />
            <ComponentGallery />
        </>
    );
}
