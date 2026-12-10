import type { Metadata } from "next";

import { PlotterPage } from "~/components/plotter/PlotterPage";

export const metadata: Metadata = {
    title: "Function plotter · Math Mastery",
    description: "Plot up to four functions, read a table of values and calculate on the side. Free, in your browser.",
};

export default function PlotterRoute() {
    return <PlotterPage />;
}
