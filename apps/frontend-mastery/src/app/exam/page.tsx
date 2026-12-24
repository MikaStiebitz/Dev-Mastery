import type { Metadata } from "next";

import { ExamIndex } from "~/components/exam/ExamIndex";
import { PageTitle } from "~/contexts/LanguageContext";

export const metadata: Metadata = {
    title: "Final exams · Frontend Mastery",
    description: "One final exam per course: build real pages, pass with 70 % and earn the course certificate.",
};

export default function ExamIndexPage() {
    return (
        <>
            <PageTitle id="exam.title" />
            <ExamIndex />
        </>
    );
}
