"use client";

import { ProGate } from "@mastery/account/Pro";
import type { ReactNode } from "react";

import { PageLayout } from "~/components/layout/PageLayout";

/**
 * A Dev Mastery Pro level or exam: the page itself for an account with Pro (or a free one), the Pro
 * lock inside the normal page frame for everyone else. Which ones are Pro is `pro` in app.config.ts.
 */
export function ProFrame({ locked, exam, children }: { locked: boolean; exam?: boolean; children: ReactNode }) {
    return (
        <ProGate
            locked={locked}
            exam={exam}
            frame={lock => (
                <PageLayout>
                    <div className="container mx-auto px-4 py-12 sm:py-16">{lock}</div>
                </PageLayout>
            )}>
            {children}
        </ProGate>
    );
}
