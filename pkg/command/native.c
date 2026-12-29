// Native addons (`.node` files), as far as Blood cannot do it. Native code runs on a stack of its own. When it calls a function of
// Node-API, that function switches back to the engine's stack and asks there, and goes on with the answer. So nothing in C calls
// into the engine, and to run native code is a loop in Blood: `run`, answer what it asks, `run`, until it is done.
// The few functions that other threads may call are here too.
#define _GNU_SOURCE
#include <dlfcn.h>
#include <pthread.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/eventfd.h>
#include <sys/mman.h>
#include <unistd.h>

// The numbers of these are those in pkg/bless/src/lib/napi.blood; tests/native/run.sh compares the two lists.
#define FUNCTIONS(X) \
    X(napi_add_async_cleanup_hook) X(napi_add_env_cleanup_hook) X(napi_add_finalizer) X(napi_adjust_external_memory) \
    X(napi_async_destroy) X(napi_async_init) X(napi_call_function) X(napi_cancel_async_work) X(napi_check_object_type_tag) \
    X(napi_close_callback_scope) X(napi_close_escapable_handle_scope) X(napi_close_handle_scope) X(napi_coerce_to_bool) \
    X(napi_coerce_to_number) X(napi_coerce_to_object) X(napi_coerce_to_string) X(napi_create_array) X(napi_create_array_with_length) \
    X(napi_create_arraybuffer) X(napi_create_async_work) X(napi_create_bigint_int64) X(napi_create_bigint_uint64) \
    X(napi_create_bigint_words) X(napi_create_buffer) X(napi_create_buffer_copy) X(napi_create_dataview) X(napi_create_date) \
    X(napi_create_double) X(napi_create_error) X(napi_create_external) X(napi_create_external_arraybuffer) \
    X(napi_create_external_buffer) X(napi_create_function) X(napi_create_int32) X(napi_create_int64) X(napi_create_object) \
    X(napi_create_promise) X(napi_create_range_error) X(napi_create_reference) X(napi_create_string_latin1) X(napi_create_string_utf16) \
    X(napi_create_string_utf8) X(napi_create_symbol) X(napi_create_threadsafe_function) X(napi_create_type_error) \
    X(napi_create_typedarray) X(napi_create_uint32) X(napi_define_class) X(napi_define_properties) X(napi_delete_async_work) \
    X(napi_delete_element) X(napi_delete_property) X(napi_delete_reference) X(napi_detach_arraybuffer) X(napi_escape_handle) \
    X(napi_fatal_exception) X(napi_get_all_property_names) X(napi_get_and_clear_last_exception) X(napi_get_array_length) \
    X(napi_get_arraybuffer_info) X(napi_get_boolean) X(napi_get_buffer_info) X(napi_get_cb_info) X(napi_get_dataview_info) \
    X(napi_get_date_value) X(napi_get_element) X(napi_get_global) X(napi_get_instance_data) X(napi_get_named_property) \
    X(napi_get_new_target) X(napi_get_node_version) X(napi_get_null) X(napi_get_property) X(napi_get_property_names) \
    X(napi_get_prototype) X(napi_get_reference_value) X(napi_get_typedarray_info) X(napi_get_undefined) X(napi_get_uv_event_loop) \
    X(napi_get_value_bigint_int64) X(napi_get_value_bigint_uint64) X(napi_get_value_bigint_words) X(napi_get_value_bool) \
    X(napi_get_value_double) X(napi_get_value_external) X(napi_get_value_int32) X(napi_get_value_int64) X(napi_get_value_string_latin1) \
    X(napi_get_value_string_utf16) X(napi_get_value_string_utf8) X(napi_get_value_uint32) X(napi_get_version) X(napi_has_element) \
    X(napi_has_named_property) X(napi_has_own_property) X(napi_has_property) X(napi_instanceof) X(napi_is_array) X(napi_is_arraybuffer) \
    X(napi_is_buffer) X(napi_is_dataview) X(napi_is_date) X(napi_is_detached_arraybuffer) X(napi_is_error) X(napi_is_exception_pending) \
    X(napi_is_promise) X(napi_is_typedarray) X(napi_make_callback) X(napi_new_instance) X(napi_object_freeze) \
    X(napi_object_seal) X(napi_open_callback_scope) X(napi_open_escapable_handle_scope) X(napi_open_handle_scope) \
    X(napi_queue_async_work) X(napi_ref_threadsafe_function) X(napi_reference_ref) X(napi_reference_unref) X(napi_reject_deferred) \
    X(napi_remove_async_cleanup_hook) X(napi_remove_env_cleanup_hook) X(napi_remove_wrap) X(napi_resolve_deferred) X(napi_run_script) \
    X(napi_set_element) X(napi_set_instance_data) X(napi_set_named_property) X(napi_set_property) X(napi_strict_equals) X(napi_throw) \
    X(napi_throw_error) X(napi_throw_range_error) X(napi_throw_type_error) X(napi_type_tag_object) X(napi_typeof) \
    X(napi_unref_threadsafe_function) X(napi_unwrap) X(napi_wrap) X(node_api_create_buffer_from_arraybuffer) \
    X(node_api_create_external_sharedarraybuffer) X(node_api_create_external_string_latin1) X(node_api_create_external_string_utf16) \
    X(node_api_create_object_with_properties) X(node_api_create_property_key_latin1) X(node_api_create_property_key_utf16) \
    X(node_api_create_property_key_utf8) X(node_api_create_sharedarraybuffer) X(node_api_create_syntax_error) \
    X(node_api_get_module_file_name) X(node_api_is_sharedarraybuffer) X(node_api_post_finalizer) X(node_api_set_prototype) \
    X(node_api_symbol_for) X(node_api_throw_syntax_error)

#define NUMBER(name) ASK_##name,
enum { FUNCTIONS(NUMBER) };

typedef uint64_t word;
enum { STACK_BYTES = 256 << 20, GUARD_BYTES = 65536 };
enum { OK = 0, INVALID_ARG = 1, GENERIC_FAILURE = 9, QUEUE_FULL = 15, CLOSING = 16 };

// What goes in: CALL with a function and up to six arguments, or REPLY with the status for the function that asked.
// What comes out: DONE with the result, or ASKS with the number of the function, eleven arguments and the first double.
enum { CALL = 1, REPLY = 2 };
enum { DONE = 0, ASKS = 1 };

static _Thread_local word *frame;
// Where native code stopped, and the top of its stack before that.
static _Thread_local void *native_sp;
// Where the engine waits. Null while no native code runs: a destructor at the end of a thread must not switch.
static _Thread_local void *engine_sp;
static _Thread_local uint32_t last_status;

// Keeps what a called function has to keep, on the stack that is left. Naked: it returns on another stack.
void bless_native_switch(void **left, void *to);
#if defined(__x86_64__)
__asm__(".text\n.globl bless_native_switch\n.hidden bless_native_switch\nbless_native_switch:\n"
        "push %rbp\npush %rbx\npush %r12\npush %r13\npush %r14\npush %r15\n"
        "mov %rsp, (%rdi)\nmov %rsi, %rsp\n"
        "pop %r15\npop %r14\npop %r13\npop %r12\npop %rbx\npop %rbp\nret\n"
        ".globl bless_native_enter\n.hidden bless_native_enter\nbless_native_enter:\n"
        "push %rbp\nmov %rsp, %rbp\nsub $64, %rsp\n"
        "mov %rdi, (%rsp)\nmov %rsi, 8(%rsp)\nmov %rdx, 16(%rsp)\nmov %rcx, 24(%rsp)\nmov %r8, 32(%rsp)\nmov %r9, 40(%rsp)\n"
        "movsd %xmm0, 48(%rsp)\n"
        "mov %eax, %edi\nmov %rsp, %rsi\nlea 16(%rbp), %rdx\nmovsd 48(%rsp), %xmm0\ncall bless_native_ask\nleave\nret\n");
enum { REGISTERS = 6, SAVED_WORDS = 7, RETURN_WORD = 6 };
#define STUB(name) \
    __attribute__((naked, used, visibility("default"))) void name(void) { \
        __asm__("mov %0, %%eax\njmp bless_native_enter" ::"i"(ASK_##name)); \
    }
#elif defined(__aarch64__)
__asm__(".text\n.globl bless_native_switch\n.hidden bless_native_switch\nbless_native_switch:\n"
        "sub sp, sp, #160\n"
        "stp x19, x20, [sp]\nstp x21, x22, [sp, #16]\nstp x23, x24, [sp, #32]\nstp x25, x26, [sp, #48]\nstp x27, x28, [sp, #64]\n"
        "stp x29, x30, [sp, #80]\nstp d8, d9, [sp, #96]\nstp d10, d11, [sp, #112]\nstp d12, d13, [sp, #128]\nstp d14, d15, [sp, #144]\n"
        "mov x9, sp\nstr x9, [x0]\nmov sp, x1\n"
        "ldp x19, x20, [sp]\nldp x21, x22, [sp, #16]\nldp x23, x24, [sp, #32]\nldp x25, x26, [sp, #48]\nldp x27, x28, [sp, #64]\n"
        "ldp x29, x30, [sp, #80]\nldp d8, d9, [sp, #96]\nldp d10, d11, [sp, #112]\nldp d12, d13, [sp, #128]\nldp d14, d15, [sp, #144]\n"
        "add sp, sp, #160\nret\n"
        ".globl bless_native_enter\n.hidden bless_native_enter\nbless_native_enter:\n"
        "stp x29, x30, [sp, #-80]!\nmov x29, sp\n"
        "stp x0, x1, [sp, #16]\nstp x2, x3, [sp, #32]\nstp x4, x5, [sp, #48]\nstp x6, x7, [sp, #64]\n"
        "mov w0, w16\nadd x1, sp, #16\nadd x2, sp, #80\nbl bless_native_ask\nldp x29, x30, [sp], #80\nret\n");
enum { REGISTERS = 8, SAVED_WORDS = 20, RETURN_WORD = 11 };
#define STUB(name) \
    __attribute__((naked, used, visibility("default"))) void name(void) { \
        __asm__("mov w16, %w0\nb bless_native_enter" ::"i"(ASK_##name)); \
    }
#else
#error "native addons need a switch of stacks for this processor"
#endif

FUNCTIONS(STUB)

// Asks the engine, for native code that called a function of Node-API. Most have fewer arguments than are read here.
__attribute__((used, visibility("hidden"), no_sanitize("address"))) word bless_native_ask(uint32_t number, const word *registers, const word *stack, double first) {
    if (!engine_sp) return GENERIC_FAILURE;
    frame[0] = ASKS;
    frame[1] = number;
    for (int i = 0; i < 11; i++) frame[2 + i] = i < REGISTERS ? registers[i] : stack[i - REGISTERS];
    memcpy(&frame[13], &first, 8);
    bless_native_switch(&native_sp, engine_sp);
    return last_status = (uint32_t)frame[1];
}

static word helper(word number, const word *a);

// The first function on a part of the native stack. It never returns. Called functions take what they need of the six
// words; their types differ, so no check of the call.
__attribute__((no_sanitize("function"))) static void begin(void) {
    void *before = native_sp;
    word f = frame[1], a[6];
    memcpy(a, frame + 2, sizeof a);
    // Below the first page there are no functions.
    word result = f < 4096 ? helper(f, a) : ((word(*)(word, word, word, word, word, word))f)(a[0], a[1], a[2], a[3], a[4], a[5]);
    native_sp = before;
    frame[0] = DONE;
    frame[1] = result;
    void *left;
    bless_native_switch(&left, engine_sp);
}

// Whether the C library can load a library. The one in a static build cannot.
int32_t bless_native_supported(void) {
#ifdef __GLIBC__
    return 1;
#else
    return 0;
#endif
}

int64_t bless_native_run(word *words, size_t size) {
    if (size < 14 || !bless_native_supported()) return -1;
    if (!native_sp) {
        // Pages get memory when they are used.
        char *low = mmap(0, STACK_BYTES, PROT_READ | PROT_WRITE, MAP_PRIVATE | MAP_ANONYMOUS | MAP_NORESERVE | MAP_STACK, -1, 0);
        if (low == MAP_FAILED || mprotect(low, GUARD_BYTES, PROT_NONE)) return -1;
        native_sp = low + STACK_BYTES;
    }
    void *to = native_sp;
    frame = words;
    if (words[0] == CALL) {
        last_status = 0;
        // As if `begin` had been called there, and had then called the switch. Native code that waits is above.
        // One word more than the switch pops and returns through, so that the stack it returns on is aligned.
        word *sp = (word *)((word)to & ~(word)15) - 2;
        sp -= SAVED_WORDS + 1;
#if defined(__aarch64__)
        sp -= 2;
        sp = (word *)((word)sp & ~(word)15);
#endif
        memset(sp, 0, SAVED_WORDS * sizeof(word));
        sp[RETURN_WORD] = (word)begin;
        to = sp;
    }
    bless_native_switch(&engine_sp, to);
    engine_sp = 0;
    return (int64_t)words[0];
}

// ---- What other threads bring: calls of thread-safe functions, and work that is done.

// One for each thread of JavaScript. It stays, because other threads may still know it.
struct loop {
    pthread_mutex_t lock;
    int wake;
    struct queue *queues, **queues_end;
    struct work *works, **works_end;
};

// A thread-safe function.
struct queue {
    struct loop *loop;
    struct queue *next;
    pthread_cond_t room;
    void *context, **items;
    size_t first, count, space, limit, users;
    int is_listed, is_closing, is_closed;
};

struct work {
    struct loop *loop;
    struct work *next;
    void (*execute)(void *env, void *data);
    void *env, *data;
    enum { IDLE, WAITING, RUNNING, FINISHED, CANCELLED } state;
};

static _Thread_local struct loop *own_loop;

static struct loop *loop_of_thread(void) {
    if (!own_loop) {
        struct loop *l = calloc(1, sizeof *l);
        if (!l) abort();
        pthread_mutex_init(&l->lock, 0);
        l->wake = eventfd(0, EFD_CLOEXEC | EFD_NONBLOCK);
        l->queues_end = &l->queues;
        l->works_end = &l->works;
        own_loop = l;
    }
    return own_loop;
}

// With the lock.
static void wake(struct loop *l) {
    uint64_t one = 1;
    ssize_t written = write(l->wake, &one, sizeof one);
    (void)written;
}

static void list(struct queue *q) {
    if (q->is_listed || q->is_closed) return;
    q->is_listed = 1;
    q->next = 0;
    *q->loop->queues_end = q;
    q->loop->queues_end = &q->next;
    wake(q->loop);
}

static void free_queue(struct queue *q) {
    pthread_cond_destroy(&q->room);
    free(q->items);
    free(q);
}

// One user less. With the lock, which it gives back.
static void leave(struct queue *q) {
    int is_last = --q->users == 0 && q->is_closed;
    pthread_mutex_unlock(&q->loop->lock);
    if (is_last) free_queue(q);
}

__attribute__((visibility("default"))) uint32_t napi_call_threadsafe_function(struct queue *q, void *data, int is_blocking) {
    pthread_mutex_t *lock = &q->loop->lock;
    pthread_mutex_lock(lock);
    while (q->limit && q->count >= q->limit && !q->is_closing) {
        if (!is_blocking) { pthread_mutex_unlock(lock); return QUEUE_FULL; }
        pthread_cond_wait(&q->room, lock);
    }
    if (q->is_closing) {
        if (!q->users) { pthread_mutex_unlock(lock); return INVALID_ARG; }
        leave(q);
        return CLOSING;
    }
    if (q->count == q->space) {
        size_t space = q->space ? q->space * 2 : 16;
        void **items = malloc(space * sizeof *items);
        if (!items) { pthread_mutex_unlock(lock); return GENERIC_FAILURE; }
        for (size_t i = 0; i < q->count; i++) items[i] = q->items[(q->first + i) % q->space];
        free(q->items);
        q->items = items;
        q->space = space;
        q->first = 0;
    }
    q->items[(q->first + q->count++) % q->space] = data;
    list(q);
    pthread_mutex_unlock(lock);
    return OK;
}

__attribute__((visibility("default"))) uint32_t napi_acquire_threadsafe_function(struct queue *q) {
    pthread_mutex_lock(&q->loop->lock);
    uint32_t status = q->is_closing ? CLOSING : OK;
    if (status == OK) q->users++;
    pthread_mutex_unlock(&q->loop->lock);
    return status;
}

__attribute__((visibility("default"))) uint32_t napi_release_threadsafe_function(struct queue *q, int is_abort) {
    pthread_mutex_lock(&q->loop->lock);
    if (!q->users) { pthread_mutex_unlock(&q->loop->lock); return INVALID_ARG; }
    if ((q->users == 1 || is_abort) && !q->is_closing) {
        if (is_abort) {
            q->is_closing = 1;
            pthread_cond_broadcast(&q->room);
        }
        list(q);
    }
    leave(q);
    return OK;
}

__attribute__((visibility("default"))) uint32_t napi_get_threadsafe_function_context(struct queue *q, void **result) {
    *result = q->context;
    return OK;
}

static struct {
    pthread_mutex_t lock;
    pthread_cond_t more;
    struct work *first, **end;
    size_t threads, idle;
} pool = {PTHREAD_MUTEX_INITIALIZER, PTHREAD_COND_INITIALIZER, 0, &pool.first, 0, 0};

static void finish(struct work *w) {
    struct loop *l = w->loop;
    pthread_mutex_lock(&l->lock);
    w->next = 0;
    *l->works_end = w;
    l->works_end = &w->next;
    wake(l);
    pthread_mutex_unlock(&l->lock);
}

static void *worker(void *unused) {
    pthread_mutex_lock(&pool.lock);
    for (;;) {
        while (!pool.first) {
            pool.idle++;
            pthread_cond_wait(&pool.more, &pool.lock);
            pool.idle--;
        }
        struct work *w = pool.first;
        if (!(pool.first = w->next)) pool.end = &pool.first;
        w->state = RUNNING;
        pthread_mutex_unlock(&pool.lock);
        w->execute(w->env, w->data);
        w->state = FINISHED;
        finish(w);
        pthread_mutex_lock(&pool.lock);
    }
    return unused;
}

static word queue_work(struct work *w, size_t max_threads) {
    pthread_mutex_lock(&pool.lock);
    w->state = WAITING;
    w->next = 0;
    *pool.end = w;
    pool.end = &w->next;
    pthread_t thread;
    if (!pool.idle && pool.threads < max_threads && !pthread_create(&thread, 0, worker, 0)) {
        pthread_detach(thread);
        pool.threads++;
    }
    pthread_cond_signal(&pool.more);
    pthread_mutex_unlock(&pool.lock);
    return OK;
}

static word cancel_work(struct work *w) {
    pthread_mutex_lock(&pool.lock);
    int is_waiting = w->state == WAITING;
    if (is_waiting) {
        struct work **at = &pool.first;
        while (*at != w) at = &(*at)->next;
        if (!(*at = w->next)) pool.end = at;
        w->state = CANCELLED;
    }
    pthread_mutex_unlock(&pool.lock);
    if (is_waiting) finish(w);
    return is_waiting ? OK : GENERIC_FAILURE;
}

// What is next of it, or 0: WORK with it and whether it was cancelled, ITEM with a queue and what somebody put into it, CLOSE with
// a queue that nobody uses any more, or that somebody aborted. `into` has three words.
enum { WORK = 1, ITEM = 2, CLOSE = 3 };
int64_t bless_native_next(word *into, size_t size) {
    struct loop *l = own_loop;
    if (!l || size < 3) return 0;
    int64_t kind = 0;
    pthread_mutex_lock(&l->lock);
    if (l->works) {
        struct work *w = l->works;
        if (!(l->works = w->next)) l->works_end = &l->works;
        into[0] = (word)w;
        into[1] = w->state == CANCELLED;
        w->state = IDLE;
        kind = WORK;
    } else if (l->queues) {
        struct queue *q = l->queues;
        into[0] = (word)q;
        if (q->count && !q->is_closing) {
            into[1] = (word)q->items[q->first];
            q->first = (q->first + 1) % q->space;
            q->count--;
            if (q->limit) pthread_cond_signal(&q->room);
            kind = ITEM;
        }
        if (!q->count || q->is_closing) {
            if (!q->users || q->is_closing) q->is_closing = 1;
            // One that is to be closed comes once more after its last item.
            if (kind == 0 || !q->is_closing) {
                if (!(l->queues = q->next)) l->queues_end = &l->queues;
                q->is_listed = 0;
                if (kind == 0) kind = q->is_closing ? CLOSE : -1;
            }
        }
    } else {
        uint64_t count;
        ssize_t got = read(l->wake, &count, sizeof count);
        (void)got;
    }
    pthread_mutex_unlock(&l->lock);
    return kind;
}

// Nothing goes in any more, and threads that wait for room are told so: the owner may join them next. Answers what is still in it.
static word close_queue(struct queue *q) {
    pthread_mutex_lock(&q->loop->lock);
    q->is_closing = 1;
    pthread_cond_broadcast(&q->room);
    word count = q->count;
    pthread_mutex_unlock(&q->loop->lock);
    return count;
}

// The next item of a queue that is closing: its owner has to free it.
static word drain(struct queue *q) {
    pthread_mutex_lock(&q->loop->lock);
    void *item = 0;
    if (q->count) {
        item = q->items[q->first];
        q->first = (q->first + 1) % q->space;
        q->count--;
    }
    pthread_mutex_unlock(&q->loop->lock);
    return (word)item;
}

static word end_queue(struct queue *q) {
    pthread_mutex_lock(&q->loop->lock);
    q->is_closing = q->is_closed = 1;
    int is_last = !q->users;
    pthread_mutex_unlock(&q->loop->lock);
    if (is_last) free_queue(q);
    return 0;
}

// An old addon says what it is while it loads. The library loads once for all threads, so this stays known by its handle.
struct module { int version; unsigned flags; const char *file; void *start; };
struct library { struct library *next; void *handle; const struct module *module; };
static struct library *libraries;
static pthread_mutex_t libraries_lock = PTHREAD_MUTEX_INITIALIZER;
static _Thread_local const struct module *registered;

__attribute__((visibility("default"))) void napi_module_register(const struct module *module) { registered = module; }

static word open_library(const char *path) {
    registered = 0;
    void *handle = dlopen(path, RTLD_LAZY);
    struct library *l = handle && registered ? malloc(sizeof *l) : 0;
    if (l) {
        pthread_mutex_lock(&libraries_lock);
        *l = (struct library){libraries, handle, registered};
        libraries = l;
        pthread_mutex_unlock(&libraries_lock);
    }
    return (word)handle;
}

// What an old addon starts with, 1 when it has nothing to start, or 0.
static word start_of(void *handle) {
    pthread_mutex_lock(&libraries_lock);
    struct library *l = libraries;
    while (l && l->handle != handle) l = l->next;
    pthread_mutex_unlock(&libraries_lock);
    return !l ? 0 : l->module->start ? (word)l->module->start : 1;
}

// The functions that Blood calls by their number. They run on the native stack too, as what runs while a library loads does.
enum { OPEN = 1, SYMBOL, ERROR, START, ALLOCATE, FREE, MAKE_QUEUE, CLOSE_QUEUE, DRAIN, END_QUEUE, MAKE_WORK, QUEUE_WORK, CANCEL_WORK };
static word helper(word number, const word *a) {
    switch (number) {
    case OPEN: return open_library((const char *)a[0]);
    case SYMBOL: return (word)dlsym((void *)a[0], (const char *)a[1]);
    case ERROR: return (word)dlerror();
    case START: return start_of((void *)a[0]);
    case ALLOCATE: return (word)calloc(1, a[0]);
    case FREE: free((void *)a[0]); return 0;
    case MAKE_QUEUE: {
        struct queue *q = calloc(1, sizeof *q);
        if (!q) return 0;
        pthread_cond_init(&q->room, 0);
        q->loop = loop_of_thread();
        q->limit = a[0];
        q->users = a[1];
        q->context = (void *)a[2];
        return (word)q;
    }
    case CLOSE_QUEUE: return close_queue((struct queue *)a[0]);
    case DRAIN: return drain((struct queue *)a[0]);
    case END_QUEUE: return end_queue((struct queue *)a[0]);
    case MAKE_WORK: {
        struct work *w = calloc(1, sizeof *w);
        if (!w) return 0;
        w->loop = loop_of_thread();
        w->execute = (void (*)(void *, void *))a[0];
        w->env = (void *)a[1];
        w->data = (void *)a[2];
        return (word)w;
    }
    case QUEUE_WORK: return queue_work((struct work *)a[0], a[1]);
    case CANCEL_WORK: return cancel_work((struct work *)a[0]);
    }
    return 0;
}

// ---- The rest.

__attribute__((visibility("default"), noreturn)) void napi_fatal_error(const char *where, size_t where_size, const char *what, size_t what_size) {
    if (!where) where = "", where_size = 0;
    if (!what) what = "", what_size = 0;
    if (where_size == SIZE_MAX) where_size = strlen(where);
    if (what_size == SIZE_MAX) what_size = strlen(what);
    fprintf(stderr, "FATAL ERROR: %.*s %.*s\n", (int)where_size, where, (int)what_size, what);
    abort();
}

struct error_info { const char *message; void *reserved; uint32_t engine_code; uint32_t status; };
__attribute__((visibility("default"))) uint32_t napi_get_last_error_info(void *env, const struct error_info **result) {
    static const char *const messages[] = {
        0, "Invalid argument", "An object was expected", "A string was expected", "A string or symbol was expected", "A function was expected",
        "A number was expected", "A boolean was expected", "An array was expected", "Unknown failure", "An exception is pending",
        "The async work item was cancelled", "napi_escape_handle already called on scope", "Invalid handle scope usage", "Invalid callback scope usage",
        "Thread-safe function queue is full", "Thread-safe function handle is closing", "A bigint was expected", "A date was expected",
        "An arraybuffer was expected", "A detachable arraybuffer was expected", "Main thread would deadlock", "External buffers are not allowed",
        "Cannot run JavaScript",
    };
    static _Thread_local struct error_info info;
    if (!env || !result) return INVALID_ARG;
    info.status = last_status;
    info.message = last_status < sizeof messages / sizeof *messages ? messages[last_status] : 0;
    *result = &info;
    return OK;
}

void bless_native_read(word from, uint8_t *into, size_t size) { if (size) memcpy(into, (const void *)from, size); }
void bless_native_write(word to, const uint8_t *from, size_t size) { if (size) memcpy((void *)to, from, size); }
// A word, and the lowest bytes of one: both processors are little-endian.
word bless_native_get(word from) { word value; memcpy(&value, (const void *)from, sizeof value); return value; }
void bless_native_put(word to, word value, uint32_t size) { memcpy((void *)to, &value, size); }
word bless_native_address(const uint8_t *of, size_t size) { return size ? (word)of : 0; }

// Of a text that ends with a zero, in units of one or two bytes.
size_t bless_native_length(word text, uint32_t unit) {
    size_t n = 0;
    if (unit == 1) return strlen((const char *)text);
    while (((const uint16_t *)text)[n]) n++;
    return n;
}

// A descriptor that is readable when `bless_native_next` has something.
int32_t bless_native_wake(void) { return loop_of_thread()->wake; }

// At the end of a thread.
void bless_native_end(void) {
    // No native code runs any more, so this is the top.
    if (native_sp) munmap((char *)native_sp - STACK_BYTES, STACK_BYTES);
    native_sp = 0;
}
