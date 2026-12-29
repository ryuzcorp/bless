typedef unsigned long size_t;
typedef struct napi_env__ *napi_env;
typedef struct napi_value__ *napi_value;
typedef struct napi_ref__ *napi_ref;
typedef struct napi_callback_info__ *napi_callback_info;
typedef struct napi_deferred__ *napi_deferred;
typedef struct napi_async_work__ *napi_async_work;
typedef struct napi_threadsafe_function__ *napi_threadsafe_function;
typedef struct napi_async_context__ *napi_async_context;
typedef struct napi_callback_scope__ *napi_callback_scope;
typedef unsigned napi_status;
typedef int napi_valuetype;
typedef napi_value (*napi_callback)(napi_env env, napi_callback_info info);
typedef void (*napi_finalize)(napi_env env, void *data, void *hint);
typedef void (*napi_cleanup_hook)(void *data);
typedef void (*napi_async_cleanup_hook)(void *handle, void *data);
typedef void (*napi_async_execute_callback)(napi_env env, void *data);
typedef void (*napi_async_complete_callback)(napi_env env, napi_status status, void *data);
typedef void (*napi_threadsafe_function_call_js)(napi_env env, napi_value js_cb, void *context, void *data);
#define NAPI_AUTO_LENGTH ((size_t)-1)
typedef struct {
  const char *utf8name;
  napi_value name;
  napi_callback method;
  napi_callback getter;
  napi_callback setter;
  napi_value value;
  int attributes;
  void *data;
} napi_property_descriptor;
typedef struct { unsigned long lower, upper; } napi_type_tag;
napi_status napi_create_int32(napi_env env, int v, napi_value *r);
napi_status napi_create_object(napi_env env, napi_value *r);
napi_status napi_create_reference(napi_env env, napi_value v, unsigned n, napi_ref *r);
napi_status napi_delete_reference(napi_env env, napi_ref r);
napi_status napi_reference_ref(napi_env env, napi_ref r, unsigned *n);
napi_status napi_reference_unref(napi_env env, napi_ref r, unsigned *n);
napi_status napi_get_reference_value(napi_env env, napi_ref r, napi_value *v);
napi_status napi_wrap(napi_env env, napi_value o, void *data, napi_finalize cb, void *hint, napi_ref *r);
napi_status napi_unwrap(napi_env env, napi_value o, void **data);
napi_status napi_remove_wrap(napi_env env, napi_value o, void **data);
napi_status napi_type_tag_object(napi_env env, napi_value o, const napi_type_tag *tag);
napi_status napi_check_object_type_tag(napi_env env, napi_value o, const napi_type_tag *tag, int *ok);
napi_status napi_create_external(napi_env env, void *data, napi_finalize cb, void *hint, napi_value *r);
napi_status napi_get_value_external(napi_env env, napi_value v, void **data);
napi_status napi_set_instance_data(napi_env env, void *data, napi_finalize cb, void *hint);
napi_status napi_get_instance_data(napi_env env, void **data);
napi_status napi_add_finalizer(napi_env env, napi_value o, void *data, napi_finalize cb, void *hint, napi_ref *r);
napi_status napi_add_env_cleanup_hook(napi_env env, void (*cb)(void *), void *data);
napi_status napi_remove_env_cleanup_hook(napi_env env, void (*cb)(void *), void *data);
napi_status napi_create_promise(napi_env env, napi_deferred *d, napi_value *p);
napi_status napi_resolve_deferred(napi_env env, napi_deferred d, napi_value v);
napi_status napi_reject_deferred(napi_env env, napi_deferred d, napi_value v);
napi_status napi_is_promise(napi_env env, napi_value v, int *ok);
napi_status napi_run_script(napi_env env, napi_value script, napi_value *r);
napi_status napi_make_callback(napi_env env, napi_async_context ctx, napi_value recv, napi_value fn, size_t argc, const napi_value *argv, napi_value *r);
napi_status napi_define_properties(napi_env env, napi_value o, size_t n, const napi_property_descriptor *ds);
napi_status napi_get_cb_info(napi_env env, napi_callback_info info, size_t *argc, napi_value *argv, napi_value *this_arg, void **data);
napi_status napi_get_undefined(napi_env env, napi_value *r);
napi_status napi_create_string_utf8(napi_env env, const char *s, size_t n, napi_value *r);
napi_status napi_get_value_int32(napi_env env, napi_value v, int *r);
napi_status napi_set_named_property(napi_env env, napi_value o, const char *name, napi_value v);
napi_status napi_create_reference(napi_env env, napi_value v, unsigned n, napi_ref *r);
napi_status napi_delete_reference(napi_env env, napi_ref r);
napi_status napi_get_reference_value(napi_env env, napi_ref r, napi_value *v);
napi_status napi_get_named_property(napi_env env, napi_value o, const char *name, napi_value *r);
napi_status napi_create_async_work(napi_env env, napi_value resource, napi_value name, napi_async_execute_callback exec, napi_async_complete_callback done, void *data, napi_async_work *r);
napi_status napi_delete_async_work(napi_env env, napi_async_work w);
napi_status napi_queue_async_work(napi_env env, napi_async_work w);
napi_status napi_create_threadsafe_function(napi_env env, napi_value func, napi_value resource, napi_value name, size_t max, size_t init, void *td, void (*tf)(napi_env, void *), void *ctx, napi_threadsafe_function_call_js call_js, napi_threadsafe_function *r);
napi_status napi_strict_equals(napi_env env, napi_value a, napi_value b, int *r);
napi_status napi_call_threadsafe_function(napi_threadsafe_function q, void *data, int block);
napi_status napi_acquire_threadsafe_function(napi_threadsafe_function q);
napi_status napi_release_threadsafe_function(napi_threadsafe_function q, int abort);
napi_status napi_ref_threadsafe_function(napi_env env, napi_threadsafe_function q);
napi_status napi_unref_threadsafe_function(napi_env env, napi_threadsafe_function q);

static int seen_int = -1;
static int finalize_count = 0;
static int cleanup_count = 0;

static void on_finalize(napi_env env, void *data, void *hint) {
  (void)env; (void)hint;
  finalize_count += (int)(size_t)data;
}
static void on_thread_finalize(napi_env env, void *data) {
  (void)env;
  finalize_count += (int)(size_t)data;
}
static void on_cleanup(void *data) {
  (void)data;
  cleanup_count += 1;
}
static napi_value make_refs(napi_env env, napi_callback_info info) {
  (void)info;
  napi_value o, got, out;
  unsigned n = 0;
  napi_ref ref;
  napi_create_object(env, &o);
  napi_create_reference(env, o, 1, &ref);
  napi_get_reference_value(env, ref, &got);
  napi_reference_unref(env, ref, &n);
  int first_un = (int)n;
  napi_reference_ref(env, ref, &n);
  int then_re = (int)n;
  napi_delete_reference(env, ref);
  napi_create_int32(env, first_un * 10 + then_re, &out);
  return out;
}
static napi_value make_weak(napi_env env, napi_callback_info info) {
  (void)info;
  napi_value o, got, out;
  napi_ref ref;
  int same = 0;
  napi_create_object(env, &o);
  napi_create_reference(env, o, 0, &ref);
  napi_status ok = napi_get_reference_value(env, ref, &got);
  napi_strict_equals(env, got, o, &same);
  napi_delete_reference(env, ref);
  napi_create_int32(env, ok == 0 && same ? 1 : 0, &out);
  return out;
}
static napi_value make_wrap(napi_env env, napi_callback_info info) {
  (void)info;
  napi_value o, out;
  void *data = 0;
  napi_create_object(env, &o);
  napi_wrap(env, o, (void *)12345, 0, 0, 0);
  napi_unwrap(env, o, &data);
  napi_remove_wrap(env, o, &data);
  napi_create_int32(env, (int)(size_t)data, &out);
  return out;
}
static napi_value make_tags(napi_env env, napi_callback_info info) {
  (void)info;
  napi_value o, out;
  napi_type_tag a = {1, 2}, b = {1, 3};
  int yes = 0, no = 0, none = 0;
  napi_create_object(env, &o);
  napi_check_object_type_tag(env, o, 0, &none);
  napi_type_tag_object(env, o, &a);
  napi_check_object_type_tag(env, o, &a, &yes);
  napi_check_object_type_tag(env, o, &b, &no);
  napi_create_int32(env, none * 100 + yes * 10 + no, &out);
  return out;
}
static napi_value make_external(napi_env env, napi_callback_info info) {
  (void)info;
  napi_value ext, out;
  void *data = 0;
  napi_create_external(env, (void *)777, 0, 0, &ext);
  napi_get_value_external(env, ext, &data);
  napi_create_int32(env, (int)(size_t)data, &out);
  return out;
}
static napi_value make_instance(napi_env env, napi_callback_info info) {
  (void)info;
  napi_value out;
  void *data = 0;
  napi_set_instance_data(env, (void *)555, 0, 0);
  napi_get_instance_data(env, &data);
  napi_create_int32(env, (int)(size_t)data, &out);
  return out;
}
static napi_value make_promise(napi_env env, napi_callback_info info) {
  (void)info;
  napi_value p, out[2];
  napi_deferred d;
  napi_create_promise(env, &d, &p);
  out[0] = p;
  napi_create_int32(env, 7, &out[1]);
  napi_resolve_deferred(env, d, out[1]);
  return p;
}
static void async_exec(napi_env env, void *data) {
  (void)env; (void)data;
}
static void async_done(napi_env env, napi_status status, void *data) {
  (void)status;
  napi_value cb, ignore;
  napi_ref ref = (napi_ref)data;
  if (napi_get_reference_value(env, ref, &cb) != 0) return;
  napi_make_callback(env, 0, cb, cb, 0, 0, &ignore);
  napi_delete_reference(env, ref);
}
static napi_value make_async(napi_env env, napi_callback_info info) {
  napi_value name, argv[1], undef;
  size_t argc = 1;
  napi_async_work w;
  napi_ref ref;
  napi_get_cb_info(env, info, &argc, argv, 0, 0);
  napi_create_string_utf8(env, "work", NAPI_AUTO_LENGTH, &name);
  napi_create_reference(env, argv[0], 1, &ref);
  napi_create_async_work(env, 0, name, async_exec, async_done, ref, &w);
  napi_queue_async_work(env, w);
  napi_get_undefined(env, &undef);
  return undef;
}
static void tsfn_call(napi_env env, napi_value js_cb, void *ctx, void *data) {
  (void)env; (void)js_cb; (void)ctx;
  seen_int = (int)(size_t)data;
}
static napi_threadsafe_function saved_q = 0;
static napi_value make_tsfn(napi_env env, napi_callback_info info) {
  (void)info;
  napi_value name, out;
  napi_threadsafe_function q;
  napi_create_string_utf8(env, "q", NAPI_AUTO_LENGTH, &name);
  if (napi_create_threadsafe_function(env, 0, 0, name, 0, 1, (void *)5, on_thread_finalize, 0, tsfn_call, &q) != 0) return 0;
  saved_q = q;
  napi_acquire_threadsafe_function(q);
  napi_ref_threadsafe_function(env, q);
  napi_unref_threadsafe_function(env, q);
  napi_create_int32(env, 1, &out);
  return out;
}
static napi_value make_fire(napi_env env, napi_callback_info info) {
  (void)env; (void)info;
  napi_value undef;
  napi_call_threadsafe_function(saved_q, (void *)42, 1);
  napi_release_threadsafe_function(saved_q, 0);
  napi_release_threadsafe_function(saved_q, 0);
  napi_get_undefined(env, &undef);
  return undef;
}
static napi_value make_counts(napi_env env, napi_callback_info info) {
  (void)info;
  napi_value out;
  napi_create_int32(env, finalize_count * 100 + cleanup_count, &out);
  return out;
}
static napi_value make_seen(napi_env env, napi_callback_info info) {
  (void)info;
  napi_value out;
  napi_create_int32(env, seen_int, &out);
  return out;
}
napi_value napi_register_module_v1(napi_env env, napi_value exports) {
  napi_property_descriptor ds[] = {
    {"refs", 0, make_refs, 0, 0, 0, 0, 0},
    {"weak", 0, make_weak, 0, 0, 0, 0, 0},
    {"wrap", 0, make_wrap, 0, 0, 0, 0, 0},
    {"tags", 0, make_tags, 0, 0, 0, 0, 0},
    {"external", 0, make_external, 0, 0, 0, 0, 0},
    {"instance", 0, make_instance, 0, 0, 0, 0, 0},
    {"promise", 0, make_promise, 0, 0, 0, 0, 0},
    {"tsfn", 0, make_tsfn, 0, 0, 0, 0, 0},
    {"fire", 0, make_fire, 0, 0, 0, 0, 0},
    {"counts", 0, make_counts, 0, 0, 0, 0, 0},
    {"seen", 0, make_seen, 0, 0, 0, 0, 0},
    {"async", 0, make_async, 0, 0, 0, 0, 0},
  };
  napi_value o, name;
  napi_create_object(env, &o);
  napi_add_finalizer(env, o, (void *)3, on_finalize, 0, 0);
  napi_add_env_cleanup_hook(env, on_cleanup, 0);
  napi_set_named_property(env, exports, "holder", o);
  if (napi_define_properties(env, exports, 12, ds) != 0) return 0;
  return exports;
}
