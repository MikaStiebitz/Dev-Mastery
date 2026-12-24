/**
 * A small GraphQL engine for the simulated server: queries and one mutation over the Shelf data.
 * It supports what the course teaches (fields, nested selections, arguments, aliases, variables,
 * operation names, enums, `__typename`, and the errors a mistake produces) and nothing more: no
 * fragments, directives or introspection.
 *
 * Like most GraphQL servers it answers HTTP 200 with an `errors` list when the query is wrong.
 */

import { GENRES, type Book, type Genre, type World } from "./world";

export const SCHEMA_SDL = `enum Genre { SCIFI FANTASY MYSTERY CLASSIC HISTORY }

type Query {
  books(genre: Genre, limit: Int): [Book!]!
  book(id: ID!): Book
  authors: [Author!]!
  author(id: ID!): Author
}

type Mutation {
  addBook(title: String!, authorId: ID!, genre: Genre!, year: Int!): Book!
}

type Book {
  id: ID!
  title: String!
  year: Int!
  genre: Genre!
  rating: Float!
  available: Int!
  author: Author!
}

type Author {
  id: ID!
  name: String!
  born: Int!
  books: [Book!]!
}`;

// ── Syntax ───────────────────────────────────────────────────────────────────

type Token =
    | { kind: "punct"; value: string; line: number; column: number }
    | { kind: "name"; value: string; line: number; column: number }
    | { kind: "int" | "float"; value: string; line: number; column: number }
    | { kind: "string"; value: string; line: number; column: number }
    | { kind: "eof"; value: ""; line: number; column: number };

class GraphQLError extends Error {
    constructor(
        message: string,
        readonly line = 1,
        readonly column = 1,
    ) {
        super(message);
    }
}

function tokenize(source: string): Token[] {
    const tokens: Token[] = [];
    let index = 0;
    let line = 1;
    let column = 1;
    const advance = (count = 1) => {
        for (let i = 0; i < count; i += 1) {
            if (source[index] === "\n") {
                line += 1;
                column = 1;
            } else column += 1;
            index += 1;
        }
    };
    while (index < source.length) {
        const char = source[index]!;
        if (/[\s,]/.test(char) || char === "﻿") {
            advance();
            continue;
        }
        if (char === "#") {
            while (index < source.length && source[index] !== "\n") advance();
            continue;
        }
        const at = { line, column };
        if ("{}()[]:!$=@|&".includes(char)) {
            tokens.push({ kind: "punct", value: char, ...at });
            advance();
            continue;
        }
        if (source.startsWith("...", index)) {
            tokens.push({ kind: "punct", value: "...", ...at });
            advance(3);
            continue;
        }
        if (/[A-Za-z_]/.test(char)) {
            let end = index;
            while (end < source.length && /[A-Za-z0-9_]/.test(source[end]!)) end += 1;
            tokens.push({ kind: "name", value: source.slice(index, end), ...at });
            advance(end - index);
            continue;
        }
        if (/[-0-9]/.test(char)) {
            const match = /^-?\d+(\.\d+)?([eE][+-]?\d+)?/.exec(source.slice(index));
            if (!match) throw new GraphQLError(`Syntax Error: Invalid number, unexpected "${char}".`, line, column);
            tokens.push({ kind: match[1] || match[2] ? "float" : "int", value: match[0], ...at });
            advance(match[0].length);
            continue;
        }
        if (char === '"') {
            let end = index + 1;
            let value = "";
            while (end < source.length && source[end] !== '"') {
                if (source[end] === "\\" && end + 1 < source.length) {
                    const next = source[end + 1]!;
                    value += next === "n" ? "\n" : next === "t" ? "\t" : next;
                    end += 2;
                } else {
                    if (source[end] === "\n") throw new GraphQLError("Syntax Error: Unterminated string.", line, column);
                    value += source[end];
                    end += 1;
                }
            }
            if (source[end] !== '"') throw new GraphQLError("Syntax Error: Unterminated string.", line, column);
            tokens.push({ kind: "string", value, ...at });
            advance(end + 1 - index);
            continue;
        }
        throw new GraphQLError(`Syntax Error: Unexpected character "${char}".`, line, column);
    }
    tokens.push({ kind: "eof", value: "", line, column });
    return tokens;
}

type Value =
    | { kind: "int" | "float"; value: number }
    | { kind: "string"; value: string }
    | { kind: "boolean"; value: boolean }
    | { kind: "null" }
    | { kind: "enum"; value: string }
    | { kind: "variable"; name: string }
    | { kind: "list"; values: Value[] }
    | { kind: "object"; fields: Record<string, Value> };

interface Field {
    alias: string | null;
    name: string;
    args: Record<string, Value>;
    selection: Field[] | null;
    line: number;
    column: number;
}

interface VariableDefinition {
    name: string;
    type: string;
    required: boolean;
    defaultValue?: Value;
}

interface Operation {
    type: "query" | "mutation";
    name: string | null;
    variables: VariableDefinition[];
    selection: Field[];
}

class Parser {
    private position = 0;
    constructor(private readonly tokens: Token[]) {}

    private get token(): Token {
        return this.tokens[this.position]!;
    }

    private fail(expected: string): never {
        const found = this.token.kind === "eof" ? "<EOF>" : this.token.value;
        throw new GraphQLError(`Syntax Error: Expected ${expected}, found ${found === "<EOF>" ? found : `"${found}"`}.`, this.token.line, this.token.column);
    }

    private punct(value: string): boolean {
        return this.token.kind === "punct" && this.token.value === value;
    }

    private expectPunct(value: string) {
        if (!this.punct(value)) this.fail(`"${value}"`);
        this.position += 1;
    }

    private name(): string {
        if (this.token.kind !== "name") this.fail("Name");
        const value = this.token.value;
        this.position += 1;
        return value;
    }

    parseDocument(): Operation[] {
        const operations: Operation[] = [];
        while (this.token.kind !== "eof") {
            if (this.punct("{")) {
                operations.push({ type: "query", name: null, variables: [], selection: this.selectionSet() });
                continue;
            }
            if (this.token.kind !== "name") this.fail("Name");
            const keyword = this.token.value;
            if (keyword !== "query" && keyword !== "mutation") {
                throw new GraphQLError(`Syntax Error: Unexpected Name "${keyword}".`, this.token.line, this.token.column);
            }
            this.position += 1;
            const name = this.token.kind === "name" ? this.name() : null;
            const variables = this.punct("(") ? this.variableDefinitions() : [];
            operations.push({ type: keyword, name, variables, selection: this.selectionSet() });
        }
        if (operations.length === 0) throw new GraphQLError("Syntax Error: Unexpected <EOF>.", 1, 1);
        return operations;
    }

    private variableDefinitions(): VariableDefinition[] {
        this.expectPunct("(");
        const definitions: VariableDefinition[] = [];
        while (!this.punct(")")) {
            this.expectPunct("$");
            const name = this.name();
            this.expectPunct(":");
            let type = "";
            if (this.punct("[")) {
                this.position += 1;
                type = `[${this.name()}${this.punct("!") ? (this.position += 1, "!") : ""}]`;
                this.expectPunct("]");
            } else type = this.name();
            let required = false;
            if (this.punct("!")) {
                this.position += 1;
                required = true;
                type += "!";
            }
            let defaultValue: Value | undefined;
            if (this.punct("=")) {
                this.position += 1;
                defaultValue = this.value();
            }
            definitions.push({ name, type, required, defaultValue });
        }
        this.expectPunct(")");
        return definitions;
    }

    private selectionSet(): Field[] {
        this.expectPunct("{");
        const fields: Field[] = [];
        while (!this.punct("}")) {
            if (this.token.kind === "eof") this.fail('Name');
            if (this.punct("...")) {
                throw new GraphQLError("Fragments are not supported by this server.", this.token.line, this.token.column);
            }
            const { line, column } = this.token;
            let name = this.name();
            let alias: string | null = null;
            if (this.punct(":")) {
                this.position += 1;
                alias = name;
                name = this.name();
            }
            const args = this.punct("(") ? this.arguments() : {};
            const selection = this.punct("{") ? this.selectionSet() : null;
            fields.push({ alias, name, args, selection, line, column });
        }
        this.expectPunct("}");
        if (fields.length === 0) this.fail("Name");
        return fields;
    }

    private arguments(): Record<string, Value> {
        this.expectPunct("(");
        const args: Record<string, Value> = {};
        while (!this.punct(")")) {
            const name = this.name();
            this.expectPunct(":");
            args[name] = this.value();
        }
        this.expectPunct(")");
        return args;
    }

    private value(): Value {
        const token = this.token;
        if (token.kind === "punct" && token.value === "$") {
            this.position += 1;
            return { kind: "variable", name: this.name() };
        }
        if (token.kind === "punct" && token.value === "[") {
            this.position += 1;
            const values: Value[] = [];
            while (!this.punct("]")) values.push(this.value());
            this.expectPunct("]");
            return { kind: "list", values };
        }
        if (token.kind === "punct" && token.value === "{") {
            this.position += 1;
            const fields: Record<string, Value> = {};
            while (!this.punct("}")) {
                const name = this.name();
                this.expectPunct(":");
                fields[name] = this.value();
            }
            this.expectPunct("}");
            return { kind: "object", fields };
        }
        if (token.kind === "int" || token.kind === "float") {
            this.position += 1;
            return { kind: token.kind, value: Number(token.value) };
        }
        if (token.kind === "string") {
            this.position += 1;
            return { kind: "string", value: token.value };
        }
        if (token.kind === "name") {
            this.position += 1;
            if (token.value === "true" || token.value === "false") return { kind: "boolean", value: token.value === "true" };
            if (token.value === "null") return { kind: "null" };
            return { kind: "enum", value: token.value };
        }
        return this.fail("Value");
    }
}

// ── Schema and execution ─────────────────────────────────────────────────────

interface FieldDef {
    type: string;
    /** The object type the field returns, when it has fields of its own. */
    object?: "Book" | "Author";
    list?: boolean;
    args?: Record<string, { type: string; required: boolean }>;
}

const OBJECTS: Record<"Book" | "Author", Record<string, FieldDef>> = {
    Book: {
        id: { type: "ID" },
        title: { type: "String" },
        year: { type: "Int" },
        genre: { type: "Genre" },
        rating: { type: "Float" },
        available: { type: "Int" },
        author: { type: "Author", object: "Author" },
    },
    Author: {
        id: { type: "ID" },
        name: { type: "String" },
        born: { type: "Int" },
        books: { type: "Book", object: "Book", list: true },
    },
};

const QUERY: Record<string, FieldDef> = {
    books: {
        type: "Book",
        object: "Book",
        list: true,
        args: { genre: { type: "Genre", required: false }, limit: { type: "Int", required: false } },
    },
    book: { type: "Book", object: "Book", args: { id: { type: "ID", required: true } } },
    authors: { type: "Author", object: "Author", list: true },
    author: { type: "Author", object: "Author", args: { id: { type: "ID", required: true } } },
};

const MUTATION: Record<string, FieldDef> = {
    addBook: {
        type: "Book",
        object: "Book",
        args: {
            title: { type: "String", required: true },
            authorId: { type: "ID", required: true },
            genre: { type: "Genre", required: true },
            year: { type: "Int", required: true },
        },
    },
};

export interface GraphQLResult {
    data?: Record<string, unknown> | null;
    errors?: { message: string; locations?: { line: number; column: number }[] }[];
}

function distance(a: string, b: string): number {
    const row = Array.from({ length: b.length + 1 }, (_, index) => index);
    for (let i = 1; i <= a.length; i += 1) {
        let previous = row[0]!;
        row[0] = i;
        for (let j = 1; j <= b.length; j += 1) {
            const current = row[j]!;
            row[j] = Math.min(row[j]! + 1, row[j - 1]! + 1, previous + (a[i - 1] === b[j - 1] ? 0 : 1));
            previous = current;
        }
    }
    return row[b.length]!;
}

function suggestion(name: string, options: string[]): string {
    const best = options
        .map(option => ({ option, score: distance(name.toLowerCase(), option.toLowerCase()) }))
        .sort((a, b) => a.score - b.score)[0];
    return best && best.score <= Math.max(2, Math.floor(name.length / 3)) ? ` Did you mean "${best.option}"?` : "";
}

class Execution {
    constructor(
        private readonly world: World,
        private readonly variables: Record<string, unknown>,
        private readonly errors: NonNullable<GraphQLResult["errors"]>,
        private readonly definitions: VariableDefinition[] = [],
    ) {}

    /** One error per mistake in the document: a wrong field is not reported again for every row it is read from. */
    error(message: string, field?: { line: number; column: number }) {
        if (field && this.errors.some(entry => entry.message === message && entry.locations?.[0]?.line === field.line && entry.locations[0].column === field.column)) return;
        this.errors.push(field ? { message, locations: [{ line: field.line, column: field.column }] } : { message });
    }

    private literal(value: Value, expected: string, field: Field, required = false): unknown {
        if (value.kind === "variable") {
            // A variable has to be declared after the operation name, with a type that fits the argument.
            const definition = this.definitions.find(entry => entry.name === value.name);
            if (!definition) {
                this.error(`Variable "$${value.name}" is not defined.`, field);
                return undefined;
            }
            const fits = definition.type.replace(/!$/, "") === expected && (!required || definition.required || definition.defaultValue !== undefined);
            if (!fits) {
                this.error(`Variable "$${value.name}" of type "${definition.type}" used in position expecting type "${expected}${required ? "!" : ""}".`, field);
                return undefined;
            }
            return this.variables[value.name];
        }
        if (value.kind === "null") return null;
        if (expected === "Genre") {
            if (value.kind !== "enum") {
                this.error(`Enum "Genre" cannot represent a non-enum value${value.kind === "string" ? `: "${value.value}". Enum values are written without quotes` : ""}.`, field);
                return undefined;
            }
            if (!(GENRES as readonly string[]).includes(value.value.toLowerCase()) || value.value !== value.value.toUpperCase()) {
                this.error(`Value "${value.value}" does not exist in "Genre" enum.${suggestion(value.value, GENRES.map(genre => genre.toUpperCase()))}`, field);
                return undefined;
            }
            return value.value.toLowerCase();
        }
        if (expected === "Int") {
            if (value.kind !== "int") {
                this.error(`Int cannot represent non-integer value.`, field);
                return undefined;
            }
            return value.value;
        }
        if (expected === "ID") {
            if (value.kind === "int") return value.value;
            if (value.kind === "string") return value.value;
            this.error(`ID cannot represent a non-ID value.`, field);
            return undefined;
        }
        if (expected === "String") {
            if (value.kind !== "string") {
                this.error(`String cannot represent a non string value.`, field);
                return undefined;
            }
            return value.value;
        }
        return undefined;
    }

    private resolveArgs(def: FieldDef, field: Field): Record<string, unknown> | null {
        const out: Record<string, unknown> = {};
        const known = Object.keys(def.args ?? {});
        for (const name of Object.keys(field.args)) {
            if (!def.args?.[name]) {
                this.error(`Unknown argument "${name}" on field "${field.name}".${suggestion(name, known)}`, field);
                return null;
            }
        }
        for (const [name, spec] of Object.entries(def.args ?? {})) {
            const given = field.args[name];
            if (given === undefined) {
                if (spec.required) {
                    this.error(`Field "${field.name}" argument "${name}" of type "${spec.type}!" is required, but it was not provided.`, field);
                    return null;
                }
                continue;
            }
            const before = this.errors.length;
            let value = this.literal(given, spec.type, field, spec.required);
            if (this.errors.length > before) return null;
            if (given.kind === "variable" && spec.type === "Genre" && typeof value === "string") value = value.toLowerCase();
            if (value === undefined || value === null) {
                if (spec.required) {
                    this.error(`Field "${field.name}" argument "${name}" of type "${spec.type}!" is required, but it was not provided.`, field);
                    return null;
                }
                continue;
            }
            out[name] = value;
        }
        return out;
    }

    select(fields: Field[], parent: unknown, type: "Book" | "Author"): Record<string, unknown> {
        const result: Record<string, unknown> = {};
        for (const field of fields) {
            const key = field.alias ?? field.name;
            if (field.name === "__typename") {
                result[key] = type;
                continue;
            }
            const def = OBJECTS[type][field.name];
            if (!def) {
                this.error(`Cannot query field "${field.name}" on type "${type}".${suggestion(field.name, Object.keys(OBJECTS[type]))}`, field);
                continue;
            }
            if (Object.keys(field.args).length > 0) {
                this.error(`Unknown argument "${Object.keys(field.args)[0]}" on field "${type}.${field.name}".`, field);
                continue;
            }
            const raw = this.read(type, field.name, parent);
            result[key] = this.finish(def, field, raw);
        }
        return result;
    }

    /** Turn a raw value into its response form, selecting sub-fields for objects. */
    finish(def: FieldDef, field: Field, raw: unknown): unknown {
        if (def.object) {
            if (!field.selection) {
                this.error(`Field "${field.name}" of type "${def.list ? `[${def.type}!]!` : def.type}" must have a selection of subfields. Did you mean "${field.name} { ... }"?`, field);
                return null;
            }
            if (raw === null || raw === undefined) return null;
            if (def.list) return (raw as unknown[]).map(item => this.select(field.selection!, item, def.object!));
            return this.select(field.selection, raw, def.object);
        }
        if (field.selection) {
            this.error(`Field "${field.name}" must not have a selection since type "${def.type}" has no subfields.`, field);
            return null;
        }
        if (def.type === "Genre" && typeof raw === "string") return raw.toUpperCase();
        if (def.type === "ID") return String(raw);
        return raw;
    }

    private read(type: "Book" | "Author", name: string, parent: unknown): unknown {
        if (type === "Book") {
            const book = parent as Book;
            if (name === "author") return this.world.authors.find(author => author.id === book.author_id) ?? null;
            return (book as unknown as Record<string, unknown>)[name];
        }
        const author = parent as { id: number };
        if (name === "books") return this.world.books.filter(book => book.author_id === author.id);
        return (author as unknown as Record<string, unknown>)[name];
    }

    query(fields: Field[]): Record<string, unknown> {
        const result: Record<string, unknown> = {};
        for (const field of fields) {
            const key = field.alias ?? field.name;
            if (field.name === "__typename") {
                result[key] = "Query";
                continue;
            }
            const def = QUERY[field.name];
            if (!def) {
                this.error(`Cannot query field "${field.name}" on type "Query".${suggestion(field.name, Object.keys(QUERY))}`, field);
                continue;
            }
            const args = this.resolveArgs(def, field);
            if (!args) continue;
            let raw: unknown;
            switch (field.name) {
                case "books": {
                    let list = this.world.books.filter(book => !args.genre || book.genre === args.genre);
                    if (typeof args.limit === "number") list = list.slice(0, Math.max(0, args.limit));
                    raw = list;
                    break;
                }
                case "book":
                    raw = this.world.books.find(book => String(book.id) === String(args.id)) ?? null;
                    break;
                case "authors":
                    raw = this.world.authors;
                    break;
                default:
                    raw = this.world.authors.find(author => String(author.id) === String(args.id)) ?? null;
            }
            result[key] = this.finish(def, field, raw);
        }
        return result;
    }

    mutation(fields: Field[], addBook: (input: { title: string; authorId: number; genre: Genre; year: number }) => Book | string): Record<string, unknown> {
        const result: Record<string, unknown> = {};
        for (const field of fields) {
            const key = field.alias ?? field.name;
            if (field.name === "__typename") {
                result[key] = "Mutation";
                continue;
            }
            const def = MUTATION[field.name];
            if (!def) {
                this.error(`Cannot query field "${field.name}" on type "Mutation".${suggestion(field.name, Object.keys(MUTATION))}`, field);
                continue;
            }
            const args = this.resolveArgs(def, field);
            if (!args) continue;
            const created = addBook({
                title: String(args.title),
                authorId: Number(args.authorId),
                genre: args.genre as Genre,
                year: Number(args.year),
            });
            if (typeof created === "string") {
                this.error(created, field);
                result[key] = null;
                continue;
            }
            result[key] = this.finish(def, field, created);
        }
        return result;
    }
}

const argsOf = (field: Field) => JSON.stringify(Object.entries(field.args).sort(([a], [b]) => (a < b ? -1 : 1)));

/**
 * Two answers cannot share one name: the same name twice is only valid for the same field with the same
 * arguments (GraphQL specification, "Field Selection Merging"). Everything else needs an alias.
 */
function reportConflicts(fields: readonly Field[], execution: Execution) {
    const first = new Map<string, Field>();
    for (const field of fields) {
        const key = field.alias ?? field.name;
        const other = first.get(key) ?? field;
        first.set(key, other);
        const reason =
            other.name !== field.name
                ? `"${other.name}" and "${field.name}" are different fields`
                : argsOf(other) !== argsOf(field)
                  ? "they have differing arguments"
                  : null;
        if (reason) execution.error(`Fields "${key}" conflict because ${reason}. Use different aliases on the fields to fetch both if this was intentional.`, field);
        if (field.selection) reportConflicts(field.selection, execution);
    }
}

function coerceVariables(
    definitions: VariableDefinition[],
    supplied: Record<string, unknown>,
    errors: NonNullable<GraphQLResult["errors"]>,
): Record<string, unknown> {
    const out: Record<string, unknown> = {};
    for (const definition of definitions) {
        const base = definition.type.replace(/[!\[\]]/g, "");
        let value = supplied[definition.name];
        if (value === undefined && definition.defaultValue) {
            const fallback = definition.defaultValue;
            value =
                fallback.kind === "int" || fallback.kind === "float" || fallback.kind === "string" || fallback.kind === "boolean"
                    ? fallback.value
                    : fallback.kind === "enum"
                      ? fallback.value
                      : undefined;
        }
        if (value === undefined || value === null) {
            if (definition.required) {
                errors.push({
                    message: `Variable "$${definition.name}" of required type "${definition.type}" was not provided.`,
                });
            }
            continue;
        }
        if (base === "Int" && !Number.isInteger(value)) {
            errors.push({ message: `Variable "$${definition.name}" got invalid value ${JSON.stringify(value)}; Int cannot represent non-integer value.` });
            continue;
        }
        if (base === "Genre") {
            const text = String(value);
            if (!GENRES.some(genre => genre.toUpperCase() === text)) {
                errors.push({ message: `Variable "$${definition.name}" got invalid value ${JSON.stringify(value)}; Value ${JSON.stringify(text)} does not exist in "Genre" enum.` });
                continue;
            }
            value = text.toLowerCase();
        }
        out[definition.name] = value;
    }
    return out;
}

export interface GraphQLRequest {
    query?: unknown;
    variables?: unknown;
    operationName?: unknown;
}

/** Runs a GraphQL document against the world. `addBook` creates the book for the mutation. */
export function executeGraphQL(
    world: World,
    request: GraphQLRequest,
    addBook: (input: { title: string; authorId: number; genre: Genre; year: number }) => Book | string,
): GraphQLResult {
    if (typeof request.query !== "string" || request.query.trim() === "") {
        return { errors: [{ message: "Must provide query string." }] };
    }
    let operations: Operation[];
    try {
        operations = new Parser(tokenize(request.query)).parseDocument();
    } catch (error) {
        if (error instanceof GraphQLError) {
            return { errors: [{ message: error.message, locations: [{ line: error.line, column: error.column }] }] };
        }
        throw error;
    }

    let operation: Operation | undefined;
    if (operations.length > 1) {
        const wanted = typeof request.operationName === "string" ? request.operationName : null;
        if (!wanted) {
            return { errors: [{ message: "Must provide operation name if query contains multiple operations." }] };
        }
        operation = operations.find(entry => entry.name === wanted);
        if (!operation) return { errors: [{ message: `Unknown operation named "${wanted}".` }] };
    } else {
        operation = operations[0]!;
        if (typeof request.operationName === "string" && operation.name !== request.operationName) {
            return { errors: [{ message: `Unknown operation named "${request.operationName}".` }] };
        }
    }

    const errors: NonNullable<GraphQLResult["errors"]> = [];
    const supplied =
        request.variables && typeof request.variables === "object" && !Array.isArray(request.variables)
            ? (request.variables as Record<string, unknown>)
            : {};
    const variables = coerceVariables(operation.variables, supplied, errors);
    if (errors.length > 0) return { errors };

    const execution = new Execution(world, variables, errors, operation.variables);
    // Before anything runs: a refused mutation must not add a book.
    reportConflicts(operation.selection, execution);
    if (errors.length > 0) return { errors };
    const data =
        operation.type === "query" ? execution.query(operation.selection) : execution.mutation(operation.selection, addBook);
    // A mistake in the document is a validation error: no data at all, as in a real server.
    return errors.length > 0 ? { errors } : { data };
}
