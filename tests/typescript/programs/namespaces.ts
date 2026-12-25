namespace Shapes {
  export const origin = [0, 0];
  export let count = 0;
  export function make(size: number): Shape { const scaled = size * factor; count++; return new Shape(scaled); }
  export class Shape { static made: number; constructor(public size: number) {} get double() { const twice = this.size * 2; return twice; } }
  export interface Named { name: string }
  export namespace Deep { export const at = origin.length; export type T = number }
  export const { a, b: [c], ...rest } = { a: 1, b: [2], d: 4 };
  export abstract class Base { abstract go(): void; stay() { return "stay"; } }
  export async function later() { return "later"; }
  const factor = 10;
}
namespace Shapes { export const again = make(1).size + origin.length + Deep.at; const count = 5; export const own = count; }
namespace Outer.Middle.Inner { export const value = "deep"; }
namespace Outer.Middle { export const read = Inner.value; }
namespace Outer { export const top = Middle.read + Middle.Inner.value; }
namespace OnlyTypes { export interface A {} export type B = A; namespace Further { export type C = B } }
namespace Same { export const Same = 1; export const next = Same + 1; }
class Merged { static own = 1; }
namespace Merged { export const added = own(); function own() { return Merged.own + 1; } }
function called() { return called.times; }
namespace called { export let times = 3; }
import Alias = Outer.Middle.Inner;
import Nothing = OnlyTypes.A;
export import Exported = Outer.Middle;
const typed: Nothing = {};
console.log(Shapes.make(2).double, Shapes.count, Shapes.again, Shapes.own, Shapes.origin, Shapes.Deep.at, Shapes.a, Shapes.c, Shapes.rest, Shapes.Base.prototype.stay(), typed);
console.log(Outer, Alias.value, Exported.read, Same, Merged.added, called());
Shapes.later().then(console.log);
