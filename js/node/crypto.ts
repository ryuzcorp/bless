// `node:crypto`, implemented in Blood: pkg/bless/src/lib/node_crypto.blood.
import { Buffer } from "node:buffer";
import { fail } from "node:internal/codes";
import { nextTick } from "node:internal/next_tick";
import { Transform } from "node:stream";

interface CryptoNative {
  createHash: (algorithm: unknown, options?: unknown) => unknown;
  createHmac: (algorithm: unknown, key: unknown, options?: unknown) => unknown;
  hash: (algorithm: unknown, data: unknown, encoding?: string) => Buffer | string;
  randomBytes: (size: unknown, callback?: (error: Error | null, bytes?: Buffer) => void) => Buffer | undefined;
  pseudoRandomBytes: (size: unknown, callback?: (error: Error | null, bytes?: Buffer) => void) => Buffer | undefined;
  randomUUID: () => string;
  getRandomValues: <T extends ArrayBufferView>(view: T) => T;
  randomInt: (min: unknown, max?: unknown, callback?: (...args: never[]) => void) => number | undefined;
  randomFill: (buffer: unknown, offset: unknown, size?: unknown, callback?: (error: Error | null, buffer?: unknown) => void) => void;
  randomFillSync: (buffer: unknown, offset?: number, size?: unknown) => Uint8Array;
  timingSafeEqual: (a: unknown, b: unknown) => boolean;
  pbkdf2: (password: unknown, salt: unknown, iterations: unknown, keylen: unknown, digest: unknown, callback: (error: Error | null, key?: Buffer) => void) => void;
  pbkdf2Sync: (password: unknown, salt: unknown, iterations: unknown, keylen: unknown, digest: unknown) => Buffer;
  hkdf: (digest: unknown, ikm: unknown, salt: unknown, info: unknown, keylen: unknown, callback: (error: Error | null, key?: ArrayBuffer) => void) => void;
  hkdfSync: (digest: unknown, ikm: unknown, salt: unknown, info: unknown, keylen: unknown) => ArrayBuffer;
  webcrypto: typeof crypto;
  subtle: SubtleCrypto;
  CryptoKey: unknown;
  Hash: new (algorithm: unknown, options?: unknown) => Transform;
  Hmac: new (algorithm: unknown, key: unknown, options?: unknown) => Transform;
  KeyObject: new () => unknown;
  PublicKeyObject: new () => unknown;
  PrivateKeyObject: new () => unknown;
  SecretKeyObject: new () => unknown;
  X509Certificate: new () => unknown;
  Certificate: new () => unknown;
  Cipher: () => never;
  Cipheriv: () => never;
  Decipher: () => never;
  Decipheriv: () => never;
  DiffieHellman: new (sizeOrKey: unknown) => unknown;
  DiffieHellmanGroup: new (sizeOrKey: unknown) => unknown;
  ECDH: new (curve: unknown) => unknown;
  Sign: new (algorithm: unknown) => unknown;
  Verify: new (algorithm: unknown) => unknown;
  getHashes: () => string[];
  getCiphers: () => string[];
  getCurves: () => string[];
  getCipherInfo: () => never;
  fips: boolean;
  getFips: () => boolean;
  setFips: () => never;
  secureHeapUsed: () => { total: number; used: number; utilization: number; min: number };
  setEngine: () => never;
  constants: Record<string, unknown>;
  createCipher: () => never;
  createCipheriv: (algorithm: unknown) => never;
  createDecipher: () => never;
  createDecipheriv: (algorithm: unknown) => never;
  createSign: (algorithm: unknown) => never;
  createVerify: (algorithm: unknown) => never;
  createECDH: (curve: unknown) => never;
  createDiffieHellman: () => never;
  createDiffieHellmanGroup: () => never;
  getDiffieHellman: () => never;
  createSecretKey: (key: unknown, encoding?: string) => unknown;
  createPublicKey: (key: unknown) => never;
  createPrivateKey: (key: unknown) => never;
  publicEncrypt: (key: unknown) => never;
  privateDecrypt: (key: unknown) => never;
  privateEncrypt: (key: unknown) => never;
  publicDecrypt: (key: unknown) => never;
  sign: (data: unknown) => never;
  verify: (data: unknown) => never;
  diffieHellman: (options: unknown) => never;
  checkPrime: (candidate: unknown) => never;
  checkPrimeSync: (candidate: unknown) => never;
  generatePrime: () => never;
  generatePrimeSync: () => never;
  generateKey: () => never;
  generateKeySync: (type: unknown) => never;
  generateKeyPair: () => never;
  generateKeyPairSync: (type: unknown) => never;
  scrypt: (password: unknown, salt?: unknown, keylen?: unknown, options?: unknown, callback?: unknown) => never;
  scryptSync: (password: unknown, salt?: unknown, keylen?: unknown, options?: unknown) => never;
}

const _native = __ps_lib("crypto", fail, { mode: "node", Buffer, Transform, nextTick }) as CryptoNative;

export const {
  createHash, createHmac, hash, randomBytes, pseudoRandomBytes, randomUUID, getRandomValues,
  randomInt, randomFill, randomFillSync, timingSafeEqual, pbkdf2, pbkdf2Sync, hkdf, hkdfSync,
  webcrypto, subtle, Hash, Hmac, KeyObject, PublicKeyObject, PrivateKeyObject,
  SecretKeyObject, X509Certificate, Certificate, Cipher, Cipheriv, Decipher, Decipheriv,
  DiffieHellman, DiffieHellmanGroup, ECDH, Sign, Verify, getHashes, getCiphers, getCurves,
  getCipherInfo, fips, getFips, setFips, secureHeapUsed, setEngine, constants,
  createCipher, createCipheriv, createDecipher, createDecipheriv, createSign, createVerify,
  createECDH, createDiffieHellman, createDiffieHellmanGroup, getDiffieHellman, createSecretKey,
  createPublicKey, createPrivateKey, publicEncrypt, privateDecrypt, privateEncrypt, publicDecrypt,
  sign, verify, diffieHellman, checkPrime, checkPrimeSync, generatePrime, generatePrimeSync,
  generateKey, generateKeySync, generateKeyPair, generateKeyPairSync, scrypt, scryptSync,
} = _native;

const _CryptoKey = CryptoKey;
export { _CryptoKey as CryptoKey };

export default _native;
