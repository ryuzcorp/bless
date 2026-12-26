import { getEventListeners, once, on, setMaxListeners, getMaxListeners } from "node:events";
const t = new EventTarget(); t.addEventListener("x", () => {}); console.log(getEventListeners(t, "x").length); const c = new AbortController(); setMaxListeners(5, c.signal, t); console.log(getMaxListeners(c.signal), getEventListeners(c.signal, "abort").length);
setTimeout(() => t.dispatchEvent(new Event("y")), 5); console.log((await once(t, "y")).length);
import { Writable } from "node:stream"; import { listenerCount } from "node:events";
console.log(listenerCount(t, "x"), getMaxListeners(new EventTarget()), getMaxListeners(new AbortController().signal));
const w = Writable.toWeb(new Writable({ write(c, e, d) { d(); } })); await w.getWriter().write("x"); console.log(w.constructor.name);
const dead = new Writable({ write(c, e, d) { d(); } }), web = Writable.toWeb(dead), writer = web.getWriter(); dead.end(); await writer.closed.catch((e) => console.log(e.name, e.code));
