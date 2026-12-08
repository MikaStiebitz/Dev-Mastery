import "~/styles/globals.css";

import { GeistMono } from "geist/font/mono";
import { GeistSans } from "geist/font/sans";
import type { Metadata, Viewport } from "next";
import { Bungee } from "next/font/google";
import Script from "next/script";

import { AccountDialogProvider } from "~/components/account/AccountDialog";
import { HubAccountProvider } from "~/components/account/HubAccountProvider";
import { Footer } from "~/components/layout/Footer";
import { Navbar } from "~/components/layout/Navbar";
import { SupportRoot } from "~/components/support/SupportRoot";
import { UpdateNotice } from "~/components/UpdateNotice";
import { DocumentLanguage, LanguageProvider } from "~/contexts/LanguageContext";
import { SITE_URL } from "~/lib/site";
import { en } from "~/translations/en";

// The arcade marquee face, shared with both games.
const bungee = Bungee({ weight: "400", subsets: ["latin", "latin-ext"], display: "swap", variable: "--font-bungee" });

// Cloudflare Web Analytics for devmastery.org: cookie-free page views. Only in a build given the token.
const ANALYTICS_TOKEN = process.env.NEXT_PUBLIC_CLOUDFLARE_ANALYTICS_TOKEN?.trim() ?? "";

export const metadata: Metadata = {
    metadataBase: new URL(SITE_URL),
    title: en["meta.title"],
    description: en["meta.description"],
    keywords: "learn git, learn sql, git game, sql game, interactive tutorial, developer tools, browser game",
    alternates: { canonical: "/" },
    openGraph: {
        title: en["meta.title"],
        description: en["meta.description"],
        siteName: "Dev Mastery",
        type: "website",
        url: "/",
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
                        </AccountDialogProvider>
                    </HubAccountProvider>
                    <UpdateNotice />
                </LanguageProvider>
            </body>
        </html>
    );
}
