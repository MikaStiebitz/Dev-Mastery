/**
 * The command ticker under the hero: what you type in the games, scrolling past like the strip on
 * a cabinet. Decorative (aria-hidden); with reduced motion it stands still.
 *
 * Each line wears its app's colour (palettes.css) and the prompt you see there: a shell's "$",
 * SQL's "sql>", Python's ">>>", a router's "R1#"; plain code is named by its language.
 */
const COMMANDS: readonly { app: string; mark: string; text: string }[] = [
    { app: "git", mark: "$", text: "git switch -c feature" },
    { app: "sql", mark: "sql>", text: "SELECT * FROM orders" },
    { app: "terminal", mark: "$", text: 'grep -rn "TODO" src/' },
    { app: "python", mark: ">>>", text: "print(sum(range(10)))" },
    { app: "git", mark: "$", text: "git rebase -i HEAD~3" },
    { app: "api", mark: "$", text: "curl -X POST /v1/orders" },
    { app: "sql", mark: "sql>", text: "JOIN customers USING (id)" },
    { app: "rust", mark: "rust", text: "let total: u32 = prices.iter().sum();" },
    { app: "network", mark: "R1#", text: "show ip route" },
    { app: "git", mark: "$", text: "git reflog" },
    { app: "frontend", mark: "css", text: "grid-template-columns: 1fr 2fr;" },
    { app: "sql", mark: "sql>", text: "GROUP BY country" },
    { app: "terminal", mark: "$", text: "chmod u+x deploy.sh" },
    { app: "git", mark: "$", text: "git stash pop" },
];

function Run() {
    return (
        <span className="flex shrink-0 items-center">
            {COMMANDS.map((command, index) => (
                <span key={index} className="font-code flex items-center gap-3 px-6 text-sm whitespace-nowrap">
                    {/* SQL keeps its amber signature; every other app shows its "go" colour. */}
                    <span
                        className={`palette-${command.app} ${command.app === "sql" ? "text-gm-cyan" : "text-gm-lime"}`}>
                        {command.mark}
                    </span>
                    <span className="text-gm-ink-soft">{command.text}</span>
                    <span className="text-gm-line ps-3">/</span>
                </span>
            ))}
        </span>
    );
}

export function Ticker() {
    return (
        <div aria-hidden="true" dir="ltr" className="border-gm-line bg-gm-deep overflow-hidden border-y-2 py-3.5">
            <div className="ticker-track">
                <Run />
                <Run />
            </div>
        </div>
    );
}
