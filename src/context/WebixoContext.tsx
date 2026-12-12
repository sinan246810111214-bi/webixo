import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  auth,
  deleteEnquiryFromFirestore,
  ensureUserProfile,
  fetchAllSitesAdminFromFirestore,
  fetchAllUsersAdminFromFirestore,
  fetchPlatformConfigFromFirestore,
  fetchPublishedSitesFromFirestore,
  fetchSiteBySlugFromFirestore,
  fetchSiteEnquiriesFromFirestore,
  fetchUserSitesFromFirestore,
  incrementSiteMetricInFirestore,
  isBootstrappedAdminUser,
  moderateSiteInFirestore,
  savePlatformConfigToFirestore,
  saveSiteToFirestore,
  signInWithGoogle,
  signOutUser,
  submitEnquiryToFirestore,
  updateEnquiryStatusInFirestore,
} from '../lib/firebase';
import {
  DEFAULT_PLATFORM_CONFIG,
  INITIAL_SEED_ENQUIRIES,
  INITIAL_SEED_SITES,
  INITIAL_SEED_USERS,
} from '../lib/seed-data';
import { normalizeSlug, sanitizeSitePayload } from '../lib/webixo-logic';
import type {
  EnquiryDocument,
  EnquiryStatus,
  PlatformConfig,
  PlanType,
  SiteDocument,
  SiteStatus,
  TemplateType,
  UserAccount,
} from '../types/webixo';

const LS_SITES_KEY = 'webixo_sites_v1';
const LS_CONFIG_KEY = 'webixo_platform_config_v1';
const LS_ENQUIRIES_KEY = 'webixo_enquiries_v1';
const LS_PROMO_DISMISSED_KEY = 'webixo_promo_dismissed_v1';

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota issues in restricted iframes
  }
}

interface AuthActionResult {
  ok: boolean;
  error?: string;
}

export interface CreateSiteInput {
  template: TemplateType;
  name: string;
  slug?: string;
  role?: string;
  location?: string;
  whatsappNumber?: string;
  sitePassword?: string;
}

export interface PublishSiteResult {
  ok: boolean;
  site?: SiteDocument;
  publicPath?: string;
  publicUrl?: string;
  savedToCloud?: boolean;
  error?: string;
  issues?: string[];
}

interface WebixoContextValue {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  authError: string | null;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  sites: SiteDocument[];
  activeSiteId: string;
  setActiveSiteId: (id: string) => void;
  activeSite: SiteDocument;
  enquiries: EnquiryDocument[];
  users: UserAccount[];
  platformConfig: PlatformConfig;
  promoDismissed: boolean;
  dismissPromo: () => void;
  saveSite: (site: SiteDocument) => Promise<{ savedToCloud: boolean; error?: string }>;
  publishSite: (site: SiteDocument) => Promise<PublishSiteResult>;
  unpublishSite: (site: SiteDocument) => Promise<{ ok: boolean; error?: string }>;
  createNewSite: (
    templateOrInput: TemplateType | CreateSiteInput,
    name?: string
  ) => Promise<SiteDocument>;
  resolvePublicSite: (slug: string) => Promise<SiteDocument | null>;
  submitEnquiry: (
    siteId: string,
    payload: { senderName: string; senderEmail: string; message: string }
  ) => Promise<void>;
  updateEnquiryStatus: (siteId: string, enquiryId: string, status: EnquiryStatus) => Promise<void>;
  deleteEnquiry: (siteId: string, enquiryId: string) => Promise<void>;
  recordSiteMetric: (siteSlug: string, metric: 'pageViews' | 'whatsappClicks') => void;
  updatePlatformConfig: (
    next: PlatformConfig
  ) => Promise<{ savedToCloud: boolean; error?: string }>;
  moderateSite: (
    siteSlug: string,
    patch: { status?: SiteStatus; plan?: PlanType }
  ) => Promise<{ savedToCloud: boolean }>;
  getSiteBySlug: (slug: string) => SiteDocument | undefined;

  // In-memory security vault state (never persisted in browser storage)
  superAdminToken: string | null;
  setSuperAdminToken: (token: string | null) => void;
  logoutSuperAdmin: () => Promise<void>;
  protectedSiteSlugs: Set<string>;
  refreshProtectedSiteSlugs: () => Promise<void>;
  isSiteProtected: (slug: string) => boolean;
  isSiteUnlocked: (slug: string) => boolean;
  setSitePassword: (
    slug: string,
    newPassword: string,
    currentPassword?: string
  ) => Promise<AuthActionResult>;
  verifySitePassword: (slug: string, password: string) => Promise<AuthActionResult>;
  removeSitePassword: (slug: string, currentPassword?: string) => Promise<AuthActionResult>;
  lockSiteSession: (slug: string) => void;
}

const WebixoContext = createContext<WebixoContextValue | null>(null);

async function syncSitemapToServer(sites: SiteDocument[]) {
  try {
    const published = sites
      .filter((s) => s.status === 'published')
      .map((s) => ({
        slug: s.slug,
        updatedAt: s.updatedAt,
      }));
    await fetch('/api/sitemap-registry', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sites: published }),
    });
  } catch {
    // Non-blocking background sync for dynamic sitemap.xml
  }
}

export function WebixoProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [sites, setSites] = useState<SiteDocument[]>(() => {
    const stored = readStorage<SiteDocument[]>(LS_SITES_KEY, INITIAL_SEED_SITES);
    const existingSlugs = new Set(stored.map((s) => s.slug));
    const missingSeeds = INITIAL_SEED_SITES.filter((seed) => !existingSlugs.has(seed.slug));
    return missingSeeds.length > 0 ? [...stored, ...missingSeeds] : stored;
  });
  const sitesRef = useRef<SiteDocument[]>(sites);
  sitesRef.current = sites;
  const [activeSiteId, setActiveSiteId] = useState<string>(() => {
    const initial = readStorage<SiteDocument[]>(LS_SITES_KEY, INITIAL_SEED_SITES);
    return initial[0]?.id ?? 'aravind-works';
  });
  const [enquiries, setEnquiries] = useState<EnquiryDocument[]>(() =>
    readStorage<EnquiryDocument[]>(LS_ENQUIRIES_KEY, INITIAL_SEED_ENQUIRIES)
  );
  const [users, setUsers] = useState<UserAccount[]>(INITIAL_SEED_USERS);
  const [platformConfig, setPlatformConfig] = useState<PlatformConfig>(() =>
    readStorage<PlatformConfig>(LS_CONFIG_KEY, DEFAULT_PLATFORM_CONFIG)
  );
  const [promoDismissed, setPromoDismissed] = useState<boolean>(() =>
    readStorage<boolean>(LS_PROMO_DISMISSED_KEY, false)
  );
  const [cloudSiteSlugs, setCloudSiteSlugs] = useState<Set<string>>(() => new Set());

  // Strictly in-memory session tokens (never persisted to localStorage/sessionStorage)
  const [superAdminToken, setSuperAdminToken] = useState<string | null>(null);
  const [siteTokens, setSiteTokens] = useState<Record<string, string>>({});
  const [protectedSiteSlugs, setProtectedSiteSlugs] = useState<Set<string>>(() => new Set());

  const isAdmin = useMemo(() => isBootstrappedAdminUser(user), [user]);

  const getAuthHeaderForSite = useCallback(
    (slug: string): Record<string, string> => {
      const token = siteTokens[slug.trim().toLowerCase()] || superAdminToken;
      return token ? { Authorization: `Bearer ${token}` } : {};
    },
    [siteTokens, superAdminToken]
  );

  const refreshProtectedSiteSlugs = useCallback(async () => {
    try {
      const res = await fetch('/api/site-auth/protected-slugs', { cache: 'no-store' });
      if (!res.ok) return;
      const data = (await res.json()) as { slugs?: unknown };
      if (Array.isArray(data.slugs)) {
        setProtectedSiteSlugs(
          new Set(data.slugs.filter((s): s is string => typeof s === 'string'))
        );
      }
    } catch {
      // Ignore transient network errors
    }
  }, []);

  useEffect(() => {
    void refreshProtectedSiteSlugs();
  }, [refreshProtectedSiteSlugs]);

  const logoutSuperAdmin = useCallback(async () => {
    const token = superAdminToken;
    setSuperAdminToken(null);
    if (!token) return;
    try {
      await fetch('/api/admin-auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
    } catch {
      // Token cleared in memory regardless
    }
  }, [superAdminToken]);

  const isSiteProtected = useCallback(
    (slug: string) => protectedSiteSlugs.has(slug.trim().toLowerCase()),
    [protectedSiteSlugs]
  );

  const isSiteUnlocked = useCallback(
    (slug: string) => {
      const normalized = slug.trim().toLowerCase();
      if (!protectedSiteSlugs.has(normalized)) return true;
      if (superAdminToken) return true;
      return Boolean(siteTokens[normalized]);
    },
    [protectedSiteSlugs, siteTokens, superAdminToken]
  );

  const setSitePassword = useCallback(
    async (
      slug: string,
      newPassword: string,
      currentPassword?: string
    ): Promise<AuthActionResult> => {
      const normalized = slug.trim().toLowerCase();
      try {
        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        if (superAdminToken) {
          headers.Authorization = `Bearer ${superAdminToken}`;
        }
        const res = await fetch('/api/site-auth/set-password', {
          method: 'POST',
          headers,
          body: JSON.stringify({
            slug: normalized,
            newPassword,
            currentPassword: currentPassword || undefined,
          }),
        });
        const data = (await res.json()) as { ok?: boolean; token?: string; error?: string };
        if (!res.ok || !data.ok) {
          return { ok: false, error: data.error || 'Could not save site password.' };
        }
        setProtectedSiteSlugs((prev) => new Set(prev).add(normalized));
        if (data.token) {
          setSiteTokens((prev) => ({ ...prev, [normalized]: data.token as string }));
        }
        return { ok: true };
      } catch {
        return { ok: false, error: 'Network error while updating site password.' };
      }
    },
    [superAdminToken]
  );

  const verifySitePassword = useCallback(
    async (slug: string, password: string): Promise<AuthActionResult> => {
      const normalized = slug.trim().toLowerCase();
      try {
        const res = await fetch('/api/site-auth/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ slug: normalized, password }),
        });
        const data = (await res.json()) as {
          ok?: boolean;
          token?: string;
          protected?: boolean;
          error?: string;
        };
        if (!res.ok || !data.ok) {
          return { ok: false, error: data.error || 'Incorrect site admin password.' };
        }
        if (data.token) {
          setSiteTokens((prev) => ({ ...prev, [normalized]: data.token as string }));
        }
        if (data.protected === false) {
          setProtectedSiteSlugs((prev) => {
            const next = new Set(prev);
            next.delete(normalized);
            return next;
          });
        }
        return { ok: true };
      } catch {
        return { ok: false, error: 'Unable to verify password right now.' };
      }
    },
    []
  );

  const removeSitePassword = useCallback(
    async (slug: string, currentPassword?: string): Promise<AuthActionResult> => {
      const normalized = slug.trim().toLowerCase();
      try {
        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        if (superAdminToken) {
          headers.Authorization = `Bearer ${superAdminToken}`;
        }
        const res = await fetch('/api/site-auth/remove-password', {
          method: 'POST',
          headers,
          body: JSON.stringify({
            slug: normalized,
            currentPassword: currentPassword || undefined,
          }),
        });
        const data = (await res.json()) as { ok?: boolean; error?: string };
        if (!res.ok || !data.ok) {
          return { ok: false, error: data.error || 'Could not remove site password.' };
        }
        setProtectedSiteSlugs((prev) => {
          const next = new Set(prev);
          next.delete(normalized);
          return next;
        });
        setSiteTokens((prev) => {
          const next = { ...prev };
          delete next[normalized];
          return next;
        });
        return { ok: true };
      } catch {
        return { ok: false, error: 'Network error while removing site password.' };
      }
    },
    [superAdminToken]
  );

  const lockSiteSession = useCallback((slug: string) => {
    const normalized = slug.trim().toLowerCase();
    setSiteTokens((prev) => {
      if (!prev[normalized]) return prev;
      const next = { ...prev };
      delete next[normalized];
      return next;
    });
  }, []);

  useEffect(() => {
    writeStorage(LS_SITES_KEY, sites);
    void syncSitemapToServer(sites);
  }, [sites]);

  useEffect(() => {
    writeStorage(LS_CONFIG_KEY, platformConfig);
  }, [platformConfig]);

  useEffect(() => {
    writeStorage(LS_ENQUIRIES_KEY, enquiries);
  }, [enquiries]);

  // Initial public config & published sites sync from Server + Firestore
  useEffect(() => {
    let active = true;
    async function loadPublicData() {
      const [remoteConfig, remotePublished, serverPublished] = await Promise.all([
        fetchPlatformConfigFromFirestore(),
        fetchPublishedSitesFromFirestore(),
        fetch('/api/sites', { cache: 'no-store' })
          .then((r) => (r.ok ? r.json() : { sites: [] }))
          .then((d: { sites?: SiteDocument[] }) => (Array.isArray(d.sites) ? d.sites : []))
          .catch(() => [] as SiteDocument[]),
      ]);
      if (!active) return;

      if (remoteConfig) {
        setPlatformConfig(remoteConfig);
      }

      if (remotePublished.length > 0) {
        setCloudSiteSlugs((prev) => {
          const next = new Set(prev);
          remotePublished.forEach((s) => next.add(s.slug));
          return next;
        });
      }

      if (remotePublished.length > 0 || serverPublished.length > 0) {
        setSites((prev) => {
          const map = new Map(prev.map((s) => [s.slug, s]));
          remotePublished.forEach((s) => map.set(s.slug, s));
          serverPublished.forEach((s) => map.set(s.slug, s));
          return Array.from(map.values());
        });
      }
    }
    void loadPublicData();
    return () => {
      active = false;
    };
  }, []);

  // Load server enquiries for active site when unlocked
  useEffect(() => {
    const slug = activeSiteId.trim().toLowerCase();
    if (!slug) return;
    if (protectedSiteSlugs.has(slug) && !siteTokens[slug] && !superAdminToken) return;

    let active = true;
    async function loadServerEnquiries() {
      try {
        const res = await fetch(`/api/sites/${encodeURIComponent(slug)}/enquiries`, {
          headers: getAuthHeaderForSite(slug),
          cache: 'no-store',
        });
        if (!res.ok || !active) return;
        const data = (await res.json()) as { enquiries?: EnquiryDocument[] };
        if (Array.isArray(data.enquiries) && data.enquiries.length > 0) {
          setEnquiries((prev) => {
            const map = new Map(prev.map((e) => [e.id, e]));
            data.enquiries!.forEach((e) => map.set(e.id, e));
            return Array.from(map.values()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
          });
        }
      } catch {
        // Ignore transient network errors
      }
    }
    void loadServerEnquiries();
    return () => {
      active = false;
    };
  }, [activeSiteId, protectedSiteSlugs, siteTokens, superAdminToken, getAuthHeaderForSite]);

  // Auth listener & authenticated Firestore hydration
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);

      if (!firebaseUser) return;

      try {
        await ensureUserProfile(firebaseUser);
        const userSites = await fetchUserSitesFromFirestore(firebaseUser.uid);
        if (userSites.length > 0) {
          setCloudSiteSlugs((prev) => {
            const next = new Set(prev);
            userSites.forEach((s) => next.add(s.slug));
            return next;
          });
          setSites((prev) => {
            const map = new Map(prev.map((s) => [s.slug, s]));
            userSites.forEach((s) => map.set(s.slug, s));
            return Array.from(map.values());
          });

          const enquiryLists = await Promise.all(
            userSites.slice(0, 5).map((s) => fetchSiteEnquiriesFromFirestore(s.slug).catch(() => []))
          );
          const merged = enquiryLists.flat();
          if (merged.length > 0) {
            setEnquiries((prev) => {
              const map = new Map(prev.map((e) => [e.id, e]));
              merged.forEach((e) => map.set(e.id, e));
              return Array.from(map.values()).sort((a, b) =>
                b.createdAt.localeCompare(a.createdAt)
              );
            });
          }
        }

        if (isBootstrappedAdminUser(firebaseUser)) {
          const [allSites, allUsers] = await Promise.all([
            fetchAllSitesAdminFromFirestore().catch(() => []),
            fetchAllUsersAdminFromFirestore().catch(() => []),
          ]);
          if (allSites.length > 0) {
            setCloudSiteSlugs((prev) => {
              const next = new Set(prev);
              allSites.forEach((s) => next.add(s.slug));
              return next;
            });
            setSites((prev) => {
              const map = new Map(prev.map((s) => [s.slug, s]));
              allSites.forEach((s) => map.set(s.slug, s));
              return Array.from(map.values());
            });
          }
          if (allUsers.length > 0) {
            setUsers((prev) => {
              const map = new Map(prev.map((u) => [u.uid, u]));
              allUsers.forEach((u) => map.set(u.uid, u));
              return Array.from(map.values());
            });
          }
        }
      } catch (err) {
        console.error('Sync after sign-in failed:', err);
      }
    });

    return () => unsubscribe();
  }, []);

  const signIn = useCallback(async () => {
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to sign in with Google.';
      setAuthError(msg);
    }
  }, []);

  const signOut = useCallback(async () => {
    setAuthError(null);
    await signOutUser();
  }, []);

  const activeSite = useMemo(() => {
    return (
      sites.find((s) => s.id === activeSiteId || s.slug === activeSiteId) ??
      sites[0] ??
      INITIAL_SEED_SITES[0]
    );
  }, [sites, activeSiteId]);

  const saveSite = useCallback(
    async (raw: SiteDocument): Promise<{ savedToCloud: boolean; error?: string }> => {
      const now = new Date().toISOString();
      const ownerId = user ? user.uid : raw.ownerId;
      const sanitized = sanitizeSitePayload({
        ...raw,
        ownerId,
        updatedAt: now,
      });

      setSites((prev) => {
        const exists = prev.some((s) => s.slug === sanitized.slug || s.id === raw.id);
        if (!exists) return [sanitized, ...prev];
        return prev.map((s) => (s.id === raw.id || s.slug === sanitized.slug ? sanitized : s));
      });
      setActiveSiteId(sanitized.slug);

      if (user && user.emailVerified) {
        try {
          const isNew = !cloudSiteSlugs.has(sanitized.slug);
          await saveSiteToFirestore(sanitized, isNew);
          setCloudSiteSlugs((prev) => new Set(prev).add(sanitized.slug));
          return { savedToCloud: true };
        } catch (err) {
          return {
            savedToCloud: false,
            error: err instanceof Error ? err.message : 'Saved locally; cloud sync rejected.',
          };
        }
      }

      return { savedToCloud: false };
    },
    [user, cloudSiteSlugs]
  );

  const publishSite = useCallback(
    async (raw: SiteDocument): Promise<PublishSiteResult> => {
      const now = new Date().toISOString();
      const candidate = sanitizeSitePayload({
        ...raw,
        ownerId: user ? user.uid : raw.ownerId,
        status: 'published',
        updatedAt: now,
      });

      try {
        const res = await fetch('/api/sites/publish', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...getAuthHeaderForSite(candidate.slug),
          },
          body: JSON.stringify({ site: candidate }),
        });

        const data = (await res.json()) as {
          ok?: boolean;
          site?: SiteDocument;
          publicPath?: string;
          publicUrl?: string;
          error?: string;
          issues?: string[];
        };

        if (!res.ok || !data.ok || !data.site) {
          return {
            ok: false,
            error: data.error || 'Could not publish website.',
            issues: data.issues,
          };
        }

        const publishedSite = data.site;
        setSites((prev) => {
          const exists = prev.some((s) => s.slug === publishedSite.slug || s.id === raw.id);
          if (!exists) return [publishedSite, ...prev];
          return prev.map((s) =>
            s.id === raw.id || s.slug === publishedSite.slug ? publishedSite : s
          );
        });
        setActiveSiteId(publishedSite.slug);

        let savedToCloud = false;
        if (user && user.emailVerified) {
          try {
            const isNew = !cloudSiteSlugs.has(publishedSite.slug);
            await saveSiteToFirestore(publishedSite, isNew);
            setCloudSiteSlugs((prev) => new Set(prev).add(publishedSite.slug));
            savedToCloud = true;
          } catch {
            // Published on server successfully even if Firestore sync failed
          }
        }

        const publicPath = data.publicPath || `/site/${publishedSite.slug}`;
        const publicUrl = `${window.location.origin}${publicPath}`;
        return {
          ok: true,
          site: publishedSite,
          publicPath,
          publicUrl,
          savedToCloud,
        };
      } catch {
        return { ok: false, error: 'Network error while publishing website.' };
      }
    },
    [user, cloudSiteSlugs, getAuthHeaderForSite]
  );

  const unpublishSite = useCallback(
    async (raw: SiteDocument): Promise<{ ok: boolean; error?: string }> => {
      const slug = raw.slug.trim().toLowerCase();
      try {
        const res = await fetch(`/api/sites/${encodeURIComponent(slug)}/unpublish`, {
          method: 'POST',
          headers: getAuthHeaderForSite(slug),
        });
        if (!res.ok) {
          const data = (await res.json().catch(() => ({}))) as { error?: string };
          return { ok: false, error: data.error || 'Could not unpublish site.' };
        }
        const draftSite: SiteDocument = { ...raw, status: 'draft', updatedAt: new Date().toISOString() };
        await saveSite(draftSite);
        return { ok: true };
      } catch {
        return { ok: false, error: 'Network error while unpublishing site.' };
      }
    },
    [getAuthHeaderForSite, saveSite]
  );

  const createNewSite = useCallback(
    async (
      templateOrInput: TemplateType | CreateSiteInput,
      legacyName?: string
    ): Promise<SiteDocument> => {
      const input: CreateSiteInput =
        typeof templateOrInput === 'string'
          ? { template: templateOrInput, name: legacyName || `My ${templateOrInput} site` }
          : templateOrInput;

      const templateBase =
        INITIAL_SEED_SITES.find((s) => s.template === input.template) ?? INITIAL_SEED_SITES[0];
      const cleanName = input.name.trim() || `My ${input.template} site`;
      const requestedSlug = input.slug ? normalizeSlug(input.slug) : '';
      const suffix = Math.random().toString(36).slice(2, 6);
      const fallbackSlug = `${normalizeSlug(cleanName).slice(0, 42) || input.template}-${suffix}`;
      const slug = requestedSlug.length >= 2 ? requestedSlug : fallbackSlug;

      const role = input.role?.trim() || templateBase.profile.role;
      const location = input.location?.trim() || templateBase.profile.location;
      const whatsapp = input.whatsappNumber?.trim() || templateBase.profile.whatsappNumber;
      const now = new Date().toISOString();

      const customHeadline =
        input.template === 'ecommerce'
          ? `${cleanName} — Curated products delivered with direct WhatsApp ordering.`
          : input.template === 'jewelry'
          ? `${cleanName} — Handcrafted gold and certified diamond heirlooms.`
          : input.template === 'marketer'
          ? `Turn search intent and ad spend into predictable daily leads.`
          : input.template === 'universal'
          ? `${cleanName} — One clear digital home for everything we offer.`
          : input.template === 'restaurant'
          ? `${cleanName} — Small-batch coffee and kitchen plates served fresh daily.`
          : input.template === 'coach'
          ? `Build measurable strength and lasting performance with ${cleanName}.`
          : input.template === 'agency'
          ? `Build Your Dream Website.`
          : input.template === 'designer'
          ? `Sharp visual identities built to endure.`
          : input.template === 'business'
          ? `${cleanName} delivers dependable ${role.toLowerCase()} across ${location}.`
          : `${cleanName} — ${role} based in ${location}.`;

      const customBio =
        `Welcome to ${cleanName}. Based in ${location}, we specialize in ${role.toLowerCase()} with transparent pricing, thoughtful craftsmanship, and fast direct communication. ` +
        `Explore our featured work, services, and offerings below, and reach out directly via our contact form or WhatsApp whenever you are ready to get started. ` +
        `Every engagement is built around clear timelines, reliable delivery, and long-term value for our clients and customers across Kerala and India.`;

      const initials = cleanName
        .split(/\s+/)
        .map((w) => w[0])
        .join('')
        .slice(0, 2)
        .toUpperCase();

      const fresh: SiteDocument = sanitizeSitePayload({
        ...templateBase,
        id: slug,
        slug,
        ownerId: user?.uid ?? 'public-creator',
        ownerName: user?.displayName ?? cleanName,
        status: 'draft',
        plan: 'free',
        customDomain: '',
        pageViews: 0,
        whatsappClicks: 0,
        profile: {
          ...templateBase.profile,
          name: cleanName,
          role,
          headline: customHeadline,
          bio: customBio,
          location,
          mapQuery: location,
          whatsappNumber: whatsapp,
          logoUrl: '',
        },
        seo: {
          metaTitle: `${cleanName} — ${role} in ${location}`.slice(0, 120),
          metaDescription:
            `Official website of ${cleanName} (${role}) in ${location}. Browse offerings, view details, and connect directly on WhatsApp.`.slice(
              0,
              300
            ),
          faviconText: initials || 'WB',
        },
        createdAt: now,
        updatedAt: now,
      });

      setSites((prev) => [fresh, ...prev.filter((s) => s.slug !== fresh.slug)]);
      setActiveSiteId(fresh.slug);

      if (input.sitePassword && input.sitePassword.trim().length >= 6) {
        await setSitePassword(fresh.slug, input.sitePassword.trim());
      }

      if (user && user.emailVerified) {
        try {
          await saveSiteToFirestore(fresh, true);
          setCloudSiteSlugs((prev) => new Set(prev).add(fresh.slug));
        } catch {
          // Keeps local draft if Firestore rejects
        }
      }
      return fresh;
    },
    [user, setSitePassword]
  );

  const resolvePublicSite = useCallback(
    async (rawSlug: string): Promise<SiteDocument | null> => {
      const slug = rawSlug.trim().toLowerCase();
      // 1. Try server published site store first (most authoritative for newly published sites across browsers)
      try {
        const res = await fetch(`/api/sites/${encodeURIComponent(slug)}`, { cache: 'no-store' });
        if (res.ok) {
          const data = (await res.json()) as { site?: SiteDocument };
          if (data.site) {
            setSites((prev) => {
              const map = new Map(prev.map((s) => [s.slug, s]));
              map.set(data.site!.slug, data.site!);
              return Array.from(map.values());
            });
            return data.site;
          }
        }
      } catch {
        // Fall through to local/Firestore
      }

      // 2. Try local workspace state (covers showcase sites & owner previews)
      const localMatch = sitesRef.current.find((s) => s.slug === slug);
      if (localMatch) return localMatch;

      // 3. Try Firestore direct document read
      const remoteSite = await fetchSiteBySlugFromFirestore(slug);
      if (remoteSite) {
        setCloudSiteSlugs((prev) => new Set(prev).add(remoteSite.slug));
        setSites((prev) => {
          const map = new Map(prev.map((s) => [s.slug, s]));
          map.set(remoteSite.slug, remoteSite);
          return Array.from(map.values());
        });
        return remoteSite;
      }

      return null;
    },
    []
  );

  const submitEnquiry = useCallback(
    async (
      siteId: string,
      payload: { senderName: string; senderEmail: string; message: string }
    ) => {
      const now = new Date().toISOString();
      const localId = `enq-${Date.now().toString(36)}`;
      const nextEnquiry: EnquiryDocument = {
        id: localId,
        siteId,
        senderName: payload.senderName.trim(),
        senderEmail: payload.senderEmail.trim(),
        message: payload.message.trim(),
        status: 'new',
        createdAt: now,
        updatedAt: now,
      };

      setEnquiries((prev) => [nextEnquiry, ...prev]);

      // Persist to server enquiries endpoint so site owners see real visitor enquiries
      try {
        await fetch(`/api/sites/${encodeURIComponent(siteId)}/enquiries`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      } catch {
        // Local enquiry already captured
      }

      if (cloudSiteSlugs.has(siteId)) {
        try {
          await submitEnquiryToFirestore(siteId, payload);
        } catch {
          // Local enquiry already captured
        }
      }
    },
    [cloudSiteSlugs]
  );

  const updateEnquiryStatus = useCallback(
    async (siteId: string, enquiryId: string, status: EnquiryStatus) => {
      const now = new Date().toISOString();
      setEnquiries((prev) =>
        prev.map((e) => (e.id === enquiryId ? { ...e, status, updatedAt: now } : e))
      );
      if (user && cloudSiteSlugs.has(siteId)) {
        try {
          await updateEnquiryStatusInFirestore(siteId, enquiryId, status);
        } catch {
          // Local state updated
        }
      }
    },
    [user, cloudSiteSlugs]
  );

  const deleteEnquiry = useCallback(
    async (siteId: string, enquiryId: string) => {
      setEnquiries((prev) => prev.filter((e) => e.id !== enquiryId));
      if (user && cloudSiteSlugs.has(siteId)) {
        try {
          await deleteEnquiryFromFirestore(siteId, enquiryId);
        } catch {
          // Local state updated
        }
      }
    },
    [user, cloudSiteSlugs]
  );

  const recordSiteMetric = useCallback(
    (siteSlug: string, metric: 'pageViews' | 'whatsappClicks') => {
      setSites((prev) =>
        prev.map((s) => (s.slug === siteSlug ? { ...s, [metric]: s[metric] + 1 } : s))
      );
      void fetch(`/api/sites/${encodeURIComponent(siteSlug)}/metric`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ metric }),
      }).catch(() => {});
      if (cloudSiteSlugs.has(siteSlug)) {
        void incrementSiteMetricInFirestore(siteSlug, metric);
      }
    },
    [cloudSiteSlugs]
  );

  const updatePlatformConfig = useCallback(
    async (next: PlatformConfig): Promise<{ savedToCloud: boolean; error?: string }> => {
      const updated = { ...next, updatedAt: new Date().toISOString() };
      setPlatformConfig(updated);
      if (updated.promoEnabled) {
        setPromoDismissed(false);
        writeStorage(LS_PROMO_DISMISSED_KEY, false);
      }

      if (isAdmin) {
        try {
          await savePlatformConfigToFirestore(updated);
          return { savedToCloud: true };
        } catch (err) {
          return {
            savedToCloud: false,
            error: err instanceof Error ? err.message : 'Unable to save to Firestore.',
          };
        }
      }
      return { savedToCloud: false };
    },
    [isAdmin]
  );

  const moderateSite = useCallback(
    async (
      siteSlug: string,
      patch: { status?: SiteStatus; plan?: PlanType }
    ): Promise<{ savedToCloud: boolean }> => {
      const now = new Date().toISOString();
      setSites((prev) =>
        prev.map((s) =>
          s.slug === siteSlug
            ? {
                ...s,
                status: patch.status ?? s.status,
                plan: patch.plan ?? s.plan,
                updatedAt: now,
              }
            : s
        )
      );

      if (superAdminToken) {
        void fetch(`/api/sites/${encodeURIComponent(siteSlug)}/moderate`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${superAdminToken}`,
          },
          body: JSON.stringify(patch),
        }).catch(() => {});
      }

      if (isAdmin && cloudSiteSlugs.has(siteSlug)) {
        try {
          await moderateSiteInFirestore(siteSlug, patch);
          return { savedToCloud: true };
        } catch {
          return { savedToCloud: false };
        }
      }
      return { savedToCloud: false };
    },
    [isAdmin, cloudSiteSlugs, superAdminToken]
  );

  const dismissPromo = useCallback(() => {
    setPromoDismissed(true);
    writeStorage(LS_PROMO_DISMISSED_KEY, true);
  }, []);

  const getSiteBySlug = useCallback(
    (slug: string) => sites.find((s) => s.slug === slug),
    [sites]
  );

  const value: WebixoContextValue = {
    user,
    authReady,
    isAdmin,
    authError,
    signIn,
    signOut,
    sites,
    activeSiteId,
    setActiveSiteId,
    activeSite,
    enquiries,
    users,
    platformConfig,
    promoDismissed,
    dismissPromo,
    saveSite,
    publishSite,
    unpublishSite,
    createNewSite,
    resolvePublicSite,
    submitEnquiry,
    updateEnquiryStatus,
    deleteEnquiry,
    recordSiteMetric,
    updatePlatformConfig,
    moderateSite,
    getSiteBySlug,
    superAdminToken,
    setSuperAdminToken,
    logoutSuperAdmin,
    protectedSiteSlugs,
    refreshProtectedSiteSlugs,
    isSiteProtected,
    isSiteUnlocked,
    setSitePassword,
    verifySitePassword,
    removeSitePassword,
    lockSiteSession,
  };

  return <WebixoContext.Provider value={value}>{children}</WebixoContext.Provider>;
}

export function useWebixo(): WebixoContextValue {
  const ctx = useContext(WebixoContext);
  if (!ctx) {
    throw new Error('useWebixo must be used inside WebixoProvider');
  }
  return ctx;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class WebixoErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message || 'An unexpected error occurred.' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-white flex items-center justify-center p-6">
          <div className="max-w-md w-full border border-[#E4E4E7] rounded-xl p-6 bg-[#FAFAFA]">
            <h1 className="text-lg font-semibold text-[#18181B]">Something went wrong</h1>
            <p className="text-sm text-[#52525B] mt-2 break-words">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 h-9 px-4 rounded-lg bg-[#18181B] text-white text-xs font-medium"
            >
              Reload application
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
