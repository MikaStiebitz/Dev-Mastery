import { describe, expect, it } from "vitest";

import { pythonApp } from "~/app.config";
import { pythonExtrasSource } from "~/lib/extrasSync";
import { progressStore } from "~/lib/progress";

describe("certificates in the account", () => {
    it("sends a certificate once it is earned, so the hub can publish it", () => {
        const course = pythonApp.findCourse(pythonApp.exams![0]!.course)!;
        for (const level of course.levels) progressStore.complete(level.id, 3);
        expect(pythonExtrasSource.read().certificates).toEqual({ kept: [], issued: {} });

        progressStore.recordExam(course.id, 100);
        expect(pythonExtrasSource.read().certificates).toEqual({
            kept: [course.id],
            issued: { [course.id]: expect.any(String) },
        });
    });
});
