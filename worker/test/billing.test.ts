import { describe, expect, it } from "vitest";

import {
    PRICE_PRO,
    PRICE_PRO_EARLY_BIRD,
    PRO_SKU,
    covers,
    earlyBirdActive,
    hasAccess,
    offerFor,
    parseSku,
    publicCatalog,
    skuId,
} from "../src/billing";
import { pkceChallenge, usernameCandidates } from "../src/oauth";
import { readIdToken } from "../src/oauthProviders";
import {
    accountDeletedMail,
    emailChangedMail,
    normalizeEmail,
    passwordChangedMail,
    proThanksMail,
    resetMail,
    verificationMail,
} from "../src/mail";
import { formEncode, hmacSha256, verifyStripeSignature } from "../src/stripe";

describe("the catalogue", () => {
    it("knows exactly one product, Pro", () => {
        expect(parseSku("pro")).toEqual({ kind: "pro" });
        expect(skuId(parseSku("pro")!)).toBe(PRO_SKU);
        for (const bad of ["hub-pass", "teacher", "pro:sql", "cert:sql:sql-pro", "PRO", "__proto__", "", 42, null]) {
            expect(parseSku(bad), String(bad)).toBeNull();
        }
    });

    it("sells Pro at the launch price until the configured date", () => {
        const before = Date.parse("2027-01-01T00:00:00Z");
        const after = Date.parse("2027-03-01T00:00:00Z");
        expect(earlyBirdActive("2027-02-01", before)).toBe(true);
        expect(earlyBirdActive("2027-02-01", after)).toBe(false);
        expect(earlyBirdActive("", before)).toBe(false);
        expect(earlyBirdActive("not a date", before)).toBe(false);
        // A plain date is the last launch day, in Berlin: still on that evening, over the next morning.
        expect(earlyBirdActive("2027-02-01", Date.parse("2027-02-01T22:30:00Z"))).toBe(true);
        expect(earlyBirdActive("2027-02-01", Date.parse("2027-02-01T23:30:00Z"))).toBe(false);
        expect(offerFor({ kind: "pro" }, { earlyBirdUntil: "2027-02-01", now: before }).amount).toBe(
            PRICE_PRO_EARLY_BIRD,
        );
        expect(offerFor({ kind: "pro" }, { earlyBirdUntil: "2027-02-01", now: after }).amount).toBe(PRICE_PRO);
        expect(publicCatalog({ earlyBirdUntil: "2027-02-01", now: before }).pro).toEqual({
            amount: PRICE_PRO_EARLY_BIRD,
            regularAmount: PRICE_PRO,
            earlyBird: true,
            earlyBirdUntil: "2027-02-01T23:00:00.000Z",
        });
        expect(publicCatalog({ now: after }).pro.earlyBird).toBe(false);
    });

    it("keeps an open launch price on with no end date until one is set", () => {
        const now = Date.parse("2030-01-01T00:00:00Z");
        expect(earlyBirdActive("open", now)).toBe(true);
        expect(offerFor({ kind: "pro" }, { earlyBirdUntil: "open", now }).amount).toBe(PRICE_PRO_EARLY_BIRD);
        expect(publicCatalog({ earlyBirdUntil: "open", now }).pro).toEqual({
            amount: PRICE_PRO_EARLY_BIRD,
            regularAmount: PRICE_PRO,
            earlyBird: true,
            earlyBirdUntil: null,
        });
    });

    it("gives Pro a Managed-Payments tax code and no end", () => {
        const offer = offerFor({ kind: "pro" }, { now: Date.now() });
        expect(offer.taxCode).toMatch(/^txcd_\d{8}$/);
        expect(offer.currency).toBe("eur");
        expect(offer.duration).toBeNull();
        expect(offer.name).toBe("Dev Mastery Pro");
    });

    it("counts an old hand-granted Hub-Pass as Pro", () => {
        expect(covers("pro", "pro")).toBe(true);
        expect(covers("hub-pass", "pro")).toBe(true);
        expect(covers("pro", "hub-pass")).toBe(false);
        expect(covers("pro:sql", "pro")).toBe(false);
    });

    it("ignores entitlements that have ended", () => {
        const now = Date.parse("2027-06-01T00:00:00Z");
        expect(hasAccess([{ sku: "pro", expiresAt: "2027-05-01T00:00:00Z" }], "pro", now)).toBe(false);
        expect(hasAccess([{ sku: "pro", expiresAt: "2027-07-01T00:00:00Z" }], "pro", now)).toBe(true);
        expect(hasAccess([{ sku: "pro", expiresAt: null }], "pro", now)).toBe(true);
    });
});

describe("account mail", () => {
    it("writes the security notices and the Pro thank-you in both languages, without a button where none fits", () => {
        for (const language of ["en", "de"] as const) {
            for (const mail of [
                passwordChangedMail(language, "ada"),
                emailChangedMail(language, "ada"),
                accountDeletedMail(language, "ada"),
            ]) {
                expect(mail.subject.length).toBeGreaterThan(10);
                expect(mail.text).toContain("ada");
                expect(mail.html).not.toContain("<a ");
            }
            const thanks = proThanksMail(language, "ada", "https://devmastery.org/");
            expect(thanks.text).toContain("https://devmastery.org/pro");
            expect(thanks.html).toContain('href="https://devmastery.org/pro"');
            // § 312f BGB: the confirmation carries the seller and the withdrawal notice.
            expect(thanks.text).toContain("Mikkon Studios");
            expect(thanks.text).toContain("https://devmastery.org/widerruf/");
            expect(proThanksMail(language, "ada", undefined).html).not.toContain("<a ");
        }
        expect(passwordChangedMail("de", "ada").subject).toContain("Passwort");
    });

    it("escapes a name in the HTML", () => {
        expect(passwordChangedMail("en", "<b>x</b>").html).not.toContain("<b>x</b>");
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

    it("never derives a username from the provider's name or address", () => {
        const names = usernameCandidates(() => 0.5);
        expect(names[0]).toBe("learner");
        expect(names[1]).toBe("learner5500");
        expect(names.every(name => /^learner\d{0,4}$/.test(name))).toBe(true);
    });

    it("makes the S256 challenge of RFC 7636's example", async () => {
        expect(await pkceChallenge("dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk")).toBe(
            "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM",
        );
    });
});
