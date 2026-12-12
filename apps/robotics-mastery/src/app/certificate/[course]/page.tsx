import type { Metadata } from "next";

import { CertificatePage } from "~/components/certificate/CertificatePage";
import { COURSES, findCourseContent } from "~/content";

export const dynamicParams = false;

export function generateStaticParams() {
    return COURSES.map(course => ({ course: course.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ course: string }> }): Promise<Metadata> {
    const course = findCourseContent((await params).course);
    return course ? { title: `Certificate: ${course.title.en} · Robotics Mastery` } : {};
}

export default async function Page({ params }: { params: Promise<{ course: string }> }) {
    const { course } = await params;
    return <CertificatePage courseId={course} />;
}
