// `Intl` and the `toLocale*` methods live in Blood (`pkg/bless/src/lib/intl*.blood`).
type ModuleRequire = (name: string) => unknown;
const _defineIntl = (_require?: ModuleRequire): void => {
  __ps_lib("intl", undefined, __bless_intl);
};
