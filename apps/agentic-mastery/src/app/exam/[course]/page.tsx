import type { Metadata } from "next";

import { agenticApp } from "~/app.config";
import { ProFrame } from "~/components/account/ProFrame";
import { ExamPage } from "~/components/exam/ExamPage";
import { COURSES, findCourseContent } from "~/content";

export const dynamicParams = false;

export function generateStaticParams() {
    return COURSES.map(course => ({ course: course.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ course: string }> }): Promise<Metadata> {
    const course = findCourseContent((await params).course);
    return course ? { title: `Final exam: ${course.title.en} · Agentic Mastery` } : {};
}

export default async function Page({ params }: { params: Promise<{ course: string }> }) {
    const { course } = await params;
    return (
        <ProFrame locked={agenticApp.isProExam(course)}>
            <ExamPage courseId={course} />
        </ProFrame>
    );
}
