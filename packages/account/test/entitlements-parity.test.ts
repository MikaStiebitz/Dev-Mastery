import { describe, expect, it } from "vitest";

import { covers as workerCovers, hasAccess as workerHasAccess } from "../../../worker/src/billing";
import { certSku, covers, hasAccess, proSku, sanitizeEntitlements, type Entitlement } from "../src/entitlements";

/**
 * The Worker decides what an account owns; the app decides what to show from the same list. The
 * two copies of `covers` and `hasAccess` must agree, or a learner sees a paywall for something the
 * Worker already unlocked (or the other way round).
 */

const SKUS = [
    "hub-pass",
    "teacher",
    "pro:sql",
    "pro:git",
    "cert:sql:sql-pro",
    "cert:git:pro",
    "cert:python:advanced",
    "pro:",
];

describe("entitlements parity with the Worker", () => {
    it("covers agrees on every pair", () => {
        for (const held of SKUS) {
            for (const wanted of SKUS) {
                expect(covers(held, wanted), `${held} → ${wanted}`).toBe(workerCovers(held, wanted));
            }
        }
    });

    it("hasAccess agrees, expiry included", () => {
        const now = Date.parse("2027-01-01T00:00:00.000Z");
        const lists: Entitlement[][] = [
            [],
            [{ sku: "hub-pass", expiresAt: null }],
            [{ sku: "teacher", expiresAt: "2026-12-31T00:00:00.000Z" }],
            [{ sku: "teacher", expiresAt: "2027-06-01T00:00:00.000Z" }],
            [
                { sku: "pro:sql", expiresAt: null },
                { sku: "cert:git:pro", expiresAt: null },
            ],
        ];
        for (const list of lists) {
            for (const wanted of SKUS) {
                expect(hasAccess(list, wanted, now)).toBe(workerHasAccess(list, wanted, now));
            }
        }
    });

    it("names products the way the Worker parses them", () => {
        expect(proSku("sql")).toBe("pro:sql");
        expect(certSku("sql", "sql-pro")).toBe("cert:sql:sql-pro");
    });
});

describe("sanitizeEntitlements", () => {
    it("keeps only well-formed entries", () => {
        expect(
            sanitizeEntitlements([
                { sku: "hub-pass", expiresAt: null },
                { sku: "teacher", expiresAt: "2027-01-01T00:00:00.000Z" },
                { sku: "", expiresAt: null },
                { sku: "pro:sql", expiresAt: "not a date" },
                { sku: 5, expiresAt: null },
                null,
                "pro:git",
            ]),
        ).toEqual([
            { sku: "hub-pass", expiresAt: null },
            { sku: "teacher", expiresAt: "2027-01-01T00:00:00.000Z" },
        ]);
        expect(sanitizeEntitlements("nope")).toEqual([]);
    });
});
