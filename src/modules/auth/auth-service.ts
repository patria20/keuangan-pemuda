/**
 * Authentication & User Governance Service
 * Church Finance Intelligence Platform
 *
 * Implements:
 * - Secure scrypt password hashing & constant-time verification
 * - Signed session tokens & revocation registry
 * - Brute-force rate limiting & lockout
 * - User CRUD & Role assignment (synced with 8 RBAC roles)
 * - Dual-mode persistence (PostgreSQL via Prisma when online + deterministic memory store)
 */

import * as crypto from "crypto";
import { Role } from "@prisma/client";
import { hashPassword, verifyPassword } from "./password";
import { checkRateLimit, clearRateLimit } from "./rate-limiter";
import { recordAuditLog } from "@/modules/audit/audit-logger";
import { generateSessionToken, calculateSessionExpiry } from "./session";
import { prisma } from "@/lib/prisma";

export interface PlatformUser {
  id: string;
  username: string;
  email: string;
  fullName: string;
  role: Role;
  department: string;
  phoneNumber?: string;
  telegramUserId?: string;
  isActive: boolean;
  failedAttempts: number;
  lockedUntil?: string | null;
  lastLoginAt?: string | null;
  createdAt: string;
}

interface InternalUserRecord extends PlatformUser {
  passwordHash: string;
}

export interface ActiveSessionRecord {
  sessionToken: string;
  userId: string;
  username: string;
  fullName: string;
  role: Role;
  department: string;
  expiresAt: string;
  createdAt: string;
  ipAddress?: string;
}

// HMAC signing secret derived from AUTH_SECRET (never logged)
function getSigningKey(): string {
  return (
    process.env.AUTH_SECRET ||
    "church_finance_dev_signing_key_do_not_use_in_prod_without_env"
  );
}

export function signSessionToken(rawToken: string): string {
  const sig = crypto
    .createHmac("sha256", getSigningKey())
    .update(rawToken)
    .digest("hex");
  return `${rawToken}.${sig}`;
}

export function verifySignedSessionToken(signedToken: string): string | null {
  const parts = signedToken.split(".");
  if (parts.length !== 2) return null;
  const [rawToken, providedSig] = parts;
  if (!rawToken || !providedSig) return null;

  const expectedSig = crypto
    .createHmac("sha256", getSigningKey())
    .update(rawToken)
    .digest("hex");

  try {
    const a = Buffer.from(providedSig, "hex");
    const b = Buffer.from(expectedSig, "hex");
    if (a.length !== b.length) return null;
    if (!crypto.timingSafeEqual(a, b)) return null;
    return rawToken;
  } catch {
    return null;
  }
}

function hashSyncInitial(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const key = crypto.scryptSync(password, salt, 64);
  return `${salt}:${key.toString("hex")}`;
}

// Persist global stores across Next.js hot reloads
const globalAuth = globalThis as unknown as {
  __cfUsersStore?: Map<string, InternalUserRecord>;
  __cfSessionsStore?: Map<string, ActiveSessionRecord>;
  __cfUsersInitialized?: boolean;
};

const usersStore: Map<string, InternalUserRecord> =
  globalAuth.__cfUsersStore ?? new Map();
const sessionsStore: Map<string, ActiveSessionRecord> =
  globalAuth.__cfSessionsStore ?? new Map();

globalAuth.__cfUsersStore = usersStore;
globalAuth.__cfSessionsStore = sessionsStore;

function ensureSeedUsers(): void {
  if (globalAuth.__cfUsersInitialized && usersStore.size > 0) return;

  const defaultPass = process.env.DEFAULT_SEED_PASSWORD || "GerejaAman2026!";
  const defaultHash = hashSyncInitial(defaultPass);

  const seedList: Array<{
    id: string;
    username: string;
    email: string;
    fullName: string;
    role: Role;
    department: string;
    phoneNumber?: string;
  }> = [
      {
        id: "USR-SUPERADMIN-01",
        username: "superadmin",
        email: "superadmin@gereja.local",
        fullName: "Super Administrator",
        role: Role.SUPER_ADMIN,
        department: "TI & PUSAT",
      },
      {
        id: "USR-SYSADMIN-01",
        username: "sysadmin",
        email: "sysadmin@gereja.local",
        fullName: "Administrator Sistem",
        role: Role.SYSTEM_ADMIN,
        department: "TI & PUSAT",
      },
      {
        id: "USR-TREASURER-01",
        username: "bendahara",
        email: "bendahara@gereja.local",
        fullName: "Bendahara Jemaat",
        role: Role.TREASURER,
        department: "KEUANGAN",
        phoneNumber: "0812-3456-7890",
      },
      {
        id: "USR-DEPUTY-01",
        username: "wakil_bendahara",
        email: "wakil.bendahara@gereja.local",
        fullName: "Wakil Bendahara",
        role: Role.DEPUTY_TREASURER,
        department: "KEUANGAN",
      },
      {
        id: "USR-AUDITOR-01",
        username: "auditor",
        email: "auditor@gereja.local",
        fullName: "Badan Pemeriksa Keuangan",
        role: Role.AUDITOR,
        department: "PENGAWAS",
      },
      {
        id: "USR-PASTOR-01",
        username: "gembala",
        email: "gembala@gereja.local",
        fullName: "Pdt. Hendra Susanto (Gembala Sidang)",
        role: Role.PASTOR,
        department: "MAJELIS",
      },
      {
        id: "USR-RECORDER-01",
        username: "pencatat",
        email: "pencatat@gereja.local",
        fullName: "Petugas Kasir & Pencatatan",
        role: Role.RECORDER,
        department: "KEUANGAN",
      },
      {
        id: "USR-MEMBER-01",
        username: "anggota",
        email: "anggota@gereja.local",
        fullName: "Yohanes Santoso (Anggota Jemaat)",
        role: Role.MEMBER,
        department: "JEMAAT",
      },
    ];

  const nowIso = new Date().toISOString();
  for (const u of seedList) {
    if (!usersStore.has(u.id)) {
      usersStore.set(u.id, {
        ...u,
        passwordHash: defaultHash,
        isActive: true,
        failedAttempts: 0,
        lockedUntil: null,
        lastLoginAt: null,
        createdAt: nowIso,
      });
    }
  }

  globalAuth.__cfUsersInitialized = true;
}

function toPublicUser(u: InternalUserRecord): PlatformUser {
  const { passwordHash: _omitted, ...pub } = u;
  return pub;
}

export class AuthService {
  static listUsers(): PlatformUser[] {
    ensureSeedUsers();
    return Array.from(usersStore.values()).map(toPublicUser);
  }

  static getUserById(userId: string): PlatformUser | null {
    ensureSeedUsers();
    const u = usersStore.get(userId);
    return u ? toPublicUser(u) : null;
  }

  static getUserByUsername(username: string): PlatformUser | null {
    ensureSeedUsers();
    const found = Array.from(usersStore.values()).find(
      (u) => u.username.toLowerCase() === username.toLowerCase()
    );
    return found ? toPublicUser(found) : null;
  }

  static async authenticate(params: {
    username: string;
    password: string;
    clientIp?: string;
  }): Promise<{
    success: boolean;
    signedToken?: string;
    expiresAt?: Date;
    user?: PlatformUser;
    error?: string;
    statusCode?: number;
  }> {
    ensureSeedUsers();
    const ip = params.clientIp || "127.0.0.1";
    const rateKey = `login:${ip}:${params.username.toLowerCase()}`;

    const rate = checkRateLimit(rateKey, {
      maxAttempts: 5,
      windowSeconds: 300,
      blockSeconds: 300,
    });

    if (!rate.success) {
      await recordAuditLog({
        actionType: "LOGIN_RATE_LIMITED",
        targetTable: "users",
        targetId: params.username,
        executionStatus: "BLOCKED",
        clientIp: ip,
      });
      return {
        success: false,
        error:
          "Terlalu banyak percobaan login gagal. Akun dikunci sementara selama 5 menit.",
        statusCode: 429,
      };
    }

    const usernameInput = params.username.trim();
    let user = Array.from(usersStore.values()).find(
      (u) => u.username.toLowerCase() === usernameInput.toLowerCase()
    );
    let isDatabaseUser = false;

    // Prioritize Supabase PostgreSQL (Prisma) when DATABASE_URL is configured
    const shouldQueryDb =
      Boolean(process.env.DATABASE_URL) &&
      !(process.env.VITEST === "true" && !process.env.TEST_DATABASE_URL);

    if (shouldQueryDb) {
      try {
        const dbUser = await prisma.user.findFirst({
          where: {
            username: { equals: usernameInput, mode: "insensitive" },
          },
        });
        if (dbUser) {
          isDatabaseUser = true;
          const mapped: InternalUserRecord = {
            id: dbUser.id,
            username: dbUser.username,
            email: dbUser.email || "",
            fullName: dbUser.fullName,
            role: dbUser.role,
            department: dbUser.department || "PEMUDA GMIM",
            phoneNumber: dbUser.phoneNumber || undefined,
            telegramUserId: dbUser.telegramUserId || undefined,
            isActive: dbUser.isActive,
            failedAttempts: dbUser.failedAttempts,
            lockedUntil: dbUser.lockedUntil ? dbUser.lockedUntil.toISOString() : null,
            lastLoginAt: null,
            createdAt: dbUser.createdAt.toISOString(),
            passwordHash: dbUser.passwordHash,
          };
          usersStore.set(mapped.id, mapped);
          user = mapped;
        }
      } catch {
        // Fallback to local memory store only if DB is unreachable
      }
    }

    if (!user) {
      await recordAuditLog({
        actionType: "LOGIN_FAILED",
        targetTable: "users",
        targetId: params.username,
        executionStatus: "FAILED",
        clientIp: ip,
      });
      return {
        success: false,
        error: "Username atau kata sandi tidak valid.",
        statusCode: 401,
      };
    }

    if (!user.isActive) {
      await recordAuditLog({
        actorUserId: user.id,
        actionType: "LOGIN_DISABLED_ACCOUNT",
        targetTable: "users",
        targetId: user.id,
        executionStatus: "BLOCKED",
        clientIp: ip,
      });
      return {
        success: false,
        error: "Akun ini sedang dinonaktifkan oleh Administrator Sistem.",
        statusCode: 403,
      };
    }

    if (user.lockedUntil && new Date(user.lockedUntil).getTime() > Date.now()) {
      return {
        success: false,
        error: "Akun terkunci sementara akibat kegagalan otentikasi berulang.",
        statusCode: 423,
      };
    }

    const valid = await verifyPassword(params.password, user.passwordHash);
    if (!valid) {
      user.failedAttempts += 1;
      if (user.failedAttempts >= 5) {
        user.lockedUntil = new Date(Date.now() + 5 * 60 * 1000).toISOString();
      }
      usersStore.set(user.id, user);

      if (isDatabaseUser) {
        await prisma.user
          .update({
            where: { id: user.id },
            data: {
              failedAttempts: user.failedAttempts,
              lockedUntil: user.lockedUntil ? new Date(user.lockedUntil) : null,
            },
          })
          .catch(() => {});
      }

      await recordAuditLog({
        actorUserId: user.id,
        actionType: "LOGIN_INVALID_PASSWORD",
        targetTable: "users",
        targetId: user.id,
        executionStatus: "FAILED",
        clientIp: ip,
      });

      return {
        success: false,
        error: "Username atau kata sandi tidak valid.",
        statusCode: 401,
      };
    }

    // Success: reset failure counters & issue session
    clearRateLimit(rateKey);
    user.failedAttempts = 0;
    user.lockedUntil = null;
    user.lastLoginAt = new Date().toISOString();
    usersStore.set(user.id, user);

    if (isDatabaseUser) {
      await prisma.user
        .update({
          where: { id: user.id },
          data: { failedAttempts: 0, lockedUntil: null },
        })
        .catch(() => {});
    }

    const rawToken = generateSessionToken();
    const expiresAt = calculateSessionExpiry(12);
    const sessionRec: ActiveSessionRecord = {
      sessionToken: rawToken,
      userId: user.id,
      username: user.username,
      fullName: user.fullName,
      role: user.role,
      department: user.department,
      expiresAt: expiresAt.toISOString(),
      createdAt: new Date().toISOString(),
      ipAddress: ip,
    };
    sessionsStore.set(rawToken, sessionRec);

    await recordAuditLog({
      actorUserId: user.id,
      actionType: "LOGIN_SUCCESS",
      targetTable: "sessions",
      targetId: user.id,
      executionStatus: "SUCCESS",
      clientIp: ip,
    });

    return {
      success: true,
      signedToken: signSessionToken(rawToken),
      expiresAt,
      user: toPublicUser(user),
    };
  }

  static getSessionFromSignedToken(signedToken: string): ActiveSessionRecord | null {
    ensureSeedUsers();
    const rawToken = verifySignedSessionToken(signedToken);
    if (!rawToken) return null;

    const session = sessionsStore.get(rawToken);
    if (!session) return null;

    if (new Date(session.expiresAt).getTime() <= Date.now()) {
      sessionsStore.delete(rawToken);
      return null;
    }

    const user = usersStore.get(session.userId);
    if (!user || !user.isActive) {
      sessionsStore.delete(rawToken);
      return null;
    }

    return {
      ...session,
      role: user.role,
      fullName: user.fullName,
      department: user.department,
    };
  }

  static async revokeSession(signedToken: string, actorUserId?: string): Promise<void> {
    const rawToken = verifySignedSessionToken(signedToken);
    if (rawToken && sessionsStore.has(rawToken)) {
      sessionsStore.delete(rawToken);
      await recordAuditLog({
        actorUserId: actorUserId || null,
        actionType: "SESSION_REVOKED",
        targetTable: "sessions",
        targetId: actorUserId || null,
        executionStatus: "SUCCESS",
      });
    }
  }

  static listActiveSessions(): ActiveSessionRecord[] {
    const now = Date.now();
    const list: ActiveSessionRecord[] = [];
    for (const [token, s] of sessionsStore.entries()) {
      if (new Date(s.expiresAt).getTime() > now) {
        list.push(s);
      } else {
        sessionsStore.delete(token);
      }
    }
    return list;
  }

  static async createUser(
    input: {
      username: string;
      email: string;
      fullName: string;
      role: Role;
      department: string;
      password: string;
      phoneNumber?: string;
    },
    actorUserId: string
  ): Promise<PlatformUser> {
    ensureSeedUsers();

    const exists = Array.from(usersStore.values()).some(
      (u) =>
        u.username.toLowerCase() === input.username.trim().toLowerCase() ||
        u.email.toLowerCase() === input.email.trim().toLowerCase()
    );
    if (exists) {
      throw new Error("Username atau email sudah terdaftar di sistem.");
    }

    if (input.password.length < 8) {
      throw new Error("Kata sandi minimal 8 karakter.");
    }

    const passwordHash = await hashPassword(input.password);
    const id = `USR-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const record: InternalUserRecord = {
      id,
      username: input.username.trim(),
      email: input.email.trim(),
      fullName: input.fullName.trim(),
      role: input.role,
      department: input.department.trim() || "UMUM",
      phoneNumber: input.phoneNumber?.trim(),
      isActive: true,
      failedAttempts: 0,
      lockedUntil: null,
      lastLoginAt: null,
      createdAt: new Date().toISOString(),
      passwordHash,
    };

    usersStore.set(id, record);
    await recordAuditLog({
      actorUserId,
      actionType: "CREATE_USER",
      targetTable: "users",
      targetId: id,
      newState: toPublicUser(record) as unknown as Record<string, unknown>,
      executionStatus: "SUCCESS",
    });

    return toPublicUser(record);
  }

  static async updateUser(
    userId: string,
    patch: Partial<{
      fullName: string;
      role: Role;
      department: string;
      isActive: boolean;
      phoneNumber: string;
      newPassword: string;
    }>,
    actorUserId: string
  ): Promise<PlatformUser> {
    ensureSeedUsers();
    const existing = usersStore.get(userId);
    if (!existing) {
      throw new Error(`Pengguna '${userId}' tidak ditemukan.`);
    }

    const prev = toPublicUser(existing);
    if (patch.fullName !== undefined) existing.fullName = patch.fullName.trim();
    if (patch.role !== undefined) existing.role = patch.role;
    if (patch.department !== undefined) existing.department = patch.department.trim();
    if (patch.isActive !== undefined) existing.isActive = patch.isActive;
    if (patch.phoneNumber !== undefined) existing.phoneNumber = patch.phoneNumber.trim();
    if (patch.newPassword) {
      if (patch.newPassword.length < 8) {
        throw new Error("Kata sandi baru minimal 8 karakter.");
      }
      existing.passwordHash = await hashPassword(patch.newPassword);
    }

    usersStore.set(userId, existing);

    // Revoke active sessions if user was deactivated or role changed
    if (patch.isActive === false || patch.role !== undefined) {
      for (const [tok, s] of sessionsStore.entries()) {
        if (s.userId === userId) sessionsStore.delete(tok);
      }
    }

    await recordAuditLog({
      actorUserId,
      actionType: "UPDATE_USER",
      targetTable: "users",
      targetId: userId,
      previousState: prev as unknown as Record<string, unknown>,
      newState: toPublicUser(existing) as unknown as Record<string, unknown>,
      executionStatus: "SUCCESS",
    });

    return toPublicUser(existing);
  }
}
