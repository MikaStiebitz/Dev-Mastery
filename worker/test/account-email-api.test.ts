import { beforeAll, beforeEach, describe, expect, it } from "vitest";

import { MAILS_PER_HOUR } from "../src/accountRoutes";
import type { Env } from "../src/types";
import {
    PASSWORD,
    baseEnv,
    call,
    count,
    mailbox,
    openDatabase,
    register,
    tokenFromMail,
    type Account,
} from "./harness";

/**
 * Email on an account, end to end: adding and confirming an address, and resetting a password.
 * What matters most is what an attacker cannot do: confirm someone else's address, learn from the
 * reset form who has an account, reuse a link, or keep a stolen session after a reset.
 */

const sqlite = await openDatabase();

describe.skipIf(sqlite === null)("email and password reset", () => {
    let env: Env;
    let box: ReturnType<typeof mailbox>;
    let ada: Account;
    let ben: Account;

    beforeAll(async () => {
        box = mailbox();
        env = baseEnv(sqlite!, { EMAIL: box.binding });
        ada = await register(env, sqlite!, "ada_mail");
        ben = await register(env, sqlite!, "ben_mail");
    }, 30_000);

    beforeEach(() => {
        sqlite!.exec(`DELETE FROM auth_tokens;
                      UPDATE users SET email = NULL, email_verified_at = 0;`);
        box.sent.length = 0;
    });

    const setEmail = (account: Account, email: unknown, password: unknown = PASSWORD, e = env) =>
        call("POST", "/v1/account/email", { env: e, token: account.token, body: { email, password } });
    const verify = (token: string) => call("POST", "/v1/auth/email/verify", { env, body: { token } });
    const profile = (account: Account) => call("GET", "/v1/account/profile", { env, token: account.token });

    it("starts without an address and reports what the account has", async () => {
        const reply = await profile(ada);
        expect(reply.status).toBe(200);
        expect(reply.body).toMatchObject({
            username: "ada_mail",
            email: null,
            emailVerified: false,
            hasPassword: true,
            google: false,
            entitlements: [],
        });
    });

    it("asks for the password before setting an address", async () => {
        expect((await setEmail(ada, "ada@example.org", "wrong-password-here")).status).toBe(401);
        expect((await setEmail(ada, "ada@example.org", null)).status).toBe(401);
        expect(box.sent).toHaveLength(0);
    });

    it("refuses something that is not an address", async () => {
        const reply = await setEmail(ada, "not-an-address");
        expect(reply.status).toBe(400);
        expect(reply.body.error).toBe("invalid_email");
    });

    it("sends a confirmation and confirms the address with the link, once", async () => {
        const reply = await setEmail(ada, "Ada@Example.org", PASSWORD);
        expect(reply.status).toBe(200);
        expect(reply.body).toEqual({ email: "ada@example.org", emailVerified: false, sent: true });
        expect(box.sent).toHaveLength(1);
        expect(box.sent[0]!.to).toBe("ada@example.org");
        expect(box.sent[0]!.text).toContain("https://api.devmastery.test/account/verify-email#token=");

        const token = tokenFromMail(box.sent[0]);
        // Only the hash is stored.
        expect(count(sqlite!, "SELECT COUNT(*) FROM auth_tokens WHERE token_hash = ?1", token)).toBe(0);

        expect((await verify(token)).status).toBe(200);
        expect((await profile(ada)).body).toMatchObject({ email: "ada@example.org", emailVerified: true });
        const again = await verify(token);
        expect(again.status).toBe(400);
        expect(again.body.error).toBe("invalid_token");
    });

    it("writes the mail in German when the app asks in German", async () => {
        await call("POST", "/v1/account/email", {
            env,
            token: ada.token,
            body: { email: "ada@example.org", password: PASSWORD },
            headers: { "Accept-Language": "de-DE,de;q=0.9" },
        });
        expect(box.sent[0]!.subject).toContain("Bestätige");
        expect(box.sent[0]!.text).toContain("&lang=de");
    });

    it("makes the link for an old address worthless once the address changes", async () => {
        await setEmail(ada, "old@example.org");
        const oldToken = tokenFromMail(box.sent[0]);
        await setEmail(ada, "new@example.org");
        expect((await verify(oldToken)).status).toBe(400);
        expect((await profile(ada)).body).toMatchObject({ email: "new@example.org", emailVerified: false });
    });

    it("lets only the first account to prove a mailbox hold its address", async () => {
        await setEmail(ada, "shared@example.org");
        const adaToken = tokenFromMail(box.sent[0]);
        // Ben types the same address before Ada confirms: allowed, nothing is claimed yet.
        await setEmail(ben, "shared@example.org");
        const benToken = tokenFromMail(box.sent[1]);

        expect((await verify(adaToken)).status).toBe(200);
        const second = await verify(benToken);
        expect(second.status).toBe(409);
        expect(second.body.error).toBe("email_in_use");

        // Once Ada holds it verified, Ben is told up front and no mail goes out.
        box.sent.length = 0;
        const reply = await setEmail(ben, "shared@example.org");
        expect(reply.status).toBe(409);
        expect(box.sent).toHaveLength(0);
    });

    it("caps confirmation mails per account and hour", async () => {
        await setEmail(ada, "ada@example.org");
        for (let i = 1; i < MAILS_PER_HOUR; i++) {
            expect((await call("POST", "/v1/account/email/resend", { env, token: ada.token })).status).toBe(200);
        }
        const over = await call("POST", "/v1/account/email/resend", { env, token: ada.token });
        expect(over.status).toBe(429);
        expect(over.body.error).toBe("mail_limit");
        expect(box.sent).toHaveLength(MAILS_PER_HOUR);
    });

    it("says so when mail is not set up, instead of pretending", async () => {
        const reply = await setEmail(ada, "ada@example.org", PASSWORD, baseEnv(sqlite!));
        expect(reply.status).toBe(503);
        expect(reply.body.error).toBe("email_unavailable");
    });

    it("removes the address", async () => {
        await setEmail(ada, "ada@example.org");
        const reply = await setEmail(ada, null);
        expect(reply.status).toBe(200);
        expect((await profile(ada)).body.email).toBeNull();
    });

    it("tells the old confirmed address when the address changes or goes", async () => {
        await setEmail(ada, "ada-old@example.org");
        await verify(tokenFromMail(box.sent.at(-1)));
        box.sent.length = 0;

        await setEmail(ada, "ada-new@example.org");
        expect(box.sent.map(mail => [mail.to, mail.subject])).toEqual([
            ["ada-old@example.org", "Your Dev Mastery email address was changed"],
            ["ada-new@example.org", "Confirm your email for Dev Mastery"],
        ]);

        // The new one is not confirmed yet, so removing it tells nobody.
        box.sent.length = 0;
        await setEmail(ada, null);
        expect(box.sent).toEqual([]);
    });

    it("says goodbye at the confirmed address when the account is deleted", async () => {
        const gone = await register(env, sqlite!, "gone_mail");
        await setEmail(gone, "gone@example.org");
        await verify(tokenFromMail(box.sent.at(-1)));
        box.sent.length = 0;
        const reply = await call("DELETE", "/v1/account", { env, token: gone.token, body: { password: PASSWORD } });
        expect(reply.status).toBe(204);
        expect(box.sent.map(mail => [mail.to, mail.subject])).toEqual([
            ["gone@example.org", "Your Dev Mastery account was deleted"],
        ]);
    });

    describe("password reset", () => {
        const request = (email: string) => call("POST", "/v1/auth/password-reset/request", { env, body: { email } });
        const confirm = (token: string, newPassword: string) =>
            call("POST", "/v1/auth/password-reset/confirm", { env, body: { token, newPassword } });

        async function verified(account: Account, email: string) {
            await setEmail(account, email);
            await verify(tokenFromMail(box.sent.at(-1)));
            box.sent.length = 0;
        }

        it("answers the same for an unknown, an unverified and a verified address", async () => {
            await setEmail(ben, "ben@example.org"); // unverified
            await verified(ada, "ada@example.org");
            box.sent.length = 0;

            const replies = await Promise.all([
                request("nobody@example.org"),
                request("ben@example.org"),
                request("ada@example.org"),
            ]);
            for (const reply of replies) {
                expect(reply.status).toBe(202);
                expect(reply.body).toEqual({ ok: true });
            }
            // Only the verified address got a mail.
            expect(box.sent.map(mail => mail.to)).toEqual(["ada@example.org"]);
        });

        it("resets the password, ends every session and works once", async () => {
            await verified(ada, "ada@example.org");
            await request("ADA@example.org");
            const token = tokenFromMail(box.sent[0]);

            // A weak password does not spend the link.
            expect((await confirm(token, "short")).status).toBe(400);

            const reply = await confirm(token, "a-brand-new-password");
            expect(reply.status).toBe(200);
            expect(reply.body.username).toBe("ada_mail");

            // The stolen-session case: the old token is dead.
            expect((await profile(ada)).status).toBe(401);
            expect((await confirm(token, "yet-another-password")).status).toBe(400);

            const login = await call("POST", "/v1/auth/login", {
                env,
                body: { username: "ada_mail", password: "a-brand-new-password" },
            });
            expect(login.status).toBe(200);
            ada = { ...ada, token: login.body.token };

            // The owner hears about it at the confirmed address: once for the reset.
            expect(box.sent.slice(1).map(mail => [mail.to, mail.subject])).toEqual([
                ["ada@example.org", "Your Dev Mastery password was changed"],
            ]);

            // Put the shared password back for the other tests: a change in the account says so too.
            await call("POST", "/v1/account/password", { env, token: ada.token, body: { newPassword: PASSWORD } });
            expect(box.sent.at(-1)?.subject).toBe("Your Dev Mastery password was changed");
            const back = await call("POST", "/v1/auth/login", {
                env,
                body: { username: "ada_mail", password: PASSWORD },
            });
            ada = { ...ada, token: back.body.token };
        });

        it("lifts a login lockout, since the owner just proved the mailbox", async () => {
            await verified(ben, "ben@example.org");
            sqlite!.exec(
                "INSERT INTO login_attempts (username_key, fails, window_start, locked_until) VALUES ('benmail', 8, unixepoch(), unixepoch() + 900)",
            );
            await request("ben@example.org");
            await confirm(tokenFromMail(box.sent[0]), PASSWORD);
            expect(count(sqlite!, "SELECT COUNT(*) FROM login_attempts WHERE username_key = 'benmail'")).toBe(0);
            const login = await call("POST", "/v1/auth/login", {
                env,
                body: { username: "ben_mail", password: PASSWORD },
            });
            expect(login.status).toBe(200);
            ben = { ...ben, token: login.body.token };
        });

        it("refuses a reset token as a confirmation token and the other way round", async () => {
            await setEmail(ada, "ada@example.org");
            const verifyToken = tokenFromMail(box.sent[0]);
            expect((await confirm(verifyToken, "some-new-password")).status).toBe(400);
            // Still usable for what it is for.
            expect((await verify(verifyToken)).status).toBe(200);
        });
    });

    describe("the pages the links open", () => {
        it("serves the confirmation page without acting, locked down", async () => {
            const reply = await call("GET", "/account/verify-email", { env });
            expect(reply.status).toBe(200);
            expect(reply.headers.get("Content-Type")).toContain("text/html");
            const csp = reply.headers.get("Content-Security-Policy") ?? "";
            expect(csp).toContain("default-src 'none'");
            expect(csp).toMatch(/script-src 'nonce-[A-Za-z0-9+/=]+'/);
            expect(reply.headers.get("Cache-Control")).toBe("no-store");
            expect(reply.headers.get("Referrer-Policy")).toBe("no-referrer");
            expect(reply.text).toContain("/v1/auth/email/verify");
        });

        it("serves the reset page in German for a German browser", async () => {
            const reply = await call("GET", "/account/reset-password", { env, headers: { "Accept-Language": "de" } });
            expect(reply.text).toContain('lang="de"');
            expect(reply.text).toContain("Neues Passwort wählen");
        });
    });
});
