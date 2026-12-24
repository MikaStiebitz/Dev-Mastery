import type { ReactNode } from "react";

import { AgenticDemo } from "./AgenticDemo";
import { ApiDemo } from "./ApiDemo";
import { FrontendDemo } from "./FrontendDemo";
import { GitDemo } from "./GitDemo";
import { MathDemo } from "./MathDemo";
import { NetworkDemo } from "./NetworkDemo";
import { Code, Screen, Type } from "./parts";
import { PythonDemo } from "./PythonDemo";
import { RoboticsDemo } from "./RoboticsDemo";
import { RustDemo } from "./RustDemo";
import { SqlDemo } from "./SqlDemo";
import { TerminalDemo } from "./TerminalDemo";

const DEMOS: Readonly<Record<string, ReactNode>> = {
    git: <GitDemo />,
    sql: <SqlDemo />,
    terminal: <TerminalDemo />,
    api: <ApiDemo />,
    frontend: <FrontendDemo />,
    python: <PythonDemo />,
    rust: <RustDemo />,
    agentic: <AgenticDemo />,
    math: <MathDemo />,
    robotics: <RoboticsDemo />,
    network: <NetworkDemo />,
};

/** Has this app its own attract mode? A test keeps every live app at yes. */
export const hasDemo = (id: string) => id in DEMOS;

/** An app's attract-mode screen; a new app without one types its sample line from the registry. */
export function demoFor(app: { id: string; path: string; prompt: string }): ReactNode {
    return (
        DEMOS[app.id] ?? (
            <Screen label={app.path}>
                <Code>
                    <Type start={0} chars={app.prompt.length}>
                        {app.prompt}
                    </Type>
                </Code>
            </Screen>
        )
    );
}
