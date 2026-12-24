import { Check } from "lucide-react";

import { at, Code, Screen, Show, Type } from "./parts";

const PLAN = ["reproduce the bug", "fix session check", "run 42 tests"] as const;

/** The agent plans and works; the change only goes in once a person approves it. */
export function AgenticDemo() {
    return (
        <Screen label="agent · plan mode">
            <Code>
                <Type mark=">" start={0} chars={22}>
                    fix the login redirect
                </Type>
                {PLAN.map((step, index) => (
                    <div key={step} className="demo-show text-gm-ink-soft flex items-center gap-2" style={at(1100)}>
                        <span className="border-gm-line relative inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded border-2">
                            <span
                                className="demo-grow bg-gm-lime text-gm-void absolute -inset-0.5 flex items-center justify-center rounded"
                                style={at(1800 + index * 650)}>
                                <Check className="h-3 w-3" strokeWidth={4} />
                            </span>
                        </span>
                        {step}
                    </div>
                ))}
                <Show start={5500} className="text-gm-lime">
                    ✓ merged by you
                </Show>
            </Code>
            <div
                className="demo-show border-gm-line bg-gm-deep font-code rounded-lg border-2 text-[0.7rem]"
                style={at(3700)}>
                <p className="text-gm-ink-dim border-gm-line border-b-2 px-2.5 py-1">session.ts</p>
                <p className="text-gm-coral bg-gm-coral/10 truncate px-2.5 py-0.5">- if (user)</p>
                <p className="text-gm-lime bg-gm-lime/10 truncate px-2.5 py-0.5">+ if (user?.active)</p>
                <p className="flex gap-2 px-2.5 py-2">
                    <span
                        className="demo-press bg-gm-lime text-gm-void inline-block rounded-md px-2 py-0.5 font-bold"
                        style={at(5000)}>
                        Approve
                    </span>
                    <span className="text-gm-ink-dim py-0.5">Edit</span>
                </p>
            </div>
        </Screen>
    );
}
