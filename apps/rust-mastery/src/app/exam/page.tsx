import type { Metadata } from "next";

import { ExamIndex } from "~/components/exam/ExamIndex";
import { PageLayout } from "~/components/layout/PageLayout";
import { PageTitle } from "~/contexts/LanguageContext";

export const metadata: Metadata = { title: "Exams · Rust Mastery" };

export default function ExamIndexPage() {
    return (
        <PageLayout>
            <PageTitle id="exam.index.title" />
            <div className="container mx-auto px-4 py-8 sm:py-12">
                <ExamIndex />
            </div>
        </PageLayout>
    );
}
