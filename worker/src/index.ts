/**
 * GitMastery's optional account API.
 *
 * The game does not need this Worker. It is entirely playable with no account, storing progress in
 * localStorage exactly as it always has; an account only adds the ability to carry that progress
 * to another device. So every failure mode here must be survivable: if this Worker is down, the
 * client keeps playing and keeps queueing, and nothing is lost.
 *
 * The security posture assumes the attacker has read this file, because they can — the repository
 * is public. Nothing here relies on an endpoint being unknown, a value being obscure, or a client
 * being the real game client.
 */

import { DUMMY_HASH, PASSWORD_MAX_LENGTH, createSessionToken, hashPassword, verifyPassword } from "./crypto";
import { authenticate, isAcceptablePassword, sessionExpiry, type Authed } from "./authCore";
import {
    clientIp,
    errorResponse,
    handlePreflight,
    isQuotaExhausted,
    json,
    noContent,
    nowSeconds,
    readJson,
    readJsonBody,
} from "./http";
import { foldEvents } from "./ledger";
import { checkUsername, usernameKey } from "./moderation/username";
import { APP_BOARD_PATH, handleAppLeaderboard } from "./appBoard";
import { getSnapshot, listedAccountIds, presentSnapshot, rankOf, sanitizeBests } from "./leaderboard";
import {
    accountWriteGate,
    clearFailures,
    leaderboardGate,
    loginGate,
    passwordGate,
    recordFailure,
    registerGate,
    syncGate,
    usernameCheckGate,
} from "./ratelimit";
import { isKnownLevel } from "./catalog";
import { handleTelemetry } from "./telemetry";
import { validateSyncRequest } from "./validate";
import { handleClassPreview, handleSetRole, isRole, routeClasses } from "./classes";
import { routeApps } from "./appRoutes";
import { routeExtras } from "./extrasRoutes";
import { runDirectoryCheck } from "./directory/check";
import { routeDirectory } from "./directory/routes";
import { routeFeed } from "./feed/routes";
import { runFeed } from "./feed/run";
import { routeAi } from "./aiRoutes";
import { routeContent } from "./contentRoutes";
import { routeCertificates, routePublicCertificates } from "./certificateRoutes";
import { routePublicSupporters, routeSupporters } from "./supporterRoutes";
import { routeProfile, routePublicProfiles } from "./profileRoutes";
import {
    RECENT_SIGN_IN_SECONDS,
    deletionNotice,
    notifyPasswordChanged,
    routeAccount,
    routePublicAccount,
} from "./accountRoutes";
import { routeBilling, routePublicBilling } from "./billingRoutes";
import { handleWithdrawal } from "./withdrawalRoutes";
import { routeOAuthAccount, routePublicOAuth } from "./oauth";
import { routePages } from "./pages";
import { hasPassword } from "./accountDb";
import type { Env, Role, SyncResponse } from "./types";
import * as db from "./db";

/** The pepper has no fallback. A deploy that forgot the secret must fail loudly, not silently. */
function pepperOrNull(env: Env): string | null {
    const secret = env.PASSWORD_PEPPER;
    return typeof secret === "string" && secret.length >= 16 ? secret : null;
}

async function handleRegister(request: Request, env: Env, pepper: string): Promise<Response> {
    const gate = await registerGate(env, clientIp(request));
    if (!gate.ok) {
        return errorResponse("rate_limited", 429, request, env, { "Retry-After": String(gate.retryAfter) });
    }

    const body = await readJson(request);
    if (typeof body !== "object" || body === null) return errorResponse("malformed", 400, request, env);
    const { username, password, role } = body as { username?: unknown; password?: unknown; role?: unknown };

    // Clients from before classrooms send no role, and every account they made was a player's, so
    // absence means student. Any other value is a broken client rather than a choice to guess at.
    if (role !== undefined && !isRole(role)) return errorResponse("malformed", 400, request, env);
    const accountRole: Role = role ?? "student";

    const name = checkUsername(username);
    if (!name.ok) return json({ error: "invalid_username", reason: name.reason }, 400, request, env);
    if (!isAcceptablePassword(password)) return errorResponse("weak_password", 400, request, env);

    const passwordHash = await hashPassword(password, pepper);
    const { token, tokenHash } = await createSessionToken();
    const expiresAt = sessionExpiry(env);

    const userId = await db.createUser(
        env.DB,
        name.username,
        name.normalized,
        passwordHash,
        tokenHash,
        expiresAt,
        accountRole,
    );
    if (userId === 0) return errorResponse("username_taken", 409, request, env);

    const state = await db.loadState(env.DB, userId);
    return json(
        {
            token,
            expiresAt: new Date(expiresAt * 1000).toISOString(),
            username: name.username,
            role: accountRole,
            state,
        },
        201,
        request,
        env,
    );
}

async function handleLogin(request: Request, env: Env, pepper: string): Promise<Response> {
    const body = await readJson(request);
    if (typeof body !== "object" || body === null) return errorResponse("malformed", 400, request, env);
    const { username, password } = body as { username?: unknown; password?: unknown };

    // The same generic answer for a malformed username, an unknown account and a wrong password.
    const generic = () => errorResponse("invalid_credentials", 401, request, env);

    // Only the shape of the name is checked, never the word lists: an account whose name was added
    // to them after it registered keeps the name and must still get in (see `usernameKey`).
    const key = usernameKey(username);
    const candidate = typeof password === "string" ? password : "";
    if (key === null || candidate.length === 0 || candidate.length > PASSWORD_MAX_LENGTH) return generic();

    const gate = await loginGate(env, key, clientIp(request));
    if (!gate.ok) {
        return errorResponse("rate_limited", 429, request, env, { "Retry-After": String(gate.retryAfter) });
    }

    const user = await db.findUserByKey(env.DB, key);

    // Always spend a full verification, even with no user to verify against. Returning early here
    // would make a missing account answer in about a millisecond and a real one in five, which is
    // an account-enumeration oracle for anyone with a stopwatch.
    // An account that signs in with a provider only has no password hash; it costs the same dummy
    // verification, so its existence does not show in the timing either.
    const stored = user && hasPassword(user.password_hash) ? user.password_hash : DUMMY_HASH;
    const { valid, needsRehash } = await verifyPassword(candidate, stored, pepper);

    if (!user || !valid) {
        // Recorded for unknown usernames too: a bucket that never locks out would itself reveal
        // that no such account exists.
        await recordFailure(env, key);
        return generic();
    }

    if (needsRehash) {
        await db.updatePassword(env.DB, user.id, await hashPassword(candidate, pepper));
    }

    const { token, tokenHash } = await createSessionToken();
    const expiresAt = sessionExpiry(env);
    await db.createSession(env.DB, user.id, tokenHash, expiresAt);
    await Promise.all([clearFailures(env, key), db.pruneExpiredSessions(env.DB, user.id)]);

    const state = await db.loadState(env.DB, user.id);
    return json(
        {
            token,
            expiresAt: new Date(expiresAt * 1000).toISOString(),
            username: user.username,
            role: user.role,
            state,
        },
        200,
        request,
        env,
    );
}

/**
 * Drop star claims for levels the catalog has never heard of.
 *
 * The count cap in validation bounds one request, but without this an account could mint a fresh
 * row per request under invented stage names. A real level this Worker has not been told about yet
 * is dropped too, and costs nothing: the client resends stars until the server reports them.
 */
function knownLevelStars(stars: Record<string, number> | undefined): Record<string, number> | undefined {
    if (!stars) return undefined;
    const out: Record<string, number> = {};
    for (const [subject, value] of Object.entries(stars)) {
        const [stage, level] = subject.split("/");
        if (stage && isKnownLevel(stage, Number(level))) out[subject] = value;
    }
    return out;
}

async function handleSync(request: Request, env: Env, auth: Authed): Promise<Response> {
    const gate = await syncGate(env, auth.session.userId);
    if (!gate.ok) {
        return errorResponse("rate_limited", 429, request, env, { "Retry-After": String(gate.retryAfter) });
    }

    // A body that is not JSON is malformed, not too large: the same two answers the other sync
    // routes give, so "413" always means the one thing a client can act on.
    const body = await readJsonBody(request);
    if (!body.ok) return errorResponse(body.error, body.error === "payload_too_large" ? 413 : 400, request, env);

    const parsed = validateSyncRequest(body.value);
    if (!parsed) return errorResponse("malformed", 400, request, env);

    const [existing, startSeq] = await Promise.all([
        db.loadLedger(env.DB, auth.session.userId),
        db.maxSeq(env.DB, auth.session.userId),
    ]);

    const { accepted, rejected } = foldEvents({
        existing,
        events: parsed.request.events,
        now: Date.now(),
        accountCreatedAt: auth.session.createdAt * 1000,
        eggAlreadyAwarded: auth.session.eggAwardedAt > 0,
        imported: parsed.request.imported === true,
    });

    await db.commitBatch(env.DB, {
        userId: auth.session.userId,
        rows: accepted,
        startSeq,
        cursor: parsed.request.cursor,
        bests: sanitizeBests(parsed.request.bests),
        stars: knownLevelStars(parsed.request.stars),
        suspicion: parsed.malformedCount,
        markEggAwarded: accepted.some(row => row.kind === "egg"),
    });

    const state = await db.loadState(env.DB, auth.session.userId);
    const response: SyncResponse = { state, accepted: accepted.map(row => row.key), rejected };
    return json(response, 200, request, env);
}

async function handleChangePassword(request: Request, env: Env, auth: Authed, pepper: string): Promise<Response> {
    const body = await readJson(request);
    if (typeof body !== "object" || body === null) return errorResponse("malformed", 400, request, env);
    const { newPassword } = body as { newPassword?: unknown };

    if (!isAcceptablePassword(newPassword)) return errorResponse("weak_password", 400, request, env);

    // No current-password check: the session token this request carries is already the proof of
    // identity, the same way any other authenticated endpoint here works.
    const user = await db.findUserById(env.DB, auth.session.userId);
    if (!user) return errorResponse("invalid_credentials", 401, request, env);

    await db.updatePassword(env.DB, user.id, await hashPassword(newPassword, pepper));
    // Every session, including this one. A device whose token was stolen must lose it, and the
    // client re-authenticates silently with the new password.
    await db.deleteAllSessions(env.DB, user.id);
    await notifyPasswordChanged(request, env, user.id);

    return noContent(request, env);
}

async function handleChangeUsername(request: Request, env: Env, auth: Authed): Promise<Response> {
    const body = await readJson(request);
    if (typeof body !== "object" || body === null) return errorResponse("malformed", 400, request, env);
    const { newUsername } = body as { newUsername?: unknown };

    // The same moderation as registration. This is the endpoint people forget, and it is exactly
    // where a clean name gets renamed into a slur.
    const name = checkUsername(newUsername);
    if (!name.ok) return json({ error: "invalid_username", reason: name.reason }, 400, request, env);

    const changed = await db.updateUsername(env.DB, auth.session.userId, name.username, name.normalized);
    if (!changed) return errorResponse("username_taken", 409, request, env);

    return json({ username: name.username }, 200, request, env);
}

async function handleDeleteAccount(request: Request, env: Env, auth: Authed, pepper: string): Promise<Response> {
    const body = await readJson(request);
    if (typeof body !== "object" || body === null) return errorResponse("malformed", 400, request, env);
    const { password: rawPassword } = body as { password?: unknown };
    const password = typeof rawPassword === "string" ? rawPassword : "";

    const user = await db.findUserById(env.DB, auth.session.userId);
    if (!user) return errorResponse("invalid_credentials", 401, request, env);

    if (hasPassword(user.password_hash)) {
        // This asks for the password again, so it is a place to guess one: a stolen token would
        // otherwise buy unlimited tries at a password its owner may use elsewhere. Guesses here count
        // with the failed sign-ins for the name and stop at the same lockout.
        const gate = await passwordGate(env, user.username_key);
        if (!gate.ok) {
            return errorResponse("rate_limited", 429, request, env, { "Retry-After": String(gate.retryAfter) });
        }
        const { valid } = await verifyPassword(password, user.password_hash, pepper);
        if (!valid) {
            await recordFailure(env, user.username_key);
            return errorResponse("invalid_credentials", 401, request, env);
        }
    } else if (nowSeconds() - auth.session.sessionCreatedAt > RECENT_SIGN_IN_SECONDS) {
        // An account that signs in with a provider only has no password to confirm; a fresh sign-in
        // stands in for it.
        return errorResponse("reauth_required", 403, request, env);
    }

    const notice = await deletionNotice(env, user.id);
    await db.deleteUser(env.DB, user.id);
    await clearFailures(env, user.username_key);
    await notice?.(request);
    return noContent(request, env);
}

/**
 * The public leaderboard.
 *
 * Unauthenticated on purpose — the board is something to look at before signing up — but a bearer
 * token, when one is sent, adds the caller's own standing. That standing is computed live from the
 * caller's own rows against the cached score histogram, so a level just cleared moves you up at
 * once even while the list itself is still the snapshot.
 */
async function handleLeaderboard(request: Request, env: Env): Promise<Response> {
    const gate = await leaderboardGate(env, clientIp(request));
    if (!gate.ok) {
        return errorResponse("rate_limited", 429, request, env, { "Retry-After": String(gate.retryAfter) });
    }

    const { snapshot, maxAge } = await getSnapshot(env, Date.now(), () => db.loadSnapshot(env.DB));

    const board = presentSnapshot(snapshot, await db.loadCurrentAccounts(env.DB, listedAccountIds(snapshot)));

    const auth = await authenticate(request, env);
    let me: {
        score: number;
        levels: number;
        hidden: boolean;
        rank: number | null;
        bests: Record<string, number>;
        arcadeRanks: Record<string, number>;
        arcadeTotalRank: number | null;
    } | null = null;
    if (auth) {
        const [own, bests] = await Promise.all([
            db.loadOwnStanding(env.DB, auth.session.userId),
            db.loadBests(env.DB, auth.session.userId),
        ]);
        const ranked = !own.hidden;
        const arcadeRanks: Record<string, number> = {};
        if (ranked) {
            for (const [gameId, best] of Object.entries(bests)) {
                if (best > 0) arcadeRanks[gameId] = rankOf(best, snapshot.arcade.histograms[gameId] ?? {});
            }
        }
        const sum = Object.values(bests).reduce((total, best) => total + best, 0);
        me = {
            ...own,
            rank: !ranked || own.score <= 0 ? null : rankOf(own.score, snapshot.histogram),
            bests,
            arcadeRanks,
            arcadeTotalRank: ranked && sum > 0 ? rankOf(sum, snapshot.arcade.totalHistogram) : null,
        };
    }

    return json(
        {
            ...board,
            total: snapshot.total,
            generatedAt: snapshot.generatedAt,
            nextRefreshInSeconds: maxAge,
            me,
        },
        200,
        request,
        env,
    );
}

async function handleLeaderboardVisibility(request: Request, env: Env, auth: Authed): Promise<Response> {
    const body = await readJson(request);
    if (typeof body !== "object" || body === null) return errorResponse("malformed", 400, request, env);
    const { hidden } = body as { hidden?: unknown };
    if (typeof hidden !== "boolean") return errorResponse("malformed", 400, request, env);

    await db.setLeaderboardHidden(env.DB, auth.session.userId, hidden);
    return json({ hidden }, 200, request, env);
}

async function handleResetProgress(request: Request, env: Env, auth: Authed): Promise<Response> {
    await db.resetProgress(env.DB, auth.session.userId);
    return json({ state: await db.loadState(env.DB, auth.session.userId) }, 200, request, env);
}

/** The routes that change the account itself, by "<method> <path>". The role switch has its own gate. */
const ACCOUNT_WRITES: ReadonlyMap<
    string,
    (request: Request, env: Env, auth: Authed, pepper: string) => Promise<Response>
> = new Map([
    ["POST /v1/account/password", handleChangePassword],
    ["POST /v1/account/username", handleChangeUsername],
    ["POST /v1/account/leaderboard", handleLeaderboardVisibility],
    // Git's progress only; another app's is reset under /v1/apps/:app/reset.
    ["POST /v1/account/reset", handleResetProgress],
    // Deletes the account for every app at once: its Git ledger and every other app's progress.
    ["DELETE /v1/account", handleDeleteAccount],
]);

async function route(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, "") || "/";
    const method = request.method;

    if (method === "OPTIONS") return handlePreflight(request, env);

    // Nothing here should be indexed (the mail-link pages included): tell crawlers so, instead of
    // leaving them to find 401 and 404 answers.
    if (path === "/robots.txt" && method === "GET") {
        return new Response("User-agent: *\nDisallow: /\n", {
            headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=86400" },
        });
    }

    // The pages mail links open, and the public billing routes (catalogue, Stripe's webhook). None
    // reads a session or hashes a password, so none needs the pepper.
    const page = routePages(request, path, method);
    if (page) return page;
    const publicBilling = routePublicBilling(request, env, path, method);
    if (publicBilling) return publicBilling;

    if (path === "/v1/health" && method === "GET") {
        return json({ ok: true, time: new Date().toISOString() }, 200, request, env);
    }

    if (path === "/v1/leaderboard" && method === "GET") return handleLeaderboard(request, env);
    const appBoard = APP_BOARD_PATH.exec(path);
    if (appBoard && method === "GET") return handleAppLeaderboard(request, env, appBoard[1] ?? "", authenticate);

    // Anonymous and secret-free: answered even by a Worker that was deployed without its pepper.
    if (path === "/v1/telemetry" && method === "POST") return handleTelemetry(request, env);
    // Withdrawing from a purchase has to work without signing in (§ 356a BGB). See withdrawalRoutes.ts.
    if (path === "/v1/withdrawal" && method === "POST") return handleWithdrawal(request, env);
    // Public, like the leaderboard: the invite page shows what a code leads to before the visitor
    // has an account. It reads one class by its code and never needs the pepper.
    if (path === "/v1/classes/preview" && method === "GET") return handleClassPreview(request, env, url);

    // A shared certificate is public: whoever has the link sees what its owner released.
    const certificate = routePublicCertificates(request, env, path, method);
    if (certificate) return certificate;
    // The names on the hub's supporter board, entered by their owners.
    const supporters = routePublicSupporters(request, env, path, method);
    if (supporters) return supporters;
    // A published profile page is public too.
    const profile = routePublicProfiles(request, env, path, method);
    if (profile) return profile;

    const feed = await routeFeed(request, env, path);
    if (feed) return feed;
    const directory = await routeDirectory(request, env, path);
    if (directory) return directory;

    // Everything past this point either hashes a password or reads a session, and both need the
    // pepper. A missing secret is a deploy error, so it fails loudly rather than degrading.
    const pepper = pepperOrNull(env);
    if (!pepper) return errorResponse("server_misconfigured", 500, request, env);

    if (path === "/v1/auth/register" && method === "POST") return handleRegister(request, env, pepper);
    const publicAccount = routePublicAccount(request, env, path, method, pepper);
    if (publicAccount) return publicAccount;
    const oauth = routePublicOAuth(request, env, path, method, url);
    if (oauth) return oauth;
    if (path === "/v1/auth/login" && method === "POST") return handleLogin(request, env, pepper);

    if (path === "/v1/auth/check-username" && method === "POST") {
        const gate = await usernameCheckGate(env, clientIp(request));
        if (!gate.ok) {
            return errorResponse("rate_limited", 429, request, env, { "Retry-After": String(gate.retryAfter) });
        }
        const body = await readJson(request);
        const name = checkUsername((body as { username?: unknown } | null)?.username);
        if (!name.ok) return json({ available: false, reason: name.reason }, 200, request, env);
        const existing = await db.findUserByKey(env.DB, name.normalized);
        return json({ available: existing === null }, 200, request, env);
    }

    const auth = await authenticate(request, env);
    if (!auth) return errorResponse("unauthorized", 401, request, env);

    if (path === "/v1/auth/logout" && method === "POST") {
        await db.deleteSession(env.DB, auth.tokenHash);
        return noContent(request, env);
    }

    if (path === "/v1/state" && method === "GET") {
        return json(
            {
                username: auth.session.username,
                role: auth.session.role,
                state: await db.loadState(env.DB, auth.session.userId),
            },
            200,
            request,
            env,
        );
    }

    if (path === "/v1/sync" && method === "POST") return handleSync(request, env, auth);
    if (path === "/v1/account/role" && method === "POST") return handleSetRole(request, env, auth.session);
    const account = routeAccount(request, env, auth, path, method, pepper);
    if (account) return account;
    const oauthAccount = routeOAuthAccount(request, env, auth, path, method);
    if (oauthAccount) return oauthAccount;
    if (path.startsWith("/v1/billing/")) {
        const billing = routeBilling(request, env, auth, path, method, url);
        if (billing) return billing;
    }

    // Every other change to the account itself, each throttled per account (see `accountWriteGate`).
    const accountWrite = ACCOUNT_WRITES.get(`${method} ${path}`);
    if (accountWrite) {
        const gate = await accountWriteGate(env, auth.session.userId);
        if (!gate.ok) {
            return errorResponse("rate_limited", 429, request, env, { "Retry-After": String(gate.retryAfter) });
        }
        return accountWrite(request, env, auth, pepper);
    }

    if (path === "/v1/classes" || path.startsWith("/v1/classes/")) {
        return routeClasses(request, env, auth.session, path, method);
    }

    // Progress of the other Mastery apps (SQL), which never goes through /v1/sync. See appRoutes.ts.
    if (path.startsWith("/v1/apps/")) return routeApps(request, env, auth.session, path, method);
    // Exam results, certificates, the SQL shop and arcade, for Git and SQL alike. See extrasRoutes.ts.
    if (path.startsWith("/v1/extras/")) return routeExtras(request, env, auth.session, path, method);
    // Which certificates the account has, and publishing one (Pro). See certificateRoutes.ts.
    if (path === "/v1/certificates" || path.startsWith("/v1/certificates/")) {
        return routeCertificates(request, env, auth, path, method);
    }
    // The account's own entry on the supporter board. See supporterRoutes.ts.
    if (path.startsWith("/v1/supporters/")) return routeSupporters(request, env, auth, path, method);
    // The account's own public profile and Hall of Fame links. See profileRoutes.ts.
    if (path.startsWith("/v1/profile/")) return routeProfile(request, env, auth, path, method);
    // The Pro AI tutor: answers, today's allowance, speech to text. See aiRoutes.ts.
    if (path.startsWith("/v1/ai/")) return routeAi(request, env, auth.session, path, method, url);
    // The paid course packs, for accounts with Pro. See contentRoutes.ts.
    if (path.startsWith("/v1/content/")) return routeContent(request, env, auth.session, path, method, url);

    return errorResponse("not_found", 404, request, env);
}

export default {
    async fetch(request: Request, env: Env): Promise<Response> {
        try {
            return await route(request, env);
        } catch (error) {
            // D1's daily free-tier limits became hard failures in September 2026. Saying so lets
            // the client keep its outbox and retry after midnight UTC instead of discarding
            // progress, and lets the player see "saving is paused" rather than a generic error.
            if (isQuotaExhausted(error)) {
                return errorResponse("storage_quota_exhausted", 503, request, env, { "Retry-After": "3600" });
            }
            console.error("unhandled", error instanceof Error ? error.message : String(error));
            return errorResponse("internal_error", 500, request, env);
        }
    },
    // The hourly cron: one source of the news feed (src/feed/run.ts) and a few links of the directory
    // (src/directory/check.ts). Neither waits for the other to succeed.
    async scheduled(_controller: ScheduledController, env: Env): Promise<void> {
        const jobs = await Promise.allSettled([runFeed(env), runDirectoryCheck(env)]);
        for (const job of jobs) if (job.status === "rejected") console.error("cron job failed", String(job.reason));
    },
} satisfies ExportedHandler<Env>;
