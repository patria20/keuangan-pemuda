/**
 * Telegram Bot Authorization & Allowlist Service (Section B & L)
 * Memastikan hanya 1–3 pengurus Pemuda GMIM terdaftar yang dapat mengakses bot.
 */

import { Role } from "@prisma/client";
import * as crypto from "crypto";

export interface TelegramAuthorizedUser {
  telegramUserId: string;
  username?: string;
  fullName: string;
  mappedUserId: string;
  role: Role;
  isActive: boolean;
  registeredAt: string;
}

const globalTgAuth = globalThis as unknown as {
  __cfTgAllowlist?: Map<string, TelegramAuthorizedUser>;
  __cfTgRateBucket?: Map<string, { count: number; resetAt: number }>;
};

const allowlist: Map<string, TelegramAuthorizedUser> =
  globalTgAuth.__cfTgAllowlist ??
  new Map([
    [
      "TG-8812031",
      {
        telegramUserId: "TG-8812031",
        username: "bendahara_pemuda",
        fullName: "Bendahara Pemuda GMIM",
        mappedUserId: "USR-TREASURER-01",
        role: Role.TREASURER,
        isActive: true,
        registeredAt: "2026-11-01T08:00:00.000Z",
      },
    ],
    [
      "TG-8812032",
      {
        telegramUserId: "TG-8812032",
        username: "wakil_bendahara_pemuda",
        fullName: "Wakil Bendahara Pemuda GMIM",
        mappedUserId: "USR-DEPUTY-01",
        role: Role.DEPUTY_TREASURER,
        isActive: true,
        registeredAt: "2026-11-01T08:00:00.000Z",
      },
    ],
  ]);

const rateBucket: Map<string, { count: number; resetAt: number }> =
  globalTgAuth.__cfTgRateBucket ?? new Map();

globalTgAuth.__cfTgAllowlist = allowlist;
globalTgAuth.__cfTgRateBucket = rateBucket;

export class TelegramAuthService {
  static verifyWebhookSecret(providedSecret: string | null | undefined): boolean {
    const expected = process.env.TELEGRAM_WEBHOOK_SECRET;
    // Dalam mode dev/test tanpa TELEGRAM_WEBHOOK_SECRET yang di-set, izinkan hanya jika bukan produksi
    if (!expected) {
      return process.env.NODE_ENV !== "production";
    }
    if (!providedSecret) return false;
    const a = Buffer.from(providedSecret);
    const b = Buffer.from(expected);
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  }

  static isOwner(telegramUserId: string): boolean {
    const id = String(telegramUserId);
    const envOwnerId = process.env.OWNER_TELEGRAM_ID?.trim();
    if (envOwnerId && id === envOwnerId) {
      return true;
    }
    const user = allowlist.get(id);
    return Boolean(
      user &&
        user.isActive &&
        (user.role === Role.OWNER || user.role === Role.TREASURER) &&
        user.telegramUserId === "TG-8812031"
    );
  }

  static isAuthorized(telegramUserId: string): TelegramAuthorizedUser | null {
    const user = allowlist.get(String(telegramUserId));
    if (!user || !user.isActive) return null;
    return user;
  }

  static registerUser(input: {
    telegramUserId: string;
    username?: string;
    fullName: string;
    mappedUserId: string;
    role?: Role;
  }): TelegramAuthorizedUser {
    const record: TelegramAuthorizedUser = {
      telegramUserId: String(input.telegramUserId),
      username: input.username,
      fullName: input.fullName,
      mappedUserId: input.mappedUserId,
      role: input.role ?? Role.TREASURER,
      isActive: true,
      registeredAt: new Date().toISOString(),
    };
    allowlist.set(record.telegramUserId, record);
    return record;
  }

  static revokeUser(telegramUserId: string): boolean {
    const existing = allowlist.get(String(telegramUserId));
    if (!existing) return false;
    allowlist.set(String(telegramUserId), { ...existing, isActive: false });
    return true;
  }

  static listAuthorizedUsers(): TelegramAuthorizedUser[] {
    return Array.from(allowlist.values());
  }

  static checkRateLimit(telegramUserId: string, limit = 30, windowMs = 60_000): boolean {
    const now = Date.now();
    const key = String(telegramUserId);
    const entry = rateBucket.get(key);
    if (!entry || now > entry.resetAt) {
      rateBucket.set(key, { count: 1, resetAt: now + windowMs });
      return true;
    }
    if (entry.count >= limit) return false;
    entry.count += 1;
    return true;
  }

  static _resetForTest(): void {
    rateBucket.clear();
  }
}
