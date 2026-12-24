import { at, Code, Screen, Type } from "./parts";

const ROWS = [
    ["Webcam cover", "4.99"],
    ["USB-C cable", "9.90"],
    ["Mouse pad", "12.50"],
] as const;
const RESULT_AT = 3300;

const Keyword = ({ children }: { children: string }) => <span className="text-gm-cyan">{children}</span>;

/** A query typed into the editor, then its rows one by one. */
export function SqlDemo() {
    return (
        <Screen
            label="byte_shop.sqlite"
            chip={
                <span
                    className="demo-press bg-gm-lime text-gm-void font-code inline-block rounded-md px-1.5 py-0.5 text-[0.65rem] font-bold"
                    style={at(RESULT_AT - 350)}>
                    RUN ▸
                </span>
            }>
            <Code>
                <Type start={0} chars={18}>
                    <Keyword>SELECT</Keyword> name, price
                </Type>
                <Type start={750} chars={13}>
                    <Keyword>FROM</Keyword> products
                </Type>
                <Type start={1350} chars={16}>
                    <Keyword>WHERE</Keyword> price &lt; <span className="text-gm-gold">20</span>
                </Type>
                <Type start={2100} chars={15}>
                    <Keyword>ORDER BY</Keyword> price;
                </Type>
            </Code>
            <table className="font-code w-full border-separate border-spacing-0 text-[0.72rem]">
                <thead>
                    <tr className="demo-show" style={at(RESULT_AT)}>
                        <th className="border-gm-line text-gm-cyan border-b-2 py-0.5 text-start font-semibold">name</th>
                        <th className="border-gm-line text-gm-cyan border-b-2 py-0.5 text-end font-semibold">price</th>
                    </tr>
                </thead>
                <tbody>
                    {ROWS.map(([name, price], index) => (
                        <tr key={name} className="demo-show" style={at(RESULT_AT + 250 + index * 240)}>
                            <td className="border-gm-line text-gm-ink border-b py-0.5">{name}</td>
                            <td className="border-gm-line text-gm-ink border-b py-0.5 text-end tabular-nums">
                                {price}
                            </td>
                        </tr>
                    ))}
                </tbody>
                <tfoot>
                    <tr className="demo-show" style={at(RESULT_AT + 1100)}>
                        <td colSpan={2} className="text-gm-lime pt-1">
                            ✓ 3 rows
                        </td>
                    </tr>
                </tfoot>
            </table>
        </Screen>
    );
}
