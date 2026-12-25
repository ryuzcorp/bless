// The native implementation of `node:internal/types` lives in pkg/bless/src/lib/inspect*.blood.

type Look = (value: unknown) => [string, ...unknown[]] | undefined;
type Pred = (value: unknown) => boolean;

interface TypesModule {
  look: Look;
  types: {
    isExternal: Pred; isDate: Pred; isArgumentsObject: Pred;
    isBigIntObject: Pred; isBooleanObject: Pred; isNumberObject: Pred;
    isStringObject: Pred; isSymbolObject: Pred; isBoxedPrimitive: Pred;
    isNativeError: Pred; isRegExp: Pred; isAsyncFunction: Pred;
    isGeneratorFunction: Pred; isGeneratorObject: Pred; isPromise: Pred;
    isMap: Pred; isSet: Pred; isMapIterator: Pred; isSetIterator: Pred;
    isWeakMap: Pred; isWeakSet: Pred; isArrayBuffer: Pred;
    isSharedArrayBuffer: Pred; isDataView: Pred; isAnyArrayBuffer: Pred;
    isProxy: Pred; isModuleNamespaceObject: Pred; isArrayBufferView: Pred;
    isTypedArray: Pred; isUint8Array: Pred; isUint8ClampedArray: Pred;
    isUint16Array: Pred; isUint32Array: Pred; isInt8Array: Pred;
    isInt16Array: Pred; isInt32Array: Pred; isFloat16Array: Pred;
    isFloat32Array: Pred; isFloat64Array: Pred; isBigInt64Array: Pred;
    isBigUint64Array: Pred; isKeyObject: Pred; isCryptoKey: Pred;
  };
}

const native = __ps_lib("types") as TypesModule;

export const { look, types } = native;
