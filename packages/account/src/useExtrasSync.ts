"use client";

import { useEffect, useMemo } from "react";

import type { ApiResult, RequestOptions } from "./client";
import { createExtrasSync, type ExtrasApp, type ExtrasSource } from "./extras";

/**
 * Runs the extras sync (`extras.ts`) for the signed-in account: merges this device and the account
 * when someone signs in or the page loads signed in, and again a moment after every local change.
 *
 * `call` is the app's transport (`createAccountClient(...).call` for SQL, Git's own `call`), and
 * `authed` runs it with the session's token and ends the session on a dead one, as the account's
 * other authenticated calls do. Render it once near the root; without an account it does nothing.
 */
export interface UseExtrasSyncOptions {
    app: ExtrasApp;
    source: ExtrasSource;
    call: <T>(path: string, options?: RequestOptions) => Promise<ApiResult<T>>;
    authed: <T>(run: (token: string) => Promise<ApiResult<T>>) => Promise<ApiResult<T>>;
    signedIn: boolean;
    /** Injected in tests. */
    debounceMs?: number;
    backoffMs?: readonly number[];
}

export function useExtrasSync({ app, source, call, authed, signedIn, debounceMs, backoffMs }: UseExtrasSyncOptions) {
    const sync = useMemo(
        () =>
            createExtrasSync({
                app,
                source,
                debounceMs,
                backoffMs,
                request: (method, body) =>
                    authed(token =>
                        call<Record<string, unknown>>(`/v1/extras/${encodeURIComponent(app.id)}`, {
                            method,
                            token,
                            body,
                        }),
                    ),
            }),
        [app, source, call, authed, debounceMs, backoffMs],
    );
    useEffect(() => sync.start(), [sync]);
    useEffect(() => {
        sync.setSignedIn(signedIn);
        return () => sync.setSignedIn(false);
    }, [sync, signedIn]);
    return sync;
}
