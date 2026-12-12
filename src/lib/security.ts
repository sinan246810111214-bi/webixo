import crypto from 'node:crypto';

const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const KEY_LEN = 64;

export interface SessionPayload {
  scope: 'super_admin' | 'site_admin';
  siteSlug?: string;
  iat: number;
  exp: number;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto
    .scryptSync(password, salt, KEY_LEN, { N: SCRYPT_N, r: SCRYPT_R, p: SCRYPT_P })
    .toString('hex');
  return `scrypt$${SCRYPT_N}$${SCRYPT_R}$${SCRYPT_P}$${salt}$${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split('$');
  if (parts.length !== 6 || parts[0] !== 'scrypt') return false;
  const n = Number(parts[1]);
  const r = Number(parts[2]);
  const p = Number(parts[3]);
  const salt = parts[4];
  const expectedHex = parts[5];
  if (!salt || !expectedHex || !Number.isFinite(n) || !Number.isFinite(r) || !Number.isFinite(p)) {
    return false;
  }

  try {
    const derived = crypto.scryptSync(password, salt, KEY_LEN, { N: n, r, p });
    const expected = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function timingSafeStringMatch(input: string, secret: string): boolean {
  const inputHash = crypto.createHash('sha256').update(input, 'utf8').digest();
  const secretHash = crypto.createHash('sha256').update(secret, 'utf8').digest();
  return crypto.timingSafeEqual(inputHash, secretHash);
}

export function signSessionToken(
  payload: Omit<SessionPayload, 'iat' | 'exp'>,
  signingSecret: Buffer | string,
  ttlSeconds = 60 * 60 * 4
): string {
  const now = Math.floor(Date.now() / 1000);
  const fullPayload: SessionPayload = {
    ...payload,
    iat: now,
    exp: now + ttlSeconds,
  };
  const body = Buffer.from(JSON.stringify(fullPayload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', signingSecret)
    .update(body)
    .digest('base64url');
  return `${body}.${sig}`;
}

export function verifySessionToken(
  token: string,
  signingSecret: Buffer | string
): SessionPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  if (!body || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', signingSecret)
    .update(body)
    .digest();

  let providedSig: Buffer;
  try {
    providedSig = Buffer.from(sig, 'base64url');
  } catch {
    return null;
  }

  if (expectedSig.length !== providedSig.length) return null;
  if (!crypto.timingSafeEqual(expectedSig, providedSig)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as SessionPayload;
    const now = Math.floor(Date.now() / 1000);
    if (!parsed || typeof parsed.exp !== 'number' || parsed.exp <= now) {
      return null;
    }
    if (parsed.scope !== 'super_admin' && parsed.scope !== 'site_admin') {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

interface AttemptRecord {
  failures: number;
  resetAt: number;
  lockedUntil: number;
}

export class LoginRateLimiter {
  private readonly records = new Map<string, AttemptRecord>();
  private readonly maxFailures: number;
  private readonly windowMs: number;
  private readonly lockoutMs: number;

  constructor(maxFailures = 5, windowMs = 15 * 60 * 1000, lockoutMs = 15 * 60 * 1000) {
    this.maxFailures = maxFailures;
    this.windowMs = windowMs;
    this.lockoutMs = lockoutMs;
  }

  check(key: string, now = Date.now()): { allowed: boolean; retryAfterSec: number } {
    const rec = this.records.get(key);
    if (!rec) return { allowed: true, retryAfterSec: 0 };
    if (rec.lockedUntil > now) {
      return {
        allowed: false,
        retryAfterSec: Math.ceil((rec.lockedUntil - now) / 1000),
      };
    }
    if (rec.resetAt <= now) {
      this.records.delete(key);
    }
    return { allowed: true, retryAfterSec: 0 };
  }

  recordFailure(key: string, now = Date.now()): { locked: boolean; remaining: number } {
    const existing = this.records.get(key);
    if (!existing || existing.resetAt <= now) {
      this.records.set(key, {
        failures: 1,
        resetAt: now + this.windowMs,
        lockedUntil: 0,
      });
      return { locked: false, remaining: Math.max(0, this.maxFailures - 1) };
    }
    existing.failures += 1;
    if (existing.failures >= this.maxFailures) {
      existing.lockedUntil = now + this.lockoutMs;
      return { locked: true, remaining: 0 };
    }
    return { locked: false, remaining: Math.max(0, this.maxFailures - existing.failures) };
  }

  reset(key: string): void {
    this.records.delete(key);
  }
}

export function validatePasswordStrength(password: string): string | null {
  if (typeof password !== 'string') return 'Password is required.';
  if (password.length < 6) return 'Password must be at least 6 characters long.';
  if (password.length > 128) return 'Password cannot exceed 128 characters.';
  return null;
}
