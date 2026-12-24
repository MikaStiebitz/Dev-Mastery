import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { terminalApp } from "~/app.config";
import { ProFrame } from "~/components/account/ProFrame";
import { ExamPage } from "~/components/exam/ExamPage";
import { PageTitle } from "~/contexts/LanguageContext";
import { COURSES } from "~/content";

interface ExamRouteProps {
    params: Promise<{ course: string }>;
}

export const dynamicParams = false;

export function generateStaticParams() {
    return COURSES.map(course => ({ course: course.id }));
}

export async function generateMetadata({ params }: ExamRouteProps): Promise<Metadata> {
    const { course: courseId } = await params;
    const course = COURSES.find(entry => entry.id === courseId);
    if (!course) return {};
    return {
        title: `${course.title.en} final exam · Terminal Mastery`,
        description: `The final exam of the ${course.title.en} course: shell tasks on a clock, without hints, checked on folders you cannot see.`,
    };
}

export default async function ExamRoute({ params }: ExamRouteProps) {
    const { course } = await params;
    const content = COURSES.find(entry => entry.id === course);
    if (!content) notFound();
    return (
        <>
            <PageTitle id="exam.title" course={content.title} />
            <ProFrame exam locked={terminalApp.isProExam(course)}>
                <ExamPage courseId={course} />
            </ProFrame>
        </>
    );
}
