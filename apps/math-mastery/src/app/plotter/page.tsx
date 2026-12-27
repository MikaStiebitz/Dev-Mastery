import type { Metadata } from "next";

import { PlotterPage } from "~/components/plotter/PlotterPage";
import { PageTitle } from "~/contexts/LanguageContext";

export const metadata: Metadata = {
    title: "Function plotter · Math Mastery",
    description: "Plot up to four functions, read a table of values and calculate on the side. Free, in your browser.",
};

export default function PlotterRoute() {
    return (
        <>
            <PageTitle id="plotter.title" />
            <PlotterPage />
        </>
    );
}
