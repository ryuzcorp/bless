// `node:worker_threads`: implemented in Blood (pkg/bless/src/lib/worker_threads.blood, threads.blood).
import EventEmitter from "node:events";
import { host } from "node:internal/network";
import "node:internal/threads";
import { fileURLToPath } from "node:url";

const _wt = __ps_lib("node/worker_threads", undefined, Object.assign(host, { EventEmitter, fileURLToPath })) as Record<string, unknown>;

export const {
  isMainThread, isInternalThread, parentPort, workerData, threadId, threadName, resourceLimits, SHARE_ENV, Worker, markAsUntransferable,
  markAsUncloneable, isMarkedAsUntransferable, moveMessagePortToContext, receiveMessageOnPort, postMessageToThread, getEnvironmentData,
  setEnvironmentData, MessageChannel, MessagePort, BroadcastChannel,
} = _wt;
export default _wt;
