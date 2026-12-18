import "~/styles/globals.css";

import { GeistMono } from "geist/font/mono";
import { GeistSans } from "geist/font/sans";
import type { Metadata, Viewport } from "next";
import { Bungee } from "next/font/google";

import { SeasonalDecor } from "@mastery/app/SeasonalDecor";
import { AccountRoot } from "~/components/account/AccountRoot";
import { OfflineRoot } from "~/components/OfflineRoot";
import { PlacementRoot } from "~/components/PlacementRoot";
import { DocumentLanguage, LanguageProvider } from "~/contexts/LanguageContext";
import { SITE_URL } from "~/lib/site";
import { en } from "~/translations/en";

// The arcade marquee face, shared by the Mastery apps.
const bungee = Bungee({ weight: "400", subsets: ["latin", "latin-ext"], display: "swap", variable: "--font-bungee" });

const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export const metadata: Metadata = {
    metadataBase: new URL(SITE_URL),
    // Each page names itself as its canonical address (with the trailing slash it is served at), so a
    // variant such as ?utm=… or a missing slash is folded into it. Pages that set their own keep theirs.
    alternates: { canonical: "./" },
    title: en["meta.title"],
    description: en["meta.description"],
    keywords: "rust, learn rust, rust tutorial, ownership, borrow checker, lifetimes, rust exercises",
    icons: [
        { rel: "icon", url: `${basePath}/icon.svg`, type: "image/svg+xml" },
        { rel: "apple-touch-icon", url: `${basePath}/apple-touch-icon.png`, sizes: "180x180" },
    ],
    openGraph: {
        title: en["meta.title"],
        description: en["meta.description"],
        siteName: "Rust Mastery",
        type: "website",
    },
};

// The browser chrome in gm-void, like the page.
export const viewport: Viewport = {
    themeColor: "#161210",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
    return (
        <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable} ${bungee.variable}`}>
            <body className="dark bg-gm-void overflow-x-hidden">
                <LanguageProvider>
                    <DocumentLanguage />
                    <PlacementRoot />
                    <OfflineRoot />
                    <AccountRoot>{children}</AccountRoot>
                    <SeasonalDecor />
                </LanguageProvider>
            </body>
        </html>
    );
}
