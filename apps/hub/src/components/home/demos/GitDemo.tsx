import { at, Code, Drawing, Screen, Show, Type } from "./parts";

/** Three commands, and the commit graph growing with them. */
export function GitDemo() {
    return (
        <Screen label="~/intro/level-7">
            <Code>
                <Type mark="$" start={0} chars={21}>
                    git switch -c feature
                </Type>
                <Show start={900}>{"  Switched to a new branch"}</Show>
                <Type mark="$" start={1500} chars={26}>
                    git commit -m &quot;Add login&quot;
                </Type>
                <Show start={2550} className="text-gm-lime">
                    {"  [feature 3f9a2c1] Add login"}
                </Show>
                <Type mark="$" start={3300} chars={17}>
                    git merge feature
                </Type>
                <Show start={4400} className="text-gm-lime">
                    {"  Merge made by 'ort'."}
                </Show>
            </Code>
            <Drawing viewBox="0 0 152 96">
                <line x1="10" y1="66" x2="142" y2="66" className="stroke-gm-grape-hi" strokeWidth="4" />
                <path
                    d="M48 66 C 62 66, 62 28, 78 28 L 98 28"
                    pathLength={1}
                    fill="none"
                    className="demo-draw stroke-gm-cyan"
                    strokeWidth="4"
                    style={at(900)}
                />
                <path
                    d="M98 28 C 114 28, 114 66, 128 66"
                    pathLength={1}
                    fill="none"
                    className="demo-draw stroke-gm-cyan"
                    strokeWidth="4"
                    style={at(4100)}
                />
                <circle cx="16" cy="66" r="7" className="fill-gm-night stroke-gm-grape-hi" strokeWidth="3" />
                <circle cx="48" cy="66" r="7" className="fill-gm-night stroke-gm-grape-hi" strokeWidth="3" />
                <circle
                    cx="98"
                    cy="28"
                    r="7"
                    className="demo-grow fill-gm-night stroke-gm-cyan"
                    strokeWidth="3"
                    style={at(2550)}
                />
                <circle
                    cx="128"
                    cy="66"
                    r="8.5"
                    className="demo-grow fill-gm-lime stroke-gm-lime-edge"
                    strokeWidth="3"
                    style={at(4450)}
                />
                <text x="8" y="90" className="fill-gm-ink-dim" fontSize="9">
                    main
                </text>
                <text x="70" y="12" className="demo-show fill-gm-ink-dim" fontSize="9" style={at(900)}>
                    feature
                </text>
                <g className="demo-show" style={at(4450)}>
                    <rect x="112" y="81" width="32" height="13" rx="3" className="fill-gm-lime" />
                    <text x="128" y="91" textAnchor="middle" className="fill-gm-void" fontSize="8" fontWeight="700">
                        HEAD
                    </text>
                </g>
            </Drawing>
        </Screen>
    );
}
