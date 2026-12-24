import "~/styles/globals.css";

import { GeistMono } from "geist/font/mono";
import { GeistSans } from "geist/font/sans";
import type { Metadata, Viewport } from "next";
import { Bungee } from "next/font/google";
import Script from "next/script";

import { SeasonalDecor } from "@mastery/app/SeasonalDecor";
import { AccountDialogProvider } from "~/components/account/AccountDialog";
import { HubAiAssistant } from "~/components/account/HubAiAssistant";
import { HubAccountProvider } from "~/components/account/HubAccountProvider";
import { Footer } from "~/components/layout/Footer";
import { Navbar } from "~/components/layout/Navbar";
import { SupportRoot } from "~/components/support/SupportRoot";
import { UpdateNotice } from "~/components/UpdateNotice";
import { DocumentLanguage, LanguageProvider } from "~/contexts/LanguageContext";
import { jsonLdScript, OG_IMAGE, siteJsonLd, SITE_DESCRIPTION, SITE_NAME } from "~/lib/seo";
import { SITE_URL } from "~/lib/site";
import { en } from "~/translations/en";

// The arcade marquee face, shared with both games.
const bungee = Bungee({ weight: "400", subsets: ["latin", "latin-ext"], display: "swap", variable: "--font-bungee" });

// Cloudflare Web Analytics for devmastery.org: cookie-free page views. Only in a build given the token.
const ANALYTICS_TOKEN = process.env.NEXT_PUBLIC_CLOUDFLARE_ANALYTICS_TOKEN?.trim() ?? "";

export const metadata: Metadata = {
    metadataBase: new URL(SITE_URL),
    title: { default: en["meta.title"], template: `%s · ${SITE_NAME}` },
    description: SITE_DESCRIPTION,
    applicationName: SITE_NAME,
    keywords:
        "learn git, learn sql, learn python, learn rust, learn math, linux terminal, git game, sql game, interactive tutorial, developer tools, browser game",
    alternates: { canonical: "/" },
    // Google wants a favicon that is a multiple of 48 px (favicon.ico carries 16, 32 and 48) or an SVG.
    icons: {
        icon: [
            { url: "/favicon.ico", sizes: "48x48" },
            { url: "/icon.svg", type: "image/svg+xml", sizes: "any" },
            { url: "/icon-192.png", type: "image/png", sizes: "192x192" },
        ],
        apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }],
    },
    manifest: "/manifest.webmanifest",
    robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large" } },
    openGraph: {
        title: en["meta.title"],
        description: SITE_DESCRIPTION,
        siteName: SITE_NAME,
        type: "website",
        url: "/",
        locale: "en_US",
        alternateLocale: ["de_DE", "es_ES", "fa_IR", "hi_IN", "pt_BR", "tr_TR"],
        images: [OG_IMAGE],
    },
    twitter: {
        card: "summary_large_image",
        title: en["meta.title"],
        description: SITE_DESCRIPTION,
        images: [OG_IMAGE.url],
    },
};

// The browser chrome in gm-void, like the page.
export const viewport: Viewport = {
    themeColor: "#0d0911",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
    return (
        <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable} ${bungee.variable}`}>
            <body className="dark bg-gm-void min-h-screen overflow-x-hidden antialiased">
                <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(siteJsonLd()) }} />
                {ANALYTICS_TOKEN ? (
                    <Script
                        defer
                        src="https://static.cloudflareinsights.com/beacon.min.js"
                        data-cf-beacon={JSON.stringify({ token: ANALYTICS_TOKEN })}
                    />
                ) : null}
                <LanguageProvider>
                    <DocumentLanguage />
                    <HubAccountProvider>
                        <AccountDialogProvider>
                            <SupportRoot>
                                <Navbar />
                                <main id="main">{children}</main>
                                <Footer />
                            </SupportRoot>
                            <HubAiAssistant />
                        </AccountDialogProvider>
                    </HubAccountProvider>
                    <UpdateNotice />
                    <SeasonalDecor particles />
                </LanguageProvider>
            </body>
        </html>
    );
}
