import { at, Code, Drawing, Screen, Show, Type } from "./parts";

const CARRY_AT = 3300;

/** A two-joint arm solves for a point, picks the part up there and puts it on the shelf. */
export function RoboticsDemo() {
    return (
        <Screen label="arm · inverse kinematics">
            <Code>
                <Type start={0} chars={17}>
                    target = (90, −9)
                </Type>
                <Show start={900} className="text-gm-cyan">
                    {"θ1 = 22°  θ2 = −59°"}
                </Show>
                <Type start={1500} chars={13}>
                    gripper.close()
                </Type>
                <Type start={CARRY_AT} chars={17}>
                    target = (76, 48)
                </Type>
                <Show start={4100} className="text-gm-cyan">
                    {"θ1 = 61°  θ2 = −61°"}
                </Show>
                <Show start={5300} className="text-gm-lime">
                    ✓ on the shelf
                </Show>
            </Code>
            <Drawing viewBox="0 0 190 130">
                <line x1="8" y1="122" x2="182" y2="122" strokeWidth="4" className="stroke-gm-line" />
                {/* The shelf the part ends up on. */}
                <path d="M108 66 H176 M168 66 V122" fill="none" strokeWidth="4" className="stroke-gm-grape-hi" />
                <rect
                    x="143"
                    y="106"
                    width="15"
                    height="15"
                    rx="3"
                    className="demo-hide fill-gm-gold"
                    style={at(CARRY_AT)}
                />
                <path d="M46 122 L52 104 H68 L74 122 Z" className="fill-gm-deep stroke-gm-line" strokeWidth="2.5" />
                <g transform="translate(60 104)">
                    <g className="demo-joint-1">
                        <line x2="55" strokeWidth="11" strokeLinecap="round" className="stroke-gm-cyan" />
                        <g transform="translate(55 0)">
                            <g className="demo-joint-2">
                                <line x2="40" strokeWidth="8" strokeLinecap="round" className="stroke-gm-lime" />
                                <rect
                                    x="42"
                                    y="-7"
                                    width="15"
                                    height="15"
                                    rx="3"
                                    className="demo-show fill-gm-gold"
                                    style={at(CARRY_AT)}
                                />
                                <path
                                    d="M40 -9 H50 M40 9 H50 M40 -9 V9"
                                    fill="none"
                                    strokeWidth="3.5"
                                    className="stroke-gm-ink"
                                />
                            </g>
                            <circle r="6" strokeWidth="3" className="fill-gm-void stroke-gm-lime" />
                        </g>
                        <circle r="7" strokeWidth="3" className="fill-gm-void stroke-gm-cyan" />
                    </g>
                </g>
            </Drawing>
        </Screen>
    );
}
