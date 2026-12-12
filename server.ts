import crypto from 'node:crypto';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  hashPassword,
  LoginRateLimiter,
  signSessionToken,
  timingSafeStringMatch,
  validatePasswordStrength,
  verifyPassword,
  verifySessionToken,
} from './src/lib/security.ts';
import {
  evaluatePublishReadiness,
  sanitizeSitePayload,
  SLUG_REGEX,
  validateEnquiryInput,
} from './src/lib/webixo-logic.ts';
import { INITIAL_SEED_SITES } from './src/lib/seed-data.ts';
import type { EnquiryDocument, SiteDocument } from './src/types/webixo.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

interface PublishedSiteEntry {
  slug: string;
  updatedAt: string;
}

const DATA_DIR = path.resolve(__dirname, '.data');
const PUBLISHED_SITES_FILE = path.join(DATA_DIR, 'published-sites.json');
const ENQUIRIES_FILE = path.join(DATA_DIR, 'enquiries.json');

// Ephemeral HMAC signing key (uses env secret if configured, otherwise 256-bit CSPRNG fallback)
const SESSION_SIGNING_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 32
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32);

// Server-only credential vault (never exposed to browser)
// Configured process.env.WEBIXO_ADMIN_PASSWORD always overrides claimedAdminHash.
let claimedAdminHash: string | null = null;
const sitePasswordHashes = new Map<string, string>();
const revokedTokens = new Set<string>();

const adminRateLimiter = new LoginRateLimiter(5, 15 * 60 * 1000, 15 * 60 * 1000);
const siteRateLimiter = new LoginRateLimiter(5, 15 * 60 * 1000, 15 * 60 * 1000);

const publishedSitesStore = new Map<string, SiteDocument>();
const serverEnquiriesStore = new Map<string, EnquiryDocument[]>();

const publishedSiteRegistry = new Map<string, PublishedSiteEntry>([
  ['ananya-menon', { slug: 'ananya-menon', updatedAt: '2026-12-09T14:20:00.000Z' }],
  ['studio-kalarikkal', { slug: 'studio-kalarikkal', updatedAt: '2026-12-08T11:45:00.000Z' }],
  ['kora-objects', { slug: 'kora-objects', updatedAt: '2026-12-10T07:50:00.000Z' }],
  ['webvk-studio', { slug: 'webvk-studio', updatedAt: '2026-12-12T07:00:00.000Z' }],
  ['oxixo-studio', { slug: 'oxixo-studio', updatedAt: '2026-12-10T08:00:00.000Z' }],
]);

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function atomicWriteJson(filePath: string, data: unknown) {
  try {
    ensureDataDir();
    const tmpPath = `${filePath}.${crypto.randomBytes(4).toString('hex')}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
    fs.renameSync(tmpPath, filePath);
  } catch (err) {
    console.error(`Failed to persist ${path.basename(filePath)}:`, err);
  }
}

function loadPersistedData() {
  for (const seed of INITIAL_SEED_SITES) {
    const clean = sanitizeSitePayload(seed);
    publishedSitesStore.set(clean.slug, clean);
    if (clean.status === 'published') {
      publishedSiteRegistry.set(clean.slug, {
        slug: clean.slug,
        updatedAt: clean.updatedAt,
      });
    }
  }

  try {
    if (fs.existsSync(PUBLISHED_SITES_FILE)) {
      const raw = JSON.parse(fs.readFileSync(PUBLISHED_SITES_FILE, 'utf8'));
      if (Array.isArray(raw)) {
        for (const item of raw) {
          if (item && typeof item === 'object' && typeof item.slug === 'string') {
            const clean = sanitizeSitePayload(item as SiteDocument);
            publishedSitesStore.set(clean.slug, clean);
            if (clean.status === 'published') {
              publishedSiteRegistry.set(clean.slug, {
                slug: clean.slug,
                updatedAt: clean.updatedAt,
              });
            }
          }
        }
      }
    }
  } catch {
    // Start cleanly if file is malformed
  }

  try {
    if (fs.existsSync(ENQUIRIES_FILE)) {
      const raw = JSON.parse(fs.readFileSync(ENQUIRIES_FILE, 'utf8'));
      if (raw && typeof raw === 'object') {
        for (const [slug, list] of Object.entries(raw as Record<string, unknown>)) {
          if (SLUG_REGEX.test(slug) && Array.isArray(list)) {
            serverEnquiriesStore.set(slug, list as EnquiryDocument[]);
          }
        }
      }
    }
  } catch {
    // Ignore malformed file
  }
}

function persistPublishedSites() {
  atomicWriteJson(PUBLISHED_SITES_FILE, Array.from(publishedSitesStore.values()));
}

function persistEnquiries() {
  atomicWriteJson(ENQUIRIES_FILE, Object.fromEntries(serverEnquiriesStore.entries()));
}

loadPersistedData();

function getClientIp(req: express.Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.length > 0) {
    return fwd.split(',')[0].trim();
  }
  return req.ip || req.socket.remoteAddress || 'unknown';
}

function getBearerToken(req: express.Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  if (!token || revokedTokens.has(token)) return null;
  return token;
}

function getConfiguredEnvAdminPassword(): string | null {
  const raw = process.env.WEBIXO_ADMIN_PASSWORD;
  if (typeof raw === 'string' && raw.trim().length > 0) {
    return raw.trim();
  }
  return null;
}

function isSuperAdminConfigured(): boolean {
  return getConfiguredEnvAdminPassword() !== null || claimedAdminHash !== null;
}

function verifySuperAdminPassword(candidate: string): boolean {
  const envPass = getConfiguredEnvAdminPassword();
  if (envPass !== null) {
    return timingSafeStringMatch(candidate, envPass);
  }
  if (claimedAdminHash !== null) {
    return verifyPassword(candidate, claimedAdminHash);
  }
  return false;
}

function hasValidSuperAdminSession(req: express.Request): boolean {
  const token = getBearerToken(req);
  if (!token) return false;
  const payload = verifySessionToken(token, SESSION_SIGNING_SECRET);
  return payload?.scope === 'super_admin';
}

function hasValidSiteSession(req: express.Request, slug: string): boolean {
  const token = getBearerToken(req);
  if (!token) return false;
  const payload = verifySessionToken(token, SESSION_SIGNING_SECRET);
  if (!payload) return false;
  if (payload.scope === 'super_admin') return true;
  return payload.scope === 'site_admin' && payload.siteSlug === slug;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function getBaseUrl(req: express.Request): string {
  const configured = process.env.APP_URL;
  if (configured && /^https?:\/\//i.test(configured)) {
    return configured.replace(/\/+$/, '');
  }
  const proto = req.headers['x-forwarded-proto'] || req.protocol || 'http';
  const host = req.headers['x-forwarded-host'] || req.get('host') || `localhost:${PORT}`;
  return `${proto}://${host}`.replace(/\/+$/, '');
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Baseline security headers (avoid X-Frame-Options so AI Studio preview iframe works)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    res.setHeader('X-DNS-Prefetch-Control', 'off');
    next();
  });

  app.use('/api', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.setHeader('Pragma', 'no-cache');
    next();
  });

  const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
  const ensureUploadsDir = () => {
    ensureDataDir();
    if (!fs.existsSync(UPLOADS_DIR)) {
      fs.mkdirSync(UPLOADS_DIR, { recursive: true });
    }
  };

  app.post('/api/uploads/image', express.json({ limit: '2mb' }), (req, res) => {
    const dataUrl = typeof req.body?.dataUrl === 'string' ? req.body.dataUrl.trim() : '';
    const match = /^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/i.exec(dataUrl);
    if (!match) {
      res.status(400).json({ error: 'Only PNG, JPG, and WebP images are allowed.' });
      return;
    }

    const declaredType = match[1].toLowerCase();
    const base64Body = match[2];
    let buffer: Buffer;
    try {
      buffer = Buffer.from(base64Body, 'base64');
    } catch {
      res.status(400).json({ error: 'Invalid image encoding.' });
      return;
    }

    if (buffer.length < 16 || buffer.length > 1_500_000) {
      res.status(400).json({ error: 'Image must be between 16 bytes and 1.5 MB.' });
      return;
    }

    // Verify true raster magic bytes (prevents polyglot/HTML/SVG spoofing)
    const isPng =
      buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;
    const isJpg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    const isWebp =
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP';

    let ext: 'png' | 'jpg' | 'webp' | null = null;
    if (isPng && declaredType === 'png') ext = 'png';
    else if (isJpg && (declaredType === 'jpeg' || declaredType === 'jpg')) ext = 'jpg';
    else if (isWebp && declaredType === 'webp') ext = 'webp';

    if (!ext) {
      res.status(400).json({ error: 'Image file signature did not match PNG, JPG, or WebP.' });
      return;
    }

    try {
      ensureUploadsDir();
      const filename = `${crypto.randomBytes(12).toString('hex')}.${ext}`;
      fs.writeFileSync(path.join(UPLOADS_DIR, filename), buffer);
      res.json({ ok: true, url: `/uploads/${filename}` });
    } catch {
      res.status(500).json({ error: 'Could not save uploaded image.' });
    }
  });

  app.get('/uploads/:filename', (req, res) => {
    const filename = String(req.params.filename || '').trim();
    if (!/^[a-f0-9]{16,32}\.(png|jpg|webp)$/.test(filename)) {
      res.status(404).end();
      return;
    }
    const fullPath = path.join(UPLOADS_DIR, filename);
    if (!fs.existsSync(fullPath)) {
      res.status(404).end();
      return;
    }
    const contentType = filename.endsWith('.png')
      ? 'image/png'
      : filename.endsWith('.webp')
      ? 'image/webp'
      : 'image/jpeg';
    res.setHeader('Content-Type', contentType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.sendFile(fullPath);
  });

  app.use(express.json({ limit: '512kb' }));

  // ============================================================
  // PUBLIC & MULTI-TENANT SITE PUBLISHING API (/api/sites/*)
  // ============================================================
  app.get('/api/sites', (_req, res) => {
    const published = Array.from(publishedSitesStore.values()).filter(
      (s) => s.status === 'published'
    );
    res.json({ sites: published });
  });

  app.get('/api/sites/check-slug', (req, res) => {
    const rawSlug = typeof req.query.slug === 'string' ? req.query.slug.trim().toLowerCase() : '';
    if (!SLUG_REGEX.test(rawSlug)) {
      res.json({
        valid: false,
        available: false,
        reason: 'Slug must be 2–60 lowercase letters, numbers, or hyphens.',
      });
      return;
    }
    const taken = publishedSitesStore.has(rawSlug) || publishedSiteRegistry.has(rawSlug);
    res.json({
      valid: true,
      available: !taken,
      reason: taken ? 'This subdomain slug is already published.' : undefined,
    });
  });

  app.get('/api/sites/:slug', (req, res) => {
    const slug = String(req.params.slug || '').trim().toLowerCase();
    if (!SLUG_REGEX.test(slug)) {
      res.status(400).json({ error: 'Invalid site slug.' });
      return;
    }
    const found = publishedSitesStore.get(slug);
    if (!found) {
      res.status(404).json({ error: 'Site not found.' });
      return;
    }
    if (found.status === 'draft' && !hasValidSiteSession(req, slug)) {
      res.status(404).json({ error: 'Site is not published.' });
      return;
    }
    res.json({ site: found });
  });

  app.post('/api/sites/publish', (req, res) => {
    const incoming = req.body?.site as SiteDocument | undefined;
    if (!incoming || typeof incoming !== 'object' || !incoming.profile || !incoming.theme || !incoming.seo) {
      res.status(400).json({ error: 'Invalid site payload.' });
      return;
    }

    const sanitized = sanitizeSitePayload({
      ...incoming,
      status: 'published',
      updatedAt: new Date().toISOString(),
    });

    if (!SLUG_REGEX.test(sanitized.slug)) {
      res.status(400).json({ error: 'Invalid subdomain slug.' });
      return;
    }

    // Enforce site admin password protection if configured for this slug
    if (sitePasswordHashes.has(sanitized.slug) && !hasValidSiteSession(req, sanitized.slug)) {
      res.status(401).json({ error: 'Unlock this site with its admin password before publishing.' });
      return;
    }

    const existing = publishedSitesStore.get(sanitized.slug);
    if (existing?.status === 'suspended' && !hasValidSuperAdminSession(req)) {
      res.status(403).json({ error: 'This website is suspended by platform moderation.' });
      return;
    }

    const readiness = evaluatePublishReadiness(sanitized);
    if (!readiness.ready) {
      res.status(400).json({
        error: readiness.issues[0] || 'Site does not meet publishing requirements.',
        issues: readiness.issues,
      });
      return;
    }

    // Preserve server-side counters and moderated plan when updating an existing published site
    const finalSite: SiteDocument = {
      ...sanitized,
      plan: existing && !hasValidSuperAdminSession(req) ? existing.plan : sanitized.plan,
      pageViews: Math.max(existing?.pageViews ?? 0, sanitized.pageViews),
      whatsappClicks: Math.max(existing?.whatsappClicks ?? 0, sanitized.whatsappClicks),
      createdAt: existing?.createdAt || sanitized.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    publishedSitesStore.set(finalSite.slug, finalSite);
    publishedSiteRegistry.set(finalSite.slug, {
      slug: finalSite.slug,
      updatedAt: finalSite.updatedAt,
    });
    persistPublishedSites();

    const baseUrl = getBaseUrl(req);
    res.json({
      ok: true,
      site: finalSite,
      publicPath: `/site/${finalSite.slug}`,
      publicUrl: `${baseUrl}/site/${finalSite.slug}`,
    });
  });

  app.post('/api/sites/:slug/unpublish', (req, res) => {
    const slug = String(req.params.slug || '').trim().toLowerCase();
    if (!SLUG_REGEX.test(slug)) {
      res.status(400).json({ error: 'Invalid site slug.' });
      return;
    }
    if (sitePasswordHashes.has(slug) && !hasValidSiteSession(req, slug)) {
      res.status(401).json({ error: 'Unlock this site with its admin password first.' });
      return;
    }
    const existing = publishedSitesStore.get(slug);
    if (existing) {
      publishedSitesStore.set(slug, {
        ...existing,
        status: 'draft',
        updatedAt: new Date().toISOString(),
      });
      persistPublishedSites();
    }
    publishedSiteRegistry.delete(slug);
    res.json({ ok: true });
  });

  app.post('/api/sites/:slug/moderate', (req, res) => {
    if (!hasValidSuperAdminSession(req)) {
      res.status(401).json({ error: 'Super Admin authentication required.' });
      return;
    }
    const slug = String(req.params.slug || '').trim().toLowerCase();
    if (!SLUG_REGEX.test(slug)) {
      res.status(400).json({ error: 'Invalid site slug.' });
      return;
    }
    const existing = publishedSitesStore.get(slug);
    if (!existing) {
      res.json({ ok: true });
      return;
    }
    const status = req.body?.status;
    const plan = req.body?.plan;
    const updated: SiteDocument = {
      ...existing,
      status:
        status === 'published' || status === 'draft' || status === 'suspended'
          ? status
          : existing.status,
      plan: plan === 'pro' || plan === 'free' ? plan : existing.plan,
      updatedAt: new Date().toISOString(),
    };
    publishedSitesStore.set(slug, updated);
    if (updated.status === 'published') {
      publishedSiteRegistry.set(slug, { slug, updatedAt: updated.updatedAt });
    } else {
      publishedSiteRegistry.delete(slug);
    }
    persistPublishedSites();
    res.json({ ok: true, site: updated });
  });

  app.post('/api/sites/:slug/metric', (req, res) => {
    const slug = String(req.params.slug || '').trim().toLowerCase();
    const rawMetric = req.body?.metric;
    if (!SLUG_REGEX.test(slug) || (rawMetric !== 'pageViews' && rawMetric !== 'whatsappClicks')) {
      res.status(400).json({ error: 'Invalid metric request.' });
      return;
    }
    const metric: 'pageViews' | 'whatsappClicks' = rawMetric;
    const existing = publishedSitesStore.get(slug);
    if (!existing || existing.status !== 'published') {
      res.json({ ok: true });
      return;
    }
    const updated: SiteDocument = {
      ...existing,
      [metric]: existing[metric] + 1,
    };
    publishedSitesStore.set(slug, updated);
    persistPublishedSites();
    res.json({ ok: true, value: updated[metric] });
  });

  app.post('/api/sites/:slug/enquiries', (req, res) => {
    const slug = String(req.params.slug || '').trim().toLowerCase();
    if (!SLUG_REGEX.test(slug)) {
      res.status(400).json({ error: 'Invalid site slug.' });
      return;
    }
    const senderName = typeof req.body?.senderName === 'string' ? req.body.senderName : '';
    const senderEmail = typeof req.body?.senderEmail === 'string' ? req.body.senderEmail : '';
    const message = typeof req.body?.message === 'string' ? req.body.message : '';

    const check = validateEnquiryInput({ senderName, senderEmail, message });
    if (!check.valid) {
      res.status(400).json({ error: 'Invalid enquiry details.', errors: check.errors });
      return;
    }

    const now = new Date().toISOString();
    const entry: EnquiryDocument = {
      id: `enq-${Date.now().toString(36)}-${crypto.randomBytes(2).toString('hex')}`,
      siteId: slug,
      senderName: senderName.trim().slice(0, 100),
      senderEmail: senderEmail.trim().slice(0, 160),
      message: message.trim().slice(0, 2000),
      status: 'new',
      createdAt: now,
      updatedAt: now,
    };
    const existing = serverEnquiriesStore.get(slug) ?? [];
    serverEnquiriesStore.set(slug, [entry, ...existing].slice(0, 100));
    persistEnquiries();
    res.json({ ok: true, enquiry: entry });
  });

  app.get('/api/sites/:slug/enquiries', (req, res) => {
    const slug = String(req.params.slug || '').trim().toLowerCase();
    if (!SLUG_REGEX.test(slug)) {
      res.status(400).json({ error: 'Invalid site slug.' });
      return;
    }
    if (sitePasswordHashes.has(slug) && !hasValidSiteSession(req, slug)) {
      res.status(401).json({ error: 'Site authentication required.' });
      return;
    }
    res.json({ enquiries: serverEnquiriesStore.get(slug) ?? [] });
  });

  // ============================================================
  // SECRET SUPER ADMIN AUTHENTICATION ROUTES (/api/admin-auth/*)
  // ============================================================
  app.get('/api/admin-auth/status', (req, res) => {
    res.json({
      configured: isSuperAdminConfigured(),
      authenticated: hasValidSuperAdminSession(req),
      envManaged: getConfiguredEnvAdminPassword() !== null,
    });
  });

  // One-time atomic setup when WEBIXO_ADMIN_PASSWORD env secret is not yet set
  app.post('/api/admin-auth/claim', (req, res) => {
    if (isSuperAdminConfigured()) {
      res.status(409).json({ error: 'Master access is already configured.' });
      return;
    }

    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const strengthErr = validatePasswordStrength(password);
    if (strengthErr) {
      res.status(400).json({ error: strengthErr });
      return;
    }

    claimedAdminHash = hashPassword(password);
    const token = signSessionToken({ scope: 'super_admin' }, SESSION_SIGNING_SECRET, 60 * 60 * 4);
    res.json({ ok: true, token });
  });

  app.post('/api/admin-auth/login', (req, res) => {
    const ip = getClientIp(req);
    const rate = adminRateLimiter.check(`admin:${ip}`);
    if (!rate.allowed) {
      res.status(429).json({
        error: `Too many failed attempts. Try again in ${rate.retryAfterSec} seconds.`,
      });
      return;
    }

    if (!isSuperAdminConfigured()) {
      res.status(412).json({ error: 'Master access has not been initialized yet.' });
      return;
    }

    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!password || !verifySuperAdminPassword(password)) {
      const fail = adminRateLimiter.recordFailure(`admin:${ip}`);
      res.status(401).json({
        error: fail.locked
          ? 'Access temporarily locked due to repeated invalid attempts.'
          : 'Invalid credentials.',
      });
      return;
    }

    adminRateLimiter.reset(`admin:${ip}`);
    const token = signSessionToken({ scope: 'super_admin' }, SESSION_SIGNING_SECRET, 60 * 60 * 4);
    res.json({ ok: true, token });
  });

  app.post('/api/admin-auth/logout', (req, res) => {
    const token = getBearerToken(req);
    if (token) {
      revokedTokens.add(token);
    }
    res.json({ ok: true });
  });

  app.post('/api/admin-auth/change-password', (req, res) => {
    if (!hasValidSuperAdminSession(req)) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (getConfiguredEnvAdminPassword() !== null) {
      res.status(400).json({
        error: 'Master password is managed via WEBIXO_ADMIN_PASSWORD in Secrets.',
      });
      return;
    }
    const currentPassword =
      typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
    if (!verifySuperAdminPassword(currentPassword)) {
      res.status(401).json({ error: 'Current password is incorrect.' });
      return;
    }
    const strengthErr = validatePasswordStrength(newPassword);
    if (strengthErr) {
      res.status(400).json({ error: strengthErr });
      return;
    }
    claimedAdminHash = hashPassword(newPassword);
    const token = signSessionToken({ scope: 'super_admin' }, SESSION_SIGNING_SECRET, 60 * 60 * 4);
    res.json({ ok: true, token });
  });

  // ============================================================
  // CUSTOMER SITE ADMIN PASSWORD VAULT (/api/site-auth/*)
  // ============================================================
  app.get('/api/site-auth/protected-slugs', (_req, res) => {
    res.json({ slugs: Array.from(sitePasswordHashes.keys()) });
  });

  app.get('/api/site-auth/status', (req, res) => {
    const slug = typeof req.query.slug === 'string' ? req.query.slug.trim().toLowerCase() : '';
    if (!SLUG_REGEX.test(slug)) {
      res.status(400).json({ error: 'Invalid site slug.' });
      return;
    }
    const isProtected = sitePasswordHashes.has(slug);
    const unlocked = !isProtected || hasValidSiteSession(req, slug);
    res.json({ slug, protected: isProtected, unlocked });
  });

  app.post('/api/site-auth/set-password', (req, res) => {
    const slug = typeof req.body?.slug === 'string' ? req.body.slug.trim().toLowerCase() : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
    const currentPassword =
      typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';

    if (!SLUG_REGEX.test(slug)) {
      res.status(400).json({ error: 'Invalid site slug.' });
      return;
    }

    const strengthErr = validatePasswordStrength(newPassword);
    if (strengthErr) {
      res.status(400).json({ error: strengthErr });
      return;
    }

    const existingHash = sitePasswordHashes.get(slug);
    if (existingHash) {
      const isSuperAdmin = hasValidSuperAdminSession(req);
      const currentValid = Boolean(currentPassword && verifyPassword(currentPassword, existingHash));
      if (!isSuperAdmin && !currentValid) {
        res.status(401).json({ error: 'Enter the current site admin password to change it.' });
        return;
      }
    }

    sitePasswordHashes.set(slug, hashPassword(newPassword));
    const token = signSessionToken(
      { scope: 'site_admin', siteSlug: slug },
      SESSION_SIGNING_SECRET,
      60 * 60 * 4
    );
    res.json({ ok: true, protected: true, token });
  });

  app.post('/api/site-auth/verify', (req, res) => {
    const slug = typeof req.body?.slug === 'string' ? req.body.slug.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!SLUG_REGEX.test(slug)) {
      res.status(400).json({ error: 'Invalid site slug.' });
      return;
    }

    const ip = getClientIp(req);
    const rateKey = `site:${slug}:${ip}`;
    const rate = siteRateLimiter.check(rateKey);
    if (!rate.allowed) {
      res.status(429).json({
        error: `Too many failed attempts. Try again in ${rate.retryAfterSec} seconds.`,
      });
      return;
    }

    const existingHash = sitePasswordHashes.get(slug);
    if (!existingHash) {
      res.json({ ok: true, protected: false });
      return;
    }

    if (!password || !verifyPassword(password, existingHash)) {
      const fail = siteRateLimiter.recordFailure(rateKey);
      res.status(401).json({
        error: fail.locked
          ? 'Locked temporarily after repeated wrong passwords.'
          : 'Incorrect site admin password.',
      });
      return;
    }

    siteRateLimiter.reset(rateKey);
    const token = signSessionToken(
      { scope: 'site_admin', siteSlug: slug },
      SESSION_SIGNING_SECRET,
      60 * 60 * 4
    );
    res.json({ ok: true, protected: true, token });
  });

  app.post('/api/site-auth/remove-password', (req, res) => {
    const slug = typeof req.body?.slug === 'string' ? req.body.slug.trim().toLowerCase() : '';
    const currentPassword =
      typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';

    if (!SLUG_REGEX.test(slug)) {
      res.status(400).json({ error: 'Invalid site slug.' });
      return;
    }

    const existingHash = sitePasswordHashes.get(slug);
    if (!existingHash) {
      res.json({ ok: true, protected: false });
      return;
    }

    const isSuperAdmin = hasValidSuperAdminSession(req);
    const currentValid = Boolean(currentPassword && verifyPassword(currentPassword, existingHash));
    if (!isSuperAdmin && !currentValid) {
      res.status(401).json({ error: 'Enter the current site admin password to remove protection.' });
      return;
    }

    sitePasswordHashes.delete(slug);
    res.json({ ok: true, protected: false });
  });

  // Sync published site slugs for dynamic sitemap.xml generation
  app.post('/api/sitemap-registry', (req, res) => {
    const sites = Array.isArray(req.body?.sites) ? req.body.sites : [];
    for (const entry of sites.slice(0, 200)) {
      const slug = typeof entry?.slug === 'string' ? entry.slug.trim() : '';
      if (!SLUG_REGEX.test(slug)) continue;
      const updatedAt =
        typeof entry?.updatedAt === 'string' && !Number.isNaN(Date.parse(entry.updatedAt))
          ? entry.updatedAt
          : new Date().toISOString();
      publishedSiteRegistry.set(slug, { slug, updatedAt });
    }
    res.json({ ok: true, indexedCount: publishedSiteRegistry.size });
  });

  // Dynamic robots.txt
  app.get('/robots.txt', (req, res) => {
    const baseUrl = getBaseUrl(req);
    const content = [
      'User-agent: *',
      'Allow: /',
      'Allow: /site/',
      'Disallow: /dashboard',
      'Disallow: /admin',
      'Disallow: /api/',
      '',
      `Sitemap: ${baseUrl}/sitemap.xml`,
    ].join('\n');
    res.type('text/plain').send(content);
  });

  // Dynamic sitemap.xml for landing page + every published user site
  app.get('/sitemap.xml', (req, res) => {
    const baseUrl = getBaseUrl(req);
    const today = new Date().toISOString().slice(0, 10);

    const urls = [
      `  <url>\n    <loc>${escapeXml(baseUrl)}/</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>1.0</priority>\n  </url>`,
      ...Array.from(publishedSiteRegistry.values()).map((entry) => {
        const lastmod = entry.updatedAt.slice(0, 10);
        return [
          '  <url>',
          `    <loc>${escapeXml(`${baseUrl}/site/${entry.slug}`)}</loc>`,
          `    <lastmod>${escapeXml(lastmod)}</lastmod>`,
          '    <changefreq>weekly</changefreq>',
          '    <priority>0.8</priority>',
          '  </url>',
        ].join('\n');
      }),
    ];

    const xml = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      ...urls,
      '</urlset>',
    ].join('\n');

    res.type('application/xml').send(xml);
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Webixo server listening on http://localhost:${PORT}`);
  });
}

void startServer();
