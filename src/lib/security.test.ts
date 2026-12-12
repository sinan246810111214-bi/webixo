import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {
  hashPassword,
  LoginRateLimiter,
  signSessionToken,
  timingSafeStringMatch,
  validatePasswordStrength,
  verifyPassword,
  verifySessionToken,
} from './security';

test('scrypt password hashing verifies matching password and rejects wrong password', () => {
  const hash = hashPassword('studio-secret-2026');
  assert.ok(hash.startsWith('scrypt$'));
  assert.notEqual(hash, hashPassword('studio-secret-2026')); // Unique random salt per hash
  assert.equal(verifyPassword('studio-secret-2026', hash), true);
  assert.equal(verifyPassword('wrong-password', hash), false);
  assert.equal(verifyPassword('studio-secret-2026', 'malformed-hash'), false);
});

test('timingSafeStringMatch matches identical strings and rejects differences', () => {
  assert.equal(timingSafeStringMatch('alpha123', 'alpha123'), true);
  assert.equal(timingSafeStringMatch('alpha123', 'alpha124'), false);
  assert.equal(timingSafeStringMatch('short', 'much-longer-secret'), false);
});

test('HMAC session token verifies valid token and rejects tampered or expired tokens', () => {
  const secret = crypto.randomBytes(32);
  const token = signSessionToken({ scope: 'super_admin' }, secret, 3600);
  const verified = verifySessionToken(token, secret);
  assert.equal(verified?.scope, 'super_admin');

  // Tamper payload
  const [body, sig] = token.split('.');
  const tamperedBody = Buffer.from(
    JSON.stringify({ scope: 'super_admin', iat: 1, exp: 9999999999 }),
    'utf8'
  ).toString('base64url');
  assert.equal(verifySessionToken(`${tamperedBody}.${sig}`, secret), null);

  // Wrong signing secret
  assert.equal(verifySessionToken(token, crypto.randomBytes(32)), null);

  // Expired token
  const expired = signSessionToken({ scope: 'site_admin', siteSlug: 'demo' }, secret, -5);
  assert.equal(verifySessionToken(expired, secret), null);

  // Malformed token
  assert.equal(verifySessionToken(`${body}`, secret), null);
});

test('LoginRateLimiter locks out after max failures and resets on success', () => {
  const limiter = new LoginRateLimiter(3, 60_000, 120_000);
  const t0 = 1_000_000;
  assert.equal(limiter.check('ip:1', t0).allowed, true);
  assert.equal(limiter.recordFailure('ip:1', t0).locked, false);
  assert.equal(limiter.recordFailure('ip:1', t0 + 1000).locked, false);
  assert.equal(limiter.recordFailure('ip:1', t0 + 2000).locked, true);

  const blocked = limiter.check('ip:1', t0 + 3000);
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.retryAfterSec > 0);

  // After lockout expires, allowed again
  assert.equal(limiter.check('ip:1', t0 + 125_000).allowed, true);

  limiter.reset('ip:1');
  assert.equal(limiter.check('ip:1', t0).allowed, true);
});

test('validatePasswordStrength enforces minimum and maximum lengths', () => {
  assert.ok(validatePasswordStrength('12345'));
  assert.equal(validatePasswordStrength('123456'), null);
  assert.ok(validatePasswordStrength('a'.repeat(129)));
});
