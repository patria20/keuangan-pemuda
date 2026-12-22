import { prisma } from "@/lib/prisma";
import { logger } from "@/lib/logger";

export interface AuditEntryInput {
  actorUserId?: string | null;
  actorTelegramId?: string | null;
  actionType: string;
  targetTable: string;
  targetId?: string | null;
  previousState?: Record<string, unknown> | null;
  newState?: Record<string, unknown> | null;
  executionStatus: "SUCCESS" | "FAILED" | "BLOCKED";
  clientIp?: string | null;
  correlationId?: string | null;
}

const REDACTED_KEYS = new Set([
  "password",
  "passwordHash",
  "password_hash",
  "token",
  "sessionToken",
  "session_token",
  "secret",
  "auth_secret",
  "private_key",
  "privateKey",
  "otp",
]);

const globalAuditState = globalThis as unknown as {
  __cfDbAuditCooldownUntil?: number;
  __cfMemoryAuditBuffer?: Array<AuditEntryInput & { timestamp: string }>;
};

const DB_COOLDOWN_MS = 60_000;

/**
 * Sanitizes state objects to strictly prevent logging of passwords, tokens, or credentials
 */
export function sanitizeState(
  data: Record<string, unknown> | null | undefined
): Record<string, unknown> | null {
  if (!data || typeof data !== "object") return null;

  const sanitized: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(data)) {
    if (REDACTED_KEYS.has(key) || REDACTED_KEYS.has(key.toLowerCase())) {
      sanitized[key] = "[REDACTED_SECRET]";
    } else if (value && typeof value === "object" && !Array.isArray(value)) {
      sanitized[key] = sanitizeState(value as Record<string, unknown>);
    } else {
      sanitized[key] = value;
    }
  }

  return sanitized;
}

function shouldAttemptDatabaseWrite(): boolean {
  if (!process.env.DATABASE_URL) return false;

  // Never hammer development/production DB during Vitest unless an isolated TEST_DATABASE_URL is configured
  if (process.env.VITEST === "true" && !process.env.TEST_DATABASE_URL) {
    return false;
  }

  const cooldownUntil = globalAuditState.__cfDbAuditCooldownUntil ?? 0;
  return Date.now() >= cooldownUntil;
}

export function getInMemoryAuditBuffer(): Array<AuditEntryInput & { timestamp: string }> {
  return [...(globalAuditState.__cfMemoryAuditBuffer ?? [])];
}

/**
 * Appends an immutable forensic audit log record to PostgreSQL (when reachable)
 * and always records to structured audit log + in-memory fallback buffer.
 */
export async function recordAuditLog(entry: AuditEntryInput): Promise<void> {
  const sanitizedPrev = sanitizeState(entry.previousState);
  const sanitizedNew = sanitizeState(entry.newState);

  if (!globalAuditState.__cfMemoryAuditBuffer) {
    globalAuditState.__cfMemoryAuditBuffer = [];
  }
  globalAuditState.__cfMemoryAuditBuffer.unshift({
    ...entry,
    previousState: sanitizedPrev,
    newState: sanitizedNew,
    timestamp: new Date().toISOString(),
  });
  if (globalAuditState.__cfMemoryAuditBuffer.length > 500) {
    globalAuditState.__cfMemoryAuditBuffer.pop();
  }

  if (shouldAttemptDatabaseWrite()) {
    try {
      await prisma.auditLog.create({
        data: {
          actorUserId: entry.actorUserId,
          actorTelegramId: entry.actorTelegramId,
          actionType: entry.actionType,
          targetTable: entry.targetTable,
          targetId: entry.targetId,
          previousState: (sanitizedPrev as any) ?? undefined,
          newState: (sanitizedNew as any) ?? undefined,
          executionStatus: entry.executionStatus,
          clientIp: entry.clientIp,
          correlationId: entry.correlationId,
        },
      });
    } catch (err: any) {
      const msg = String(err?.message || "");
      const isConnError =
        msg.includes("Can't reach database server") ||
        msg.includes("ECONNREFUSED") ||
        msg.includes("P1001");

      if (isConnError) {
        // Activate 60s circuit-breaker cooldown to avoid repeated TCP connection timeouts
        globalAuditState.__cfDbAuditCooldownUntil = Date.now() + DB_COOLDOWN_MS;
      }

      logger.error("Failed to write database audit log (fallback active)", "AUDIT_LOGGER", {
        actionType: entry.actionType,
        targetTable: entry.targetTable,
        error: msg,
      });
    }
  }

  logger.info(
    `AUDIT: [${entry.actionType}] on [${entry.targetTable}] -> ${entry.executionStatus}`,
    "AUDIT",
    {
      targetId: entry.targetId,
      actorUserId: entry.actorUserId,
    }
  );
}
