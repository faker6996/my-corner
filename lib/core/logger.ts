type Level = "debug" | "info" | "warn" | "error";

const order: Record<Level, number> = { debug: 10, info: 20, warn: 30, error: 40 };
const minLevel: Level = process.env.NODE_ENV === "production" ? "info" : "debug";

function log(level: Level, scope: string, message: unknown, meta?: unknown) {
  if (order[level] < order[minLevel]) return;
  const line = `[${new Date().toISOString()}] ${level.toUpperCase()} ${scope}: ${message instanceof Error ? message.message : String(message)}`;
  const out = level === "error" ? console.error : level === "warn" ? console.warn : console.log;
  if (meta !== undefined) out(line, meta);
  else out(line);
}

export const logger = {
  debug: (scope: string, message: unknown, meta?: unknown) => log("debug", scope, message, meta),
  info: (scope: string, message: unknown, meta?: unknown) => log("info", scope, message, meta),
  warn: (scope: string, message: unknown, meta?: unknown) => log("warn", scope, message, meta),
  error: (scope: string, message: unknown, meta?: unknown) => log("error", scope, message, meta),
};
