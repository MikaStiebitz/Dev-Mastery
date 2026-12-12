import type { PosterTheme } from "@mastery/ui/share/poster";

import { SITE_URL } from "~/env";

import { drawRoboticsMark } from "./mark";
import { SHARE_COLORS } from "./palette";

/** Robotics Mastery's poster: Leiterplatte colours, the robot-arm mark on a yellow keycap, the site's address. */
export const ROBOTICS_POSTER_THEME: PosterTheme = {
    colors: SHARE_COLORS,
    brandName: "RoboticsMastery",
    host: SITE_URL.replace(/^https?:\/\//, ""),
    drawMark: drawRoboticsMark,
    markKeycap: { face: SHARE_COLORS.cyan, edge: SHARE_COLORS.cyanEdge },
};
