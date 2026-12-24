import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ProFrame } from "~/components/account/ProFrame";
import { pythonApp } from "~/app.config";
import { ExamRunner } from "~/components/exam/ExamRunner";
import { PageTitle } from "~/contexts/LanguageContext";

interface ExamPageProps {
    params: Promise<{ course: string }>;
}

export const dynamicParams = false;

export function generateStaticParams() {
    return pythonApp.courses.map(course => ({ course: course.id }));
}

export async function generateMetadata({ params }: ExamPageProps): Promise<Metadata> {
    const course = pythonApp.findCourse((await params).course);
    return course ? { title: `${course.title.en} exam · Python Mastery` } : {};
}

export default async function ExamCoursePage({ params }: ExamPageProps) {
    const { course } = await params;
    const content = pythonApp.findCourse(course);
    if (!content) notFound();
    return (
        <>
            <PageTitle id="exam.heading" course={content.title} />
            <ProFrame exam locked={pythonApp.isProExam(course)}>
                <ExamRunner courseId={course} />
            </ProFrame>
        </>
    );
}
