import { Code, Screen, Type } from "./parts";

const Property = ({ name, value }: { name: string; value: string }) => (
    <>
        {"  "}
        <span className="text-gm-cyan">{name}</span>: {value};
    </>
);

/** Each line of CSS changes the card next to it as soon as it is typed. */
export function FrontendDemo() {
    return (
        <Screen label="card.css">
            <Code>
                <Type start={0} chars={7}>
                    .card {"{"}
                </Type>
                <Type start={500} chars={20}>
                    <Property name="background" value="gold" />
                </Type>
                <Type start={1500} chars={24}>
                    <Property name="border-radius" value="18px" />
                </Type>
                <Type start={2700} chars={17}>
                    <Property name="rotate" value="-6deg" />
                </Type>
                <Type start={3700} chars={27}>
                    <Property name="box-shadow" value="8px 8px 0" />
                </Type>
                <div>{"}"}</div>
            </Code>
            <div className="bg-gm-deep grid h-24 place-items-center rounded-lg bg-[radial-gradient(circle_at_1px_1px,var(--color-gm-line)_1px,transparent_0)] bg-size-[12px_12px] sm:h-32">
                <div className="demo-card text-gm-void grid h-14 w-28 place-items-center text-[0.8rem] font-bold sm:h-20 sm:w-32">
                    .card
                </div>
            </div>
        </Screen>
    );
}
