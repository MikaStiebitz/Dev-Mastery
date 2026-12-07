import { CSS_BASICS_CAPSTONES } from "./css-basics";
import { CSS_LAYOUT_CAPSTONES } from "./css-layout";
import { CSS_MODERN_CAPSTONES } from "./css-modern";
import { TAILWIND_CAPSTONES } from "./tailwind";
import type { CourseId, LevelContent } from "./types";

/**
 * Capstones: a bigger build per course (several tasks in one page) that only the final exam uses. The
 * exam draws these plus a handful of tasks from the course's levels. Each course file exports its own.
 */
export const EXAM_CAPSTONES: Readonly<Record<Exclude<CourseId, "battles">, readonly LevelContent[]>> = {
    "css-basics": CSS_BASICS_CAPSTONES,
    "css-layout": CSS_LAYOUT_CAPSTONES,
    "css-modern": CSS_MODERN_CAPSTONES,
    tailwind: TAILWIND_CAPSTONES,
};
