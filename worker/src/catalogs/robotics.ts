/**
 * The Robotics Mastery levels this Worker stores progress for.
 *
 * A copy of the ids in `apps/robotics-mastery/src/content`, not an import: the Worker is deployed on
 * its own and bundles nothing from the apps. A parity test in the app
 * (`apps/robotics-mastery/src/test/worker-catalog.test.ts`) fails the moment the two disagree, so a
 * new level is added here in the same change that adds it to the app.
 *
 * A level the app has and this list lacks is answered in `rejected` and not stored. The client keeps
 * it locally and sends it again, so deploying the Worker after the site loses nothing.
 */
export const ROBOTICS_COURSES: Readonly<Record<string, readonly string[]>> = {
    beginner: [
        "what-is-a-robot",
        "voltage-current-resistance",
        "ohms-law-practice",
        "series-and-parallel",
        "voltage-divider",
        "diodes-and-leds",
        "led-series-resistor",
        "capacitors",
        "rc-practice",
        "digital-signals",
        "microcontrollers",
        "adc-readings",
        "pwm-basics",
        "pwm-motor-speed",
        "sensors",
        "sensor-math",
        "motors-and-drivers",
        "h-bridge",
        "power-and-batteries",
        "battery-runtime",
        "parts-match",
        "electronics-quiz",
    ],
    advanced: [
        "frames-and-vectors",
        "angles-and-trig",
        "trig-practice",
        "rotation-matrices",
        "rotate-points",
        "homogeneous-transforms",
        "place-the-gripper-frame",
        "frame-upside-down",
        "chaining-transforms",
        "sensor-to-world",
        "chain-matrices",
        "forward-kinematics",
        "reach-with-joints",
        "fk-practice",
        "inverse-kinematics",
        "solve-ik",
        "ik-joint-limits",
        "ik-with-orientation",
        "mobile-robots",
        "drive-to-goal",
        "drive-an-arc",
        "rotations-in-3d",
        "ik-steps",
        "kinematics-quiz",
    ],
    pro: [
        "feedback-control",
        "pid-explained",
        "tune-p",
        "tune-pd",
        "tune-pid-load",
        "pid-in-code",
        "pid-loop-order",
        "velocity-kinematics",
        "jacobian-practice",
        "trajectory-planning",
        "trapezoid-profile",
        "dynamics-and-torque",
        "torque-practice",
        "sensor-fusion",
        "complementary-filter",
        "localization-and-planning",
        "astar-steps",
        "control-terms-match",
        "pro-quiz",
    ],
};

/** Every level id in teaching order: the courses one after the other. */
export const ROBOTICS_LEVEL_IDS: readonly string[] = Object.values(ROBOTICS_COURSES).flat();
