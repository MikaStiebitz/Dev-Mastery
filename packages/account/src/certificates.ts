/**
 * The client of the public certificate pages (`worker/src/certificateRoutes.ts`): the account's
 * earned certificates, publishing one (Pro), and what a visitor of the link sees. Nothing throws.
 */

import { createAccountClient } from "./client";

export interface CertificateShare {
    /** The secret part of the public link. */
    id: string;
    /** Only what the owner typed to be shown; null when the page shows no name. */
    name: string | null;
}

export interface EarnedCertificate {
    app: string;
    course: string;
    issuedAt: string | null;
    share: CertificateShare | null;
}

export interface PublicCertificate {
    app: string;
    course: string;
    name: string | null;
    issuedAt: string | null;
}

export function createCertificateClient({ baseUrl }: { baseUrl: string }) {
    const { call } = createAccountClient({ baseUrl, app: "hub" });
    return {
        list: (token: string) =>
            call<{ pro: boolean; certificates: EarnedCertificate[] }>("/v1/certificates", { token }),
        publish: (token: string, body: { app: string; course: string; name: string }) =>
            call<CertificateShare>("/v1/certificates/share", { method: "POST", token, body }),
        unpublish: (token: string, body: { app: string; course: string }) =>
            call<Record<string, never>>("/v1/certificates/share", { method: "DELETE", token, body }),
        view: (id: string) => call<PublicCertificate>(`/v1/certificates/public/${encodeURIComponent(id)}`),
    };
}
