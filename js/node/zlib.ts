// `node:zlib`: DEFLATE/gzip/raw and Brotli streams and whole-buffer helpers in Blood: pkg/bless/src/lib/zlib.blood.
import { nextTick } from "node:internal/next_tick";
import { Buffer } from "node:buffer";
import { Transform, type TransformOptions } from "node:internal/stream_duplex";
import { finished } from "node:internal/stream_finished";
import "node:stream";

export interface ZlibOptions extends TransformOptions {
  params?: Record<number, number | boolean>;
  flush?: number; finishFlush?: number; chunkSize?: number; windowBits?: number; level?: number;
  memLevel?: number; strategy?: number; dictionary?: unknown; info?: boolean; maxOutputLength?: number;
}
export interface Zlib extends Transform {
  bytesWritten: number; bytesRead: number;
  flush(kind?: unknown, callback?: unknown): void;
  reset(): void;
  params(level: unknown, strategy: unknown, callback?: unknown): void;
  close(callback?: unknown): void;
}
interface ZlibCtor { new (options?: ZlibOptions | null): Zlib; (options?: ZlibOptions | null): Zlib; prototype: Zlib }
type SyncFn = (value: unknown, options?: ZlibOptions) => Buffer;
type AsyncFn = (value: unknown, options: ZlibOptions | ((err: unknown, result?: unknown) => void), callback?: (err: unknown, result?: unknown) => void) => void;

interface Native {
  constants: Record<string, number>;
  codes: Record<string, string | number>;
  Deflate: ZlibCtor; Inflate: ZlibCtor; Gzip: ZlibCtor; Gunzip: ZlibCtor;
  DeflateRaw: ZlibCtor; InflateRaw: ZlibCtor; Unzip: ZlibCtor;
  createDeflate: (options?: ZlibOptions) => Zlib; createInflate: (options?: ZlibOptions) => Zlib;
  createGzip: (options?: ZlibOptions) => Zlib; createGunzip: (options?: ZlibOptions) => Zlib;
  createDeflateRaw: (options?: ZlibOptions) => Zlib; createInflateRaw: (options?: ZlibOptions) => Zlib;
  createUnzip: (options?: ZlibOptions) => Zlib;
  deflateSync: SyncFn; inflateSync: SyncFn; gzipSync: SyncFn; gunzipSync: SyncFn;
  deflateRawSync: SyncFn; inflateRawSync: SyncFn; unzipSync: SyncFn;
  deflate: AsyncFn; inflate: AsyncFn; gzip: AsyncFn; gunzip: AsyncFn;
  deflateRaw: AsyncFn; inflateRaw: AsyncFn; unzip: AsyncFn;
  crc32: (data: unknown, value?: unknown) => number;
  BrotliCompress: ZlibCtor; BrotliDecompress: ZlibCtor;
  createBrotliCompress: (options?: ZlibOptions) => Zlib; createBrotliDecompress: (options?: ZlibOptions) => Zlib;
  brotliCompress: AsyncFn; brotliCompressSync: SyncFn; brotliDecompress: AsyncFn; brotliDecompressSync: SyncFn;
  ZstdCompress: ZlibCtor; ZstdDecompress: ZlibCtor;
  createZstdCompress: (options?: ZlibOptions) => Zlib; createZstdDecompress: (options?: ZlibOptions) => Zlib;
  zstdCompress: AsyncFn; zstdCompressSync: SyncFn; zstdDecompress: AsyncFn; zstdDecompressSync: SyncFn;
}

const native = __ps_lib("zlib", undefined, { Transform, nextTick, finished }) as Native;

export const {
  constants, codes,
  Deflate, Inflate, Gzip, Gunzip, DeflateRaw, InflateRaw, Unzip,
  createDeflate, createInflate, createGzip, createGunzip, createDeflateRaw, createInflateRaw, createUnzip,
  deflateSync, inflateSync, gzipSync, gunzipSync, deflateRawSync, inflateRawSync, unzipSync,
  deflate, inflate, gzip, gunzip, deflateRaw, inflateRaw, unzip, crc32,
  BrotliCompress, BrotliDecompress, createBrotliCompress, createBrotliDecompress,
  brotliCompress, brotliCompressSync, brotliDecompress, brotliDecompressSync,
  ZstdCompress, ZstdDecompress, createZstdCompress, createZstdDecompress,
  zstdCompress, zstdCompressSync, zstdDecompress, zstdDecompressSync,
} = native;

export const {
  Z_NO_FLUSH, Z_PARTIAL_FLUSH, Z_SYNC_FLUSH, Z_FULL_FLUSH, Z_FINISH, Z_BLOCK, Z_OK, Z_STREAM_END, Z_NEED_DICT, Z_ERRNO,
  Z_STREAM_ERROR, Z_DATA_ERROR, Z_MEM_ERROR, Z_BUF_ERROR, Z_VERSION_ERROR, Z_NO_COMPRESSION, Z_BEST_SPEED,
  Z_BEST_COMPRESSION, Z_DEFAULT_COMPRESSION, Z_FILTERED, Z_HUFFMAN_ONLY, Z_RLE, Z_FIXED, Z_DEFAULT_STRATEGY, ZLIB_VERNUM,
  DEFLATE, INFLATE, GZIP, GUNZIP, DEFLATERAW, INFLATERAW, UNZIP, Z_MIN_WINDOWBITS, Z_MAX_WINDOWBITS,
  Z_DEFAULT_WINDOWBITS, Z_MIN_CHUNK, Z_MAX_CHUNK, Z_DEFAULT_CHUNK, Z_MIN_MEMLEVEL, Z_MAX_MEMLEVEL, Z_DEFAULT_MEMLEVEL,
  Z_MIN_LEVEL, Z_MAX_LEVEL, Z_DEFAULT_LEVEL, ZSTD_ENCODE, ZSTD_DECODE, ZSTD_COMPRESS, ZSTD_DECOMPRESS, ZSTD_e_continue,
  ZSTD_e_flush, ZSTD_e_end, ZSTD_c_compressionLevel, ZSTD_c_windowLog, ZSTD_c_hashLog, ZSTD_c_chainLog, ZSTD_c_searchLog,
  ZSTD_c_minMatch, ZSTD_c_targetLength, ZSTD_c_strategy, ZSTD_c_enableLongDistanceMatching, ZSTD_c_ldmHashLog,
  ZSTD_c_ldmMinMatch, ZSTD_c_ldmBucketSizeLog, ZSTD_c_ldmHashRateLog, ZSTD_c_contentSizeFlag, ZSTD_c_checksumFlag,
  ZSTD_c_dictIDFlag, ZSTD_c_nbWorkers, ZSTD_c_jobSize, ZSTD_c_overlapLog, ZSTD_d_windowLogMax, ZSTD_fast, ZSTD_dfast,
  ZSTD_greedy, ZSTD_lazy, ZSTD_lazy2, ZSTD_btlazy2, ZSTD_btopt, ZSTD_btultra, ZSTD_btultra2, ZSTD_CLEVEL_DEFAULT,
  ZSTD_error_no_error, ZSTD_error_GENERIC, ZSTD_error_prefix_unknown, ZSTD_error_version_unsupported,
  ZSTD_error_frameParameter_unsupported, ZSTD_error_frameParameter_windowTooLarge, ZSTD_error_corruption_detected,
  ZSTD_error_checksum_wrong, ZSTD_error_literals_headerWrong, ZSTD_error_dictionary_corrupted,
  ZSTD_error_dictionary_wrong, ZSTD_error_dictionaryCreation_failed, ZSTD_error_parameter_unsupported,
  ZSTD_error_parameter_combination_unsupported, ZSTD_error_parameter_outOfBound, ZSTD_error_tableLog_tooLarge,
  ZSTD_error_maxSymbolValue_tooLarge, ZSTD_error_maxSymbolValue_tooSmall, ZSTD_error_stabilityCondition_notRespected,
  ZSTD_error_stage_wrong, ZSTD_error_init_missing, ZSTD_error_memory_allocation, ZSTD_error_workSpace_tooSmall,
  ZSTD_error_dstSize_tooSmall, ZSTD_error_srcSize_wrong, ZSTD_error_dstBuffer_null,
  ZSTD_error_noForwardProgress_destFull, ZSTD_error_noForwardProgress_inputEmpty,
} = constants;

// Older programs have them from `require("zlib")` itself.
for (const name of Object.keys(constants)) if (!(name in native)) Object.defineProperty(native, name, { value: constants[name] });

export default native;
