// `node:async_hooks`. Implementation: pkg/bless/src/lib/async_hooks.blood.
type AnyFn = (...args: never[]) => unknown;
interface RunScope { dispose(): void; [Symbol.dispose](): void }
interface AsyncLocalStorage<T = unknown> {
  readonly name: string;
  getStore(): T | undefined; enterWith(store: T): void; disable(): void; withScope(store: T): RunScope;
  run<R, A extends unknown[]>(store: T, callback: (...args: A) => R, ...args: A): R;
  exit<R, A extends unknown[]>(callback: (...args: A) => R, ...args: A): R;
}
interface AsyncResource {
  asyncId(): number; triggerAsyncId(): number; emitDestroy(): this;
  runInAsyncScope<R, A extends unknown[]>(run: (this: unknown, ...args: A) => R, receiver?: unknown, ...args: A): R;
  bind<F extends AnyFn>(run: F, receiver?: unknown): F & { asyncResource: AsyncResource };
}
interface AsyncHook { enable(): this; disable(): this }
interface AsyncHooks {
  AsyncLocalStorage: {
    new <T = unknown>(options?: { defaultValue?: T; name?: string }): AsyncLocalStorage<T>;
    bind<F extends AnyFn>(run: F): F;
    snapshot(): <R, A extends unknown[]>(run: (...args: A) => R, ...args: A) => R;
  };
  AsyncResource: {
    new (type: string, options?: number | { triggerAsyncId?: number; requireManualDestroy?: boolean }): AsyncResource;
    bind<F extends AnyFn>(run: F, type?: string, receiver?: unknown): F & { asyncResource: AsyncResource };
  };
  createHook(hooks: Record<string, AnyFn>): AsyncHook;
  executionAsyncId(): number;
  triggerAsyncId(): number;
  executionAsyncResource(): object;
  asyncWrapProviders: Readonly<Record<string, number>>;
}
const hooks = __ps_lib("async_hooks") as AsyncHooks;
export const { AsyncLocalStorage, AsyncResource, createHook, executionAsyncId, triggerAsyncId, executionAsyncResource, asyncWrapProviders } = hooks;
export default hooks;
