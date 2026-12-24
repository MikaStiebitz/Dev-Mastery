import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ExamPage } from "~/components/exam/ExamPage";
import { PageTitle } from "~/contexts/LanguageContext";
import { findCourse } from "~/content";
import { EXAMS, findExam } from "~/content/exams";

interface ExamRouteProps {
    params: Promise<{ course: string }>;
}

// One static page per course that has an exam.
export const dynamicParams = false;

export function generateStaticParams() {
    return EXAMS.map(exam => ({ course: exam.course }));
}

export async function generateMetadata({ params }: ExamRouteProps): Promise<Metadata> {
    const course = findCourse((await params).course);
    if (!course) return {};
    return {
        title: `${course.title.en} Final Exam · SQL Mastery`,
        description: `The ${course.title.en.toLowerCase()} course's final exam: SQL tasks on a clock, without hints, checked on hidden data. Pass it for the course certificate.`,
    };
}

export default async function ExamRoute({ params }: ExamRouteProps) {
    const { course } = await params;
    const content = findCourse(course);
    if (!content || !findExam(course)) notFound();
    return (
        <>
            <PageTitle id="exam.title" texts={[content.title]} />
            <ExamPage courseId={course} />
        </>
    );
}
