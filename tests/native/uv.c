// The few functions of libuv that the addons of Node's suites use to have threads and time.
#include <pthread.h>
#include <stdlib.h>
#include <time.h>
#include <unistd.h>
#include "uv.h"

struct start { void (*run)(void *); void *data; };
static void *begin(void *of) {
    struct start start = *(struct start *)of;
    free(of);
    start.run(start.data);
    return 0;
}
int uv_thread_create(uv_thread_t *thread, void (*run)(void *), void *data) {
    struct start *start = malloc(sizeof *start);
    *start = (struct start){run, data};
    return pthread_create(thread, 0, begin, start);
}
int uv_thread_join(uv_thread_t *thread) { return pthread_join(*thread, 0); }
void uv_sleep(unsigned int ms) { usleep(ms * 1000); }
uint64_t uv_hrtime(void) {
    struct timespec now;
    clock_gettime(CLOCK_MONOTONIC, &now);
    return (uint64_t)now.tv_sec * 1000000000 + (uint64_t)now.tv_nsec;
}
