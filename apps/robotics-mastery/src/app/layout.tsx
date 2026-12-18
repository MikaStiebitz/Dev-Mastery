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
import { BASE_PATH, CLOUDFLARE_ANALYTICS_TOKEN, SITE_URL } from "~/env";
import { en } from "~/translations/en";

// The arcade marquee face, shared by every Mastery app.
const bungee = Bungee({ weight: "400", subsets: ["latin", "latin-ext"], display: "swap", variable: "--font-bungee" });

export const metadata: Metadata = {
    metadataBase: new URL(SITE_URL),
    // Each page names itself as its canonical address (with the trailing slash it is served at), so a
    // variant such as ?utm=… or a missing slash is folded into it. Pages that set their own keep theirs.
    alternates: { canonical: "./" },
    title: en["meta.title"],
    description: en["meta.description"],
    keywords:
        "robotics, electronics, inverse kinematics, forward kinematics, pid controller, arduino, robot arm, transforms, robotik, elektronik",
    icons: [
        { rel: "icon", url: `${BASE_PATH}/icon.svg`, type: "image/svg+xml" },
        { rel: "apple-touch-icon", url: `${BASE_PATH}/apple-touch-icon.png`, sizes: "180x180" },
    ],
    appleWebApp: { capable: true, title: "Robotics Mastery", statusBarStyle: "black-translucent" },
    // The copy under the hub is not indexed (stage-subpath.mjs sends noindex); the canonical home is the hub.
    openGraph: {
        title: en["meta.title"],
        description: en["meta.description"],
        siteName: "Robotics Mastery",
        type: "website",
    },
};

// The browser chrome in gm-void, like the page. Keep in step with styles/theme.css.
export const viewport: Viewport = {
    themeColor: "#031008",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
    return (
        <html
            lang="en"
            className={`${GeistSans.variable} ${GeistMono.variable} ${bungee.variable}`}
            suppressHydrationWarning>
            <body className="dark bg-gm-void overflow-x-hidden">
                {CLOUDFLARE_ANALYTICS_TOKEN ? (
                    // Cloudflare Web Analytics: cookie-free page views, no personal data.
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
