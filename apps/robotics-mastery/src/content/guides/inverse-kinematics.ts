import type { Guide } from "@mastery/app/guide";

export const inverseKinematicsGuide: Guide = {
    slug: "inverse-kinematics-2-link-arm",
    title: "Inverse kinematics of a 2-link arm: formulas and Python code",
    description:
        "Inverse kinematics for a two-link robot arm: the law of cosines for the elbow, atan2 for the shoulder, elbow up vs down, unreachable targets and working code.",
    levelId: "inverse-kinematics",
    intro: [
        "**Inverse kinematics (IK) answers the question: which joint angles put the end of the arm at a given point?** Forward kinematics goes the other way, from angles to position. For a planar arm with two links the IK problem has a closed-form solution, which you can calculate directly with a few lines of trigonometry.",
        "This guide derives it step by step, shows why there are usually two solutions, how to detect a target the arm cannot reach, and gives working Python code with a numerical check.",
    ],
    sections: [
        {
            id: "setup",
            heading: "The setup",
            blocks: [
                {
                    kind: "p",
                    text: "The arm has a base at the origin, a shoulder joint with angle θ1 (measured from the x-axis), a first link of length L1, an elbow joint with angle θ2 (relative to the first link) and a second link of length L2. The gripper is at the end of the second link.",
                },
                {
                    kind: "code",
                    lang: "text",
                    caption: "Forward kinematics: from angles to the gripper position",
                    code: `x = L1·cos(θ1) + L2·cos(θ1 + θ2)
y = L1·sin(θ1) + L2·sin(θ1 + θ2)`,
                },
                {
                    kind: "p",
                    text: "Inverse kinematics solves these two equations for θ1 and θ2, given x and y. Two equations and two unknowns, but with sines and cosines, which is why a geometric approach is easier than an algebraic one.",
                },
            ],
        },
        {
            id: "elbow",
            heading: "Step 1: the elbow angle from the distance",
            blocks: [
                {
                    kind: "p",
                    text: "The base, the elbow and the gripper form a triangle with the sides L1, L2 and the distance d = √(x² + y²) from the base to the target. The law of cosines gives the elbow angle without knowing the shoulder angle.",
                },
                {
                    kind: "code",
                    lang: "text",
                    code: `cos(θ2) = (x² + y² − L1² − L2²) / (2 · L1 · L2)
θ2 = ± acos( … )`,
                },
                {
                    kind: "p",
                    text: "The ± is the reason for two solutions: the elbow can bend one way or the other and the gripper still reaches the same point. A negative θ2 is usually called elbow up, a positive one elbow down (for a target to the right of the base).",
                },
            ],
        },
        {
            id: "shoulder",
            heading: "Step 2: the shoulder angle",
            blocks: [
                {
                    kind: "code",
                    lang: "text",
                    code: `θ1 = atan2(y, x) − atan2(L2·sin(θ2), L1 + L2·cos(θ2))`,
                },
                {
                    kind: "p",
                    text: "`atan2(y, x)` is the direction from the base to the target. The second term is the angle the bent elbow adds, so you subtract it from the direction. Use `atan2`, never `atan(y / x)`: it gets the quadrant right and does not divide by zero when x is 0.",
                },
            ],
        },
        {
            id: "code",
            heading: "Python code",
            blocks: [
                {
                    kind: "code",
                    lang: "python",
                    code: `import math

def ik(x, y, l1, l2, elbow_up=False):
    c2 = (x * x + y * y - l1 * l1 - l2 * l2) / (2 * l1 * l2)
    if abs(c2) > 1:
        return None                    # out of reach
    t2 = math.acos(c2)
    if elbow_up:
        t2 = -t2
    t1 = math.atan2(y, x) - math.atan2(l2 * math.sin(t2), l1 + l2 * math.cos(t2))
    return math.degrees(t1), math.degrees(t2)`,
                },
                {
                    kind: "p",
                    text: "Try an arm with L1 = 2 and L2 = 1.5 and the target (2.5, 1.5). Then cos θ2 = 0.375. The function returns two answers:",
                },
                {
                    kind: "code",
                    lang: "text",
                    code: `ik(2.5, 1.5, 2, 1.5)                  → θ1 =  2.48°, θ2 =  67.98°   (elbow down)
ik(2.5, 1.5, 2, 1.5, elbow_up=True)   → θ1 = 59.45°, θ2 = −67.98°   (elbow up)`,
                },
                {
                    kind: "p",
                    text: "Check each one with the forward kinematics formulas from above: both give x = 2.5 and y = 1.5. Always run this check when you write IK code. It catches a wrong sign immediately.",
                },
            ],
        },
        {
            id: "reach",
            heading: "Reachable and unreachable targets",
            blocks: [
                {
                    kind: "list",
                    items: [
                        "**Inside the ring** between |L1 − L2| and L1 + L2 from the base: two solutions (elbow up and down).",
                        "**On the edge of the ring:** one solution. The arm is fully stretched (θ2 = 0°, target at distance L1 + L2) or folded back (θ2 = 180°, distance |L1 − L2|).",
                        "**Outside the ring:** no solution. In the code, |cos θ2| is greater than 1 and `acos` would fail, so the function returns `None`.",
                    ],
                },
                {
                    kind: "code",
                    lang: "text",
                    code: `L1 = 2, L2 = 1.5:   reachable distance from 0.5 to 3.5
ik(3.5, 0, 2, 1.5)  → (0°, 0°)     stretched out
ik(0.5, 0, 2, 1.5)  → (0°, 180°)   folded back
ik(4.0, 0, 2, 1.5)  → None         too far
ik(0.4, 0, 2, 1.5)  → None         too close to the base`,
                },
                {
                    kind: "tip",
                    text: "Choosing between the two solutions depends on joint limits, obstacles and the current position. A common rule is to pick the one that moves the joints the least from where the arm is now.",
                },
            ],
        },
    ],
    faq: [
        {
            q: "What is the difference between forward and inverse kinematics?",
            a: "Forward kinematics computes the position of the end of the arm from the joint angles. Inverse kinematics does the reverse: it computes the joint angles needed to reach a target position.",
        },
        {
            q: "Why does inverse kinematics have two solutions?",
            a: "The elbow can bend either way and the end still reaches the same point, like your own arm with the elbow up or down. Mathematically this is the ± in front of acos in the elbow formula.",
        },
        {
            q: "What does atan2 do and why not use atan?",
            a: "`atan2(y, x)` returns the angle of the point (x, y) in the correct quadrant and works for x = 0. `atan(y / x)` loses the sign information and divides by zero for x = 0.",
        },
        {
            q: "How do I know that a target is out of reach?",
            a: "Calculate cos θ2 with the law of cosines. If its absolute value is greater than 1, there is no triangle with those sides, so no solution exists.",
        },
        {
            q: "Does this work for robots with more than two links?",
            a: "Not directly. With three or more joints in a plane there are infinitely many solutions, so you add a rule (for example the angle of the gripper) or use numerical methods such as the Jacobian pseudo-inverse.",
        },
    ],
    related: ["pid-controller-code"],
    updated: "2026-12-27",
};
