/**
 * The withdrawal function of § 356a BGB, behind devmastery.org/widerruf: a buyer declares the
 * withdrawal without signing in, the operator gets it by mail and the buyer gets a receipt with the
 * date and time. Nothing is refunded here: a person checks the purchase and refunds it in Stripe,
 * whose webhook takes Pro back. Nothing is stored in D1; the two mails are the record.
 */

import { clientIp, errorResponse, isPermittedOrigin, json, readJson } from "./http";
import {
    mailConfigured,
    normalizeEmail,
    sendMail,
    withdrawalNoticeMail,
    withdrawalReceiptMail,
    type Withdrawal,
} from "./mail";
import { withdrawalGate } from "./ratelimit";
import type { Env } from "./types";

const MAX_NAME = 100;
const MAX_CONTRACT = 200;

/**
 * One line of text, or null. Links are refused: the receipt goes to whatever address was typed, and
 * this form must not become a way to send one to somebody else.
 */
function line(raw: unknown, max: number): string | null {
    if (typeof raw !== "string") return null;
    const text = raw
        .replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]+/gu, " ")
        .replace(/\s+/g, " ")
        .trim();
    if (text.length < 2 || text.length > max) return null;
    return /:\/\/|www\./i.test(text) ? null : text;
}

export async function handleWithdrawal(request: Request, env: Env): Promise<Response> {
    const origin = request.headers.get("Origin");
    if (origin && !isPermittedOrigin(request, env, origin)) return errorResponse("forbidden", 403, request, env);
    const operator = env.EMAIL_REPLY_TO;
    if (!mailConfigured(env) || !operator?.includes("@")) {
        return errorResponse("email_unavailable", 503, request, env);
    }

    const body = await readJson(request);
    if (typeof body !== "object" || body === null) return errorResponse("malformed", 400, request, env);
    const fields = body as { name?: unknown; contract?: unknown; email?: unknown; language?: unknown };
    const name = line(fields.name, MAX_NAME);
    const contract = line(fields.contract, MAX_CONTRACT);
    const email = normalizeEmail(fields.email);
    if (!name || !contract || !email) return errorResponse("malformed", 400, request, env);

    const gate = await withdrawalGate(env, clientIp(request), email);
    if (!gate.ok) {
        return errorResponse("rate_limited", 429, request, env, { "Retry-After": String(gate.retryAfter) });
    }

    const withdrawal: Withdrawal = { name, contract, email };
    const receivedAt = new Date();
    // The operator first: a receipt for a declaration nobody got would be worse than an error.
    if (!(await sendMail(env, operator, withdrawalNoticeMail(withdrawal, receivedAt), email))) {
        return errorResponse("email_unavailable", 503, request, env);
    }
    const language = fields.language === "de" ? "de" : "en";
    const receipt = await sendMail(env, email, withdrawalReceiptMail(language, withdrawal, receivedAt));
    return json({ receivedAt: receivedAt.toISOString(), receipt }, 200, request, env);
}
