import { describe, expect, it } from "vitest";

import {
    PRICE_HUB_PASS,
    PRICE_HUB_PASS_EARLY_BIRD,
    covers,
    earlyBirdActive,
    hasAccess,
    appDisplayName,
    offerFor,
    parseSku,
    publicCatalog,
    skuId,
} from "../src/billing";
import { pkceChallenge, readIdToken, usernameCandidates } from "../src/googleAuth";
import { normalizeEmail, resetMail, verificationMail } from "../src/mail";
import { formEncode, hmacSha256, verifyStripeSignature } from "../src/stripe";

describe("the catalogue", () => {
    it("parses only products that name a real app and course", () => {
        expect(parseSku("hub-pass")).toEqual({ kind: "hub-pass" });
        expect(parseSku("teacher")).toEqual({ kind: "teacher" });
        expect(parseSku("pro:sql")).toEqual({ kind: "pro", app: "sql" });
        expect(parseSku("cert:sql:sql-pro")).toEqual({ kind: "cert", app: "sql", course: "sql-pro" });
        for (const bad of [
            "pro:",
            "pro:nope",
            "cert:sql:pro",
            "cert:sql",
            "pro:SQL",
            "pro:sql:extra",
            "__proto__",
            "",
            42,
            null,
        ]) {
            expect(parseSku(bad), String(bad)).toBeNull();
        }
    });

    it("round-trips ids", () => {
        for (const id of ["hub-pass", "teacher", "pro:git", "cert:git:advanced"]) expect(skuId(parseSku(id)!)).toBe(id);
    });

    it("prices the Hub-Pass at the early-bird price until the configured date", () => {
        const before = Date.parse("2027-01-01T00:00:00Z");
        const after = Date.parse("2027-03-01T00:00:00Z");
        expect(earlyBirdActive("2027-02-01", before)).toBe(true);
        expect(earlyBirdActive("2027-02-01", after)).toBe(false);
        expect(earlyBirdActive("", before)).toBe(false);
        expect(earlyBirdActive("not a date", before)).toBe(false);
        expect(offerFor({ kind: "hub-pass" }, { earlyBirdUntil: "2027-02-01", now: before }).amount).toBe(
            PRICE_HUB_PASS_EARLY_BIRD,
        );
        expect(offerFor({ kind: "hub-pass" }, { earlyBirdUntil: "2027-02-01", now: after }).amount).toBe(
            PRICE_HUB_PASS,
        );
        expect(publicCatalog({ earlyBirdUntil: "2027-02-01", now: before }).hubPass.earlyBird).toBe(true);
    });

    it("gives every product a Managed-Payments tax code and only the teacher plan an end", () => {
        const now = Date.now();
        for (const id of ["hub-pass", "teacher", "pro:sql", "cert:sql:beginner"]) {
            const offer = offerFor(parseSku(id)!, { now });
            expect(offer.taxCode).toMatch(/^txcd_\d{8}$/);
            expect(offer.currency).toBe("eur");
            expect(offer.duration === null).toBe(id !== "teacher");
        }
    });

    it("names products after the app, as learners know it", () => {
        expect(appDisplayName("sql")).toBe("SQL Mastery");
        expect(appDisplayName("api")).toBe("API Mastery");
        expect(appDisplayName("python")).toBe("Python Mastery");
        expect(offerFor({ kind: "cert", app: "git", course: "pro" }, { now: 0 }).name).toBe(
            "Git Mastery verified certificate (pro)",
        );
    });

    it("lets the Hub-Pass cover pro courses and certificates, the teacher plan only pro courses", () => {
        expect(covers("hub-pass", "pro:rust")).toBe(true);
        expect(covers("hub-pass", "cert:rust:pro")).toBe(true);
        expect(covers("hub-pass", "teacher")).toBe(false);
        expect(covers("teacher", "pro:sql")).toBe(true);
        expect(covers("teacher", "cert:sql:beginner")).toBe(false);
        expect(covers("pro:sql", "pro:git")).toBe(false);
        expect(covers("pro:sql", "cert:sql:sql-pro")).toBe(false);
    });

    it("ignores entitlements that have ended", () => {
        const now = Date.parse("2027-06-01T00:00:00Z");
        expect(hasAccess([{ sku: "teacher", expiresAt: "2027-05-01T00:00:00Z" }], "pro:sql", now)).toBe(false);
        expect(hasAccess([{ sku: "teacher", expiresAt: "2027-07-01T00:00:00Z" }], "pro:sql", now)).toBe(true);
        expect(hasAccess([{ sku: "pro:sql", expiresAt: null }], "pro:sql", now)).toBe(true);
    });
});

describe("Stripe", () => {
    it("form-encodes nested parameters the way Stripe reads them", () => {
        expect(
            formEncode({
                mode: "payment",
                line_items: [{ quantity: 1, price_data: { currency: "eur", product_data: { name: "A & B" } } }],
                managed_payments: { enabled: true },
                skipped: undefined,
            }),
        ).toBe(
            [
                "mode=payment",
                "line_items%5B0%5D%5Bquantity%5D=1",
                "line_items%5B0%5D%5Bprice_data%5D%5Bcurrency%5D=eur",
                "line_items%5B0%5D%5Bprice_data%5D%5Bproduct_data%5D%5Bname%5D=A%20%26%20B",
                "managed_payments%5Benabled%5D=true",
            ].join("&"),
        );
    });

    const secret = "whsec_test_secret";
    const body = JSON.stringify({ id: "evt_1", type: "checkout.session.completed" });
    const sign = async (payload: string, at: number, key = secret) => {
        const bytes = await hmacSha256(key, `${at}.${payload}`);
        return Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("");
    };

    it("accepts a correct signature and refuses everything else", async () => {
        const now = 1_800_000_000;
        const good = await sign(body, now);
        expect(await verifyStripeSignature(body, `t=${now},v1=${good}`, secret, now)).toBe(true);
        // A rolled secret: one of several v1 signatures matches.
        expect(await verifyStripeSignature(body, `t=${now},v1=${"00".repeat(32)},v1=${good}`, secret, now)).toBe(true);
        expect(await verifyStripeSignature(`${body} `, `t=${now},v1=${good}`, secret, now)).toBe(false);
        expect(await verifyStripeSignature(body, `t=${now},v1=${await sign(body, now, "other")}`, secret, now)).toBe(
            false,
        );
        expect(await verifyStripeSignature(body, `t=${now},v1=${good}`, secret, now + 301)).toBe(false);
        expect(await verifyStripeSignature(body, `t=${now + 1},v1=${good}`, secret, now)).toBe(false);
        expect(await verifyStripeSignature(body, `v1=${good}`, secret, now)).toBe(false);
        expect(await verifyStripeSignature(body, `t=${now},v1=abc`, secret, now)).toBe(false);
        expect(await verifyStripeSignature(body, `t=${now},v0=${good}`, secret, now)).toBe(false);
        expect(await verifyStripeSignature(body, null, secret, now)).toBe(false);
    });
});

describe("mail", () => {
    it("normalises plausible addresses and refuses the rest", () => {
        expect(normalizeEmail("  Ada@Example.ORG ")).toBe("ada@example.org");
        for (const bad of [
            "",
            "ada",
            "ada@",
            "@example.org",
            "ada@example",
            "a b@example.org",
            "ada@@example.org",
            "<a>@x.org",
            7,
        ]) {
            expect(normalizeEmail(bad), String(bad)).toBeNull();
        }
        expect(normalizeEmail(`${"a".repeat(65)}@example.org`)).toBeNull();
    });

    it("writes both mails in German and English, with the link and no markup injection", () => {
        const de = verificationMail("de", "<script>", "https://api.devmastery.test/account/verify-email#token=abc", 48);
        expect(de.subject).toContain("Bestätige");
        expect(de.text).toContain("#token=abc");
        expect(de.html).not.toContain("<script>");
        const en = resetMail("en", "ada", "https://x.test/#token=t", 1);
        expect(en.subject).toContain("Reset");
        expect(en.text).toContain("1 hour.");
    });
});

describe("Google ID tokens", () => {
    const clientId = "client-123.apps.googleusercontent.com";
    const now = 1_800_000_000;
    const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString("base64url");
    const token = (claims: Record<string, unknown>) => `${encode({ alg: "RS256" })}.${encode(claims)}.sig`;
    const base = {
        iss: "https://accounts.google.com",
        aud: clientId,
        exp: now + 600,
        nonce: "n0nce",
        sub: "1234567890",
        email: "Ada@Example.org",
        email_verified: true,
        given_name: "Ada",
    };

    it("reads a good token", () => {
        expect(readIdToken(token(base), clientId, "n0nce", now)).toEqual({
            sub: "1234567890",
            email: "ada@example.org",
            name: "Ada",
        });
    });

    it("refuses a wrong issuer, audience, nonce or an expired token", () => {
        expect(readIdToken(token({ ...base, iss: "https://evil.example" }), clientId, "n0nce", now)).toBeNull();
        expect(readIdToken(token({ ...base, aud: "someone-else" }), clientId, "n0nce", now)).toBeNull();
        expect(readIdToken(token(base), clientId, "other", now)).toBeNull();
        expect(readIdToken(token({ ...base, exp: now - 1 }), clientId, "n0nce", now)).toBeNull();
        expect(readIdToken(token({ ...base, sub: "" }), clientId, "n0nce", now)).toBeNull();
        expect(readIdToken("not.a.jwt.at.all", clientId, "n0nce", now)).toBeNull();
    });

    it("drops an address Google has not verified", () => {
        expect(readIdToken(token({ ...base, email_verified: false }), clientId, "n0nce", now)?.email).toBeNull();
    });

    it("derives usernames from the name, then the address, then a fallback", () => {
        const names = usernameCandidates({ sub: "s", email: "zoë.k@example.org", name: "Zoë" }, () => 0.5);
        expect(names[0]).toBe("Zoe");
        expect(names[1]).toBe("Zoe5500");
        expect(names).toContain("zoek");
        expect(names.at(-1)).toMatch(/^learner\d{4}$/);
        expect(usernameCandidates({ sub: "s", email: null, name: "李" })[0]).toBe("learner");
    });

    it("makes the S256 challenge of RFC 7636's example", async () => {
        expect(await pkceChallenge("dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk")).toBe(
            "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM",
        );
    });
});
