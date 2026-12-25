enum Color { Red, Green = 5, Blue, Name = "n", Both = Green | Blue, "with-dash", ["computed"] = 20, Next }
enum Color { More = Color.Blue + 10, Sum = Red + 1, Called = "abc".length }
export const enum Flag { None = 0, A = 1 << 0, B = 1 << 1, All = A | B }
export enum Text { A = "a", B = `b`, C = A + B }
declare enum Elsewhere { X }
const enum Fraction { Half = 1 / 2, Less = -1, Inverted = ~5 }
namespace Space { export enum Inner { A, B } export const enum Hidden { Z = Inner.B + 1 } }
namespace Space { export enum Inner { C = 7 } }
function local() { enum Inside { A, B } return Inside.B; }
console.log(Color, Flag, Flag.All, Text, Fraction, Space, local(), Color[5], Color.Green);
