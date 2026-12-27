import { SITE_URL } from "~/env";

/** Addresses of the guides; every one ends in a slash (the export's canonical form). */
export const GUIDES_PATH = "/guides/";
export const guidePath = (slug: string): string => `/guides/${slug}/`;

/** An absolute URL on this site, for a path such as "/guides/". */
export const pageUrl = (path = "/"): string => `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
