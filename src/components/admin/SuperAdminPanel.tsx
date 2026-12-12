import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowUpRight,
  Check,
  ExternalLink,
  KeyRound,
  Lock,
  LogIn,
  LogOut,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useWebixo } from '../../context/WebixoContext';
import { cn, navigateTo } from '../../lib/utils';
import { selectAnchorText } from '../../lib/webixo-logic';
import type { PlatformConfig, SiteStatus } from '../../types/webixo';
import { Button, Input, Label, Textarea } from '../ui/primitives';

interface AdminAuthStatus {
  loading: boolean;
  configured: boolean;
  authenticated: boolean;
  envManaged: boolean;
}

export function SuperAdminPanel() {
  const {
    user,
    isAdmin,
    signIn,
    sites,
    users,
    platformConfig,
    updatePlatformConfig,
    moderateSite,
    superAdminToken,
    setSuperAdminToken,
    logoutSuperAdmin,
    protectedSiteSlugs,
    removeSitePassword,
    refreshProtectedSiteSlugs,
  } = useWebixo();

  const [authStatus, setAuthStatus] = useState<AdminAuthStatus>({
    loading: true,
    configured: true,
    authenticated: false,
    envManaged: false,
  });

  // Gate form states (zero hints, zero leaked data before auth)
  const [gatePassword, setGatePassword] = useState('');
  const [gateConfirmPassword, setGateConfirmPassword] = useState('');
  const [gateError, setGateError] = useState<string | null>(null);
  const [gateSubmitting, setGateSubmitting] = useState(false);

  // Master password rotation state (when not env-managed)
  const [rotateCurrent, setRotateCurrent] = useState('');
  const [rotateNext, setRotateNext] = useState('');
  const [rotateConfirm, setRotateConfirm] = useState('');
  const [rotateMessage, setRotateMessage] = useState<{
    type: 'ok' | 'error';
    text: string;
  } | null>(null);
  const [rotating, setRotating] = useState(false);

  const [configDraft, setConfigDraft] = useState<PlatformConfig>(platformConfig);
  const [newAnchor, setNewAnchor] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | SiteStatus>('all');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [savingConfig, setSavingConfig] = useState(false);

  useEffect(() => {
    setConfigDraft(platformConfig);
  }, [platformConfig]);

  useEffect(() => {
    let active = true;
    async function checkStatus() {
      try {
        const headers: Record<string, string> = {};
        if (superAdminToken) {
          headers.Authorization = `Bearer ${superAdminToken}`;
        }
        const res = await fetch('/api/admin-auth/status', {
          headers,
          cache: 'no-store',
        });
        const data = (await res.json()) as {
          configured?: boolean;
          authenticated?: boolean;
          envManaged?: boolean;
        };
        if (!active) return;
        const authed = Boolean(data.authenticated && superAdminToken);
        if (!authed && superAdminToken) {
          setSuperAdminToken(null);
        }
        setAuthStatus({
          loading: false,
          configured: Boolean(data.configured),
          authenticated: authed,
          envManaged: Boolean(data.envManaged),
        });
      } catch {
        if (!active) return;
        setAuthStatus((prev) => ({ ...prev, loading: false, authenticated: false }));
      }
    }
    void checkStatus();
    return () => {
      active = false;
    };
  }, [superAdminToken, setSuperAdminToken]);

  const handleGateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setGateError(null);

    if (!authStatus.configured) {
      if (gatePassword.length < 6) {
        setGateError('Master password must be at least 6 characters.');
        return;
      }
      if (gatePassword !== gateConfirmPassword) {
        setGateError('Passwords do not match.');
        return;
      }
      setGateSubmitting(true);
      try {
        const res = await fetch('/api/admin-auth/claim', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ password: gatePassword }),
        });
        const data = (await res.json()) as { ok?: boolean; token?: string; error?: string };
        if (!res.ok || !data.ok || !data.token) {
          setGateError(data.error || 'Could not initialize master access.');
          return;
        }
        setSuperAdminToken(data.token);
        setAuthStatus((prev) => ({
          ...prev,
          configured: true,
          authenticated: true,
        }));
        setGatePassword('');
        setGateConfirmPassword('');
        void refreshProtectedSiteSlugs();
      } catch {
        setGateError('Unable to reach authentication server.');
      } finally {
        setGateSubmitting(false);
      }
      return;
    }

    if (!gatePassword) {
      setGateError('Enter master password.');
      return;
    }
    setGateSubmitting(true);
    try {
      const res = await fetch('/api/admin-auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: gatePassword }),
      });
      const data = (await res.json()) as { ok?: boolean; token?: string; error?: string };
      if (!res.ok || !data.ok || !data.token) {
        setGateError(data.error || 'Invalid credentials.');
        return;
      }
      setSuperAdminToken(data.token);
      setAuthStatus((prev) => ({ ...prev, authenticated: true }));
      setGatePassword('');
      void refreshProtectedSiteSlugs();
    } catch {
      setGateError('Unable to reach authentication server.');
    } finally {
      setGateSubmitting(false);
    }
  };

  const handleLockAdmin = async () => {
    await logoutSuperAdmin();
    setAuthStatus((prev) => ({ ...prev, authenticated: false }));
    setGatePassword('');
    setGateError(null);
  };

  const handleRotateMasterPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setRotateMessage(null);
    if (rotateNext.length < 6) {
      setRotateMessage({ type: 'error', text: 'New password must be at least 6 characters.' });
      return;
    }
    if (rotateNext !== rotateConfirm) {
      setRotateMessage({ type: 'error', text: 'New password and confirmation do not match.' });
      return;
    }
    if (!superAdminToken) return;

    setRotating(true);
    try {
      const res = await fetch('/api/admin-auth/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${superAdminToken}`,
        },
        body: JSON.stringify({
          currentPassword: rotateCurrent,
          newPassword: rotateNext,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; token?: string; error?: string };
      if (!res.ok || !data.ok) {
        setRotateMessage({ type: 'error', text: data.error || 'Could not update password.' });
        return;
      }
      if (data.token) {
        setSuperAdminToken(data.token);
      }
      setRotateCurrent('');
      setRotateNext('');
      setRotateConfirm('');
      setRotateMessage({ type: 'ok', text: 'Master password rotated successfully.' });
    } catch {
      setRotateMessage({ type: 'error', text: 'Network error while updating master password.' });
    } finally {
      setRotating(false);
    }
  };

  const metrics = useMemo(() => {
    const published = sites.filter((s) => s.status === 'published').length;
    const suspended = sites.filter((s) => s.status === 'suspended').length;
    const active = sites.filter((s) => s.status !== 'suspended').length;
    const proCount = sites.filter((s) => s.plan === 'pro').length;
    return {
      totalUsers: Math.max(users.length, sites.length),
      published,
      active,
      suspended,
      proCount,
    };
  }, [sites, users]);

  const filteredSites = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sites.filter((site) => {
      if (statusFilter !== 'all' && site.status !== statusFilter) return false;
      if (!q) return true;
      return (
        site.slug.toLowerCase().includes(q) ||
        site.profile.name.toLowerCase().includes(q) ||
        site.ownerName.toLowerCase().includes(q) ||
        site.template.toLowerCase().includes(q)
      );
    });
  }, [sites, searchQuery, statusFilter]);

  const handleAddAnchor = () => {
    const clean = newAnchor.trim();
    if (!clean || configDraft.anchorVariations.length >= 10) return;
    if (configDraft.anchorVariations.includes(clean)) return;
    setConfigDraft((prev) => ({
      ...prev,
      anchorVariations: [...prev.anchorVariations, clean],
    }));
    setNewAnchor('');
  };

  const handleRemoveAnchor = (anchor: string) => {
    if (configDraft.anchorVariations.length <= 1) return;
    setConfigDraft((prev) => ({
      ...prev,
      anchorVariations: prev.anchorVariations.filter((a) => a !== anchor),
    }));
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingConfig(true);
    const res = await updatePlatformConfig(configDraft);
    setSavingConfig(false);
    setFeedback(
      res.savedToCloud
        ? 'Global footer backlinks and promo notice published to Firestore.'
        : 'Global settings updated across workspace. Sign in with your owner Google account to sync globally to Firestore.'
    );
    window.setTimeout(() => setFeedback(null), 4000);
  };

  const handleToggleSuspend = async (slug: string, currentStatus: SiteStatus) => {
    const nextStatus: SiteStatus = currentStatus === 'suspended' ? 'published' : 'suspended';
    await moderateSite(slug, { status: nextStatus });
    setFeedback(
      nextStatus === 'suspended'
        ? `Suspended ${slug}.webixo.in.`
        : `Reactivated ${slug}.webixo.in.`
    );
    window.setTimeout(() => setFeedback(null), 3000);
  };

  const handleTogglePlan = async (slug: string, currentPlan: 'free' | 'pro') => {
    const nextPlan = currentPlan === 'pro' ? 'free' : 'pro';
    await moderateSite(slug, { plan: nextPlan });
    setFeedback(
      nextPlan === 'pro'
        ? `Upgraded ${slug}.webixo.in to Pro Plan (footer credit removed, custom domain unlocked).`
        : `Moved ${slug}.webixo.in back to Free Plan.`
    );
    window.setTimeout(() => setFeedback(null), 3500);
  };

  const handleAdminResetSiteLock = async (slug: string) => {
    const res = await removeSitePassword(slug);
    if (res.ok) {
      setFeedback(`Removed site admin password lock on ${slug}.webixo.in.`);
      window.setTimeout(() => setFeedback(null), 3500);
    }
  };

  // STRICT SECRET GATE: Zero metrics, zero site lists, zero config rendered until verified
  if (authStatus.loading) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center p-6">
        <p className="text-xs font-mono text-[#71717A]">Verifying access...</p>
      </div>
    );
  }

  if (!authStatus.authenticated || !superAdminToken) {
    return (
      <div
        data-testid="super-admin-gate"
        className="min-h-screen bg-[#FAFAFA] text-[#18181B] flex items-center justify-center p-6"
      >
        <div className="w-full max-w-sm border border-[#E4E4E7] rounded-xl bg-white p-7 space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] flex items-center justify-center text-[#18181B] shrink-0">
              <Lock className="w-4 h-4" strokeWidth={1.5} />
            </div>
            <div>
              <h1 className="text-base font-semibold tracking-tight text-[#18181B]">
                {authStatus.configured ? 'Restricted Access' : 'Initialize Master Access'}
              </h1>
              <p className="text-xs text-[#71717A] mt-0.5">
                {authStatus.configured
                  ? 'Authorized platform personnel only.'
                  : 'Set your private master password for this deployment.'}
              </p>
            </div>
          </div>

          <form onSubmit={handleGateSubmit} className="space-y-4">
            <div>
              <Label htmlFor="master-password-input">Master password</Label>
              <Input
                id="master-password-input"
                type="password"
                autoComplete={authStatus.configured ? 'current-password' : 'new-password'}
                value={gatePassword}
                onChange={(e) => setGatePassword(e.target.value)}
                placeholder="Enter master password"
              />
            </div>

            {!authStatus.configured && (
              <div>
                <Label htmlFor="master-password-confirm">Confirm master password</Label>
                <Input
                  id="master-password-confirm"
                  type="password"
                  autoComplete="new-password"
                  value={gateConfirmPassword}
                  onChange={(e) => setGateConfirmPassword(e.target.value)}
                  placeholder="Re-enter master password"
                />
              </div>
            )}

            {gateError && (
              <p className="text-xs text-[#B91C1C] flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
                <span>{gateError}</span>
              </p>
            )}

            <Button type="submit" disabled={gateSubmitting} className="w-full">
              {gateSubmitting
                ? 'Verifying...'
                : authStatus.configured
                ? 'Unlock Console'
                : 'Claim & Lock Console'}
            </Button>
          </form>

          <div className="pt-4 border-t border-[#E4E4E7] flex items-center justify-between text-xs text-[#71717A]">
            <button
              type="button"
              onClick={() => navigateTo('/')}
              className="hover:text-[#18181B] transition-colors"
            >
              Return to home
            </button>
            <span className="font-mono text-[11px]">Rate-limited</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div data-testid="super-admin-console" className="min-h-screen bg-white text-[#18181B]">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 h-16 px-6 bg-white border-b border-[#E4E4E7] flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              navigateTo('/');
            }}
            className="text-base font-bold tracking-tight text-[#18181B] shrink-0"
          >
            Webixo
          </a>
          <span className="text-xs text-[#71717A]" aria-hidden="true">
            /
          </span>
          <span className="text-sm font-medium text-[#18181B] truncate">Private Console</span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button size="sm" variant="secondary" onClick={() => navigateTo('/dashboard')}>
            <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span className="hidden sm:inline">Workspace</span>
          </Button>
          {!user && (
            <Button size="sm" variant="secondary" onClick={() => void signIn()}>
              <LogIn className="w-3.5 h-3.5" strokeWidth={1.5} />
              <span className="hidden md:inline">Cloud Sync</span>
            </Button>
          )}
          <Button size="sm" onClick={() => void handleLockAdmin()}>
            <LogOut className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span>Lock &amp; Sign Out</span>
          </Button>
        </div>
      </header>

      <main className="max-w-[1200px] mx-auto px-6 py-10 space-y-12">
        {/* Heading & Auth Context */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#18181B]">
              Platform Operations
            </h1>
            <p className="text-sm text-[#52525B] mt-1">
              Manage global SEO backlinks, moderate multi-tenant websites, and oversee security for
              Oxixo Marketing Team.
            </p>
          </div>
          <p className="text-xs text-[#15803D] font-medium inline-flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4" strokeWidth={1.5} />
            <span>
              Master session verified
              {isAdmin && user?.email ? ` · Cloud synced (${user.email})` : ''}
            </span>
          </p>
        </div>

        {feedback && (
          <div className="border border-[#E4E4E7] rounded-xl px-4 py-3 bg-[#FAFAFA] text-xs font-medium text-[#15803D] flex items-center gap-2">
            <Check className="w-4 h-4 shrink-0" strokeWidth={1.75} />
            <span>{feedback}</span>
          </div>
        )}

        {/* 1. Platform Metrics */}
        <section aria-label="Platform metrics">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="border border-[#E4E4E7] rounded-xl p-5 bg-[#FAFAFA]">
              <p className="text-xs text-[#71717A]">Total Users</p>
              <p className="text-3xl font-bold font-mono tabular-nums text-[#18181B] mt-2">
                {metrics.totalUsers}
              </p>
            </div>
            <div className="border border-[#E4E4E7] rounded-xl p-5 bg-[#FAFAFA]">
              <p className="text-xs text-[#71717A]">Published Sites</p>
              <p className="text-3xl font-bold font-mono tabular-nums text-[#18181B] mt-2">
                {metrics.published}
              </p>
            </div>
            <div className="border border-[#E4E4E7] rounded-xl p-5 bg-[#FAFAFA]">
              <p className="text-xs text-[#71717A]">Active Sites (Pro: {metrics.proCount})</p>
              <p className="text-3xl font-bold font-mono tabular-nums text-[#15803D] mt-2">
                {metrics.active}
              </p>
            </div>
            <div className="border border-[#E4E4E7] rounded-xl p-5 bg-[#FAFAFA]">
              <p className="text-xs text-[#71717A]">Password-Locked Sites</p>
              <p className="text-3xl font-bold font-mono tabular-nums text-[#18181B] mt-2">
                {protectedSiteSlugs.size}
              </p>
            </div>
          </div>
        </section>

        {/* 2. Global Footer & Backlink Manager + Promo Controller */}
        <form onSubmit={handleSaveConfig} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Global Footer & Backlink Engine */}
          <section className="lg:col-span-7 border border-[#E4E4E7] rounded-xl p-6 bg-white space-y-5">
            <div>
              <h2 className="text-base font-semibold text-[#18181B]">
                Global Footer &amp; SEO Backlink Manager
              </h2>
              <p className="text-xs text-[#71717A] mt-0.5">
                Applied automatically across all Free Plan websites. Hidden on Pro Plan sites.
              </p>
            </div>

            <div>
              <Label htmlFor="admin-footer-prefix">Footer credit text</Label>
              <Input
                id="admin-footer-prefix"
                value={configDraft.footerPrefix}
                onChange={(e) =>
                  setConfigDraft((prev) => ({ ...prev, footerPrefix: e.target.value }))
                }
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <Label htmlFor="admin-target-url">Backlink target URL</Label>
                <Input
                  id="admin-target-url"
                  type="url"
                  value={configDraft.targetUrl}
                  onChange={(e) =>
                    setConfigDraft((prev) => ({ ...prev, targetUrl: e.target.value }))
                  }
                  className="font-mono text-xs"
                />
              </div>
              <div>
                <Label htmlFor="admin-link-rel">Link attribute</Label>
                <select
                  id="admin-link-rel"
                  value={configDraft.linkRel}
                  onChange={(e) =>
                    setConfigDraft((prev) => ({
                      ...prev,
                      linkRel: e.target.value === 'noopener' ? 'noopener' : 'dofollow',
                    }))
                  }
                  className="w-full h-10 rounded-lg border border-[#E4E4E7] bg-white px-3 text-sm font-mono text-[#18181B]"
                >
                  <option value="dofollow">rel=&quot;dofollow&quot;</option>
                  <option value="noopener">rel=&quot;noopener&quot;</option>
                </select>
              </div>
            </div>

            <div>
              <Label>Rotating anchor text variations</Label>
              <div className="space-y-2 mb-3">
                {configDraft.anchorVariations.map((anchor) => (
                  <div
                    key={anchor}
                    className="flex items-center justify-between px-3 py-2 rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] text-xs"
                  >
                    <span className="font-medium text-[#18181B]">{anchor}</span>
                    <button
                      type="button"
                      aria-label={`Remove anchor ${anchor}`}
                      onClick={() => handleRemoveAnchor(anchor)}
                      disabled={configDraft.anchorVariations.length <= 1}
                      className="text-[#71717A] hover:text-[#B91C1C] disabled:opacity-30"
                    >
                      <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                    </button>
                  </div>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <Input
                  value={newAnchor}
                  onChange={(e) => setNewAnchor(e.target.value)}
                  placeholder="Add rotating anchor variation..."
                  aria-label="New anchor variation"
                />
                <Button variant="secondary" onClick={handleAddAnchor}>
                  <Plus className="w-4 h-4" strokeWidth={1.5} />
                  <span>Add</span>
                </Button>
              </div>
            </div>

            {/* Live Footer Preview */}
            <div className="pt-4 border-t border-[#E4E4E7]">
              <p className="text-[11px] text-[#71717A] mb-2">Rendered footer preview (Free plan)</p>
              <div className="border border-[#E4E4E7] rounded-lg px-4 py-3 bg-[#FAFAFA] flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-[#71717A]">{configDraft.footerPrefix}</span>
                <a
                  href={configDraft.targetUrl}
                  rel={configDraft.linkRel}
                  target="_blank"
                  className="font-medium text-[#18181B] underline underline-offset-4"
                >
                  {selectAnchorText('ananya-menon', configDraft.anchorVariations)}
                </a>
              </div>
            </div>
          </section>

          {/* Subtle Promo Notice Controller */}
          <section className="lg:col-span-5 border border-[#E4E4E7] rounded-xl p-6 bg-white flex flex-col justify-between gap-5">
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-base font-semibold text-[#18181B]">
                    Dashboard Promo Notice
                  </h2>
                  <p className="text-xs text-[#71717A] mt-0.5">
                    Subtle dismissible top bar inside the User Dashboard for Oxixo SEO &amp; Ads.
                  </p>
                </div>
                <label className="inline-flex items-center gap-2 text-xs font-medium text-[#18181B] shrink-0">
                  <input
                    type="checkbox"
                    checked={configDraft.promoEnabled}
                    onChange={(e) =>
                      setConfigDraft((prev) => ({ ...prev, promoEnabled: e.target.checked }))
                    }
                  />
                  <span>Enabled</span>
                </label>
              </div>

              <div>
                <Label htmlFor="promo-headline">Headline</Label>
                <Input
                  id="promo-headline"
                  value={configDraft.promoHeadline}
                  onChange={(e) =>
                    setConfigDraft((prev) => ({ ...prev, promoHeadline: e.target.value }))
                  }
                />
              </div>

              <div>
                <Label htmlFor="promo-body">Short message</Label>
                <Textarea
                  id="promo-body"
                  rows={3}
                  value={configDraft.promoBody}
                  onChange={(e) =>
                    setConfigDraft((prev) => ({ ...prev, promoBody: e.target.value }))
                  }
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
                <div className="sm:col-span-2">
                  <Label htmlFor="promo-cta">CTA label</Label>
                  <Input
                    id="promo-cta"
                    value={configDraft.promoCtaLabel}
                    onChange={(e) =>
                      setConfigDraft((prev) => ({ ...prev, promoCtaLabel: e.target.value }))
                    }
                  />
                </div>
                <div className="sm:col-span-3">
                  <Label htmlFor="promo-url">CTA URL</Label>
                  <Input
                    id="promo-url"
                    value={configDraft.promoCtaUrl}
                    onChange={(e) =>
                      setConfigDraft((prev) => ({ ...prev, promoCtaUrl: e.target.value }))
                    }
                    className="font-mono text-xs"
                  />
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-[#E4E4E7] space-y-3">
              <div className="border border-[#E4E4E7] rounded-lg px-3.5 py-2.5 bg-[#FAFAFA] text-xs text-[#52525B]">
                <span className="font-semibold text-[#18181B]">{configDraft.promoHeadline}</span>{' '}
                {configDraft.promoBody}{' '}
                <span className="inline-flex items-center gap-0.5 font-medium text-[#18181B] underline underline-offset-4">
                  {configDraft.promoCtaLabel}
                  <ArrowUpRight className="w-3 h-3" strokeWidth={1.5} />
                </span>
              </div>

              <Button type="submit" disabled={savingConfig} className="w-full">
                {savingConfig ? 'Updating platform...' : 'Update Footer & Promo Across All Sites'}
              </Button>
            </div>
          </section>
        </form>

        {/* 3. Platform Security & Master Access */}
        <section className="border border-[#E4E4E7] rounded-xl p-6 bg-[#FAFAFA] space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-lg border border-[#E4E4E7] bg-white flex items-center justify-center shrink-0">
                <KeyRound className="w-4 h-4 text-[#18181B]" strokeWidth={1.5} />
              </div>
              <div>
                <h2 className="text-base font-semibold text-[#18181B]">
                  Security &amp; Master Credentials
                </h2>
                <p className="text-xs text-[#52525B] mt-0.5">
                  Protected by server-side salted scrypt verification, timing-safe checks,
                  5-attempt brute-force lockout, and memory-only HMAC session tokens.
                </p>
              </div>
            </div>
            <span className="text-xs font-mono text-[#71717A]">
              {authStatus.envManaged ? 'Managed via Secret Env' : 'Runtime Vault Active'}
            </span>
          </div>

          {!authStatus.envManaged && (
            <form
              onSubmit={handleRotateMasterPassword}
              className="border border-[#E4E4E7] rounded-xl bg-white p-5 space-y-4"
            >
              <h3 className="text-xs font-semibold text-[#18181B]">Rotate Master Password</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <Label htmlFor="rotate-current">Current password</Label>
                  <Input
                    id="rotate-current"
                    type="password"
                    autoComplete="current-password"
                    value={rotateCurrent}
                    onChange={(e) => setRotateCurrent(e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="rotate-next">New master password</Label>
                  <Input
                    id="rotate-next"
                    type="password"
                    autoComplete="new-password"
                    value={rotateNext}
                    onChange={(e) => setRotateNext(e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="rotate-confirm">Confirm new password</Label>
                  <Input
                    id="rotate-confirm"
                    type="password"
                    autoComplete="new-password"
                    value={rotateConfirm}
                    onChange={(e) => setRotateConfirm(e.target.value)}
                  />
                </div>
              </div>
              {rotateMessage && (
                <p
                  className={cn(
                    'text-xs font-medium',
                    rotateMessage.type === 'ok' ? 'text-[#15803D]' : 'text-[#B91C1C]'
                  )}
                >
                  {rotateMessage.text}
                </p>
              )}
              <Button type="submit" size="sm" variant="secondary" disabled={rotating}>
                {rotating ? 'Updating...' : 'Update master password'}
              </Button>
            </form>
          )}
        </section>

        {/* 4. User & Site Moderation Table */}
        <section className="space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-[#18181B]">User &amp; Site Moderation</h2>
              <p className="text-xs text-[#71717A] mt-0.5">
                Inspect live sites, reset forgotten site passwords, suspend spam pages, or upgrade
                accounts to Pro Plan.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="relative">
                <Search
                  className="w-3.5 h-3.5 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2"
                  strokeWidth={1.5}
                />
                <input
                  type="search"
                  aria-label="Search sites or owners"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search slug, name, owner..."
                  className="h-9 pl-8 pr-3 w-56 rounded-lg border border-[#E4E4E7] bg-white text-xs text-[#18181B] focus:border-[#18181B] focus:outline-none"
                />
              </div>

              <div className="inline-flex items-center gap-1 p-1 bg-[#FAFAFA] border border-[#E4E4E7] rounded-lg">
                {(['all', 'published', 'draft', 'suspended'] as const).map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setStatusFilter(status)}
                    className={cn(
                      'h-7 px-2.5 rounded-md text-xs font-medium capitalize transition-colors',
                      statusFilter === status
                        ? 'bg-white text-[#18181B] border border-[#E4E4E7]'
                        : 'text-[#52525B] hover:text-[#18181B] border border-transparent'
                    )}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="border border-[#E4E4E7] rounded-xl overflow-hidden bg-white">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E4E4E7] bg-[#FAFAFA] text-[11px] font-medium text-[#71717A]">
                    <th className="py-3 px-4">Subdomain &amp; Site</th>
                    <th className="py-3 px-4">Owner</th>
                    <th className="py-3 px-4">Template</th>
                    <th className="py-3 px-4">Plan</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Views</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E4E7] text-xs">
                  {filteredSites.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-[#71717A]">
                        No websites match your search filter.
                      </td>
                    </tr>
                  ) : (
                    filteredSites.map((site) => {
                      const hasSiteLock = protectedSiteSlugs.has(site.slug);
                      return (
                        <tr key={site.slug} className="hover:bg-[#FAFAFA] transition-colors">
                          <td className="py-3.5 px-4">
                            <p className="font-medium text-[#18181B] inline-flex items-center gap-1.5">
                              <span>{site.profile.name}</span>
                              {hasSiteLock && (
                                <Lock
                                  className="w-3 h-3 text-[#15803D]"
                                  strokeWidth={1.75}
                                  aria-label="Site password protected"
                                />
                              )}
                            </p>
                            <p className="font-mono text-[11px] text-[#71717A] mt-0.5">
                              {site.slug}.webixo.in
                            </p>
                          </td>
                          <td className="py-3.5 px-4 text-[#52525B]">{site.ownerName}</td>
                          <td className="py-3.5 px-4 capitalize text-[#52525B]">{site.template}</td>
                          <td className="py-3.5 px-4 font-mono uppercase text-[11px] text-[#18181B]">
                            {site.plan}
                          </td>
                          <td className="py-3.5 px-4 capitalize font-medium">
                            <span
                              className={cn(
                                site.status === 'published' && 'text-[#15803D]',
                                site.status === 'draft' && 'text-[#71717A]',
                                site.status === 'suspended' && 'text-[#B91C1C]'
                              )}
                            >
                              {site.status}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#18181B]">
                            {site.pageViews.toLocaleString('en-IN')}
                          </td>
                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-2">
                              {hasSiteLock && (
                                <Button
                                  size="sm"
                                  variant="secondary"
                                  onClick={() => void handleAdminResetSiteLock(site.slug)}
                                >
                                  Reset Lock
                                </Button>
                              )}
                              <a
                                href={`/site/${site.slug}`}
                                onClick={(e) => {
                                  e.preventDefault();
                                  navigateTo(`/site/${site.slug}`);
                                }}
                                aria-label={`Preview ${site.profile.name}`}
                                className="h-8 px-2.5 rounded-lg border border-[#E4E4E7] text-xs text-[#52525B] hover:text-[#18181B] inline-flex items-center gap-1"
                              >
                                <span>Preview</span>
                                <ExternalLink className="w-3 h-3" strokeWidth={1.5} />
                              </a>
                              <Button
                                size="sm"
                                variant="secondary"
                                onClick={() => void handleTogglePlan(site.slug, site.plan)}
                              >
                                {site.plan === 'pro' ? 'Set Free' : 'Upgrade Pro'}
                              </Button>
                              <Button
                                size="sm"
                                variant={site.status === 'suspended' ? 'secondary' : 'danger'}
                                onClick={() => void handleToggleSuspend(site.slug, site.status)}
                              >
                                {site.status === 'suspended' ? 'Reactivate' : 'Suspend'}
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
