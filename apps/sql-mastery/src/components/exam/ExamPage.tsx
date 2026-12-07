"use client";

import { findCourse } from "~/content";
import { findExam } from "~/content/exams";
import { useHydrated } from "~/lib/progress";

import { PageLayout } from "../layout/PageLayout";
import { ExamScreen } from "./ExamScreen";

export function ExamPage({ courseId }: { courseId: string }) {
    const hydrated = useHydrated();
    const course = findCourse(courseId);
    const exam = findExam(courseId);
    return (
        <PageLayout>
            {/* Everything here reads progress and the running attempt from this device. */}
            {hydrated && course && exam ? (
                <ExamScreen key={courseId} course={course} exam={exam} />
            ) : (
                <div className="min-h-[60vh]" aria-busy="true" />
            )}
        </PageLayout>
    );
}
