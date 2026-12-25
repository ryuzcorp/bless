// `fetch` of the command and its classes. What they do is in Blood: pkg/bless/src/lib/fetch.blood and fetch_types.blood.
import { request as requestPlain } from "node:http";
import { request as requestSecure } from "node:https";
import { isDisturbed, pipeline } from "node:stream";
import { createGunzip, createInflate } from "node:zlib";

type Fn = (...args: unknown[]) => unknown;
const pipe = pipeline as unknown as Fn;
export const { fetch, Request, Response } = __ps_lib("fetch", undefined, {
  ReadableStream, Headers, URL, URLSearchParams, AbortSignal, isDisturbed,
  "JSON.parse": JSON.parse, "JSON.stringify": JSON.stringify, "Math.random": Math.random,
  request: (address: string, options: unknown) => ((address.startsWith("https:") ? requestSecure : requestPlain) as Fn)(address, options),
  unpacked: (answer: unknown, encoding: string) => pipe(answer, encoding === "deflate" ? createInflate() : createGunzip(), () => {}),
}) as Record<string, unknown>;
