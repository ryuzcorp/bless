// `node:readline/promises`. Implementation: pkg/bless/src/lib/readline.blood.
import "node:readline";

interface ReadlinePromises extends Record<string, unknown> {
  Interface: new (...args: unknown[]) => unknown;
  Readline: new (stream: unknown, options?: { autoCommit?: boolean }) => unknown;
  createInterface: (...args: unknown[]) => unknown;
}
const _rlp = __ps_lib("node/readline/promises") as unknown as ReadlinePromises;
export const { Interface, Readline, createInterface } = _rlp;
export default _rlp;
