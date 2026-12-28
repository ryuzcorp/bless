// The module and process gaps: constants, source maps, and thread CPU time.
import module from "node:module";

console.log("consts:", JSON.stringify(module.constants));
console.log("sms:", JSON.stringify(module.getSourceMapsSupport()), process.sourceMapsEnabled);
module.setSourceMapsSupport(true, { nodeModules: true });
console.log("sms-on:", JSON.stringify(module.getSourceMapsSupport()), process.sourceMapsEnabled);
for (const args of [[1], ["yes"], [], [true, 5], [true, { nodeModules: 1 }]]) {
  try { module.setSourceMapsSupport(...args); console.log("sms-ok:", JSON.stringify(args)); } catch (e) { console.log("sms-err:", e.code); }
}
module.setSourceMapsSupport(false);
for (const payload of [5, null, [], {}]) {
  try { new module.SourceMap(payload); console.log("ctor-ok:", JSON.stringify(payload)); } catch (e) { console.log("ctor-err:", e.code || e.constructor.name); }
}
const sm = new module.SourceMap({ version: 3, sources: ["a.js"], names: [], mappings: "AAAA;AACA", sourcesContent: ["x"] });
console.log("entry:", JSON.stringify(sm.findEntry(0, 0)), JSON.stringify(sm.findEntry(1, 5)), JSON.stringify(sm.findEntry(9, 0)));
console.log("origin:", JSON.stringify(sm.findOrigin(2, 1)), JSON.stringify(sm.findOrigin(1, 0)), JSON.stringify(sm.findOrigin(1, 1)));
console.log("payload:", sm.payload === sm.payload, Object.keys(sm.findEntry(0, 0)).length, sm.lineLengths);
const tcu = process.threadCpuUsage();
const ago = process.threadCpuUsage(tcu);
console.log("tcu:", Object.keys(tcu).join(","), typeof tcu.user, Object.keys(ago).join(","), typeof ago.system);
console.log("ref:", process.ref(), process.unref(), process.ref(null));
let called = "";
process.ref({ ref() { called += "r"; } });
process.unref({ unref() { called += "u"; } });
console.log("called:", called);
