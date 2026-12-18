import type { Metadata } from "next";

import { CertificatePage } from "~/components/certificate/CertificatePage";
import { COURSES, findCourseContent } from "~/content";

export const dynamicParams = false;

export function generateStaticParams() {
    return COURSES.map(course => ({ course: course.id }));
}

// A certificate shows the visitor's own result, and is the same empty page for everyone else: kept out of search results.
export async function generateMetadata({ params }: { params: Promise<{ course: string }> }): Promise<Metadata> {
    const course = findCourseContent((await params).course);
    return course
        ? { title: `Certificate: ${course.title.en} · Robotics Mastery`, robots: { index: false, follow: true } }
        : {};
}

export default async function Page({ params }: { params: Promise<{ course: string }> }) {
    const { course } = await params;
    return <CertificatePage courseId={course} />;
}
