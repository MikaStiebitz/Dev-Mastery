import { Code, Screen, Show, Type } from "./parts";

/** A loop, and what it prints, line by line. */
export function PythonDemo() {
    return (
        <Screen label="tree.py">
            <Code>
                <Type start={0} chars={8}>
                    rows = <span className="text-gm-gold">5</span>
                </Type>
                <Type start={600} chars={23}>
                    <span className="text-gm-cyan">for</span> i <span className="text-gm-cyan">in</span> range(rows):
                </Type>
                <Type start={1500} chars={24}>
                    {"    "}gap = <span className="text-gm-lime">&quot; &quot;</span> * (rows - i)
                </Type>
                <Type start={2450} chars={26}>
                    {"    "}print(gap + <span className="text-gm-lime">&quot;▲ &quot;</span> * (i + 1))
                </Type>
            </Code>
            <div className="border-gm-line font-code grid min-w-0 justify-center text-[0.8rem] leading-[1.35] max-sm:border-t-2 max-sm:border-dashed max-sm:pt-2 sm:border-s-2 sm:ps-4">
                {[0, 1, 2, 3, 4].map(row => (
                    <Show key={row} start={3700 + row * 260} className={row === 0 ? "text-gm-gold" : "text-gm-lime"}>
                        {" ".repeat(5 - row) + "▲ ".repeat(row + 1)}
                    </Show>
                ))}
            </div>
        </Screen>
    );
}
