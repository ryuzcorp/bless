import Nothing, { type Shape, type Name as Named, area, Service } from "./types.ts";
import type { Shape as Again } from "./types.ts";
import type from "node:path";
import * as all from "./types.ts";
export type { Shape };
export { type Named, area };
const yes = true, no = false, b = 1, c = 2;
const chosen = yes ? (b) : (c: number) => c, other = no ? (b) : (c) => c + 1, third = yes ? (x: number): number => x : c;
const nested = yes ? no ? 1 : (d: number): number => d : b;
const returned = (): (() => string) | null => null, made = () => <{ a: number }>{ a: 1 }, generic = <T,>(x: T): T => x;
const cast = <any>{ m() { return 1; } }.m(), shift = 8 >> 1, less = b < c && c > b, asserted = (area as any)!({ side: 3 } satisfies Shape);
function over(x: string): string;
function over(x: number): number;
function over(this: void, x: any, ...rest: Array<string | number>) { return x; }
let definite!: number;
type Fn = new (...args: any[]) => object; abstract class Hidden<in out T> { abstract x: T; y?: T }
label: for (const x of [1, 2] as const) { if (x === 1) continue label; console.log(x satisfies number); }
var declare = 1; declare = 2; const as = 3, of = <number>as;
const s: Service = {} as Named & Again, instantiated = generic<string>, called = generic<number>(4), tagged = generic<Fn>;
console.log(chosen, other(1), third(2), nested(6), returned(), made(), cast, shift, less, asserted, over(5), typeof definite, declare, of, called, instantiated === tagged, typeof type, all.area({ side: 2 }), s);
try { throw 1; } catch (e: unknown) { console.log(e as number); }
