/**
 * The command ticker under the hero: what you type in every game, scrolling past like the strip on
 * a cabinet. Decorative (aria-hidden); with reduced motion it stands still.
 */
const COMMANDS: readonly { app: "git" | "sql"; text: string }[] = [
    { app: "git", text: "git switch -c feature" },
    { app: "sql", text: "SELECT * FROM orders" },
    { app: "git", text: "git rebase -i HEAD~3" },
    { app: "sql", text: "JOIN customers USING (id)" },
    { app: "git", text: "git reflog" },
    { app: "sql", text: "GROUP BY country" },
    { app: "git", text: "git stash pop" },
    { app: "sql", text: "UPDATE stock SET qty = qty - 1" },
    { app: "git", text: "git bisect good" },
    { app: "sql", text: "CREATE INDEX idx_email ON users(email)" },
];

function Run() {
    return (
        <span className="flex shrink-0 items-center">
            {COMMANDS.map((command, index) => (
                <span key={index} className="font-code flex items-center gap-3 px-6 text-sm whitespace-nowrap">
                    <span className={command.app === "git" ? "palette-git text-gm-lime" : "palette-sql text-gm-cyan"}>
                        {command.app === "git" ? "$" : "sql>"}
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
        <div aria-hidden="true" className="border-gm-line bg-gm-deep overflow-hidden border-y-2 py-3.5">
            <div className="ticker-track">
                <Run />
                <Run />
            </div>
        </div>
    );
}
