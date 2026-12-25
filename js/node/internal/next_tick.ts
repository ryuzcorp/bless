// `process.nextTick` for the modules. A worker has the queue of the microtasks for it.
interface Host { process?: { nextTick: (run: (...args: never[]) => unknown, ...args: unknown[]) => void } }

export const nextTick = (run: (...args: never[]) => unknown, ...args: unknown[]): void => {
  const { process } = globalThis as Host;
  if (process) process.nextTick(run, ...args);
  else queueMicrotask(() => { run(...args as never[]); });
};
