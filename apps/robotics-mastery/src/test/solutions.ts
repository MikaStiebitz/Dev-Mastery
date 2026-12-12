import type { ArmExercise, Exercise } from "~/content";
import { allOk, armChecks, circuitChecks } from "~/lib/exercises";
import { E12_VALUES, inverseKinematics2, inverseKinematics3, type DriveSegment } from "~/lib/robotics";

/** Known-good answers for the exercises, shared by the content test and the UI test. */

/**
 * A known-good program for every differential-drive level. The exercise type has no reference field
 * (any plan that works is right), so the test keeps one here and fails for a drive level without one.
 */
export const DRIVE_REFERENCES: Record<string, readonly DriveSegment[]> = {
    "drive-to-goal": [
        { left: 0.2, right: 0.2, time: 5 },
        { left: -0.15, right: 0.15, time: Math.PI / 2 },
        { left: 0.2, right: 0.2, time: 2.5 },
    ],
    "drive-an-arc": [{ left: 0.17, right: 0.23, time: Math.PI / 2 / 0.2 }],
};

/** The IK solutions of a target, two-link or three-link (with heading). */
export function armSolutions(exercise: ArmExercise, index: number): number[][] {
    const target = exercise.targets[index]!;
    const links = exercise.links;
    const result =
        links.length === 3
            ? inverseKinematics3([links[0]!, links[1]!, links[2]!], target.point, target.heading ?? 0)
            : inverseKinematics2(links[0]!, links[1]!, target.point);
    return result.solutions.map(solution => [...solution.angles]);
}

/** A solution that passes every check, rounded to whole degrees when the input is a slider. */
export function armAnswer(exercise: ArmExercise, index: number): number[] | undefined {
    return armSolutions(exercise, index)
        .map(angles => (exercise.input === "sliders" ? angles.map(Math.round) : angles))
        .find(angles => allOk(armChecks(exercise, index, angles)));
}

/** A pair (divider) or single (LED) E12 value that meets every requirement, or undefined. */
export function circuitAnswer(exercise: Extract<Exercise, { kind: "circuit" }>): number[] | undefined {
    if (exercise.circuit.type === "led") {
        const hit = E12_VALUES.find(r => allOk(circuitChecks(exercise, [r])));
        return hit === undefined ? undefined : [hit];
    }
    for (const r1 of E12_VALUES) for (const r2 of E12_VALUES) if (allOk(circuitChecks(exercise, [r1, r2]))) return [r1, r2];
    return undefined;
}

