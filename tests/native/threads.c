// What other threads bring: thread-safe functions and async work, with blocking and not,
// closing and aborting, and cancelling. Answers to `bless_native_run` come from the `on`
// function of each `call`: the statuses it sets are arbitrary, the arguments it sees are not.
#include <assert.h>
#include <stdint.h>
#include <stdio.h>
#include <pthread.h>
#include <unistd.h>
#include <string.h>

typedef uint64_t word;
int64_t bless_native_run(word *, size_t);
int64_t bless_native_next(word *, size_t);
int32_t bless_native_wake(void);
void bless_native_end(void);

// The stubs under test, by their number in `bless_native_ask`.
uint32_t napi_create_double(void *, double, void **);
uint32_t napi_define_class(void *, word, word, word, word, word, word, word);
uint32_t napi_create_threadsafe_function(void *, word, word, word, word, word, word, word, word, word, void **);
uint32_t napi_call_function(word);

// The helpers under test, by their number in `helper`.
enum { MAKE_QUEUE = 7, CLOSE_QUEUE, DRAIN, END_QUEUE, MAKE_WORK, QUEUE_WORK, CANCEL_WORK };

uint32_t napi_call_threadsafe_function(void *, void *, int);
uint32_t napi_release_threadsafe_function(void *, int);
uint32_t napi_acquire_threadsafe_function(void *);

// Calls `napi_call_function` from native code: outside `run` it must fail, on it the answer decides.
static word leaf(word a) { return napi_call_function(a) + 1; }

static double keep;

// Takes six numbers, asks three functions with eleven arguments at most, and keeps its double.
static word probe(word a, word b, word c, word d, word e, word f) {
    double x = 1.5 * (double)a;
    keep = x;
    void *r;
    word s = 0;
    assert(napi_create_double((void *)7, 2.25, &r) == 3);
    assert(napi_define_class((void *)1, 2, 3, 4, 5, 6, 70, 80) == 4);
    assert(napi_create_threadsafe_function((void *)1, 2, 3, 4, 5, 6, 7, 8, 9, 10, (void *)11) == 5);
    assert(x == 1.5 * (double)a);
    return a + b + c + d + e + f + s;
}

// Runs `fn` with six arguments until it is done, answering every ask with `on`.
static word call(word fn, word *a, int (*on)(word *, word *)) {
    word f[16] = {1, fn};
    memcpy(f + 2, a, 48);
    int64_t r;
    while ((r = bless_native_run(f, 16)) == 1) {
        word s;
        on(f, &s);
        f[0] = 2;
        f[1] = s;
    }
    assert(r == 0);
    return f[1];
}

static int seen;

// The three asks of `probe`, with their registers, stack words and double.
static int on1(word *f, word *s) {
    double d;
    memcpy(&d, f + 13, 8);
    if (seen == 0) {
        assert(f[2] == 7 && d == 2.25);
        *s = 3;
    }
    if (seen == 1) {
        assert(f[8] == 70 && f[9] == 80);
        *s = 4;
    }
    if (seen == 2) {
        for (int i = 0; i < 11; i++) assert(f[2 + i] == (word)(i + 1));
        *s = 5;
    }
    seen++;
    return 0;
}

static int depth;
// ThreadSanitizer notes calls on a stack of its own, with less room.
#if __has_feature(thread_sanitizer)
enum { DEEP = 2000 };
#else
enum { DEEP = 20000 };
#endif

// Answers `leaf` with a call of `leaf` again, so many runs deep on one stack below the other.
static int on2(word *f, word *s) {
    word a[6] = {f[2] - 1};
    if (++depth < DEEP) *s = (uint32_t)call((word)leaf, a, on2);
    else *s = 0;
    return 0;
}

// Puts 5000 items, blocking when the queue is full, then gives up its reference.
static void *pusher(void *q) {
    for (word i = 1; i <= 5000; i++) assert(napi_call_threadsafe_function(q, (void *)i, 1) == 0);
    napi_release_threadsafe_function(q, 0);
    return 0;
}

// Runs on the pool: no engine runs there, so calling JavaScript fails.
static void work(void *e, void *d) {
    (void)e;
    assert(napi_call_function(1) == 9);
    __atomic_add_fetch((int *)d, 1, 5);
}

// Nothing may ask.
static int none(word *f, word *s) {
    (void)f;
    (void)s;
    assert(0);
    return 0;
}

int main(void) {
    // Arguments, registers, stack words and the double arrive.
    word a[6] = {1, 2, 3, 4, 5, 6};
    assert(call((word)probe, a, on1) == 21);
    assert(seen == 3);

    // Nested calls end in order.
    word b[6] = {5};
    assert(call((word)leaf, b, on2) == DEEP);

    // Twenty rounds of four pushers: every item arrives once.
    for (int round = 0; round < 20; round++) {
        word m[6] = {8, 4, 99};
        word q = call(MAKE_QUEUE, m, none);
        pthread_t t[4];
        for (int i = 0; i < 4; i++) pthread_create(t + i, 0, pusher, (void *)q);
        word into[3];
        long got = 0;
        for (;;) {
            int64_t k = bless_native_next(into, 3);
            if (k == 2) got++;
            else if (k == 3) break;
            else if (k == 0) usleep(1);
        }
        assert(got == 20000);
        for (int i = 0; i < 4; i++) pthread_join(t[i], 0);
        word e[6] = {q};
        call(END_QUEUE, e, none);
    }

    // A queue of two: the third does not fit, an abort closes, the rest is drained.
    {
        word m[6] = {2, 2, 0};
        word q = call(MAKE_QUEUE, m, none);
        assert(napi_call_threadsafe_function((void *)q, (void *)5, 0) == 0);
        assert(napi_call_threadsafe_function((void *)q, (void *)6, 0) == 0);
        assert(napi_call_threadsafe_function((void *)q, (void *)7, 0) == 15);
        assert(napi_release_threadsafe_function((void *)q, 1) == 0);
        assert(napi_acquire_threadsafe_function((void *)q) == 16);
        word into[3];
        assert(bless_native_next(into, 3) == 3);
        word e[6] = {q};
        assert(call(DRAIN, e, none) == 5 && call(DRAIN, e, none) == 6 && call(CLOSE_QUEUE, e, none) == 0);
        call(END_QUEUE, e, none);
        // The queue closes with its last user gone: this frees it.
        assert(napi_call_threadsafe_function((void *)q, 0, 1) == 16);
    }

    // A thousand works on four threads, the last hundred cancelled: what ran counts, the rest was cancelled.
    int n = 0;
    word w[1000];
    for (int i = 0; i < 1000; i++) {
        word m[6] = {(word)work, 0, (word)&n};
        w[i] = call(MAKE_WORK, m, none);
        word z[6] = {w[i], 4};
        assert(call(QUEUE_WORK, z, none) == 0);
    }
    int cancelled = 0;
    for (int i = 900; i < 1000; i++) {
        word z[6] = {w[i]};
        cancelled += call(CANCEL_WORK, z, none) == 0;
    }
    int done = 0, was = 0;
    word into[3];
    while (done < 1000) {
        if (bless_native_next(into, 3) == 1) {
            done++;
            was += into[1];
        } else usleep(10);
    }
    assert(was == cancelled && n == 1000 - cancelled);

    bless_native_end();
    assert(napi_call_function(1) == 9);
    printf("all right, %d cancelled\n", cancelled);
}
