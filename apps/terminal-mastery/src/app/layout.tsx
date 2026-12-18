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

// The arcade marquee face, shared by every Mastery app.
const bungee = Bungee({ weight: "400", subsets: ["latin", "latin-ext"], display: "swap", variable: "--font-bungee" });

const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export const metadata: Metadata = {
    metadataBase: new URL(SITE_URL),
    // Each page names itself as its canonical address (with the trailing slash it is served at), so a
    // variant such as ?utm=… or a missing slash is folded into it. Pages that set their own keep theirs.
    alternates: { canonical: "./" },
    title: en["meta.title"],
    description: en["meta.description"],
    keywords: "linux terminal, bash, learn bash, shell scripting, command line, grep, find, chmod, pipes",
    icons: [
        { rel: "icon", url: `${basePath}/icon.svg`, type: "image/svg+xml" },
        { rel: "apple-touch-icon", url: `${basePath}/apple-touch-icon.png`, sizes: "180x180" },
    ],
    openGraph: {
        title: en["meta.title"],
        description: en["meta.description"],
        siteName: "Terminal Mastery",
        type: "website",
    },
};

// The browser chrome in gm-void, like the page.
export const viewport: Viewport = { themeColor: "#0a1410" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
    return (
        <html
            lang="en"
            className={`${GeistSans.variable} ${GeistMono.variable} ${bungee.variable}`}
            suppressHydrationWarning>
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
