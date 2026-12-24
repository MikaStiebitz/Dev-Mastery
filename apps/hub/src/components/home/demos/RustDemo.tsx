import { at, Code, Drawing, Screen, Show, Type } from "./parts";

const FIX_AT = 4400;

/** The borrow checker refuses a moved value; borrowing it instead compiles. */
export function RustDemo() {
    return (
        <Screen label="src/main.rs">
            <Code>
                <Type start={0} chars={30}>
                    <span className="text-gm-cyan">let</span> a = String::from(
                    <span className="text-gm-lime">&quot;hi&quot;</span>);
                </Type>
                <div className="grid [&>*]:[grid-area:1/1]">
                    <div className="demo-hide" style={at(FIX_AT)}>
                        <Type start={1100} chars={10}>
                            <span className="text-gm-cyan">let</span> b = a;
                        </Type>
                    </div>
                    <Show start={FIX_AT} className="text-gm-ink">
                        <span className="text-gm-cyan">let</span> b = <span className="text-gm-lime">&amp;</span>a;
                    </Show>
                </div>
                <Type start={1700} chars={18}>
                    println!(<span className="text-gm-lime">&quot;{"{a}"}&quot;</span>);
                </Type>
                <div className="mt-1 grid [&>*]:[grid-area:1/1]">
                    <div className="demo-hide text-gm-coral" style={at(FIX_AT)}>
                        <Show start={2700} className="text-gm-coral">
                            {"error[E0382]: borrow of\nmoved value: `a`"}
                        </Show>
                    </div>
                    <Show start={FIX_AT + 700} className="text-gm-lime">
                        {"✓ Finished `dev` profile\nhi"}
                    </Show>
                </div>
            </Code>
            <Drawing viewBox="0 0 150 92">
                <rect
                    x="8"
                    y="22"
                    width="50"
                    height="38"
                    rx="8"
                    strokeWidth="2.5"
                    className="fill-gm-deep stroke-gm-grape-hi"
                />
                <rect
                    x="92"
                    y="22"
                    width="50"
                    height="38"
                    rx="8"
                    strokeWidth="2.5"
                    className="fill-gm-deep stroke-gm-cyan"
                />
                <text x="33" y="78" textAnchor="middle" fontSize="11" className="fill-gm-ink">
                    a
                </text>
                <text x="117" y="78" textAnchor="middle" fontSize="11" className="fill-gm-ink">
                    b
                </text>
                {/* The value moves into b, and comes back once b only borrows it. */}
                <g className="demo-move">
                    <rect x="17" y="31" width="32" height="20" rx="5" className="fill-gm-gold" />
                    <text x="33" y="45" textAnchor="middle" fontSize="11" fontWeight="700" className="fill-gm-void">
                        hi
                    </text>
                </g>
                <path
                    d="M117 34 C 104 8, 60 6, 46 24"
                    pathLength={1}
                    fill="none"
                    strokeWidth="2.5"
                    className="demo-draw stroke-gm-lime"
                    style={at(FIX_AT + 400)}
                />
                <text
                    x="117"
                    y="46"
                    textAnchor="middle"
                    fontSize="13"
                    className="demo-show fill-gm-lime"
                    style={at(FIX_AT + 200)}>
                    &amp;a
                </text>
            </Drawing>
        </Screen>
    );
}
