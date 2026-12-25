const l=(x)=>()=>console.log(x);
setTimeout(l("t1"),0); setImmediate(l("imm")); Promise.resolve().then(l("p1")).then(l("p2")); process.nextTick(l("n1")); process.nextTick(()=>{console.log("n2");process.nextTick(l("n3"));Promise.resolve().then(l("p3"))}); queueMicrotask(()=>{console.log("m");process.nextTick(l("n4"))});
setTimeout(()=>{console.log("t2");Promise.resolve().then(l("p4"));process.nextTick(l("n5"))},1); setTimeout(l("t3"),1); console.log("sync");
