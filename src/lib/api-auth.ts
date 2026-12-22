/**
 * Server-Side API Authentication & Session Resolver
 *
 * Security guarantees (Phase 2):
 * - Verifies HMAC-signed HttpOnly `cf_session` cookie against active sessions.
 * - ZERO header spoofing (`x-user-role` / `x-user-id` are completely rejected).
 * - ZERO automatic fallback to `TREASURER` or any privileged role.
 */

import { NextRequest } from "next/server";
import { Role } from "@prisma/client";
import { SESSION_COOKIE_NAME } from "@/modules/auth/session";
import { AuthService } from "@/modules/auth/auth-service";
import { assertPermission, Permission } from "@/modules/auth/rbac";

export interface ResolvedSession {
  userId: string;
  username: string;
  fullName: string;
  role: Role;
  department: string;
  isAuthenticatedCookie: boolean;
}

export function resolveApiSession(req: NextRequest): ResolvedSession {
  const cookieToken = req.cookies.get(SESSION_COOKIE_NAME)?.value;

  if (!cookieToken) {
    throw new Error(
      "Akses Ditolak: Sesi autentikasi tidak ditemukan. Silakan login sebagai OWNER."
    );
  }

  const active = AuthService.getSessionFromSignedToken(cookieToken);
  if (!active) {
    throw new Error(
      "Akses Ditolak: Sesi autentikasi tidak valid atau telah berakhir. Silakan login kembali."
    );
  }

  return {
    userId: active.userId,
    username: active.username,
    fullName: active.fullName,
    role: active.role,
    department: active.department,
    isAuthenticatedCookie: true,
  };
}

export function isOwnerRole(role: Role): boolean {
  return role === Role.OWNER || role === Role.SUPER_ADMIN || role === Role.TREASURER;
}

export function authorizeOwnerRequest(req: NextRequest): ResolvedSession {
  const session = resolveApiSession(req);
  if (!isOwnerRole(session.role)) {
    throw new Error("Akses Ditolak: Tindakan ini hanya dapat diakses oleh OWNER.");
  }
  return session;
}

export function authorizeApiRequest(
  req: NextRequest,
  permission: Permission
): ResolvedSession {
  const session = resolveApiSession(req);
  assertPermission(session.role, permission);
  return session;
}

export function getHttpErrorStatus(error: unknown): number {
  const msg = error instanceof Error ? error.message : String(error || "");
  if (msg.includes("login") || msg.includes("Sesi autentikasi")) return 401;
  if (msg.includes("Akses Ditolak") || msg.includes("Two-Person Rule")) return 403;
  if (msg.includes("tidak ditemukan")) return 404;
  return 400;
}
