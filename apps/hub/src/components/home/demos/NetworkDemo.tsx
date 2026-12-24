import { at, Code, Drawing, Screen, Show, Type } from "./parts";

/** An address on the router's port, and the ping to the other network gets through. */
export function NetworkDemo() {
    return (
        <Screen label="R1 console">
            <Code>
                <Type mark="R1#" start={0} chars={13}>
                    int gi0/1
                </Type>
                <Type mark="R1#" start={650} chars={24}>
                    ip addr 10.0.20.1/24
                </Type>
                <Show start={1650} className="text-gm-lime">
                    {"%LINK gi0/1 is up"}
                </Show>
                <Type mark="PC1>" start={2300} chars={14}>
                    ping 10.0.20.5
                </Type>
                <Show start={4400} className="text-gm-lime">
                    reply 10.0.20.5 ttl=127
                </Show>
                <Show start={5600} className="text-gm-lime">
                    reply 10.0.20.5 ttl=127
                </Show>
            </Code>
            <Drawing viewBox="0 0 180 96">
                <line x1="20" y1="46" x2="104" y2="46" strokeWidth="4" className="stroke-gm-grape-hi" />
                <line x1="104" y1="46" x2="160" y2="46" strokeWidth="4" className="stroke-gm-line" />
                <line
                    x1="104"
                    y1="46"
                    x2="160"
                    y2="46"
                    pathLength={1}
                    strokeWidth="4"
                    className="demo-draw stroke-gm-cyan"
                    style={at(1650)}
                />
                <circle cx="20" cy="46" r="5" className="demo-ping fill-gm-gold" style={at(3000)} />
                {[
                    { x: 20, label: "PC1", tone: "stroke-gm-grape-hi" },
                    { x: 62, label: "SW", tone: "stroke-gm-grape-hi" },
                    { x: 160, label: "PC2", tone: "stroke-gm-cyan" },
                ].map(node => (
                    <g key={node.label}>
                        <rect
                            x={node.x - 14}
                            y="34"
                            width="28"
                            height="24"
                            rx="6"
                            strokeWidth="2.5"
                            className={`fill-gm-deep ${node.tone}`}
                        />
                        <text x={node.x} y="50" textAnchor="middle" fontSize="9" className="fill-gm-ink">
                            {node.label}
                        </text>
                    </g>
                ))}
                <circle cx="110" cy="46" r="16" strokeWidth="2.5" className="fill-gm-deep stroke-gm-lime" />
                <text x="110" y="50" textAnchor="middle" fontSize="10" fontWeight="700" className="fill-gm-lime">
                    R1
                </text>
                <text x="42" y="80" textAnchor="middle" fontSize="9" className="fill-gm-ink-dim">
                    10.0.10.0/24
                </text>
                <text x="146" y="80" textAnchor="middle" fontSize="9" className="fill-gm-ink-dim">
                    10.0.20.0/24
                </text>
                <text
                    x="110"
                    y="20"
                    textAnchor="middle"
                    fontSize="8"
                    className="demo-show fill-gm-lime"
                    style={at(1650)}>
                    up
                </text>
            </Drawing>
        </Screen>
    );
}
