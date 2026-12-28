import type { Metadata } from "next";
import { LESSONS } from "~/github/lessons";
import { getPageUrl } from "~/lib/site";

const title = "GitHub and Actions Course - Git Mastery | Pull Requests, Reviews, CI/CD";
const description = `Learn pull requests, code review, merge conflicts, forks and GitHub Actions on a simulated GitHub with a real terminal: ${LESSONS.length} hands-on lessons, the first three free.`;

export const metadata: Metadata = {
    title,
    description,
    openGraph: {
        title,
        description,
        url: getPageUrl("/github"),
        siteName: "Git Mastery",
        images: [{ url: "/og-cover.jpg", width: 1200, height: 630, alt: "Git Mastery GitHub and Actions course" }],
        type: "website",
    },
    twitter: { card: "summary_large_image", title, description, images: ["/og-cover.jpg"] },
    alternates: { canonical: "/github" },
    robots: { index: true, follow: true },
};

export default function GitHubCourseLayout({ children }: { children: React.ReactNode }) {
    return children;
}
