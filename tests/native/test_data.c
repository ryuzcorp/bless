#include <node_api.h>
#include <stdbool.h>
#include <stdint.h>
#include <stdlib.h>
#include <stdio.h>
#include <string.h>

#define CHECK(call, env)                                                      \
  do {                                                                        \
    napi_status s_ = (call);                                                  \
    if (s_ != napi_ok) {                                                      \
      const napi_extended_error_info* info_;                                  \
      napi_get_last_error_info((env), &info_);                                \
      napi_throw_error((env), NULL, info_->error_message);                    \
      return NULL;                                                            \
    }                                                                         \
  } while (0)

#define ARG(env, info, i, out)                                                \
  do {                                                                        \
    size_t argc_ = (i) + 1;                                                   \
    napi_value argv_[(i) + 1];                                                \
    CHECK(napi_get_cb_info((env), (info), &argc_, argv_, NULL, NULL), (env)); \
    if (argc_ <= (size_t)(i)) {                                               \
      napi_throw_error((env), NULL, "missing argument");                      \
      return NULL;                                                            \
    }                                                                         \
    (out) = argv_[(i)];                                                       \
  } while (0)

static napi_value CreateAB(napi_env env, napi_callback_info info) {
  napi_value arg;
  ARG(env, info, 0, arg);
  uint32_t len;
  CHECK(napi_get_value_uint32(env, arg, &len), env);
  napi_value ab;
  CHECK(napi_create_arraybuffer(env, len, NULL, &ab), env);
  return ab;
}

static napi_value ABLen(napi_env env, napi_callback_info info) {
  napi_value arg;
  ARG(env, info, 0, arg);
  void* data;
  size_t len;
  CHECK(napi_get_arraybuffer_info(env, arg, &data, &len), env);
  napi_value out;
  CHECK(napi_create_uint32(env, (uint32_t)len, &out), env);
  return out;
}

static napi_value WriteByte(napi_env env, napi_callback_info info) {
  napi_value ab, idxv, bytev;
  ARG(env, info, 0, ab);
  {
    size_t argc = 3;
    napi_value argv[3];
    CHECK(napi_get_cb_info(env, info, &argc, argv, NULL, NULL), env);
    idxv = argv[1];
    bytev = argv[2];
  }
  uint32_t idx, byte;
  CHECK(napi_get_value_uint32(env, idxv, &idx), env);
  CHECK(napi_get_value_uint32(env, bytev, &byte), env);
  void* data;
  size_t len;
  CHECK(napi_get_arraybuffer_info(env, ab, &data, &len), env);
  if (idx >= len) {
    napi_throw_range_error(env, NULL, "out of range");
    return NULL;
  }
  ((uint8_t*)data)[idx] = (uint8_t)byte;
  return NULL;
}

static napi_value ReadByte(napi_env env, napi_callback_info info) {
  napi_value ab, idxv;
  ARG(env, info, 0, ab);
  {
    size_t argc = 2;
    napi_value argv[2];
    CHECK(napi_get_cb_info(env, info, &argc, argv, NULL, NULL), env);
    idxv = argv[1];
  }
  uint32_t idx;
  CHECK(napi_get_value_uint32(env, idxv, &idx), env);
  void* data;
  size_t len;
  CHECK(napi_get_arraybuffer_info(env, ab, &data, &len), env);
  if (idx >= len) {
    napi_throw_range_error(env, NULL, "out of range");
    return NULL;
  }
  napi_value out;
  CHECK(napi_create_uint32(env, ((uint8_t*)data)[idx], &out), env);
  return out;
}

static napi_value DetachAB(napi_env env, napi_callback_info info) {
  napi_value arg;
  ARG(env, info, 0, arg);
  CHECK(napi_detach_arraybuffer(env, arg), env);
  return NULL;
}

static napi_value IsDetached(napi_env env, napi_callback_info info) {
  napi_value arg;
  ARG(env, info, 0, arg);
  bool gone;
  CHECK(napi_is_detached_arraybuffer(env, arg, &gone), env);
  napi_value out;
  CHECK(napi_get_boolean(env, gone, &out), env);
  return out;
}

static napi_value IsAB(napi_env env, napi_callback_info info) {
  napi_value arg;
  ARG(env, info, 0, arg);
  bool is;
  CHECK(napi_is_arraybuffer(env, arg, &is), env);
  napi_value out;
  CHECK(napi_get_boolean(env, is, &out), env);
  return out;
}

static napi_value IsSAB(napi_env env, napi_callback_info info) {
  napi_value arg;
  ARG(env, info, 0, arg);
  bool is;
  CHECK(node_api_is_sharedarraybuffer(env, arg, &is), env);
  napi_value out;
  CHECK(napi_get_boolean(env, is, &out), env);
  return out;
}

static napi_value MakeSAB(napi_env env, napi_callback_info info) {
  napi_value arg;
  ARG(env, info, 0, arg);
  uint32_t len;
  CHECK(napi_get_value_uint32(env, arg, &len), env);
  napi_value sab;
  void* data;
  CHECK(node_api_create_sharedarraybuffer(env, len, &data, &sab), env);
  return sab;
}

static napi_value MakeTA(napi_env env, napi_callback_info info) {
  size_t argc = 4;
  napi_value argv[4];
  CHECK(napi_get_cb_info(env, info, &argc, argv, NULL, NULL), env);
  if (argc < 4) {
    napi_throw_error(env, NULL, "missing argument");
    return NULL;
  }
  uint32_t type, len, off;
  CHECK(napi_get_value_uint32(env, argv[0], &type), env);
  CHECK(napi_get_value_uint32(env, argv[1], &len), env);
  CHECK(napi_get_value_uint32(env, argv[3], &off), env);
  napi_value out;
  CHECK(napi_create_typedarray(env, (napi_typedarray_type)type, len, argv[2], off, &out), env);
  return out;
}

static napi_value TAInfo(napi_env env, napi_callback_info info) {
  napi_value arg;
  ARG(env, info, 0, arg);
  napi_typedarray_type type = 99;
  size_t len = 0;
  void* data = NULL;
  napi_value ab = NULL;
  size_t off = 0;
  CHECK(napi_get_typedarray_info(env, arg, &type, &len, &data, &ab, &off), env);
  napi_value out, t, l, o;
  CHECK(napi_create_array(env, &out), env);
  CHECK(napi_create_uint32(env, (uint32_t)type, &t), env);
  CHECK(napi_create_uint32(env, (uint32_t)len, &l), env);
  CHECK(napi_create_uint32(env, (uint32_t)off, &o), env);
  CHECK(napi_set_element(env, out, 0, t), env);
  CHECK(napi_set_element(env, out, 1, l), env);
  CHECK(napi_set_element(env, out, 2, o), env);
  return out;
}

static napi_value IsTA(napi_env env, napi_callback_info info) {
  napi_value arg;
  ARG(env, info, 0, arg);
  bool is;
  CHECK(napi_is_typedarray(env, arg, &is), env);
  napi_value out;
  CHECK(napi_get_boolean(env, is, &out), env);
  return out;
}

static napi_value MakeDV(napi_env env, napi_callback_info info) {
  size_t argc = 3;
  napi_value argv[3];
  CHECK(napi_get_cb_info(env, info, &argc, argv, NULL, NULL), env);
  if (argc < 3) {
    napi_throw_error(env, NULL, "missing argument");
    return NULL;
  }
  uint32_t off, len;
  CHECK(napi_get_value_uint32(env, argv[1], &off), env);
  CHECK(napi_get_value_uint32(env, argv[2], &len), env);
  napi_value out;
  CHECK(napi_create_dataview(env, len, argv[0], off, &out), env);
  return out;
}

static napi_value DVInfo(napi_env env, napi_callback_info info) {
  napi_value arg;
  ARG(env, info, 0, arg);
  size_t len = 0;
  void* data = NULL;
  napi_value ab = NULL;
  size_t off = 0;
  CHECK(napi_get_dataview_info(env, arg, &len, &data, &ab, &off), env);
  napi_value out, l, o;
  CHECK(napi_create_array(env, &out), env);
  CHECK(napi_create_uint32(env, (uint32_t)len, &l), env);
  CHECK(napi_create_uint32(env, (uint32_t)off, &o), env);
  CHECK(napi_set_element(env, out, 0, l), env);
  CHECK(napi_set_element(env, out, 1, o), env);
  return out;
}

static napi_value IsDV(napi_env env, napi_callback_info info) {
  napi_value arg;
  ARG(env, info, 0, arg);
  bool is;
  CHECK(napi_is_dataview(env, arg, &is), env);
  napi_value out;
  CHECK(napi_get_boolean(env, is, &out), env);
  return out;
}

static napi_value MakeBuf(napi_env env, napi_callback_info info) {
  napi_value arg;
  ARG(env, info, 0, arg);
  uint32_t len;
  CHECK(napi_get_value_uint32(env, arg, &len), env);
  napi_value out;
  void* data;
  CHECK(napi_create_buffer(env, len, &data, &out), env);
  return out;
}

static napi_value BufCopyBytes(napi_env env, napi_callback_info info) {
  static const uint8_t bytes[] = { 1, 2, 3, 250, 255 };
  napi_value out;
  void* data;
  CHECK(napi_create_buffer_copy(env, sizeof(bytes), bytes, &data, &out), env);
  if (data == NULL) {
    napi_throw_error(env, NULL, "no data");
    return NULL;
  }
  return out;
}

static napi_value BufInfo(napi_env env, napi_callback_info info) {
  napi_value arg;
  ARG(env, info, 0, arg);
  void* data;
  size_t len;
  CHECK(napi_get_buffer_info(env, arg, &data, &len), env);
  napi_value out;
  CHECK(napi_create_uint32(env, (uint32_t)len, &out), env);
  return out;
}

static napi_value IsBuf(napi_env env, napi_callback_info info) {
  napi_value arg;
  ARG(env, info, 0, arg);
  bool is;
  CHECK(napi_is_buffer(env, arg, &is), env);
  napi_value out;
  CHECK(napi_get_boolean(env, is, &out), env);
  return out;
}

static napi_value BufFromAB(napi_env env, napi_callback_info info) {
  size_t argc = 3;
  napi_value argv[3];
  CHECK(napi_get_cb_info(env, info, &argc, argv, NULL, NULL), env);
  if (argc < 3) {
    napi_throw_error(env, NULL, "missing argument");
    return NULL;
  }
  uint32_t off, len;
  CHECK(napi_get_value_uint32(env, argv[1], &off), env);
  CHECK(napi_get_value_uint32(env, argv[2], &len), env);
  napi_value out;
  CHECK(node_api_create_buffer_from_arraybuffer(env, argv[0], off, len, &out), env);
  return out;
}

static napi_value ExtAB(napi_env env, napi_callback_info info) {
  static uint8_t byte = 0;
  napi_value out;
  napi_status s = napi_create_external_arraybuffer(env, &byte, 1, NULL, NULL, &out);
  napi_value n;
  CHECK(napi_create_uint32(env, (uint32_t)s, &n), env);
  return n;
}

static napi_value ExtBuf(napi_env env, napi_callback_info info) {
  static uint8_t byte = 0;
  napi_value out;
  napi_status s = napi_create_external_buffer(env, 1, &byte, NULL, NULL, &out);
  napi_value n;
  CHECK(napi_create_uint32(env, (uint32_t)s, &n), env);
  return n;
}

static napi_value ExtSAB(napi_env env, napi_callback_info info) {
  static uint8_t byte = 0;
  napi_value out;
  napi_status s = node_api_create_external_sharedarraybuffer(env, &byte, 1, NULL, NULL, &out);
  napi_value n;
  CHECK(napi_create_uint32(env, (uint32_t)s, &n), env);
  return n;
}

static napi_value BigI64(napi_env env, napi_callback_info info) {
  size_t argc = 2;
  napi_value argv[2];
  CHECK(napi_get_cb_info(env, info, &argc, argv, NULL, NULL), env);
  if (argc < 2) {
    napi_throw_error(env, NULL, "missing argument");
    return NULL;
  }
  uint32_t hi, lo;
  CHECK(napi_get_value_uint32(env, argv[0], &hi), env);
  CHECK(napi_get_value_uint32(env, argv[1], &lo), env);
  int64_t v = (int64_t)(((uint64_t)hi << 32) | lo);
  napi_value out;
  CHECK(napi_create_bigint_int64(env, v, &out), env);
  return out;
}

static napi_value BigU64(napi_env env, napi_callback_info info) {
  size_t argc = 2;
  napi_value argv[2];
  CHECK(napi_get_cb_info(env, info, &argc, argv, NULL, NULL), env);
  if (argc < 2) {
    napi_throw_error(env, NULL, "missing argument");
    return NULL;
  }
  uint32_t hi, lo;
  CHECK(napi_get_value_uint32(env, argv[0], &hi), env);
  CHECK(napi_get_value_uint32(env, argv[1], &lo), env);
  uint64_t v = ((uint64_t)hi << 32) | lo;
  napi_value out;
  CHECK(napi_create_bigint_uint64(env, v, &out), env);
  return out;
}

static napi_value BigWords(napi_env env, napi_callback_info info) {
  size_t argc = 3;
  napi_value argv[3];
  CHECK(napi_get_cb_info(env, info, &argc, argv, NULL, NULL), env);
  if (argc < 3) {
    napi_throw_error(env, NULL, "missing argument");
    return NULL;
  }
  uint32_t sign, w0, w1;
  CHECK(napi_get_value_uint32(env, argv[0], &sign), env);
  CHECK(napi_get_value_uint32(env, argv[1], &w0), env);
  CHECK(napi_get_value_uint32(env, argv[2], &w1), env);
  uint64_t words[2] = { ((uint64_t)w1 << 32) | w0, 0 };
  void* sink = words;
  (void)sink;
  uint64_t pair[1] = { ((uint64_t)w1 << 32) | w0 };
  napi_value out;
  CHECK(napi_create_bigint_words(env, sign, 1, pair, &out), env);
  return out;
}

static napi_value I64Parts(napi_env env, napi_callback_info info) {
  napi_value arg;
  ARG(env, info, 0, arg);
  int64_t v;
  bool lossless;
  CHECK(napi_get_value_bigint_int64(env, arg, &v, &lossless), env);
  napi_value out, lo, hi, l;
  CHECK(napi_create_array(env, &out), env);
  CHECK(napi_create_uint32(env, (uint32_t)(v & 0xffffffff), &lo), env);
  CHECK(napi_create_uint32(env, (uint32_t)(((uint64_t)v >> 32) & 0xffffffff), &hi), env);
  CHECK(napi_get_boolean(env, lossless, &l), env);
  CHECK(napi_set_element(env, out, 0, lo), env);
  CHECK(napi_set_element(env, out, 1, hi), env);
  CHECK(napi_set_element(env, out, 2, l), env);
  return out;
}

static napi_value U64Parts(napi_env env, napi_callback_info info) {
  napi_value arg;
  ARG(env, info, 0, arg);
  uint64_t v;
  bool lossless;
  CHECK(napi_get_value_bigint_uint64(env, arg, &v, &lossless), env);
  napi_value out, lo, hi, l;
  CHECK(napi_create_array(env, &out), env);
  CHECK(napi_create_uint32(env, (uint32_t)(v & 0xffffffff), &lo), env);
  CHECK(napi_create_uint32(env, (uint32_t)((v >> 32) & 0xffffffff), &hi), env);
  CHECK(napi_get_boolean(env, lossless, &l), env);
  CHECK(napi_set_element(env, out, 0, lo), env);
  CHECK(napi_set_element(env, out, 1, hi), env);
  CHECK(napi_set_element(env, out, 2, l), env);
  return out;
}

static napi_value BigWordsTooBig(napi_env env, napi_callback_info info) {
  uint64_t words[1] = { 0 };
  napi_value out = NULL;
  napi_status s = napi_create_bigint_words(env, 0, (size_t)-1, words, &out);
  napi_value n;
  if (napi_create_uint32(env, (uint32_t)s, &n) != napi_ok) return NULL;
  return n;
}

static napi_value BigWordsHuge(napi_env env, napi_callback_info info) {
  (void)info;
  uint64_t words[1] = { 0 };
  napi_value out = NULL;
  napi_status s = napi_create_bigint_words(env, 0, 2147483647, words, &out);
  if (s != napi_pending_exception) {
    napi_throw_error(env, NULL, "wrong status for a huge bigint");
    return NULL;
  }
  return NULL;
}

static napi_value WordsOf(napi_env env, napi_callback_info info) {
  napi_value arg;
  ARG(env, info, 0, arg);
  size_t need = 0;
  CHECK(napi_get_value_bigint_words(env, arg, NULL, &need, NULL), env);
  uint64_t words[4] = { 0, 0, 0, 0 };
  int sign = 0;
  size_t cap = need > 4 ? 4 : need;
  CHECK(napi_get_value_bigint_words(env, arg, &sign, &cap, words), env);
  napi_value out, s, w;
  CHECK(napi_create_array(env, &out), env);
  CHECK(napi_create_uint32(env, (uint32_t)sign, &s), env);
  CHECK(napi_set_element(env, out, 0, s), env);
  for (size_t i = 0; i < cap; i++) {
    CHECK(napi_create_double(env, (double)words[i], &w), env);
    CHECK(napi_set_element(env, out, (uint32_t)(i + 1), w), env);
  }
  return out;
}

static napi_value MakeDate(napi_env env, napi_callback_info info) {
  napi_value arg;
  ARG(env, info, 0, arg);
  double t;
  CHECK(napi_get_value_double(env, arg, &t), env);
  napi_value out;
  CHECK(napi_create_date(env, t, &out), env);
  return out;
}

static napi_value DateOf(napi_env env, napi_callback_info info) {
  napi_value arg;
  ARG(env, info, 0, arg);
  double t;
  CHECK(napi_get_date_value(env, arg, &t), env);
  napi_value out;
  CHECK(napi_create_double(env, t, &out), env);
  return out;
}

static napi_value IsDate(napi_env env, napi_callback_info info) {
  napi_value arg;
  ARG(env, info, 0, arg);
  bool is;
  CHECK(napi_is_date(env, arg, &is), env);
  napi_value out;
  CHECK(napi_get_boolean(env, is, &out), env);
  return out;
}

typedef napi_status (*getter_t)(napi_env, napi_value, void*, size_t, size_t*);

static napi_value Roundtrip(napi_env env,
                            napi_callback_info info,
                            napi_status (*make)(napi_env, const void*, size_t, napi_value*),
                            getter_t get,
                            size_t unit) {
  napi_value arg;
  ARG(env, info, 0, arg);
  size_t len = 0;
  CHECK(get(env, arg, NULL, 0, &len), env);
  void* buf = malloc(len * unit + unit);
  size_t copied = 0;
  CHECK(get(env, arg, buf, len + 1, &copied), env);
  napi_value out;
  CHECK(make(env, buf, copied, &out), env);
  free(buf);
  return out;
}

static napi_status make_latin1(napi_env env, const void* s, size_t n, napi_value* out) {
  return napi_create_string_latin1(env, s, n, out);
}

static napi_status make_utf8(napi_env env, const void* s, size_t n, napi_value* out) {
  return napi_create_string_utf8(env, s, n, out);
}

static napi_status make_utf16(napi_env env, const void* s, size_t n, napi_value* out) {
  return napi_create_string_utf16(env, s, n, out);
}

static napi_value RTLatin1(napi_env env, napi_callback_info info) {
  return Roundtrip(env, info, make_latin1, (getter_t)napi_get_value_string_latin1, 1);
}

static napi_value RTUtf8(napi_env env, napi_callback_info info) {
  return Roundtrip(env, info, make_utf8, (getter_t)napi_get_value_string_utf8, 1);
}

static napi_value RTUtf16(napi_env env, napi_callback_info info) {
  return Roundtrip(env, info, make_utf16, (getter_t)napi_get_value_string_utf16, 2);
}

static napi_value StrLen(napi_env env,
                         napi_callback_info info,
                         getter_t get) {
  napi_value arg;
  ARG(env, info, 0, arg);
  size_t len = 0;
  CHECK(get(env, arg, NULL, 0, &len), env);
  napi_value out;
  CHECK(napi_create_uint32(env, (uint32_t)len, &out), env);
  return out;
}

static napi_value Latin1Len(napi_env env, napi_callback_info info) {
  return StrLen(env, info, (getter_t)napi_get_value_string_latin1);
}

static napi_value Utf8Len(napi_env env, napi_callback_info info) {
  return StrLen(env, info, (getter_t)napi_get_value_string_utf8);
}

static napi_value Utf16Len(napi_env env, napi_callback_info info) {
  return StrLen(env, info, (getter_t)napi_get_value_string_utf16);
}

static napi_value Trunc(napi_env env,
                        napi_callback_info info,
                        getter_t get,
                        napi_status (*make)(napi_env, const void*, size_t, napi_value*),
                        size_t unit) {
  size_t argc = 2;
  napi_value argv[2];
  CHECK(napi_get_cb_info(env, info, &argc, argv, NULL, NULL), env);
  if (argc < 2) {
    napi_throw_error(env, NULL, "missing argument");
    return NULL;
  }
  uint32_t room;
  CHECK(napi_get_value_uint32(env, argv[1], &room), env);
  void* buf = malloc(room * unit + unit);
  memset(buf, 0xaa, room * unit + unit);
  size_t copied = 0;
  CHECK(get(env, argv[0], buf, room, &copied), env);
  napi_value str, count, out;
  CHECK(make(env, buf, copied, &str), env);
  CHECK(napi_create_uint32(env, (uint32_t)copied, &count), env);
  CHECK(napi_create_array(env, &out), env);
  CHECK(napi_set_element(env, out, 0, str), env);
  CHECK(napi_set_element(env, out, 1, count), env);
  free(buf);
  return out;
}

static napi_value TruncLatin1(napi_env env, napi_callback_info info) {
  return Trunc(env, info, (getter_t)napi_get_value_string_latin1, make_latin1, 1);
}

static napi_value TruncUtf8(napi_env env, napi_callback_info info) {
  return Trunc(env, info, (getter_t)napi_get_value_string_utf8, make_utf8, 1);
}

static napi_value TruncUtf16(napi_env env, napi_callback_info info) {
  return Trunc(env, info, (getter_t)napi_get_value_string_utf16, make_utf16, 2);
}

static napi_value PropKey(napi_env env, napi_callback_info info) {
  napi_value arg;
  ARG(env, info, 0, arg);
  size_t len = 0;
  CHECK(napi_get_value_string_utf8(env, arg, NULL, 0, &len), env);
  char* buf = malloc(len + 1);
  size_t copied = 0;
  CHECK(napi_get_value_string_utf8(env, arg, buf, len + 1, &copied), env);
  napi_value out;
  CHECK(node_api_create_property_key_utf8(env, buf, copied, &out), env);
  free(buf);
  return out;
}

static napi_value ExtStr(napi_env env, napi_callback_info info) {
  napi_value arg;
  ARG(env, info, 0, arg);
  size_t len = 0;
  CHECK(napi_get_value_string_latin1(env, arg, NULL, 0, &len), env);
  char* buf = malloc(len + 1);
  size_t copied = 0;
  CHECK(napi_get_value_string_latin1(env, arg, buf, len + 1, &copied), env);
  napi_value out;
  bool was_copied = true;
  CHECK(node_api_create_external_string_latin1(env, buf, copied, NULL, NULL, &out, &was_copied), env);
  napi_value ret, c;
  CHECK(napi_create_array(env, &ret), env);
  CHECK(napi_get_boolean(env, was_copied, &c), env);
  CHECK(napi_set_element(env, ret, 0, out), env);
  CHECK(napi_set_element(env, ret, 1, c), env);
  return ret;
}

static int fin_called = 0;

static void str_fin(node_api_basic_env env, void* data, void* hint) {
  (void)env;
  (void)hint;
  free(data);
  fin_called = 1;
}

static napi_value ExtStrFin(napi_env env, napi_callback_info info) {
  napi_value arg;
  ARG(env, info, 0, arg);
  size_t len = 0;
  CHECK(napi_get_value_string_utf16(env, arg, NULL, 0, &len), env);
  char16_t* buf = malloc((len + 1) * 2);
#ifdef __cplusplus
  for (size_t i = 0; i < len + 1; i++) buf[i] = 0;
#else
  for (size_t i = 0; i < len + 1; i++) buf[i] = 0;
#endif
  size_t copied = 0;
  CHECK(napi_get_value_string_utf16(env, arg, buf, len + 1, &copied), env);
  napi_value out;
  bool was_copied = true;
  CHECK(node_api_create_external_string_utf16(
            env, buf, copied, str_fin, NULL, &out, &was_copied),
        env);
  if (was_copied) {
    napi_throw_error(env, NULL, "should not copy");
    return NULL;
  }
  return out;
}

static napi_value FinCalled(napi_env env, napi_callback_info info) {
  (void)info;
  napi_value out;
  CHECK(napi_get_boolean(env, fin_called, &out), env);
  return out;
}

static napi_value AsI64(napi_env env, napi_callback_info info) {
  napi_value arg;
  ARG(env, info, 0, arg);
  int64_t v;
  CHECK(napi_get_value_int64(env, arg, &v), env);
  napi_value out;
  CHECK(napi_create_int64(env, v, &out), env);
  return out;
}

static napi_value BoolOf(napi_env env, napi_callback_info info) {
  napi_value arg;
  ARG(env, info, 0, arg);
  bool v;
  CHECK(napi_get_value_bool(env, arg, &v), env);
  napi_value out;
  CHECK(napi_get_boolean(env, v, &out), env);
  return out;
}

static napi_value Ver(napi_env env, napi_callback_info info) {
  (void)info;
  uint32_t v;
  CHECK(napi_get_version(env, &v), env);
  napi_value out;
  CHECK(napi_create_uint32(env, v, &out), env);
  return out;
}

static napi_value NodeVer(napi_env env, napi_callback_info info) {
  (void)info;
  const napi_node_version* v;
  CHECK(napi_get_node_version(env, &v), env);
  napi_value out, major, minor, patch, rel;
  CHECK(napi_create_array(env, &out), env);
  CHECK(napi_create_uint32(env, v->major, &major), env);
  CHECK(napi_create_uint32(env, v->minor, &minor), env);
  CHECK(napi_create_uint32(env, v->patch, &patch), env);
  CHECK(napi_create_string_utf8(env, v->release, NAPI_AUTO_LENGTH, &rel), env);
  CHECK(napi_set_element(env, out, 0, major), env);
  CHECK(napi_set_element(env, out, 1, minor), env);
  CHECK(napi_set_element(env, out, 2, patch), env);
  CHECK(napi_set_element(env, out, 3, rel), env);
  return out;
}

static napi_value FileName(napi_env env, napi_callback_info info) {
  (void)info;
  const char* name;
  CHECK(node_api_get_module_file_name(env, &name), env);
  napi_value out;
  CHECK(napi_create_string_utf8(env, name, NAPI_AUTO_LENGTH, &out), env);
  return out;
}

// get_cb_info answers the call's own argument count and reads missing slots as undefined.
static napi_value MissingFill(napi_env env, napi_callback_info info) {
  size_t argc = 2;
  napi_value argv[2] = { NULL, NULL };
  CHECK(napi_get_cb_info(env, info, &argc, argv, NULL, NULL), env);
  napi_valuetype first = (napi_valuetype)-1, second = (napi_valuetype)-1;
  CHECK(napi_typeof(env, argv[0], &first), env);
  napi_status second_status = napi_typeof(env, argv[1], &second);
  napi_value out, ac, t0, st, t1;
  CHECK(napi_create_array(env, &out), env);
  CHECK(napi_create_uint32(env, (uint32_t)argc, &ac), env);
  CHECK(napi_create_uint32(env, (uint32_t)first, &t0), env);
  CHECK(napi_create_uint32(env, (uint32_t)second_status, &st), env);
  CHECK(napi_create_uint32(env, (uint32_t)second, &t1), env);
  CHECK(napi_set_element(env, out, 0, ac), env);
  CHECK(napi_set_element(env, out, 1, t0), env);
  CHECK(napi_set_element(env, out, 2, st), env);
  CHECK(napi_set_element(env, out, 3, t1), env);
  return out;
}

// get_cb_info answers the call's own argument count even past what was asked for.
static napi_value ExtraCount(napi_env env, napi_callback_info info) {
  size_t argc = 1;
  napi_value argv[1];
  CHECK(napi_get_cb_info(env, info, &argc, argv, NULL, NULL), env);
  napi_value out;
  CHECK(napi_create_uint32(env, (uint32_t)argc, &out), env);
  return out;
}

// Keys from values find what names put there, by content.
static napi_value OwnAfterSet(napi_env env, napi_callback_info info) {
  (void)info;
  napi_value obj, key, val, got, out, h0, h1, e;
  bool has = false, inher = false, eq = false;
  CHECK(napi_create_object(env, &obj), env);
  CHECK(napi_create_string_utf8(env, "k", 1, &key), env);
  CHECK(napi_create_string_utf8(env, "v", 1, &val), env);
  CHECK(napi_set_property(env, obj, key, val), env);
  CHECK(napi_has_own_property(env, obj, key, &has), env);
  CHECK(napi_has_property(env, obj, key, &inher), env);
  CHECK(napi_get_property(env, obj, key, &got), env);
  CHECK(napi_strict_equals(env, got, val, &eq), env);
  CHECK(napi_create_array(env, &out), env);
  CHECK(napi_get_boolean(env, has, &h0), env);
  CHECK(napi_get_boolean(env, inher, &h1), env);
  CHECK(napi_get_boolean(env, eq, &e), env);
  CHECK(napi_set_element(env, out, 0, h0), env);
  CHECK(napi_set_element(env, out, 1, h1), env);
  CHECK(napi_set_element(env, out, 2, e), env);
  return out;
}

// Errors take values for code and message, like on Node.
static napi_value MakeError(napi_env env, napi_callback_info info) {
  (void)info;
  napi_value code, msg, err;
  CHECK(napi_create_string_utf8(env, "ERR_DEMO", 8, &code), env);
  CHECK(napi_create_string_utf8(env, "demo failure", 12, &msg), env);
  CHECK(napi_create_error(env, code, msg, &err), env);
  return err;
}

static napi_value MakeTypeError(napi_env env, napi_callback_info info) {
  (void)info;
  napi_value msg, err;
  CHECK(napi_create_string_utf8(env, "bad type", 8, &msg), env);
  CHECK(napi_create_type_error(env, NULL, msg, &err), env);
  return err;
}

// Classes made by addons construct; plain addon functions do not.
static napi_value KlassCtor(napi_env env, napi_callback_info info) {
  (void)env;
  (void)info;
  return NULL;
}

// Promises that addons settle in another order than they made them.
static napi_deferred deferreds[8];
static napi_value Defer(napi_env env, napi_callback_info info) {
  napi_value argv[1], promise;
  size_t argc = 1;
  uint32_t at;
  CHECK(napi_get_cb_info(env, info, &argc, argv, NULL, NULL), env);
  CHECK(napi_get_value_uint32(env, argv[0], &at), env);
  CHECK(napi_create_promise(env, &deferreds[at], &promise), env);
  return promise;
}
static napi_value Settle(napi_env env, napi_callback_info info) {
  napi_value argv[2];
  size_t argc = 2;
  uint32_t at;
  CHECK(napi_get_cb_info(env, info, &argc, argv, NULL, NULL), env);
  CHECK(napi_get_value_uint32(env, argv[0], &at), env);
  CHECK(napi_resolve_deferred(env, deferreds[at], argv[1]), env);
  return NULL;
}

// A reference that is deleted stays deleted when another one takes its place.
static napi_value RefTwice(napi_env env, napi_callback_info info) {
  napi_value argv[2], got = NULL;
  size_t argc = 2;
  napi_ref first, second;
  CHECK(napi_get_cb_info(env, info, &argc, argv, NULL, NULL), env);
  CHECK(napi_create_reference(env, argv[0], 1, &first), env);
  CHECK(napi_delete_reference(env, first), env);
  CHECK(napi_create_reference(env, argv[1], 1, &second), env);
  CHECK(napi_get_reference_value(env, second, &got), env);
  CHECK(napi_delete_reference(env, second), env);
  return got;
}

// What leaves a scope, and what else was made in it.
static napi_value Escape(napi_env env, napi_callback_info info) {
  napi_escapable_handle_scope scope;
  napi_value inside, outside, other;
  CHECK(napi_open_escapable_handle_scope(env, &scope), env);
  CHECK(napi_create_string_utf8(env, "escaped", NAPI_AUTO_LENGTH, &inside), env);
  for (int i = 0; i < 100; i++) CHECK(napi_create_int32(env, i, &other), env);
  CHECK(napi_escape_handle(env, scope, inside, &outside), env);
  CHECK(napi_close_escapable_handle_scope(env, scope), env);
  for (int i = 0; i < 100; i++) CHECK(napi_create_int32(env, i, &other), env);
  return outside;
}

static napi_value PlainFn(napi_env env, napi_callback_info info) {
  (void)info;
  napi_value out;
  CHECK(napi_get_undefined(env, &out), env);
  return out;
}

static napi_value MakeClass(napi_env env, napi_callback_info info) {
  (void)info;
  napi_value cls;
  CHECK(napi_define_class(env, "Klass", NAPI_AUTO_LENGTH, KlassCtor, NULL, 0, NULL, &cls), env);
  return cls;
}

#define EXPORT(fn)                                                            \
  do {                                                                        \
    napi_value f_;                                                             \
    CHECK(napi_create_function(env, #fn, NAPI_AUTO_LENGTH, fn, NULL, &f_),     \
          env);                                                               \
    CHECK(napi_set_named_property(env, exports, #fn, f_), env);               \
  } while (0)

napi_value napi_register_module_v1(napi_env env, napi_value exports) {
  EXPORT(CreateAB);
  EXPORT(ABLen);
  EXPORT(WriteByte);
  EXPORT(ReadByte);
  EXPORT(DetachAB);
  EXPORT(IsDetached);
  EXPORT(IsAB);
  EXPORT(IsSAB);
  EXPORT(MakeSAB);
  EXPORT(MakeTA);
  EXPORT(TAInfo);
  EXPORT(IsTA);
  EXPORT(MakeDV);
  EXPORT(DVInfo);
  EXPORT(IsDV);
  EXPORT(MakeBuf);
  EXPORT(BufCopyBytes);
  EXPORT(BufInfo);
  EXPORT(IsBuf);
  EXPORT(BufFromAB);
  EXPORT(ExtAB);
  EXPORT(ExtBuf);
  EXPORT(ExtSAB);
  EXPORT(BigI64);
  EXPORT(BigU64);
  EXPORT(BigWords);
  EXPORT(BigWordsTooBig);
  EXPORT(BigWordsHuge);
  EXPORT(I64Parts);
  EXPORT(U64Parts);
  EXPORT(WordsOf);
  EXPORT(MakeDate);
  EXPORT(DateOf);
  EXPORT(IsDate);
  EXPORT(RTLatin1);
  EXPORT(RTUtf8);
  EXPORT(RTUtf16);
  EXPORT(Latin1Len);
  EXPORT(Utf8Len);
  EXPORT(Utf16Len);
  EXPORT(TruncLatin1);
  EXPORT(TruncUtf8);
  EXPORT(TruncUtf16);
  EXPORT(PropKey);
  EXPORT(ExtStr);
  EXPORT(ExtStrFin);
  EXPORT(FinCalled);
  EXPORT(AsI64);
  EXPORT(BoolOf);
  EXPORT(MissingFill);
  EXPORT(ExtraCount);
  EXPORT(OwnAfterSet);
  EXPORT(MakeError);
  EXPORT(MakeTypeError);
  EXPORT(MakeClass);
  EXPORT(PlainFn);
  EXPORT(Defer);
  EXPORT(Settle);
  EXPORT(RefTwice);
  EXPORT(Escape);
  EXPORT(Ver);
  EXPORT(NodeVer);
  EXPORT(FileName);
  return exports;
}
