// What the host answers, and how a program hears that something was refused.

const _isRefusal = (answer: unknown): answer is HostRefusal => typeof answer === "object" && answer !== null && "code" in answer;

const _moduleError = ({ code, message }: HostRefusal, from?: string): Error => {
  const error = code === "ERR_INVALID_TYPESCRIPT_SYNTAX" ? new SyntaxError(message) : new Error(message);
  if (code === "MODULE_NOT_FOUND") {
    error.message += `\nRequire stack:\n- ${from}`;
    Object.assign(error, { requireStack: [from] });
  }
  return Object.assign(error, { code });
};

const _askModule = (operation: "resolve" | "format" | "strip" | "source", ...args: unknown[]): string => {
  const answer = __bless_module(operation, ...args);
  if (_isRefusal(answer)) throw _moduleError(answer, args[1] as string);
  return answer as string;
};

const _readFile = (path: string): string => {
  const bytes = __bless_file(null, "read", path);
  if (_isRefusal(bytes)) throw Object.assign(new Error(`${bytes.code}: cannot read '${path}'`), { code: bytes.code, syscall: "open", path });
  return new TextDecoder().decode(bytes as Uint8Array);
};
