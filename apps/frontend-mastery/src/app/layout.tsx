import "~/styles/globals.css";

import { GeistMono } from "geist/font/mono";
import { GeistSans } from "geist/font/sans";
import type { Metadata, Viewport } from "next";
import { Bungee } from "next/font/google";
import Script from "next/script";

import { SeasonalDecor } from "@mastery/app/SeasonalDecor";
import { AccountRoot } from "~/components/account/AccountRoot";
import { OfflineRoot } from "~/components/OfflineRoot";
import { PlacementRoot } from "~/components/PlacementRoot";
import { DocumentLanguage, LanguageProvider } from "~/contexts/LanguageContext";
import { CLOUDFLARE_ANALYTICS_TOKEN } from "~/env";
import { SITE_URL } from "~/lib/site";
import { en } from "~/translations/en";

// The arcade marquee face, shared with the other Mastery apps.
const bungee = Bungee({ weight: "400", subsets: ["latin", "latin-ext"], display: "swap", variable: "--font-bungee" });

export const metadata: Metadata = {
    metadataBase: new URL(SITE_URL),
    // Each page names itself as its canonical address (with the trailing slash it is served at), so a
    // variant such as ?utm=… or a missing slash is folded into it. Pages that set their own keep theirs.
    alternates: { canonical: "./" },
    title: en["meta.title"],
    description: en["meta.description"],
    keywords:
        "css, tailwind, learn css, flexbox, grid, responsive design, css battle, frontend, tailwind v4, container queries",
    icons: [
        { rel: "icon", url: `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/icon.svg`, type: "image/svg+xml" },
        {
            rel: "apple-touch-icon",
            url: `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/apple-touch-icon.png`,
            sizes: "180x180",
        },
    ],
    openGraph: {
        title: en["meta.title"],
        description: en["meta.description"],
        siteName: "Frontend Mastery",
        type: "website",
    },
};

// The browser chrome in gm-void, like the page.
export const viewport: Viewport = {
    themeColor: "#130d08",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
    return (
        <html
            lang="en"
            className={`${GeistSans.variable} ${GeistMono.variable} ${bungee.variable}`}
            suppressHydrationWarning>
            <body className="dark bg-gm-void overflow-x-hidden">
                {CLOUDFLARE_ANALYTICS_TOKEN ? (
                    // Cloudflare Web Analytics: cookie-free page views, no personal data. Only in a
                    // build that was given the site token, never in development.
                    <Script
                        defer
                        src="https://static.cloudflareinsights.com/beacon.min.js"
                        data-cf-beacon={JSON.stringify({ token: CLOUDFLARE_ANALYTICS_TOKEN })}
                    />
                ) : null}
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
