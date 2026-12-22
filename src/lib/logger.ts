type LogLevel = "INFO" | "WARN" | "ERROR" | "DEBUG";

interface LogPayload {
  level: LogLevel;
  message: string;
  context?: string;
  data?: Record<string, unknown>;
  timestamp: string;
}

function log(level: LogLevel, message: string, context?: string, data?: Record<string, unknown>) {
  const payload: LogPayload = {
    level,
    message,
    context: context || "APP",
    data,
    timestamp: new Date().toISOString(),
  };

  const formatted = `[${payload.timestamp}] [${payload.level}] [${payload.context}]: ${payload.message}`;

  if (level === "ERROR") {
    console.error(formatted, payload.data || "");
  } else if (level === "WARN") {
    console.warn(formatted, payload.data || "");
  } else {
    console.log(formatted, payload.data || "");
  }
}

export const logger = {
  info: (message: string, context?: string, data?: Record<string, unknown>) => log("INFO", message, context, data),
  warn: (message: string, context?: string, data?: Record<string, unknown>) => log("WARN", message, context, data),
  error: (message: string, context?: string, data?: Record<string, unknown>) => log("ERROR", message, context, data),
  debug: (message: string, context?: string, data?: Record<string, unknown>) => log("DEBUG", message, context, data),
};
