"use client";

import dynamic from "next/dynamic";
import { notFound, useParams } from "next/navigation";
import { ProGate } from "@mastery/account/Pro";

import { useAccountDialog } from "~/components/account/AccountDialog";
import { PageLayout } from "~/components/layout/PageLayout";
import { TerminalSkeleton } from "~/components/ui/TerminalSkeleton";
import { getLesson } from "~/github/lessons";

// The repository is built in the browser, so the lesson is too.
const LessonView = dynamic(() => import("~/components/github/LessonView").then(mod => ({ default: mod.LessonView })), {
    ssr: false,
    loading: () => (
        <div className="container mx-auto p-4">
            <TerminalSkeleton className="h-[30rem]" />
        </div>
    ),
});

export default function LessonPage() {
    const params = useParams<{ lesson: string }>();
    const lesson = getLesson(params.lesson);
    const { openAccount } = useAccountDialog();
    if (!lesson) notFound();
    return (
        <PageLayout hideProTips>
            <ProGate
                locked={!lesson.free}
                onSignIn={() => openAccount()}
                frame={lock => <div className="container mx-auto px-4 py-10">{lock}</div>}>
                {/* A new lesson is a new repository: nothing of the previous one may carry over. */}
                <LessonView key={lesson.id} lesson={lesson} />
            </ProGate>
        </PageLayout>
    );
}
