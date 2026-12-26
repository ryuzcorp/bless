import crypto from "node:crypto";
console.log(Object.getOwnPropertyDescriptor(globalThis,"crypto") && typeof globalThis.crypto.subtle.digest, typeof CryptoKey, typeof SubtleCrypto, crypto.webcrypto === globalThis.crypto);
const k = await globalThis.crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, true, ["encrypt"]); console.log(k, structuredClone(k).algorithm);
console.log(crypto.createHash("sha256").update("a").digest("hex"), crypto.createHmac("sha512", "k").update("x").digest("base64url"), crypto.randomUUID().length, crypto.randomBytes(4).length, crypto.timingSafeEqual(Buffer.from("a"), Buffer.from("a")));
console.log(new Uint8Array(await globalThis.crypto.subtle.digest("SHA-1", new TextEncoder().encode("abc"))).join(" "));
