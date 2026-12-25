import { type Shape as Thing, Service, type Name as Other } from "./types.ts";
const log: string[] = [];
const d = (n: string) => { log.push("eval " + n); return (...a: any[]) => { log.push(`call ${n} ${a.map((x) => typeof x === "function" ? x.name || "fn" : typeof x === "symbol" ? "sym" : typeof x === "object" ? (x === null ? "null" : "value" in x ? "desc" : x.constructor?.name) : String(x)).join(",")}`); }; };
const M = new Map<any, any>(); (Reflect as any).metadata = (k: string, v: any) => (t: any, p: any) => { log.push(`meta ${k} ${p === undefined ? t.name : String(p)} ${Array.isArray(v) ? "[" + v.map((x) => x?.name) + "]" : v?.name}`); };
enum Num { A, B } enum Str { A = "a" }
@d("class1") @d("class2")
export class Foo { static self = Foo; 
  @d("field") public name: string = "n"; @d("t") thing?: Thing; @d("svc") readonly s!: Service;
  @d("sfield") static count = 0; @d("arr") arr: string[] = []; @d("num") n: Num = 0; @d("str") e: Str = Str.A; @d("un") un: string | null = null; @d("un2") un2: string | number = 1; @d("fn") f!: () => void; @d("gen") g: Promise<string> | undefined; @d("lit") l: "a" | "b" = "a"; @d("big") b!: bigint; @d("nul") nn: null = null;
  constructor(@d("p0") private readonly svc: Service, @d("p1") other: Other, plain: number) {}
  @d("m1") @d("m2") method(@d("mp") a: string, b?: Date): boolean { return true; }
  @d("sm") static async make(): Promise<Foo> { return null as any; }
  @d("get") get v(): number { return 1; }
  @d("comp") ["computed" + 1]() {} @d("sym") [Symbol.iterator](): void {} @d("str key") "a-b" = 1; @d("num key") 5 = 1;
  @d("over") over(a: string): void; over(a: any) {}
}
@d("default") export default class { @d("x") x: any; }
@d("abs") abstract class Abs<T> { @d("abm") abstract foo(x: T): void; @d("con") bar(x: T, ...rest: string[]): void {} }
const swap = (c: any) => class Swapped extends c { static swapped = true } as any;
@swap class Orig { static who() { return Orig.name; } }
console.log(Foo.self === Foo, (Orig as any).swapped, Orig.who(), new Foo(1 as any, 2 as any, 3).name);
console.log(log.join("\n"));
