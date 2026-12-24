import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { roboticsApp } from "~/app.config";
import { ProFrame } from "~/components/account/ProFrame";
import { ExamPage } from "~/components/exam/ExamPage";
import { PageTitle } from "~/contexts/LanguageContext";
import { COURSES, findCourseContent } from "~/content";

export const dynamicParams = false;

export function generateStaticParams() {
    return COURSES.map(course => ({ course: course.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ course: string }> }): Promise<Metadata> {
    const course = findCourseContent((await params).course);
    return course ? { title: `Final exam: ${course.title.en} · Robotics Mastery` } : {};
}

export default async function Page({ params }: { params: Promise<{ course: string }> }) {
    const { course } = await params;
    const content = findCourseContent(course);
    if (!content) notFound();
    return (
        <>
            <PageTitle id="exam.title" course={content.title} />
            <ProFrame exam locked={roboticsApp.isProExam(course)}>
                <ExamPage courseId={course} />
            </ProFrame>
        </>
    );
}
