class Base { constructor(public name: string) {} }
class Point extends Base {
  z = 1;
  static readonly zero = new Point(0);
  declare ghost: string;
  constructor(public x: number, protected readonly y = x * 2, private _w?: string, plain = 3) { super("point"); console.log("in", this.x, this.y, plain); }
}
class Late extends Base { constructor(readonly at: number) { const name = "late"; super(name); this.name += this.at; } }
class Order { first = 1; constructor(public second: number) {} third = 3 }
const Expression = class<T> { constructor(private value: T) {} get() { return this.value; } };
class Generic<T> { items: T[] = []; add(item: T): this { this.items.push(item); return this; } }
class Numbers extends Generic<{ n: number }> implements Iterable<number> { *[Symbol.iterator](): Iterator<number> { for (const { n } of this.items) yield n; } }
class Guard { isPoint: this is Point; is(): this is Point { return false; } accessor
  held = 4 }
console.log(new Point(3), new Late(7), Object.keys(new Order(2)), new Expression("v").get(), [...new Numbers().add({ n: 5 })], new Guard().is(), new Guard().held);
