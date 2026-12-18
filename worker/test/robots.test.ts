import { describe, expect, it } from "vitest";

import worker from "../src/index";
import type { Env } from "../src/types";

const env = { ALLOWED_ORIGINS: "https://devmastery.org", SESSION_TTL_DAYS: "90" } as Env;

/** api.devmastery.org is part of the devmastery.org Search Console property: it must stay out of search results. */
describe("search engines and the API", () => {
    it("is closed to crawlers by robots.txt", async () => {
        const response = await worker.fetch(new Request("https://api.devmastery.org/robots.txt"), env);
        expect(response.status).toBe(200);
        expect(await response.text()).toBe("User-agent: *\nDisallow: /\n");
    });

    it("marks every JSON answer noindex, errors included", async () => {
        for (const path of ["/v1/health", "/nothing-here"]) {
            const response = await worker.fetch(new Request(`https://api.devmastery.org${path}`), env);
            expect(response.headers.get("X-Robots-Tag"), path).toBe("noindex");
        }
    });
});
