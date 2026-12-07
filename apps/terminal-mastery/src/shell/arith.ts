/**
 * Shell arithmetic: `$(( ))`, `(( ))`, `let` and `expr`. Integers only, like bash. Bare names are
 * variables (unset is 0); assignment, `++`/`--` and the ternary work, so `((i++))` and `$((a > b ? a : b))` do.
 */

export interface ArithScope {
    get(name: string): string | undefined;
    set(name: string, value: string): void;
}

export class ArithError extends Error {}

type Tok = { n: number } | { id: string } | { op: string };

function lex(source: string): Tok[] {
    const tokens: Tok[] = [];
    const ops = ["**", "<<", ">>", "<=", ">=", "==", "!=", "&&", "||", "++", "--", "+=", "-=", "*=", "/=", "%=", "+", "-", "*", "/", "%", "<", ">", "!", "?", ":", "(", ")", "=", "&", "|", "^", "~", ","];
    let i = 0;
    while (i < source.length) {
        const c = source[i]!;
        if (/\s/.test(c)) {
            i += 1;
        } else if (/[0-9]/.test(c)) {
            let j = i;
            while (j < source.length && /[0-9a-fA-Fx]/.test(source[j]!)) j += 1;
            const text = source.slice(i, j);
            const value = /^0x/i.test(text) ? parseInt(text, 16) : /^0[0-7]+$/.test(text) ? parseInt(text, 8) : Number(text);
            if (Number.isNaN(value)) throw new ArithError(`${text}: value too great for base`);
            tokens.push({ n: value });
            i = j;
        } else if (/[A-Za-z_]/.test(c)) {
            let j = i;
            while (j < source.length && /[A-Za-z0-9_]/.test(source[j]!)) j += 1;
            tokens.push({ id: source.slice(i, j) });
            i = j;
        } else {
            const op = ops.find(candidate => source.startsWith(candidate, i));
            if (!op) throw new ArithError(`syntax error: operand expected (error token is "${source.slice(i)}")`);
            tokens.push({ op });
            i += op.length;
        }
    }
    return tokens;
}

export function evalArith(source: string, scope: ArithScope): number {
    const tokens = lex(source);
    let pos = 0;
    const peekOp = (): string | undefined => {
        const token = tokens[pos];
        return token && "op" in token ? token.op : undefined;
    };
    const take = (op: string): boolean => {
        if (peekOp() === op) {
            pos += 1;
            return true;
        }
        return false;
    };
    const read = (name: string): number => {
        const raw = scope.get(name);
        if (raw === undefined || raw === "") return 0;
        const value = Number(raw);
        return Number.isNaN(value) ? 0 : Math.trunc(value);
    };

    // Evaluating lazily would need an AST; for a shell's `a && b` both sides are cheap and pure
    // except for assignments, so parse into closures.
    type Node = () => number;

    const primary = (): Node => {
        const token = tokens[pos];
        if (!token) throw new ArithError("syntax error: operand expected");
        pos += 1;
        if ("n" in token) return () => token.n;
        if ("id" in token) {
            const name = token.id;
            if (take("++")) return () => (scope.set(name, String(read(name) + 1)), read(name) - 1);
            if (take("--")) return () => (scope.set(name, String(read(name) - 1)), read(name) + 1);
            const assignOps = ["=", "+=", "-=", "*=", "/=", "%="];
            const op = assignOps.find(candidate => peekOp() === candidate);
            if (op) {
                pos += 1;
                const rhs = assignment();
                return () => {
                    const value = rhs();
                    const current = read(name);
                    const next =
                        op === "=" ? value
                        : op === "+=" ? current + value
                        : op === "-=" ? current - value
                        : op === "*=" ? current * value
                        : op === "/=" ? divide(current, value)
                        : modulo(current, value);
                    scope.set(name, String(next));
                    return next;
                };
            }
            return () => read(name);
        }
        switch (token.op) {
            case "(": {
                const inner = comma();
                if (!take(")")) throw new ArithError("syntax error: missing `)'");
                return inner;
            }
            case "-": {
                const operand = unary();
                return () => -operand();
            }
            case "+":
                return unary();
            case "!": {
                const operand = unary();
                return () => (operand() === 0 ? 1 : 0);
            }
            case "~": {
                const operand = unary();
                return () => ~operand();
            }
            case "++":
            case "--": {
                const target = tokens[pos];
                if (!target || !("id" in target)) throw new ArithError("syntax error: operand expected");
                pos += 1;
                const delta = token.op === "++" ? 1 : -1;
                return () => {
                    const next = read(target.id) + delta;
                    scope.set(target.id, String(next));
                    return next;
                };
            }
            default:
                throw new ArithError(`syntax error: operand expected (error token is "${token.op}")`);
        }
    };

    const divide = (a: number, b: number): number => {
        if (b === 0) throw new ArithError("division by 0 (error token is \"0\")");
        return Math.trunc(a / b);
    };
    const modulo = (a: number, b: number): number => {
        if (b === 0) throw new ArithError("division by 0 (error token is \"0\")");
        return a % b;
    };

    const unary = (): Node => primary();

    const binary = (next: () => Node, table: Record<string, (a: number, b: number) => number>): (() => Node) => {
        return () => {
            let left = next();
            for (;;) {
                const op = peekOp();
                if (!op || !(op in table)) return left;
                pos += 1;
                const right = next();
                const l = left;
                const f = table[op]!;
                left = () => f(l(), right());
            }
        };
    };

    const power = (): Node => {
        const base = unary();
        if (take("**")) {
            const exponent = power();
            return () => base() ** exponent();
        }
        return base;
    };
    const multiplicative = binary(power, { "*": (a, b) => a * b, "/": divide, "%": modulo });
    const additive = binary(multiplicative, { "+": (a, b) => a + b, "-": (a, b) => a - b });
    const shift = binary(additive, { "<<": (a, b) => a << b, ">>": (a, b) => a >> b });
    const relational = binary(shift, {
        "<": (a, b) => Number(a < b),
        ">": (a, b) => Number(a > b),
        "<=": (a, b) => Number(a <= b),
        ">=": (a, b) => Number(a >= b),
    });
    const equality = binary(relational, { "==": (a, b) => Number(a === b), "!=": (a, b) => Number(a !== b) });
    const bitAnd = binary(equality, { "&": (a, b) => a & b });
    const bitXor = binary(bitAnd, { "^": (a, b) => a ^ b });
    const bitOr = binary(bitXor, { "|": (a, b) => a | b });
    const logicalAnd = (): Node => {
        let left = bitOr();
        while (take("&&")) {
            const right = bitOr();
            const l = left;
            left = () => (l() !== 0 && right() !== 0 ? 1 : 0);
        }
        return left;
    };
    const logicalOr = (): Node => {
        let left = logicalAnd();
        while (take("||")) {
            const right = logicalAnd();
            const l = left;
            left = () => (l() !== 0 || right() !== 0 ? 1 : 0);
        }
        return left;
    };
    function assignment(): Node {
        const condition = logicalOr();
        if (take("?")) {
            const yes = assignment();
            if (!take(":")) throw new ArithError("syntax error: `:' expected for conditional expression");
            const no = assignment();
            return () => (condition() !== 0 ? yes() : no());
        }
        return condition;
    }
    function comma(): Node {
        let left = assignment();
        while (take(",")) {
            const right = assignment();
            const l = left;
            left = () => (l(), right());
        }
        return left;
    }

    if (tokens.length === 0) return 0;
    const program = comma();
    if (pos < tokens.length) throw new ArithError("syntax error in expression");
    return program();
}
