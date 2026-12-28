#!/usr/bin/env python3
"""terminal.py PROGRAM...: runs it in a terminal of 30 columns and prints all that it wrote there. The program asks for things
in lines on descriptor 3, and hears back when they are done: `type KEYS`, `size COLUMNS`, `mode`, and `stop` for Ctrl+Z."""
import fcntl, json, os, pty, select, signal, socket, struct, subprocess, sys, termios, time


def resize(columns):
    fcntl.ioctl(ours, termios.TIOCSWINSZ, struct.pack("HHHH", 24, columns, 0, 0))


def mode():
    now = termios.tcgetattr(ours)
    return f"lines {bool(now[3] & termios.ICANON)}, echo {bool(now[3] & termios.ECHO)}, signals {bool(now[3] & termios.ISIG)}, output {now[1] & termios.OPOST}"


def answer(what, given):
    if what == "type":
        os.write(ours, json.loads(given).encode())
    elif what == "size":
        resize(int(given))
    elif what == "stop":
        os.write(ours, b"\x1a")
    return mode() if what == "mode" else "done"


def own_terminal():
    os.setsid()
    fcntl.ioctl(0, termios.TIOCSCTTY, 0)
    os.dup2(side.fileno(), 3)


ours, theirs = pty.openpty()
asking, side = socket.socketpair()
resize(30)
env = {"PATH": os.environ["PATH"], "HOME": os.environ["HOME"], "LANG": "C.UTF-8", "TERM": "xterm", "NODE_NO_WARNINGS": "1"}
child = subprocess.Popen(sys.argv[1:], stdin=theirs, stdout=theirs, stderr=theirs, preexec_fn=own_terminal, pass_fds=[3], env=env)
os.close(theirs)
side.close()
seen, end = b"", time.time() + 20
while time.time() < end:
    ready = select.select([ours, asking], [], [], 1)[0]
    if ours in ready:
        try:
            seen += os.read(ours, 65536)
        except OSError:
            break
    elif asking in ready:
        what, _, given = asking.recv(4096).decode().strip().partition(" ")
        if what:
            asking.sendall(answer(what, given).encode())
        if what == "stop":
            # The system does not stop a program without a shell, so it is only given what it gives the shell.
            time.sleep(0.2)
            seen += f"[for the shell: {mode()}]".encode()
            os.kill(child.pid, signal.SIGCONT)
after = mode()
if child.poll() is None and time.time() >= end:
    child.kill()
print(json.dumps(seen.decode(), ensure_ascii=False).replace("\\n", "\\n\n"), child.wait(), after)
