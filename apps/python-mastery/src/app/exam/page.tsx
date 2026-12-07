import type { Metadata } from "next";

import { ExamIndex } from "~/components/exam/ExamIndex";

export const metadata: Metadata = { title: "Exams · Python Mastery" };

export default function ExamPage() {
    return <ExamIndex />;
}
