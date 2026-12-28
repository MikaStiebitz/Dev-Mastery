"use client";

import { ProContent, ProPrefetch } from "@mastery/account/ProContent";
import type { ReactNode } from "react";

import { findLevelContent } from "~/content/courses";
import { PRO_PAID } from "~/content/proPaid";
import { ACCOUNT_API_URL } from "~/env";

const PACK = { baseUrl: ACCOUNT_API_URL, app: "rust", course: "pro", stubs: PRO_PAID } as const;

const has = (id: string) => (findLevelContent(id)?.level.tasks.length ?? 0) > 0;

/**
 * A level or the exam of Systems Rust. The paid levels arrive as a course pack for accounts with Pro
 * (docs/pro-content.md); without `levelId` the page needs all of them, as the exam does.
 */
export function ProPackContent({ levelId, children }: { levelId?: string; children: ReactNode }) {
    const ready = () => (levelId ? has(levelId) : PRO_PAID.every(level => has(level.id)));
    return (
        <ProContent {...PACK} ready={ready}>
            {children}
        </ProContent>
    );
}

/** Downloads the paid levels of a Pro account ahead of time, for offline play. */
export function ProPackPrefetch() {
    return <ProPrefetch {...PACK} />;
}
