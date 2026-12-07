/** Non-local exits of the interpreter, kept apart so builtins and the shell can both throw them. */

export class ExitSignal {
    constructor(readonly status: number) {}
}
export class ReturnSignal {
    constructor(readonly status: number) {}
}
export class LoopSignal {
    constructor(
        readonly kind: "break" | "continue",
        public levels: number,
    ) {}
}
/** A fatal error of the line (`${x:?}`, too many steps): the line stops, the shell goes on. */
export class ShellFault {
    constructor(
        readonly message: string,
        readonly status = 1,
    ) {}
}
