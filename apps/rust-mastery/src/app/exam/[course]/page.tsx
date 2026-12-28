import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProGate } from "@mastery/account/Pro";

import { rustApp } from "~/app.config";
import { ExamRunner } from "~/components/exam/ExamRunner";
import { PageLayout } from "~/components/layout/PageLayout";
import { ProPackContent } from "~/components/ProPack";
import { PageTitle } from "~/contexts/LanguageContext";
import { COURSES, findCourseContent } from "~/content/courses";

export const dynamicParams = false;

export function generateStaticParams() {
    return COURSES.map(course => ({ course: course.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ course: string }> }): Promise<Metadata> {
    const course = findCourseContent((await params).course);
    return course ? { title: `${course.title.en} exam · Rust Mastery` } : {};
}

export default async function ExamPage({ params }: { params: Promise<{ course: string }> }) {
    const { course } = await params;
    const content = findCourseContent(course);
    if (!content) notFound();
    return (
        <PageLayout>
            <PageTitle id="exam.title" course={content.title} />
            <div className="container mx-auto px-4 py-8 sm:py-12">
                <ProGate exam locked={rustApp.isProExam(course)}>
                    {rustApp.isProExam(course) ? (
                        <ProPackContent key={course}>
                            <ExamRunner courseId={course} />
                        </ProPackContent>
                    ) : (
                        <ExamRunner key={course} courseId={course} />
                    )}
                </ProGate>
            </div>
        </PageLayout>
    );
}
