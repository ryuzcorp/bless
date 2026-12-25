// The native implementation of `util.inspect` and `util.format` lives in pkg/bless/src/lib/inspect*.blood.
import { isLikeWorkerd } from "node:internal/host";

interface InspectModule {
  inspect: ((value: unknown, opts?: unknown, depth?: unknown, colors?: unknown) => string) & {
    custom: symbol;
    defaultOptions: Record<string, unknown>;
    colors: Record<string, [number, number]>;
    styles: Record<string, string>;
  };
  format: (...args: unknown[]) => string;
  formatWithOptions: (inspectOptions: unknown, ...args: unknown[]) => string;
  getStringWidth: (str: string, removeControlChars?: boolean) => number;
  inspectDefaultOptions: Record<string, unknown>;
  stripVTControlCharacters: (str: string) => string;
  formatProperty: (ctx: unknown, value: unknown, recurseTimes: number, key: PropertyKey, type: number, desc?: PropertyDescriptor, original?: unknown) => string;
  kObjectType: number;
  identicalSequenceRange: (a: string[], b: string[]) => [number, number];
  ownNamedProperties: (value: object, isHiddenShown: boolean) => PropertyKey[];
}

const native = __ps_lib("inspect", undefined, isLikeWorkerd) as InspectModule;

export const {
  inspect, format, formatWithOptions, getStringWidth, inspectDefaultOptions,
  stripVTControlCharacters, formatProperty, kObjectType, identicalSequenceRange, ownNamedProperties,
} = native;
