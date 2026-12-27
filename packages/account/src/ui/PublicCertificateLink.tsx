"use client";

import { L, localize } from "@mastery/i18n/text";

import { useOptionalAccountServices } from "../services";

const PUBLIC_PAGE = L("Public page to share (Pro)", "Öffentliche Seite zum Teilen (Pro)");

/**
 * From an earned certificate to its public page: the hub's /certificates, where Pro publishes it.
 * The apps share the hub's origin and sign-in, so the link is all they need.
 */
export function PublicCertificateLink({ language }: { language: string }) {
    const services = useOptionalAccountServices();
    if (!services?.enabled) return null;
    return (
        <a
            href="https://devmastery.org/certificates/"
            className="text-gm-cyan text-center text-sm font-semibold underline underline-offset-2">
            {localize(PUBLIC_PAGE, language)}
        </a>
    );
}
