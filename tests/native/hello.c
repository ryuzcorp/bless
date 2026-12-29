// The smallest addon: an `add` of two numbers, made with `napi_create_function`.
typedef struct napi_env__ *napi_env;
typedef struct napi_value__ *napi_value;
typedef struct napi_callback_info__ *napi_callback_info;
typedef unsigned long napi_status;
typedef napi_value (*napi_callback)(napi_env env, napi_callback_info info);
#define NAPI_AUTO_LENGTH ((unsigned long)-1)

napi_status napi_get_cb_info(napi_env env, napi_callback_info info, unsigned long *argc, napi_value *argv, napi_value *this_arg, void **data);
napi_status napi_get_value_double(napi_env env, napi_value value, double *result);
napi_status napi_create_double(napi_env env, double value, napi_value *result);
napi_status napi_create_function(napi_env env, const char *name, unsigned long length, napi_callback cb, void *data, napi_value *result);
napi_status napi_set_named_property(napi_env env, napi_value object, const char *name, napi_value value);

static napi_value add(napi_env env, napi_callback_info info) {
  unsigned long argc = 2;
  napi_value argv[2];
  double a, b;
  napi_value result;
  if (napi_get_cb_info(env, info, &argc, argv, 0, 0) != 0) return 0;
  if (argc < 2) return 0;
  if (napi_get_value_double(env, argv[0], &a) != 0) return 0;
  if (napi_get_value_double(env, argv[1], &b) != 0) return 0;
  if (napi_create_double(env, a + b, &result) != 0) return 0;
  return result;
}

napi_value napi_register_module_v1(napi_env env, napi_value exports) {
  napi_value fn;
  if (napi_create_function(env, "add", NAPI_AUTO_LENGTH, add, 0, &fn) != 0) return 0;
  if (napi_set_named_property(env, exports, "add", fn) != 0) return 0;
  return exports;
}
