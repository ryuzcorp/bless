/// Keys, the web's `crypto` and what a clone of a key needs: pkg/bless/src/lib/{crypto_keys,web_crypto}.blood.
const { copyKey: _copyKey } = __ps_lib("crypto", undefined, { crypto: __bless_crypto, random: __bless_random, setTimeout, WritableStream }) as { copyKey: (key: CryptoKey) => CryptoKey };

const _navigator = { userAgent: "Cloudflare-Workers", language: "en", languages: ["en"], hardwareConcurrency: 1, platform: "" };

_defineGlobals({ SubtleCrypto, reportError });
