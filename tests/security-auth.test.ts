import { describe, it, expect } from "vitest";
import { hashPassword, verifyPassword } from "../src/modules/auth/password";
import { generateSessionToken, calculateSessionExpiry, getSessionCookieOptions } from "../src/modules/auth/session";
import { Role } from "@prisma/client";
import { Permission, hasPermission, assertPermission, ROLE_PERMISSIONS } from "../src/modules/auth/rbac";
import { checkRateLimit, clearRateLimit } from "../src/modules/auth/rate-limiter";

describe("Milestone 2: Security & Authentication Tests", () => {
  describe("Password Hashing (scrypt / OWASP)", () => {
    it("hashes and verifies correct password", async () => {
      const password = "SuperSecretPassword123!";
      const hash = await hashPassword(password);

      expect(hash).toContain(":");
      expect(hash.split(":")[0].length).toBe(32); // 16 bytes hex salt

      const isMatch = await verifyPassword(password, hash);
      expect(isMatch).toBe(true);
    });

    it("rejects incorrect password", async () => {
      const hash = await hashPassword("CorrectPassword123!");
      const isMatch = await verifyPassword("WrongPassword456!", hash);
      expect(isMatch).toBe(false);
    });
  });

  describe("Session Management & Secure Cookie", () => {
    it("generates 64-character hex session token", () => {
      const token = generateSessionToken();
      expect(token).toHaveLength(64);
    });

    it("calculates session expiration within expected time window", () => {
      const expiry = calculateSessionExpiry(12);
      const diffHours = (expiry.getTime() - Date.now()) / (1000 * 60 * 60);
      expect(Math.round(diffHours)).toBe(12);
    });

    it("enforces HttpOnly, SameSite=Lax, and Path=/", () => {
      const expiry = calculateSessionExpiry(12);
      const cookie = getSessionCookieOptions(expiry);

      expect(cookie.httpOnly).toBe(true);
      expect(cookie.sameSite).toBe("lax");
      expect(cookie.path).toBe("/");
      expect(cookie.maxAge).toBeGreaterThan(0);
    });
  });

  describe("Role-Based Access Control (RBAC) - 8 Explicit Roles", () => {
    it("configures all 8 explicit roles in permission matrix", () => {
      const configuredRoles = Object.keys(ROLE_PERMISSIONS);
      expect(configuredRoles).toContain(Role.SUPER_ADMIN);
      expect(configuredRoles).toContain(Role.SYSTEM_ADMIN);
      expect(configuredRoles).toContain(Role.TREASURER);
      expect(configuredRoles).toContain(Role.DEPUTY_TREASURER);
      expect(configuredRoles).toContain(Role.AUDITOR);
      expect(configuredRoles).toContain(Role.PASTOR);
      expect(configuredRoles).toContain(Role.RECORDER);
      expect(configuredRoles).toContain(Role.MEMBER);
    });

    it("authorizes Super Admin with all permissions", () => {
      expect(hasPermission(Role.SUPER_ADMIN, Permission.MANAGE_SYSTEM)).toBe(true);
      expect(hasPermission(Role.SUPER_ADMIN, Permission.APPROVE_EXPENSE_TIER3)).toBe(true);
      expect(hasPermission(Role.SUPER_ADMIN, Permission.MANAGE_COA)).toBe(true);
    });

    it("enforces Separation of Duties between Treasurer, Pastor, and Member", () => {
      // Treasurer can approve Tier 2 (< Rp 5jt) but NOT Tier 3 (> Rp 5jt)
      expect(hasPermission(Role.TREASURER, Permission.APPROVE_EXPENSE_TIER2)).toBe(true);
      expect(hasPermission(Role.TREASURER, Permission.APPROVE_EXPENSE_TIER3)).toBe(false);

      // Pastor can approve Tier 3
      expect(hasPermission(Role.PASTOR, Permission.APPROVE_EXPENSE_TIER3)).toBe(true);

      // Member cannot create income, manage COA, or view full audit logs
      expect(hasPermission(Role.MEMBER, Permission.CREATE_INCOME)).toBe(false);
      expect(hasPermission(Role.MEMBER, Permission.MANAGE_COA)).toBe(false);
      expect(hasPermission(Role.MEMBER, Permission.VIEW_AUDIT_LOGS)).toBe(false);
      expect(hasPermission(Role.MEMBER, Permission.VIEW_MEMBER_FINANCE_SELF)).toBe(true);

      // Auditor is strictly read-only
      expect(hasPermission(Role.AUDITOR, Permission.VIEW_AUDIT_LOGS)).toBe(true);
      expect(hasPermission(Role.AUDITOR, Permission.VIEW_FINANCIAL_REPORTS)).toBe(true);
      expect(hasPermission(Role.AUDITOR, Permission.CREATE_INCOME)).toBe(false);
      expect(hasPermission(Role.AUDITOR, Permission.TRANSFER_CASH_BANK)).toBe(false);
    });

    it("assertPermission throws exception on forbidden access", () => {
      expect(() => {
        assertPermission(Role.MEMBER, Permission.MANAGE_SYSTEM);
      }).toThrow(/Akses Ditolak/);
    });
  });

  describe("Rate Limiting & Brute Force Lockout", () => {
    it("allows requests within threshold and blocks excess attempts", () => {
      const testIp = "test_rate_ip_1";
      clearRateLimit(testIp);

      const opts = { maxAttempts: 3, windowSeconds: 60, blockSeconds: 120 };

      // Attempts 1 to 3: Allowed
      expect(checkRateLimit(testIp, opts).success).toBe(true);
      expect(checkRateLimit(testIp, opts).success).toBe(true);
      expect(checkRateLimit(testIp, opts).success).toBe(true);

      // Attempt 4: Blocked
      const fourth = checkRateLimit(testIp, opts);
      expect(fourth.success).toBe(false);
      expect(fourth.isBlocked).toBe(true);
      expect(fourth.remaining).toBe(0);

      clearRateLimit(testIp);
    });
  });
});
