import {
    AppWindow,
    Award,
    Braces,
    Combine,
    Crown,
    DraftingCompass,
    Filter,
    Flag,
    Footprints,
    GraduationCap,
    Layers,
    PencilLine,
    Repeat,
    Rocket,
    Sigma,
    Sparkles,
    Sprout,
    Star,
    Target,
    Trophy,
    type LucideIcon,
} from "lucide-react";

import type { AchievementId } from "~/lib/achievements";

/** One icon per achievement, shared by the achievements page and the leaderboard. */
export const ACHIEVEMENT_ICONS: Record<AchievementId, LucideIcon> = {
    "first-query": Footprints,
    "getting-going": Rocket,
    halfway: Flag,
    completionist: Trophy,
    "stage-clear": Layers,
    "filter-fan": Filter,
    "data-editor": PencilLine,
    aggregator: Sigma,
    joiner: Combine,
    "subquery-sage": Braces,
    "window-watcher": AppWindow,
    "recursive-mind": Repeat,
    architect: DraftingCompass,
    "beginner-course": Sprout,
    "advanced-course": GraduationCap,
    "pro-course": Crown,
    flawless: Star,
    perfectionist: Target,
    "star-collector": Award,
    "flawless-course": Sparkles,
};

/** The ids in display order. */
export const ACHIEVEMENT_ORDER = Object.keys(ACHIEVEMENT_ICONS) as AchievementId[];
