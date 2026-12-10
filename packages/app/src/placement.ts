import { TIERS, type CourseConfig, type MasteryApp, type PlacementQuestion, type Tier } from "./defineApp";

/**
 * The placement question on a first visit: what the learner already knows decides where they start.
 *
 * Each answer points to a tier. The recommendation is the median of the answers, so one optimistic
 * answer does not drop a beginner into the pro course, and one modest answer does not hold back
 * someone who knows the rest. Questions left unanswered do not count.
 */
export function recommendTier(
    questions: readonly PlacementQuestion[],
    answers: Readonly<Record<string, number>>,
): Tier {
    const picked: number[] = [];
    for (const question of questions) {
        const index = answers[question.id];
        const answer = index === undefined ? undefined : question.answers[index];
        if (answer) picked.push(TIERS.indexOf(answer.tier));
    }
    if (picked.length === 0) return "beginner";
    picked.sort((a, b) => a - b);
    // The lower median for an even count: when in doubt, start one step easier.
    return TIERS[picked[Math.floor((picked.length - 1) / 2)]!]!;
}

/** The course a tier starts in: the first course of that tier, or of the nearest tier below it. */
export function startCourse(app: MasteryApp, tier: Tier): CourseConfig {
    for (let index = TIERS.indexOf(tier); index >= 0; index -= 1) {
        const course = app.coursesOfTier(TIERS[index]!)[0];
        if (course) return course;
    }
    return app.courses[0]!;
}

/**
 * The courses a placement opens early: the start course and every course on the way to it, so
 * claiming the advanced tier skips the beginner course instead of locking the learner out.
 */
export function coursesToOpen(app: MasteryApp, tier: Tier): readonly string[] {
    return coursesToOpenFor(app, startCourse(app, tier));
}

/** The given start course and every course it requires on the way to it (the ones that need opening). */
export function coursesToOpenFor(app: MasteryApp, start: CourseConfig): readonly string[] {
    const opened: string[] = [];
    const seen = new Set<string>();
    let course: CourseConfig | undefined = start;
    while (course && !seen.has(course.id)) {
        seen.add(course.id);
        if (app.requiredCourse(course)) opened.unshift(course.id);
        course = app.requiredCourse(course);
    }
    return opened;
}
