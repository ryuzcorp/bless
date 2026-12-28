// `node:https` of the command: `node:http` over `node:tls`.
import { host } from "node:internal/network";
import { native } from "node:http";
import { connect } from "node:tls";

type Class = new (...args: unknown[]) => Record<string, unknown>;
let _agent: unknown;
// Not read in Blood: the `agent-base` of npm finds out from the stack whether `node:https` asks for these.
const agentField = (agent: Record<string, unknown>, name: string): unknown => agent[name];
// The class of the server extends that of `node:tls`, which is there now.
__ps_lib("http", undefined, Object.assign(host, { secureConnect: connect, secureAgent: () => module.globalAgent, agentField }));
export const { SecureAgent: Agent, SecureServer: Server, secureRequest: request, secureGet: get } = native as unknown as { SecureAgent: Class; SecureServer: Class; secureRequest: (...args: unknown[]) => unknown; secureGet: (...args: unknown[]) => unknown };
export const createServer = (...args: unknown[]): unknown => new Server(...args);

const module = {
  Agent, Server, createServer, request, get,
  get globalAgent(): unknown { return _agent ??= new Agent({ keepAlive: true, scheduling: "lifo", timeout: 5000 }); },
  set globalAgent(agent: unknown) { _agent = agent; },
};
export const globalAgent = module.globalAgent;
export default module;
