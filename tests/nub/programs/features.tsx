/** @jsxRuntime classic */
/** @jsx h */
/** @jsxFrag all */
// What only a compiler can run.
import { type Shape, Kind } from "./lib/util";
enum Level { Low, High = 5, Next }
namespace Inside { export const level = Level.Next; }
class Point implements Shape { constructor(readonly x: number, public y = x) {} }
const seen: string[] = [];
function named(name: string) { return (...given: unknown[]) => { seen.push(`${name} ${given.length}`); }; }
@named("class") class Service { @named("field") kind: Kind = Kind.Some; @named("method") run(@named("parameter") point: Point) { return point; } }
const h = (type: any, props: any, ...children: any[]) => ({ type: type.name ?? type, props, children });
const all = "all";
const List = ({ items }: { items: number[] }) => <ul>{items.map((item) => <li key={item}>{item}</li>)}</ul>;
console.log(Level, Inside.level, new Service().run(new Point(1)), seen, Kind);
console.log(JSON.stringify(<><List items={[1, 2]} /> and more</>));
