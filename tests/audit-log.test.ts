import { describe, it, expect } from "vitest";
import { sanitizeState, recordAuditLog, getInMemoryAuditBuffer } from "../src/modules/audit/audit-logger";

describe("Milestone 2: Audit Trail & Data Sanitization Tests", () => {
  it("strictly redacts passwords, tokens, and secrets from audit state", () => {
    const sensitivePayload = {
      userId: "usr-123",
      username: "bendahara_test",
      password: "PlainTextPassword123!",
      passwordHash: "salt:hash123",
      sessionToken: "session_token_xyz",
      secret: "api_secret_456",
      auth_secret: "jwt_secret_789",
      amount: 1500000,
      description: "Pembelian Sound System",
      nested: {
        token: "nested_token",
        private_key: "nested_key",
        normalKey: "safeValue",
      },
    };

    const sanitized = sanitizeState(sensitivePayload);

    expect(sanitized).not.toBeNull();
    expect(sanitized?.password).toBe("[REDACTED_SECRET]");
    expect(sanitized?.passwordHash).toBe("[REDACTED_SECRET]");
    expect(sanitized?.sessionToken).toBe("[REDACTED_SECRET]");
    expect(sanitized?.secret).toBe("[REDACTED_SECRET]");
    expect(sanitized?.auth_secret).toBe("[REDACTED_SECRET]");

    const nested = sanitized?.nested as Record<string, unknown>;
    expect(nested.token).toBe("[REDACTED_SECRET]");
    expect(nested.private_key).toBe("[REDACTED_SECRET]");
    expect(nested.normalKey).toBe("safeValue");

    expect(sanitized?.userId).toBe("usr-123");
    expect(sanitized?.amount).toBe(1500000);
    expect(sanitized?.description).toBe("Pembelian Sound System");
  });

  it("handles null or undefined state gracefully", () => {
    expect(sanitizeState(null)).toBeNull();
    expect(sanitizeState(undefined)).toBeNull();
  });

  it("records sanitized audit log into fallback buffer without hanging on offline DB", async () => {
    await recordAuditLog({
      actorUserId: "USR-TEST-AUDIT",
      actionType: "STABILIZATION_TEST",
      targetTable: "audit_logs",
      targetId: "AUD-TST-01",
      newState: { password: "secret", amount: 50000 },
      executionStatus: "SUCCESS",
    });

    const buf = getInMemoryAuditBuffer();
    const latest = buf.find((b) => b.targetId === "AUD-TST-01");
    expect(latest).toBeDefined();
    expect((latest?.newState as Record<string, unknown>)?.password).toBe("[REDACTED_SECRET]");
  });
});
