import type { TranslationKey } from "~/translations/en";

import { CATALOG } from "./catalog.generated";
import { GAMES } from "./games";

/** "Git Mastery: Beginner": Math's courses have their own names, the other apps' courses are their tiers. */
export function courseLabel(app: string, course: string, t: (key: TranslationKey) => string): string {
    const game = GAMES.find(entry => entry.id === app)?.name ?? app;
    if (app === "math") return `${game}: ${t(`cert.course.math.${course}` as TranslationKey)}`;
    const tier = CATALOG[app]?.courses.find(entry => entry.id === course)?.tier;
    return tier ? `${game}: ${t(`progress.tier.${tier}`)}` : game;
}

/** LinkedIn's "add a certification" form, filled in. The member still saves it there. */
export function linkedInAddUrl(certificate: {
    name: string;
    issuedAt: string | null;
    url: string;
    id: string;
}): string {
    const params = new URLSearchParams({
        startTask: "CERTIFICATION_NAME",
        name: certificate.name,
        organizationName: "Dev Mastery",
    });
    const issued = certificate.issuedAt ? new Date(certificate.issuedAt) : null;
    if (issued && !Number.isNaN(issued.getTime())) {
        params.set("issueYear", String(issued.getUTCFullYear()));
        params.set("issueMonth", String(issued.getUTCMonth() + 1));
    }
    params.set("certUrl", certificate.url);
    params.set("certId", certificate.id);
    return `https://www.linkedin.com/profile/add?${params.toString()}`;
}
