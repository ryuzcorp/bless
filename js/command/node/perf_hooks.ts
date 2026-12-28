// `node:perf_hooks`: implemented in Blood (pkg/bless/src/lib/perf_hooks.blood).
import { loader } from "node:internal/command";

interface Native {
  performance: Record<string, unknown>;
  PerformanceEntry: new (name: string, entryType: string, startTime: number, duration: number, detail?: unknown) => Record<string, unknown>;
  PerformanceMark: new (name: string, options?: { detail?: unknown; startTime?: number }) => Record<string, unknown>;
  PerformanceMeasure: new (name: string, entryType: string, startTime: number, duration: number, detail?: unknown) => Record<string, unknown>;
  PerformanceObserverEntryList: new (entries: unknown[]) => Record<string, unknown>;
  PerformanceObserver: { new (callback: (list: unknown, observer: unknown) => void): Record<string, unknown>; supportedEntryTypes: string[] };
  Performance: unknown;
  PerformanceResourceTiming: unknown;
  timerify: <F extends (...args: unknown[]) => unknown>(f: F) => F;
  eventLoopUtilization: () => object;
  constants: Record<string, number>;
}

const _ph = __ps_lib("command/perf_hooks", undefined, loader.clock) as Native;
export const { performance, PerformanceEntry, PerformanceMark, PerformanceMeasure, PerformanceObserverEntryList, PerformanceObserver, timerify, eventLoopUtilization, constants, Performance, PerformanceResourceTiming } = _ph;
export default _ph;
