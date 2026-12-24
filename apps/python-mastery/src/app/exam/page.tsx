import type { Metadata } from "next";

import { ExamIndex } from "~/components/exam/ExamIndex";
import { PageTitle } from "~/contexts/LanguageContext";

export const metadata: Metadata = { title: "Exams · Python Mastery" };

export default function ExamPage() {
    return (
        <>
            <PageTitle id="exam.title" />
            <ExamIndex />
        </>
    );
}
