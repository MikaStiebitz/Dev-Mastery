import type { Metadata } from "next";

import { ExamIndex } from "~/components/exam/ExamIndex";
import { PageLayout } from "~/components/layout/PageLayout";

export const metadata: Metadata = { title: "Exams · Math Mastery" };

export default function ExamIndexPage() {
    return (
        <PageLayout>
            <div className="container mx-auto px-4 py-8 sm:py-12">
                <ExamIndex />
            </div>
        </PageLayout>
    );
}
