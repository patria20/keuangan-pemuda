import * as crypto from "crypto";

export interface SessionData {
  userId: string;
  role: string;
  sessionToken: string;
  expiresAt: Date;
}

const SESSION_TTL_HOURS = 12;

export function generateSessionToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

export function calculateSessionExpiry(hours = SESSION_TTL_HOURS): Date {
  const expiry = new Date();
  expiry.setHours(expiry.getHours() + hours);
  return expiry;
}

export const SESSION_COOKIE_NAME = "cf_session";

export interface CookieOptions {
  httpOnly: boolean;
  secure: boolean;
  sameSite: "lax" | "strict" | "none";
  path: string;
  maxAge: number;
}

export function getSessionCookieOptions(expiresAt: Date): CookieOptions {
  const maxAgeSeconds = Math.max(0, Math.floor((expiresAt.getTime() - Date.now()) / 1000));
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: maxAgeSeconds,
  };
}
