/** The same with `React.createElement`. */
import React, { type FC } from "react";
import type { Name } from "../types.ts";
namespace UI { export function Box() { return null; } export class Card<T> { value?: T } }
const Item: FC<{ name: Name }> = ({ name, children }: any) => <b title={name}>{children}</b>;
const items = [1, 2], props = { id: 1, key: "k" }, id = <T,>(x: T) => x, limited = <T extends object>(x: T): T => x;
const tree = (
  <div className="a &amp; b" data-x='"q"' {...props} on={() => { return <i/>; }} multi="one
    two">
    Hello,   {items.length} world!
    more &copy; &#65;&#x42;&nbsp;&unknown; {"text"}
    {/* nothing */}
    {items.map((i) => <li key={i} value={i < 2 ? "x" : <u>t</u>}>{i}</li>)}
    <Item name="1"><></></Item> <UI.Box/> <UI.Card<string> value="v" />
    <my-tag a:b="1" checked />
    <>
      <a href="//x">// no comment</a>
    </>
    <p {...props} key="own">'quoted' "text" {`t${<s/>}`}</p>
  </div>
);
console.log(JSON.stringify(tree, null, 1), id(1), limited({}), <div></div>, <br {...props} />);
