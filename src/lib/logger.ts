// Architected by Ayman Dakir (aymandakir) – 2025-12
// Production logging utility

type LogLevel = "info" | "warn" | "error" | "debug";

interface LogContext {
  userId?: string;
  organizationId?: string;
  action?: string;
  [key: string]: unknown; // Allow any additional fields
}

class Logger {
  private formatMessage(level: LogLevel, message: string, context?: LogContext): string {
    const timestamp = new Date().toISOString();
    const contextStr = context
      ? ` [${Object.entries(context)
          .map(([k, v]) => `${k}=${typeof v === "object" ? JSON.stringify(v) : v}`)
          .join(", ")}]`
      : "";
    return `[${timestamp}] [${level.toUpperCase()}] ${message}${contextStr}`;
  }

  info(message: string, context?: LogContext): void {
    if (process.env.NODE_ENV !== "production") {
      console.log(this.formatMessage("info", message, context));
    }
    // In production, you might want to send to a logging service
    // e.g., Sentry, LogRocket, Datadog, etc.
  }

  warn(message: string, context?: LogContext): void {
    console.warn(this.formatMessage("warn", message, context));
    // In production, send to error tracking service
  }

  error(message: string, error?: Error | unknown, context?: LogContext): void {
    const errorMessage =
      error instanceof Error
        ? `${message}: ${error.message}\n${error.stack}`
        : `${message}: ${JSON.stringify(error)}`;
    console.error(this.formatMessage("error", errorMessage, context));
    // In production, send to error tracking service (e.g., Sentry)
  }

  debug(message: string, context?: LogContext): void {
    if (process.env.NODE_ENV === "development") {
      console.debug(this.formatMessage("debug", message, context));
    }
  }
}

export const logger = new Logger();

