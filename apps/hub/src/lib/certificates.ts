import type { TranslationKey } from "~/translations/en";

import { CATALOG } from "./catalog.generated";
import { GAMES } from "./games";

type Translate = (key: TranslationKey) => string;

/**
 * Courses a tier would not tell apart: Math's topics, Frontend's two courses per tier, and Agentic's two
 * short courses beside "Advanced".
 */
const NAMED_COURSES: Readonly<Record<string, readonly string[]>> = {
    frontend: ["css-basics", "html-a11y", "css-layout", "css-modern", "tailwind"],
    agentic: ["toolbox", "review"],
};

/** The app and its course: a course named above by its name, every other one by its tier. */
export function courseParts(app: string, course: string, t: Translate): { game: string; title: string | null } {
    const game = GAMES.find(entry => entry.id === app)?.name ?? app;
    if (app === "math" || NAMED_COURSES[app]?.includes(course)) {
        return { game, title: t(`cert.course.${app}.${course}` as TranslationKey) };
    }
    const tier = CATALOG[app]?.courses.find(entry => entry.id === course)?.tier;
    return { game, title: tier ? t(`progress.tier.${tier}`) : null };
}

/** The same as one line: "Git Mastery: Beginner". */
export function courseLabel(app: string, course: string, t: Translate): string {
    const { game, title } = courseParts(app, course, t);
    return title === null ? game : `${game}: ${title}`;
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
