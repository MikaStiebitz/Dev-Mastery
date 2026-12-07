"use client";

import { useEffect } from "react";

import { COURSES, type Course } from "~/content";
import { getCertificate, isCertificateKept, rememberCertificate, type Certificate } from "~/lib/certificate";
import { useExamResults } from "~/lib/exam/results";
import { EMPTY_PROGRESS, useHydrated, useProgress } from "~/lib/progress";

/**
 * The certificate of each course as this device sees it, following progress and exam results.
 *
 * The static HTML never depends on the device, so the first render sees nothing earned. Every
 * certificate found earned is remembered, so it stays earned when the course grows later.
 */
export function useCertificates(courses: readonly Course[] = COURSES): Certificate[] {
    const hydrated = useHydrated();
    const progress = useProgress();
    const results = useExamResults();
    const certificates = courses.map(course =>
        getCertificate(
            course,
            hydrated ? progress : EMPTY_PROGRESS,
            hydrated ? results : {},
            hydrated && isCertificateKept(course.id),
        ),
    );

    const earned = certificates
        .filter(certificate => certificate.earned)
        .map(certificate => certificate.course.id)
        .join(",");
    useEffect(() => {
        for (const id of earned ? earned.split(",") : []) rememberCertificate(id);
    }, [earned]);

    return certificates;
}
