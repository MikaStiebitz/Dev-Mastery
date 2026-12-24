import { at, Code, Drawing, Screen, Show, Type } from "./parts";

const PIPE = [
    { x: 2, label: "ls" },
    { x: 57, label: "grep" },
    { x: 112, label: "wc" },
] as const;

/** Files run through a pipe and come out as a number; then a script gets its execute bit. */
export function TerminalDemo() {
    return (
        <Screen label="~/projects">
            <Code>
                <Type mark="$" start={0} chars={26}>
                    ls | grep .md | wc -l
                </Type>
                <Show start={2400} className="text-gm-lime">
                    {"  3"}
                </Show>
                <Type mark="$" start={3000} chars={19}>
                    chmod u+x deploy.sh
                </Type>
                <Type mark="$" start={4400} chars={11}>
                    ./deploy.sh
                </Type>
                <Show start={5200} className="text-gm-lime">
                    {"  ✓ deployed"}
                </Show>
            </Code>
            <Drawing viewBox="0 0 154 92">
                <line x1="42" y1="24" x2="112" y2="24" className="stroke-gm-line" strokeWidth="4" />
                {[0, 1, 2, 3, 4].map(index => (
                    <circle
                        key={index}
                        cx="22"
                        cy="24"
                        r="4"
                        className={`demo-pipe ${index % 2 ? "fill-gm-cyan demo-pipe-short" : "fill-gm-lime"}`}
                        style={at(950 + index * 170)}
                    />
                ))}
                {PIPE.map(stage => (
                    <g key={stage.label}>
                        <rect
                            x={stage.x}
                            y="10"
                            width="40"
                            height="28"
                            rx="7"
                            strokeWidth="2"
                            className="fill-gm-deep stroke-gm-grape-hi"
                        />
                        <text x={stage.x + 20} y="28" textAnchor="middle" fontSize="11" className="fill-gm-ink">
                            {stage.label}
                        </text>
                    </g>
                ))}
                <text x="2" y="76" fontSize="13" className="fill-gm-ink-dim">
                    -rw
                </text>
                <text x="25.5" y="76" fontSize="13" className="demo-hide fill-gm-ink-dim" style={at(4000)}>
                    -
                </text>
                <text
                    x="25.5"
                    y="76"
                    fontSize="13"
                    fontWeight="700"
                    className="demo-show fill-gm-lime"
                    style={at(4000)}>
                    x
                </text>
                <text x="33.3" y="76" fontSize="13" className="fill-gm-ink-dim">
                    r--r--
                </text>
                <text x="88" y="76" fontSize="11" className="fill-gm-cyan">
                    deploy.sh
                </text>
            </Drawing>
        </Screen>
    );
}
