// `node:dns/promises`.
import { promises } from "node:dns";

export const {
  getDefaultResultOrder, getServers, lookup, lookupService, resolve, resolve4, resolve6, resolveAny, resolveCaa, resolveCname, resolveMx, resolveNaptr,
  resolveNs, resolvePtr, resolveSoa, resolveSrv, resolveTxt, Resolver, reverse, setDefaultResultOrder, setServers,
} = promises;
export default promises;
