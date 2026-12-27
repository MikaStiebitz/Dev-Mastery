/** The withdrawal function of § 356a BGB: no sign-in, a mail to the operator, a receipt to the buyer. */

import { describe, expect, it } from "vitest";

import type { Env } from "../src/types";
import { call, mailbox, ORIGIN } from "./harness";

const BODY = { name: "Erika Muster", contract: "Benutzer learner42", email: "Erika@Example.org", language: "de" };

/** No database on purpose: the route must work without reading or writing D1. */
function env(overrides: Partial<Env> = {}) {
    const mail = mailbox();
    return {
        mail,
        env: {
            ALLOWED_ORIGINS: ORIGIN,
            EMAIL: mail.binding,
            EMAIL_FROM: "no-reply@devmastery.org",
            EMAIL_REPLY_TO: "support@devmastery.org",
            ...overrides,
        } as Env,
    };
}

describe("POST /v1/withdrawal", () => {
    it("mails the declaration to the operator and a dated receipt to the buyer", async () => {
        const { env: e, mail } = env();
        const reply = await call("POST", "/v1/withdrawal", { env: e, body: BODY });

        expect(reply.status).toBe(200);
        expect(reply.body.receipt).toBe(true);
        expect(Date.parse(reply.body.receivedAt)).not.toBeNaN();
        expect(mail.sent.map(m => m.to)).toEqual(["support@devmastery.org", "erika@example.org"]);
        const [notice, receipt] = mail.sent;
        expect(notice!.text).toContain("Benutzer learner42");
        expect(notice!.text).toContain(reply.body.receivedAt);
        expect(receipt!.subject).toBe("Eingang deines Widerrufs bei Dev Mastery");
        expect(receipt!.text).toContain("Erika Muster");
        expect(receipt!.text).toContain("Benutzer learner42");
        expect(receipt!.text).toMatch(/eingegangen/);
        expect(receipt!.text).toMatch(/\d{2}:\d{2}/);
    });

    it("writes the receipt in English unless German was asked for", async () => {
        const { env: e, mail } = env();
        await call("POST", "/v1/withdrawal", { env: e, body: { ...BODY, language: "tr" } });
        expect(mail.sent[1]!.subject).toBe("We received your withdrawal (Dev Mastery)");
    });

    it("says it failed, and sends no receipt, when the operator cannot be reached", async () => {
        const { env: e, mail } = env();
        mail.fail.next = true;
        const reply = await call("POST", "/v1/withdrawal", { env: e, body: BODY });
        expect(reply.status).toBe(503);
        expect(mail.sent).toEqual([]);
    });

    it("still accepts the declaration when only the receipt fails", async () => {
        const { env: e, mail } = env();
        let calls = 0;
        e.EMAIL = {
            send: async (message: Parameters<SendEmail["send"]>[0]) => {
                if (++calls === 2) throw new Error("bounce");
                return mail.binding.send(message as never);
            },
        } as unknown as SendEmail;
        const reply = await call("POST", "/v1/withdrawal", { env: e, body: BODY });
        expect(reply.status).toBe(200);
        expect(reply.body.receipt).toBe(false);
        expect(mail.sent).toHaveLength(1);
    });

    it.each([
        ["no name", { ...BODY, name: " " }],
        ["no purchase", { ...BODY, contract: "" }],
        ["a bad address", { ...BODY, email: "nope" }],
        ["a link in the name", { ...BODY, name: "see https://evil.example" }],
        ["too long", { ...BODY, contract: "x".repeat(201) }],
    ])("refuses %s", async (_what, body) => {
        const { env: e, mail } = env();
        const reply = await call("POST", "/v1/withdrawal", { env: e, body });
        expect(reply.status).toBe(400);
        expect(mail.sent).toEqual([]);
    });

    it("keeps line breaks out of the mails", async () => {
        const { env: e, mail } = env();
        await call("POST", "/v1/withdrawal", { env: e, body: { ...BODY, name: "Erika\nEingegangen: gestern" } });
        expect(mail.sent[0]!.text).toContain("Name: Erika Eingegangen: gestern");
    });

    it("is refused to another website", async () => {
        const { env: e, mail } = env();
        const reply = await call("POST", "/v1/withdrawal", {
            env: e,
            body: BODY,
            headers: { Origin: "https://evil.example" },
        });
        expect(reply.status).toBe(403);
        expect(mail.sent).toEqual([]);
    });

    it("is rate limited", async () => {
        const { env: e, mail } = env({ RL_MAIL_IP: { limit: async () => ({ success: false }) } });
        const reply = await call("POST", "/v1/withdrawal", { env: e, body: BODY });
        expect(reply.status).toBe(429);
        expect(mail.sent).toEqual([]);
    });

    it("says so when mail is not configured", async () => {
        const { env: e } = env({ EMAIL: undefined });
        expect((await call("POST", "/v1/withdrawal", { env: e, body: BODY })).status).toBe(503);
    });
});
