/// What pkg/guest provides beside js/host.d.ts.

/// A program has ended: `text` is its default export, as JSON, or why it failed.
declare function __bless_settled(program: number, isOk: boolean, text: string): void;
/// Calls a function of the host, which answers with `_entry.answer`.
declare function __bless_ask(question: number, name: string, args: unknown[]): void;
