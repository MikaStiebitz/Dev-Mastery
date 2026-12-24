import { at, Code, Drawing, Screen, Show, Type } from "./parts";

/** A request travels to the server and the answer comes back. */
export function ApiDemo() {
    return (
        <Screen
            label="api.practice/v1"
            chip={
                <span
                    className="demo-show bg-gm-lime text-gm-void font-code inline-block rounded-md px-1.5 py-0.5 text-[0.65rem] font-bold"
                    style={at(4300)}>
                    201 Created
                </span>
            }>
            <Code>
                <Type start={0} chars={15}>
                    <span className="text-gm-gold">POST</span> /v1/orders
                </Type>
                <Type start={650} chars={28}>
                    <span className="text-gm-ink-dim">Authorization:</span> Bearer ···
                </Type>
                <Type start={1750} chars={17}>
                    {'{ "item": "mug" }'}
                </Type>
                <Show start={4300}> </Show>
                <Show start={4400} className="text-gm-lime">
                    {'{ "id": 4711,'}
                </Show>
                <Show start={4600} className="text-gm-lime">
                    {'  "status": "paid" }'}
                </Show>
            </Code>
            <Drawing viewBox="0 0 160 92">
                <line
                    x1="44"
                    y1="38"
                    x2="116"
                    y2="38"
                    strokeDasharray="4 5"
                    strokeWidth="2.5"
                    className="stroke-gm-line"
                />
                <line
                    x1="44"
                    y1="54"
                    x2="116"
                    y2="54"
                    strokeDasharray="4 5"
                    strokeWidth="2.5"
                    className="stroke-gm-line"
                />
                <rect
                    x="4"
                    y="24"
                    width="40"
                    height="42"
                    rx="7"
                    strokeWidth="2.5"
                    className="fill-gm-deep stroke-gm-cyan"
                />
                <line x1="4" y1="35" x2="44" y2="35" strokeWidth="2.5" className="stroke-gm-cyan" />
                {[24, 38, 52].map(y => (
                    <g key={y}>
                        <rect
                            x="116"
                            y={y}
                            width="40"
                            height="14"
                            rx="4"
                            strokeWidth="2.5"
                            className="fill-gm-deep stroke-gm-grape-hi"
                        />
                        <circle
                            cx="125"
                            cy={y + 7}
                            r="2.4"
                            className="demo-blink fill-gm-lime"
                            style={at(3300 + y * 8)}
                        />
                    </g>
                ))}
                <g className="demo-send" style={at(2500)}>
                    <rect x="44" y="31" width="22" height="14" rx="4" className="fill-gm-gold" />
                    <text x="55" y="41" textAnchor="middle" fontSize="8" fontWeight="700" className="fill-gm-void">
                        {"{ }"}
                    </text>
                </g>
                <g className="demo-return" style={at(3700)}>
                    <rect x="44" y="47" width="22" height="14" rx="4" className="fill-gm-lime" />
                    <text x="55" y="57" textAnchor="middle" fontSize="8" fontWeight="700" className="fill-gm-void">
                        201
                    </text>
                </g>
                <text x="24" y="82" textAnchor="middle" fontSize="9" className="fill-gm-ink-dim">
                    client
                </text>
                <text x="136" y="82" textAnchor="middle" fontSize="9" className="fill-gm-ink-dim">
                    server
                </text>
            </Drawing>
        </Screen>
    );
}
