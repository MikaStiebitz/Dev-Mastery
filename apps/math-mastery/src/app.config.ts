import { defineApp, type AchievementConfig, type PlacementQuestion } from "@mastery/app/defineApp";

import { L } from "~/content/build";
import { COURSES } from "~/content/courses";
import { MATH_PLACEMENT_QUIZ } from "~/content/placementQuiz";

/**
 * The placement question: four short problems from different school years. The median of the
 * answers picks the starting tier (beginner: grade 5–7, advanced: grade 7–10, pro: upper school and
 * university).
 */
const placement: readonly PlacementQuestion[] = [
    {
        id: "fractions",
        prompt: L("What is 3/4 + 1/6?", "Was ist 3/4 + 1/6?"),
        answers: [
            { label: L("No idea", "Keine Ahnung"), tier: "beginner" },
            { label: L("4/10", "4/10"), tier: "beginner" },
            { label: L("11/12", "11/12"), tier: "advanced" },
        ],
    },
    {
        id: "equation",
        prompt: L("Solve x² − 5x + 6 = 0.", "Löse x² − 5x + 6 = 0."),
        answers: [
            { label: L("I have not learnt that yet", "Das hatte ich noch nicht"), tier: "beginner" },
            { label: L("x = 2 or x = 3", "x = 2 oder x = 3"), tier: "advanced" },
            { label: L("x = 6", "x = 6"), tier: "beginner" },
        ],
    },
    {
        id: "derivative",
        prompt: L("What is the derivative of x³ · sin(x)?", "Was ist die Ableitung von x³ · sin(x)?"),
        answers: [
            { label: L("Derivative? Not yet", "Ableitung? Noch nicht"), tier: "beginner" },
            { label: L("3x² · cos(x)", "3x² · cos(x)"), tier: "advanced" },
            { label: L("3x² · sin(x) + x³ · cos(x)", "3x² · sin(x) + x³ · cos(x)"), tier: "pro" },
        ],
    },
    {
        id: "eigen",
        prompt: L(
            "What are the eigenvalues of the matrix ((2, 0), (0, 5))?",
            "Was sind die Eigenwerte der Matrix ((2, 0), (0, 5))?",
        ),
        answers: [
            { label: L("Not sure", "Weiß ich nicht"), tier: "beginner" },
            { label: L("7", "7"), tier: "advanced" },
            { label: L("2 and 5", "2 und 5"), tier: "pro" },
        ],
    },
];

const courseAchievements: AchievementConfig[] = COURSES.flatMap(course => [
    {
        id: `${course.id}-done`,
        title: L(`${course.title.en}: done`, `${course.title.de}: geschafft`),
        description: L(`Finish every level of ${course.title.en}.`, `Schließe jedes Level von ${course.title.de} ab.`),
        rule: { kind: "course", course: course.id } as const,
    },
    {
        id: `exam-${course.id}`,
        title: L(`Certified: ${course.title.en}`, `Zertifiziert: ${course.title.de}`),
        description: L(`Pass the ${course.title.en} exam.`, `Bestehe die Prüfung ${course.title.de}.`),
        rule: { kind: "exam", course: course.id } as const,
    },
]);

const achievements: readonly AchievementConfig[] = [
    {
        id: "first-level",
        title: L("First step", "Erster Schritt"),
        description: L("Finish your first level.", "Schließe dein erstes Level ab."),
        rule: { kind: "levels", count: 1 },
    },
    {
        id: "ten-levels",
        title: L("Ten in a row", "Zehn geschafft"),
        description: L("Finish 10 levels.", "Schließe 10 Level ab."),
        rule: { kind: "levels", count: 10 },
    },
    {
        id: "thirty-levels",
        title: L("Number cruncher", "Rechenkünstler"),
        description: L("Finish 30 levels.", "Schließe 30 Level ab."),
        rule: { kind: "levels", count: 30 },
    },
    {
        id: "sixty-levels",
        title: L("Mathematician in the making", "Angehende Mathematikerin, angehender Mathematiker"),
        description: L("Finish 60 levels.", "Schließe 60 Level ab."),
        rule: { kind: "levels", count: 60 },
    },
    {
        id: "fifty-stars",
        title: L("Fifty stars", "Fünfzig Sterne"),
        description: L("Collect 50 stars.", "Sammle 50 Sterne."),
        rule: { kind: "stars", count: 50 },
    },
    {
        id: "two-hundred-stars",
        title: L("Two hundred stars", "Zweihundert Sterne"),
        description: L("Collect 200 stars.", "Sammle 200 Sterne."),
        rule: { kind: "stars", count: 200 },
    },
    {
        id: "perfect-numbers",
        title: L("Flawless arithmetic", "Fehlerfrei gerechnet"),
        description: L(
            "Earn three stars in every level of the first course.",
            "Hole in jedem Level des ersten Kurses drei Sterne.",
        ),
        rule: { kind: "perfect-course", course: COURSES[0]!.id },
    },
    ...courseAchievements,
    {
        id: "all-courses",
        title: L("Q.E.D.", "q. e. d."),
        description: L(
            "Finish every course, from grade 5 to university.",
            "Schließe jeden Kurs ab, von Klasse 5 bis zum Studium.",
        ),
        rule: { kind: "all-courses" },
    },
];

/** Math Mastery's courses, placement question, achievements and exams, in the framework's format. */
export const mathApp = defineApp({
    id: "math",
    name: "Math Mastery",
    /** Dev Mastery Pro: the hardest course, its first levels stay free to try. See docs/pricing.md. */
    pro: [{ course: "higher-math", freeLevels: 2 }],
    brand: { icon: "sigma", palette: "palette-math" },
    courses: COURSES.map(course => ({
        id: course.id,
        tier: course.tier,
        title: course.title,
        description: course.description,
        levels: course.levels.map(level => ({ id: level.id, title: level.title, kind: "challenge" as const })),
    })),
    placement: { questions: placement, quiz: MATH_PLACEMENT_QUIZ },
    achievements,
    exams: COURSES.map(course => ({ course: course.id, passPercent: 70 })),
    xpPerLevel: 10,
});
