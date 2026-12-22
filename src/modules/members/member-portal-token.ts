/**
 * Private Member Self-Service Access Token Service
 * Allows members to view ONLY their own dues, savings, and payment history
 * via non-guessable, expiring, revocable tokens (QR / private link / code) — no account login required.
 */

import * as crypto from "crypto";

export interface MemberPortalTokenRecord {
  tokenHash: string;
  memberId: string;
  issuedBy: string;
  expiresAt: string;
  revokedAt: string | null;
  createdAt: string;
}

const globalPortalTokens = globalThis as unknown as {
  __cfMemberPortalTokens?: Map<string, MemberPortalTokenRecord>;
};

const tokenStore: Map<string, MemberPortalTokenRecord> =
  globalPortalTokens.__cfMemberPortalTokens ?? new Map();
globalPortalTokens.__cfMemberPortalTokens = tokenStore;

function hashToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

export class MemberPortalTokenService {
  /**
   * Issues a cryptographically random opaque token bound to a single memberId.
   * Returns the raw token ONCE; only the SHA-256 hash is stored.
   */
  static issueToken(input: {
    memberId: string;
    issuedBy: string;
    ttlDays?: number;
  }): { rawToken: string; expiresAt: string; memberId: string } {
    const ttlDays = Math.max(1, Math.min(365, input.ttlDays ?? 30));
    const rawToken = crypto.randomBytes(24).toString("base64url");
    const tokenHash = hashToken(rawToken);
    const now = new Date();
    const expiresAt = new Date(now.getTime() + ttlDays * 24 * 60 * 60 * 1000).toISOString();

    tokenStore.set(tokenHash, {
      tokenHash,
      memberId: input.memberId,
      issuedBy: input.issuedBy,
      expiresAt,
      revokedAt: null,
      createdAt: now.toISOString(),
    });

    return { rawToken, expiresAt, memberId: input.memberId };
  }

  static verifyToken(rawToken: string): { valid: boolean; memberId?: string; reason?: string } {
    if (!rawToken || rawToken.trim().length < 16) {
      return { valid: false, reason: "Token akses portal tidak valid." };
    }
    const record = tokenStore.get(hashToken(rawToken.trim()));
    if (!record) {
      return { valid: false, reason: "Token akses portal tidak ditemukan." };
    }
    if (record.revokedAt) {
      return { valid: false, reason: "Token akses portal telah dicabut oleh OWNER." };
    }
    if (new Date(record.expiresAt).getTime() <= Date.now()) {
      return { valid: false, reason: "Token akses portal telah kedaluwarsa." };
    }
    return { valid: true, memberId: record.memberId };
  }

  static revokeTokensForMember(memberId: string): number {
    const now = new Date().toISOString();
    let count = 0;
    for (const [hash, rec] of tokenStore.entries()) {
      if (rec.memberId === memberId && !rec.revokedAt) {
        tokenStore.set(hash, { ...rec, revokedAt: now });
        count += 1;
      }
    }
    return count;
  }

  static revokeRawToken(rawToken: string): boolean {
    const hash = hashToken(rawToken.trim());
    const rec = tokenStore.get(hash);
    if (!rec || rec.revokedAt) return false;
    tokenStore.set(hash, { ...rec, revokedAt: new Date().toISOString() });
    return true;
  }

  static _clearForTest(): void {
    tokenStore.clear();
  }
}
