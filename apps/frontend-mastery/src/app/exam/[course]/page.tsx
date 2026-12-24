import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { frontendApp } from "~/app.config";
import { ProFrame } from "~/components/account/ProFrame";
import { ExamPage } from "~/components/exam/ExamPage";
import { PageTitle } from "~/contexts/LanguageContext";
import { COURSES, findCourseContent } from "~/content";

interface Props {
    params: Promise<{ course: string }>;
}

export const dynamicParams = false;

export function generateStaticParams() {
    return COURSES.map(course => ({ course: course.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const course = findCourseContent((await params).course);
    if (!course) return {};
    return {
        title: `${course.title.en} final exam · Frontend Mastery`,
        description: `The final exam of ${course.title.en}: build real pages without hints. Pass it for the course certificate.`,
    };
}

export default async function Page({ params }: Props) {
    const { course } = await params;
    const content = findCourseContent(course);
    if (!content) notFound();
    return (
        <>
            <PageTitle id="exam.eyebrow" texts={[content.title]} />
            <ProFrame exam locked={frontendApp.isProExam(course)}>
                <ExamPage courseId={course} />
            </ProFrame>
        </>
    );
}
