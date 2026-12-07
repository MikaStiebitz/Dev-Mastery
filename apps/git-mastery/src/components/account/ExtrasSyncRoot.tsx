"use client";

import { useExtrasSync } from "@mastery/account/useExtrasSync";
import { useMemo } from "react";

import { useAuth } from "~/contexts/AuthContext";
import { useGameContext } from "~/contexts/GameContext";
import { call } from "~/lib/accountApi";
import { createGitExtrasSource, GIT_EXTRAS_APP } from "~/lib/extrasSync";

/**
 * Keeps final-exam results and earned certificates in step with the account while signed in, so a
 * second browser shows them too (`lib/extrasSync.ts`). Renders nothing.
 */
export function ExtrasSyncRoot() {
    const { progressManager } = useGameContext();
    const { signedIn, authed } = useAuth();
    const source = useMemo(() => createGitExtrasSource(progressManager), [progressManager]);
    useExtrasSync({ app: GIT_EXTRAS_APP, source, call, authed, signedIn });
    return null;
}
