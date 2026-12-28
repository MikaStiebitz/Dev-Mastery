import { describe, expect, it } from "vitest";

import { syncedCertificates } from "../src/certificate";
import { EMPTY_PROGRESS, withCompletion, withExamResult, type AppProgress } from "../src/progress";
import { demoApp } from "./fixture";

const at = new Date("2026-12-07T10:00:00Z");
const complete = (progress: AppProgress, ids: string[]) =>
    ids.reduce((acc, id) => withCompletion(acc, id, 3, at), progress);

describe("certificates for the account", () => {
    it("is empty without an earned certificate", () => {
        const levelsOnly = complete(EMPTY_PROGRESS, ["basics-1", "basics-2", "basics-3"]);
        expect(syncedCertificates(demoApp, levelsOnly)).toEqual({ kept: [], issued: {} });
        const examOnly = withExamResult(EMPTY_PROGRESS, "basics", 90, at);
        expect(syncedCertificates(demoApp, examOnly)).toEqual({ kept: [], issued: {} });
    });

    it("names every earned course with the day it was earned", () => {
        const later = new Date("2026-12-09T10:00:00Z");
        let progress = complete(EMPTY_PROGRESS, ["basics-1", "basics-2", "basics-3", "flows-1", "flows-2"]);
        progress = withExamResult(progress, "basics", 75, later);
        expect(syncedCertificates(demoApp, progress)).toEqual({
            kept: ["basics", "flows"],
            issued: { basics: later.toISOString(), flows: at.toISOString() },
        });
    });
});
