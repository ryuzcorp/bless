---
title: In a browser or a worker
description: Bless as one WebAssembly file, which reaches only what you give it.
group: Reference
order: 4
---

`./scripts/wasm.sh` builds Bless as one WebAssembly file (2.9 MB compressed). A program in it reaches only what it is given:

```js
import { Bless } from './js/guest/bless.mjs';

const bless = await Bless.open(await (await fetch('bless.wasm')).arrayBuffer(), {
    functions: { greeting: async (name) => `Hello, ${name}` },
});
await bless.run('export default await greeting("you")'); // 'Hello, you'
```

It takes about twice as long for a program as `bin/bless` does.
