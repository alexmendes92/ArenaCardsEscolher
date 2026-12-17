import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import type { IncomingMessage } from 'node:http';

export const ADMIN_COOKIE_NAME = 'ac_prices_session';
const SESSION_TTL_SEC = 12 * 60 * 60; // 12 horas
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_MAX_ATTEMPTS = 10;

export interface AdminAuthConfig {
  passwordHash?: string;
  plainPassword?: string;
  sessionSecret: string;
  isProduction: boolean;
}

export function hashAdminPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  const derived = scryptSync(password, salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

export function verifyPasswordAgainstHash(password: string, encodedHash: string): boolean {
  const parts = encodedHash.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, storedHex] = parts;
  if (!salt || !storedHex || !/^[0-9a-f]{128}$/i.test(storedHex)) return false;
  const derived = scryptSync(password, salt, 64);
  const stored = Buffer.from(storedHex, 'hex');
  if (derived.length !== stored.length) return false;
  return timingSafeEqual(derived, stored);
}

export function resolveAuthConfig(overrides?: Partial<AdminAuthConfig>): AdminAuthConfig {
  const isProduction = overrides?.isProduction ?? process.env.NODE_ENV === 'production';
  const passwordHash = overrides?.passwordHash ?? process.env.PRICES_ADMIN_PASSWORD_HASH?.trim();
  const plainPassword =
    overrides?.plainPassword ??
    process.env.PRICES_ADMIN_PASSWORD?.trim() ??
    (isProduction ? undefined : 'arenacards-dev');
  const sessionSecret =
    overrides?.sessionSecret ??
    process.env.PRICES_SESSION_SECRET?.trim() ??
    (isProduction ? '' : 'dev-local-prices-session-secret-change-in-prod');

  return {
    passwordHash: passwordHash || undefined,
    plainPassword: plainPassword || undefined,
    sessionSecret,
    isProduction,
  };
}

export function verifyAdminCredentials(password: string, config: AdminAuthConfig): boolean {
  if (!password || !config.sessionSecret) return false;
  if (config.passwordHash) {
    return verifyPasswordAgainstHash(password, config.passwordHash);
  }
  if (!config.plainPassword) return false;
  const a = Buffer.from(password, 'utf8');
  const b = Buffer.from(config.plainPassword, 'utf8');
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export function createSessionToken(actor: string, secret: string, nowMs = Date.now()): string {
  const payload = Buffer.from(
    JSON.stringify({
      sub: actor,
      exp: Math.floor(nowMs / 1000) + SESSION_TTL_SEC,
    }),
    'utf8',
  ).toString('base64url');
  const sig = createHmac('sha256', secret).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function verifySessionToken(
  token: string,
  secret: string,
  nowMs = Date.now(),
): { actor: string; exp: number } | null {
  if (!token || !secret) return null;
  const dot = token.indexOf('.');
  if (dot <= 0) return null;
  const payload = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  if (!payload || !sig) return null;

  const expected = createHmac('sha256', secret).update(payload).digest('base64url');
  const a = Buffer.from(sig, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      sub?: unknown;
      exp?: unknown;
    };
    if (typeof parsed.sub !== 'string' || typeof parsed.exp !== 'number') return null;
    if (parsed.exp <= Math.floor(nowMs / 1000)) return null;
    return { actor: parsed.sub, exp: parsed.exp };
  } catch {
    return null;
  }
}

export function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  if (!cookieHeader) return {};
  const result: Record<string, string> = {};
  for (const part of cookieHeader.split(';')) {
    const eq = part.indexOf('=');
    if (eq <= 0) continue;
    const key = part.slice(0, eq).trim();
    const val = part.slice(eq + 1).trim();
    if (key) {
      try {
        result[key] = decodeURIComponent(val);
      } catch {
        result[key] = val;
      }
    }
  }
  return result;
}

export function buildSessionCookie(token: string, secure: boolean): string {
  const parts = [
    `${ADMIN_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Strict',
    `Max-Age=${SESSION_TTL_SEC}`,
  ];
  if (secure) parts.push('Secure');
  return parts.join('; ');
}

export function buildClearSessionCookie(secure: boolean): string {
  const parts = [
    `${ADMIN_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'SameSite=Strict',
    'Max-Age=0',
  ];
  if (secure) parts.push('Secure');
  return parts.join('; ');
}

export function isHttpsRequest(req: IncomingMessage): boolean {
  const proto = req.headers['x-forwarded-proto'];
  if (typeof proto === 'string' && proto.split(',')[0]?.trim().toLowerCase() === 'https') {
    return true;
  }
  return Boolean((req.socket as { encrypted?: boolean } | undefined)?.encrypted);
}

function isLoopbackAddress(remoteAddress: string | undefined): boolean {
  return (
    remoteAddress === '127.0.0.1' ||
    remoteAddress === '::1' ||
    remoteAddress === '::ffff:127.0.0.1'
  );
}

export function resolveRequestIp(req: IncomingMessage): string {
  const remote = req.socket.remoteAddress || 'unknown';
  if (isLoopbackAddress(remote)) {
    const realIp = req.headers['x-real-ip'];
    if (typeof realIp === 'string' && realIp.trim()) {
      return realIp.trim().slice(0, 80);
    }
    const forwarded = req.headers['x-forwarded-for'];
    if (typeof forwarded === 'string' && forwarded.trim()) {
      const hops = forwarded.split(',').map((part) => part.trim()).filter(Boolean);
      const trustedHop = hops.at(-1);
      if (trustedHop) return trustedHop.slice(0, 80);
    }
  }
  return remote;
}

const MAX_RATE_LIMIT_BUCKETS = 2048;

export class LoginRateLimiter {
  private readonly buckets = new Map<string, { count: number; resetAt: number }>();

  private prune(now: number): void {
    for (const [key, entry] of this.buckets) {
      if (entry.resetAt <= now) this.buckets.delete(key);
    }
  }

  check(ip: string, now = Date.now()): { allowed: true } | { allowed: false; retryAfterSec: number } {
    const entry = this.buckets.get(ip);
    if (!entry) return { allowed: true };
    if (entry.resetAt <= now) {
      this.buckets.delete(ip);
      return { allowed: true };
    }
    if (entry.count >= LOGIN_MAX_ATTEMPTS) {
      return { allowed: false, retryAfterSec: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)) };
    }
    return { allowed: true };
  }

  recordFailure(ip: string, now = Date.now()): void {
    if (this.buckets.size >= 512) this.prune(now);
    const entry = this.buckets.get(ip);
    if (!entry || entry.resetAt <= now) {
      if (!entry && this.buckets.size >= MAX_RATE_LIMIT_BUCKETS) {
        const oldestKey = this.buckets.keys().next().value;
        if (oldestKey !== undefined) this.buckets.delete(oldestKey);
      }
      this.buckets.set(ip, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
    } else {
      entry.count += 1;
    }
  }

  clear(ip: string): void {
    this.buckets.delete(ip);
  }
}

if (process.argv[1]?.includes('auth.ts') && process.argv[2] === '--hash' && process.argv[3]) {
  console.log(hashAdminPassword(process.argv[3]));
}
