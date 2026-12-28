import { describe, expect, it } from "vitest";

import { frontendApp } from "~/app.config";
import { frontendExtrasSource } from "~/lib/extrasSync";
import { progressStore } from "~/lib/progress";

describe("certificates in the account", () => {
    it("sends a certificate once it is earned, so the hub can publish it", () => {
        const course = frontendApp.findCourse(frontendApp.exams![0]!.course)!;
        for (const level of course.levels) progressStore.complete(level.id, 3);
        expect(frontendExtrasSource.read().certificates).toEqual({ kept: [], issued: {} });

        progressStore.recordExam(course.id, 100);
        expect(frontendExtrasSource.read().certificates).toEqual({
            kept: [course.id],
            issued: { [course.id]: expect.any(String) },
        });
    });
});
