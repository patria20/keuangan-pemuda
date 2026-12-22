/**
 * Sliding window rate limiter to protect against brute force and DDoS attacks.
 */

interface RateLimitEntry {
  count: number;
  resetAt: number;
  blockedUntil?: number;
}

const store = new Map<string, RateLimitEntry>();

export interface RateLimitOptions {
  maxAttempts: number;      // Maximum requests allowed within window
  windowSeconds: number;    // Window duration in seconds
  blockSeconds?: number;    // Optional temporary lockout duration on breach
}

export interface RateLimitResult {
  success: boolean;
  remaining: number;
  resetAt: Date;
  isBlocked: boolean;
}

export function checkRateLimit(key: string, options: RateLimitOptions): RateLimitResult {
  const now = Date.now();
  const entry = store.get(key);

  // Check if blocked
  if (entry && entry.blockedUntil && entry.blockedUntil > now) {
    return {
      success: false,
      remaining: 0,
      resetAt: new Date(entry.blockedUntil),
      isBlocked: true,
    };
  }

  // If window expired or new key
  if (!entry || entry.resetAt <= now) {
    const newEntry: RateLimitEntry = {
      count: 1,
      resetAt: now + options.windowSeconds * 1000,
    };
    store.set(key, newEntry);
    return {
      success: true,
      remaining: options.maxAttempts - 1,
      resetAt: new Date(newEntry.resetAt),
      isBlocked: false,
    };
  }

  // Increment within window
  entry.count += 1;

  if (entry.count > options.maxAttempts) {
    if (options.blockSeconds) {
      entry.blockedUntil = now + options.blockSeconds * 1000;
    }
    return {
      success: false,
      remaining: 0,
      resetAt: new Date(entry.blockedUntil || entry.resetAt),
      isBlocked: !!entry.blockedUntil,
    };
  }

  return {
    success: true,
    remaining: options.maxAttempts - entry.count,
    resetAt: new Date(entry.resetAt),
    isBlocked: false,
  };
}

export function clearRateLimit(key: string): void {
  store.delete(key);
}
