'use strict';
const assert = require('assert');
const t = require('./build/Release/test_data.node');

// ArrayBuffer basics: create, info, and pointers that see both sides.
{
  const ab = t.CreateAB(16);
  assert.ok(ab instanceof ArrayBuffer);
  assert.strictEqual(ab.byteLength, 16);
  assert.strictEqual(t.ABLen(ab), 16);
  const u8 = new Uint8Array(ab);
  t.WriteByte(ab, 0, 0xab);
  t.WriteByte(ab, 15, 0xcd);
  assert.strictEqual(u8[0], 0xab);
  assert.strictEqual(u8[15], 0xcd);
  u8[1] = 0x42;
  assert.strictEqual(t.ReadByte(ab, 1), 0x42);
  assert.strictEqual(t.IsAB(ab), true);
  assert.strictEqual(t.IsAB({}), false);
  assert.strictEqual(t.IsAB(new SharedArrayBuffer(8)), false);
  assert.strictEqual(t.IsDetached(ab), false);
  t.DetachAB(ab);
  assert.strictEqual(t.IsDetached(ab), true);
  assert.strictEqual(t.ABLen(ab), 0);
  assert.strictEqual(ab.byteLength, 0);
  assert.throws(() => t.DetachAB({}), /arraybuffer was expected/);
  assert.throws(() => t.DetachAB(new SharedArrayBuffer(8)), /arraybuffer was expected/);
}

// SharedArrayBuffer: create, info, and writes visible to JS views.
{
  const sab = t.MakeSAB(8);
  assert.ok(sab instanceof SharedArrayBuffer);
  assert.ok(!(sab instanceof ArrayBuffer));
  assert.strictEqual(sab.byteLength, 8);
  assert.strictEqual(t.IsSAB(sab), true);
  assert.strictEqual(t.IsSAB(new ArrayBuffer(8)), false);
  assert.strictEqual(t.IsSAB({}), false);
  assert.strictEqual(t.ABLen(sab), 8);
  const u8 = new Uint8Array(sab);
  t.WriteByte(sab, 3, 77);
  assert.strictEqual(u8[3], 77);
  u8[4] = 78;
  assert.strictEqual(t.ReadByte(sab, 4), 78);
  const jsSab = new SharedArrayBuffer(4);
  const ju8 = new Uint8Array(jsSab);
  t.WriteByte(jsSab, 0, 9);
  assert.strictEqual(ju8[0], 9);
}

// Empty buffers have no bytes but valid info.
{
  const ab = t.CreateAB(0);
  assert.strictEqual(t.ABLen(ab), 0);
  const sab = t.MakeSAB(0);
  assert.strictEqual(t.ABLen(sab), 0);
  assert.ok(sab instanceof SharedArrayBuffer);
}

// Typed arrays over buffers.
{
  const ab = t.CreateAB(64);
  for (const [type, size, vals] of [[0, 1, [1, -2]], [1, 1, [1, 250]], [2, 1, [3, 4]],
      [3, 2, [1, -2]], [4, 2, [1, 65535]], [5, 4, [1, -2]], [6, 4, [1, 4294967295]],
      [7, 4, [0.5, -1.5]], [8, 8, [0.5, -1.5]], [9, 8, [1n, -2n]], [10, 8, [1n, 2n]]]) {
    const ta = t.MakeTA(type, 2, ab, 0);
    const [gotType, len, off] = t.TAInfo(ta);
    assert.strictEqual(gotType, type);
    assert.strictEqual(len, 2);
    assert.strictEqual(off, 0);
    assert.strictEqual(ta.buffer, ab);
    assert.strictEqual(ta.length, 2);
    assert.strictEqual(t.IsTA(ta), true);
    void vals;
  }
  const i16 = t.MakeTA(3, 2, ab, 4);
  assert.strictEqual(t.TAInfo(i16)[2], 4);
  assert.strictEqual(t.MakeTA(8, 2, t.MakeSAB(32), 8).buffer.byteLength, 32);
  assert.strictEqual(t.IsTA(new DataView(ab)), false);
  assert.strictEqual(t.IsTA(ab), false);
  assert.strictEqual(t.IsTA(new Uint8Array(2)), true);
  assert.throws(() => t.MakeTA(99, 2, ab, 0), /Invalid argument/);
  assert.throws(() => t.MakeTA(3, 2, ab, 1), RangeError);
  assert.throws(() => t.MakeTA(5, 100, ab, 0), RangeError);
  assert.throws(() => t.MakeTA(1, 2, {}, 0), /Invalid argument/);
  assert.throws(() => t.TAInfo(new DataView(ab)), /Invalid argument/);
  t.DetachAB(ab);
  assert.deepStrictEqual(t.TAInfo(i16).slice(0, 2), [3, 0]);
}

// DataViews.
{
  const ab = t.CreateAB(64);
  const dv = t.MakeDV(ab, 8, 16);
  assert.ok(dv instanceof DataView);
  assert.deepStrictEqual(t.DVInfo(dv), [16, 8]);
  assert.strictEqual(dv.buffer, ab);
  assert.strictEqual(t.IsDV(dv), true);
  assert.strictEqual(t.IsDV(new Uint8Array(2)), false);
  assert.throws(() => t.MakeDV(ab, 10, 200), RangeError);
  assert.throws(() => t.MakeDV(ab, 64, 1), RangeError);
  assert.strictEqual(t.MakeDV(new SharedArrayBuffer(64), 0, 8).byteLength, 8);
  assert.throws(() => t.DVInfo(new Uint8Array(2)), /Invalid argument/);
  t.DetachAB(ab);
  assert.deepStrictEqual(t.DVInfo(dv), [0, 0]);
}

// Buffers: zeroed, copied, shared, detected.
{
  const b = t.MakeBuf(8);
  assert.ok(Buffer.isBuffer(b));
  assert.strictEqual(b.length, 8);
  assert.strictEqual(t.IsBuf(b), true);
  assert.strictEqual(t.IsBuf(new Uint8Array(8)), true);
  assert.strictEqual(t.IsBuf({}), false);
  assert.strictEqual(t.BufInfo(b), 8);
  const c = t.BufCopyBytes();
  assert.deepStrictEqual([...c], [1, 2, 3, 250, 255]);
  assert.strictEqual(t.BufInfo(c), 5);
  const ab = t.CreateAB(16);
  const u8 = new Uint8Array(ab);
  for (let i = 0; i < 16; i++) u8[i] = i + 1;
  const s = t.BufFromAB(ab, 4, 8);
  assert.ok(Buffer.isBuffer(s));
  assert.deepStrictEqual([...s], [5, 6, 7, 8, 9, 10, 11, 12]);
  s[0] = 99;
  assert.strictEqual(u8[4], 99);
  u8[5] = 100;
  assert.strictEqual(s[1], 100);
  assert.throws(() => t.BufFromAB(ab, 15, 8), RangeError);
  assert.strictEqual(t.BufInfo(new Uint8Array(4)), 4);
  assert.strictEqual(t.BufInfo(t.MakeBuf(0)), 0);
}

// Bless refuses external buffers, as some other runtimes do.
{
  const status = process.versions.bless ? 22 : 0;
  assert.strictEqual(t.ExtAB(), status);
  assert.strictEqual(t.ExtBuf(), status);
  assert.strictEqual(t.ExtSAB(), status);
}

// Bigints: exact words both ways, lossless flags.
{
  assert.strictEqual(t.BigI64(0, 0), 0n);
  assert.strictEqual(t.BigI64(0xffffffff, 0xffffffff), -1n);
  assert.strictEqual(t.BigI64(0x7fffffff, 0xffffffff), 9223372036854775807n);
  assert.strictEqual(t.BigI64(0x80000000, 0), -9223372036854775808n);
  assert.strictEqual(t.BigU64(0xffffffff, 0xffffffff), 18446744073709551615n);
  assert.strictEqual(t.BigU64(0, 0), 0n);
  assert.strictEqual(t.BigWords(0, 0, 0), 0n);
  assert.strictEqual(t.BigWords(1, 1, 0), -1n);
  assert.strictEqual(t.BigWords(1, 0xffffffff, 0xffffffff), -18446744073709551615n);
  assert.strictEqual(t.BigWords(0, 1, 0), 1n);
  assert.deepStrictEqual(t.I64Parts(0n), [0, 0, true]);
  assert.deepStrictEqual(t.I64Parts(-1n), [0xffffffff, 0xffffffff, true]);
  assert.deepStrictEqual(t.I64Parts(9223372036854775807n), [0xffffffff, 0x7fffffff, true]);
  assert.deepStrictEqual(t.I64Parts(-9223372036854775808n), [0, 0x80000000, true]);
  assert.deepStrictEqual(t.I64Parts(9223372036854775808n), [0, 0x80000000, false]);
  assert.deepStrictEqual(t.I64Parts(18446744073709551615n), [0xffffffff, 0xffffffff, false]);
  assert.deepStrictEqual(t.U64Parts(18446744073709551615n), [0xffffffff, 0xffffffff, true]);
  assert.deepStrictEqual(t.U64Parts(0n), [0, 0, true]);
  assert.deepStrictEqual(t.U64Parts(-1n), [0xffffffff, 0xffffffff, false]);
  assert.deepStrictEqual(t.WordsOf(0n), [0]);
  assert.deepStrictEqual(t.WordsOf(1n), [0, 1]);
  assert.deepStrictEqual(t.WordsOf(-1n), [1, 1]);
  assert.deepStrictEqual(t.WordsOf(18446744073709551616n), [0, 0, 1]);
  assert.strictEqual(t.BigWordsTooBig(), 1);
  assert.throws(() => t.BigWordsHuge(), {
    name: 'RangeError',
    message: 'Maximum BigInt size exceeded',
  });
}

// Dates: by-value doubles in and out.
{
  const d = t.MakeDate(1549183351);
  assert.ok(d instanceof Date);
  assert.strictEqual(t.DateOf(d), 1549183351);
  assert.strictEqual(t.IsDate(d), true);
  assert.strictEqual(t.IsDate(new Date(0)), true);
  assert.strictEqual(t.IsDate(2.4), false);
  assert.strictEqual(t.IsDate('x'), false);
  assert.strictEqual(t.IsDate(undefined), false);
  assert.strictEqual(t.IsDate(null), false);
  assert.strictEqual(t.IsDate({}), false);
  assert.throws(() => t.DateOf(5), /date was expected/);
}

// Strings: round trips, lengths, truncation, keys, externals.
{
  assert.strictEqual(t.RTUtf8('hello world'), 'hello world');
  assert.strictEqual(t.RTUtf8(''), '');
  assert.strictEqual(t.RTUtf8('¡¢£¥'), '¡¢£¥');
  assert.strictEqual(t.RTUtf8('a\0b'), 'a\0b');
  assert.strictEqual(t.RTLatin1('hello'), 'hello');
  assert.strictEqual(t.RTLatin1('¡¢£¥'), '¡¢£¥');
  assert.strictEqual(t.RTUtf16('hello'), 'hello');
  assert.strictEqual(t.RTUtf16('𝄞ok'), '𝄞ok');
  assert.strictEqual(t.Latin1Len('hello'), 5);
  assert.strictEqual(t.Latin1Len('¡¢'), 2);
  assert.strictEqual(t.Utf8Len('hello'), 5);
  assert.strictEqual(t.Utf8Len('¡'), 2);
  assert.strictEqual(t.Utf8Len('𝄞'), 4);
  assert.strictEqual(t.Utf16Len('hello'), 5);
  assert.strictEqual(t.Utf16Len('𝄞'), 2);
  assert.deepStrictEqual(t.TruncLatin1('hello', 4), ['hel', 3]);
  assert.deepStrictEqual(t.TruncLatin1('', 1), ['', 0]);
  assert.deepStrictEqual(t.TruncUtf16('hello', 4), ['hel', 3]);
  {
    const [s, n] = t.TruncUtf16('𝄞ab', 2);
    assert.strictEqual(n, 1);
    assert.strictEqual(s.length, 1);
    assert.strictEqual(s.charCodeAt(0), 0xd834);
  }
  assert.deepStrictEqual(t.TruncUtf8('hello', 4), ['hel', 3]);
  assert.deepStrictEqual(t.TruncUtf8('¡¢', 2), ['', 0]);
  assert.deepStrictEqual(t.TruncUtf8('¡¢', 3), ['¡', 2]);
  assert.deepStrictEqual(t.TruncUtf8('¡¢', 4), ['¡', 2]);
  assert.deepStrictEqual(t.TruncUtf8('a¡', 3), ['a', 1]);
  assert.strictEqual(t.PropKey('key'), 'key');
  assert.strictEqual(typeof t.PropKey('key'), 'string');
  assert.deepStrictEqual(t.ExtStr('hello'), ['hello', false]);
  assert.strictEqual(t.ExtStrFin('external'), 'external');
  assert.throws(() => t.RTUtf8(5), /string was expected/);
  assert.throws(() => t.RTLatin1(null), /string was expected/);
}

// int64 conversions saturate exactly like V8.
{
  assert.strictEqual(t.AsI64(0), 0);
  assert.strictEqual(t.AsI64(-0), 0);
  assert.strictEqual(t.AsI64(1.9), 1);
  assert.strictEqual(t.AsI64(-1.9), -1);
  assert.strictEqual(t.AsI64(Number.NaN), 0);
  assert.strictEqual(t.AsI64(Number.POSITIVE_INFINITY), 0);
  assert.strictEqual(t.AsI64(Number.NEGATIVE_INFINITY), 0);
  assert.strictEqual(t.AsI64(Number.MAX_VALUE), 9223372036854775808);
  assert.strictEqual(t.AsI64(-Number.MAX_VALUE), -9223372036854775808);
  assert.strictEqual(t.AsI64(9223372036854775808), 9223372036854775807);
  assert.strictEqual(t.AsI64(-9223372036854775808), -9223372036854775808);
  assert.throws(() => t.AsI64('1'), /number was expected/);
  assert.throws(() => t.AsI64(undefined), /number was expected/);
}

// Booleans require booleans.
{
  assert.strictEqual(t.BoolOf(true), true);
  assert.strictEqual(t.BoolOf(false), false);
  assert.throws(() => t.BoolOf(0), /boolean was expected/);
  assert.throws(() => t.BoolOf(''), /boolean was expected/);
}

// Calls answer their own argument count; missing slots read as undefined.
{
  assert.deepStrictEqual(t.MissingFill('x'), [1, 4, 0, 0]);
  assert.strictEqual(t.ExtraCount('x', 'y'), 2);
}

// Keys from values find what was set, by content.
{
  assert.deepStrictEqual(t.OwnAfterSet(), [true, true, true]);
}

// Errors take values for code and message.
{
  const e = t.MakeError();
  assert.ok(e instanceof Error);
  assert.strictEqual(e.message, 'demo failure');
  assert.strictEqual(e.code, 'ERR_DEMO');
  const te = t.MakeTypeError();
  assert.ok(te instanceof TypeError);
  assert.strictEqual(te.message, 'bad type');
  assert.strictEqual(te.code, undefined);
}

// Classes and functions of addons can both be called and constructed.
{
  const K = t.MakeClass();
  const o = new K();
  assert.ok(o instanceof K);
  assert.doesNotThrow(() => K());
  const { PlainFn } = t;
  assert.ok(new PlainFn() instanceof PlainFn);
  class Below extends K {}
  assert.ok(new Below() instanceof Below);
}

// How packages choose their build, and load it themselves.
{
  assert.match(process.report.getReport().header.glibcVersionRuntime, /^2\.\d+$/);
  assert.strictEqual(process.versions.napi, '10');
  const module = { exports: {} };
  process.dlopen(module, require.resolve('./build/Release/test_data.node'));
  assert.strictEqual(module.exports.Ver(), 10);
  assert.throws(() => process.dlopen({ exports: {} }, __filename), { code: 'ERR_DLOPEN_FAILED' });
}

// Versions and the module file name.
{
  assert.strictEqual(t.Ver(), 10);
  assert.strictEqual(t.NodeVer().slice(0, 3).join('.'), process.versions.node);
  assert.strictEqual(t.NodeVer()[3], process.release.name);
  assert.strictEqual(`v${t.NodeVer().slice(0, 3).join('.')}`, process.version.split('-')[0]);
  const name = t.FileName();
  assert.ok(name.startsWith('file://'));
  assert.ok(name.endsWith('/test_data.node'));
}

// What outlives a call keeps its place while others come and go.
{
  assert.deepStrictEqual(t.RefTwice({ a: 1 }, { b: 2 }), { b: 2 });
  assert.strictEqual(t.Escape(), 'escaped');
  const promises = [0, 1, 2, 3].map((i) => t.Defer(i));
  for (const i of [0, 2, 1, 3]) t.Settle(i, `value ${i}`);
  Promise.all(promises).then((values) => {
    assert.deepStrictEqual(values, ['value 0', 'value 1', 'value 2', 'value 3']);
    console.log('native: our own addon answers as on Node');
  });
}
