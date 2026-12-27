import type { Guide } from "@mastery/app/guide";

export const pidGuide: Guide = {
    slug: "pid-controller-code",
    title: "PID controller explained with code: P, I, D, windup and tuning",
    description:
        "What the P, I and D terms do, a PID loop in Python with anti-windup and derivative on measurement, a simulated result, and a manual tuning recipe.",
    levelId: "pid-in-code",
    intro: [
        "**A PID controller computes a motor command from the error, the difference between where you want to be (the setpoint) and where you are (the measurement).** The command is the sum of three terms: P looks at the error now, I at the error summed over time, and D at how fast the error changes.",
        "This guide explains what each term is for, shows a complete PID in code with the two fixes every real implementation needs, and ends with a tuning recipe that works on most hobby robots. The code is Python, but a microcontroller loop in C++ has exactly the same shape.",
    ],
    sections: [
        {
            id: "formula",
            heading: "The formula and the three terms",
            blocks: [
                {
                    kind: "code",
                    lang: "text",
                    code: `e = setpoint − measurement
u = Kp·e + Ki·∫e dt + Kd·de/dt`,
                },
                {
                    kind: "list",
                    items: [
                        "**P (proportional)** pushes towards the setpoint in proportion to the error. More Kp is faster, but too much overshoots and oscillates.",
                        "**I (integral)** sums the error over time, so it keeps growing while any error remains. It removes the steady-state error that is left under a constant load. Too much causes slow overshoot and windup.",
                        "**D (derivative)** reacts to how fast the error changes. It brakes before the target is reached and damps oscillation. It also amplifies sensor noise.",
                    ],
                },
                {
                    kind: "p",
                    text: "Why does P alone leave an error under load? To hold against a constant force F, the motor needs the command u = F. With only P, u = Kp·e, so the error has to stay at e = F / Kp, and that is never zero.",
                },
            ],
        },
        {
            id: "code",
            heading: "A PID controller in code",
            blocks: [
                {
                    kind: "p",
                    text: "A microcontroller does not integrate or differentiate continuously. It runs a loop with a fixed time step `dt` (1 to 20 milliseconds is common). The integral becomes a running sum and the derivative becomes a difference between two measurements.",
                },
                {
                    kind: "code",
                    lang: "python",
                    code: `class PID:
    def __init__(self, kp, ki, kd, out_min, out_max):
        self.kp, self.ki, self.kd = kp, ki, kd
        self.out_min, self.out_max = out_min, out_max
        self.integral = 0.0
        self.last_measurement = None

    def update(self, setpoint, measurement, dt):
        error = setpoint - measurement

        derivative = 0.0
        if self.last_measurement is not None:
            # derivative on the measurement, not on the error
            derivative = -(measurement - self.last_measurement) / dt
        self.last_measurement = measurement

        output = self.kp * error + self.ki * self.integral + self.kd * derivative
        clamped = max(self.out_min, min(self.out_max, output))

        # anti-windup: only integrate while the output is not saturated
        if clamped == output:
            self.integral += error * dt

        return clamped`,
                },
                {
                    kind: "p",
                    text: "Call `update` once per time step with the same `dt`, and send the result to the motor. The two comments mark the two classic traps below.",
                },
            ],
        },
        {
            id: "traps",
            heading: "The three classic traps",
            blocks: [
                {
                    kind: "list",
                    items: [
                        "**Integral windup.** While the motor is saturated (the command is limited), the sum keeps growing and later causes a huge overshoot. Fix: stop integrating while the output is clamped, or limit the integral itself.",
                        "**Derivative kick.** When the setpoint jumps, the error jumps and its derivative is huge for one step. Fix: differentiate the measurement, with a minus sign, instead of the error. That is what the code does.",
                        "**Uneven timing.** If `dt` jitters, I and D are wrong. Use a hardware timer for the loop or measure the real `dt` every time.",
                    ],
                },
            ],
        },
        {
            id: "result",
            heading: "What it does: a simulation",
            blocks: [
                {
                    kind: "p",
                    text: "Simulate a mass of 1 kg with friction 4 and a constant load of 2 (a force that pulls it back), a setpoint of 1, a time step of 0.01 and the motor limited to ±20. With Kp = 10 and nothing else, it stops at **0.8**. That is the error F / Kp = 2 / 10 = 0.2 that was predicted above.",
                },
                {
                    kind: "code",
                    lang: "text",
                    code: `Kp = 10, Ki = 0, Kd = 0   → settles at 0.80   (error 0.2 stays)
Kp = 10, Ki = 5, Kd = 0   → settles at 1.00   (about 10 % overshoot on the way)`,
                    caption: "Simulated with the PID class above, after 10 seconds",
                },
                {
                    kind: "p",
                    text: "Adding the I term removes the remaining error, at the price of a small overshoot while the sum builds up. If you also see sensor noise, add D carefully, or filter the measurement first.",
                },
            ],
        },
        {
            id: "tuning",
            heading: "A manual tuning recipe",
            blocks: [
                {
                    kind: "list",
                    items: [
                        "Start with Ki = 0 and Kd = 0.",
                        "Raise Kp until the system is quick but starts to oscillate a little.",
                        "Add Kd until the oscillation is gone.",
                        "Add a small Ki to remove the remaining error, then fine-tune all three.",
                    ],
                },
                {
                    kind: "tip",
                    text: "Change one gain at a time and watch a plot of the setpoint, the measurement and the output. The Ziegler–Nichols method gives starting values by formula, but this manual way works on most hobby robots.",
                },
            ],
        },
    ],
    faq: [
        {
            q: "What do P, I and D mean in a PID controller?",
            a: "Proportional, integral and derivative. P reacts to the current error, I to the error accumulated over time, and D to the rate of change of the error.",
        },
        {
            q: "What is integral windup?",
            a: "When the actuator is saturated and cannot do what the controller asks, the integral keeps growing. When the error finally changes sign, that stored value takes a long time to unwind and causes a large overshoot. Anti-windup stops the growth while saturated.",
        },
        {
            q: "Why use the derivative of the measurement instead of the error?",
            a: "If the setpoint jumps, the error jumps and its derivative spikes for one step (derivative kick). The measurement changes smoothly, so its derivative does not, and the result for a constant setpoint is the same.",
        },
        {
            q: "How do I choose the loop time dt?",
            a: "Fast enough to follow the system, typically 1 to 20 ms for motors, and constant. A hardware timer interrupt is better than `delay()` because it keeps the interval steady.",
        },
        {
            q: "Do I always need all three terms?",
            a: "No. Slow, geared joints with a lot of friction often work with P alone, and a PI controller covers many speed controls. Add D only when you have to damp oscillation.",
        },
    ],
    related: ["inverse-kinematics-2-link-arm"],
    updated: "2026-12-27",
};
