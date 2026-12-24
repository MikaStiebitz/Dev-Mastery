import { at, Code, Drawing, Screen, Show, Type } from "./parts";

/** A tangent rolls down a parabola until it lies flat: the minimum. */
export function MathDemo() {
    return (
        <Screen label="f(x) = x² − 4x + 1">
            <Code>
                <Type start={0} chars={17}>
                    f(x) = x² − 4x + 1
                </Type>
                <Type start={900} chars={13}>
                    f′(x) = <span className="text-gm-cyan">2x − 4</span>
                </Type>
                <Type start={1900} chars={10}>
                    2x − 4 = 0
                </Type>
                <Show start={4300} className="text-gm-lime">
                    x = 2 → f(2) = −3
                </Show>
                <Show start={4700} className="text-gm-lime">
                    ✓ minimum
                </Show>
            </Code>
            <Drawing viewBox="0 0 200 130">
                {[20, 60, 100, 140, 180].map(x => (
                    <line key={x} x1={x} y1="6" x2={x} y2="124" className="stroke-gm-line" strokeWidth="1" />
                ))}
                {[20, 50, 80, 110].map(y => (
                    <line key={y} x1="6" y1={y} x2="194" y2={y} className="stroke-gm-line" strokeWidth="1" />
                ))}
                <path
                    d="M20 20 Q100 200 180 20"
                    pathLength={1}
                    fill="none"
                    strokeWidth="4"
                    className="demo-draw demo-draw-slow stroke-gm-grape-hi"
                    style={at(300)}
                />
                <g className="demo-tangent" style={at(1600)}>
                    <line x1="-34" y1="0" x2="34" y2="0" strokeWidth="3" className="stroke-gm-cyan" />
                    <circle r="6" strokeWidth="3" className="fill-gm-void stroke-gm-cyan" />
                </g>
            </Drawing>
        </Screen>
    );
}
