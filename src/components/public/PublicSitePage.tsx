import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Check, Copy } from 'lucide-react';
import { useWebixo } from '../../context/WebixoContext';
import { navigateTo } from '../../lib/utils';
import type { SiteDocument } from '../../types/webixo';
import { SiteRenderer } from '../templates/SiteRenderer';
import { Button } from '../ui/primitives';

export function PublicSitePage({ slug }: { slug: string }) {
  const { getSiteBySlug, resolvePublicSite, platformConfig, submitEnquiry, recordSiteMetric } =
    useWebixo();
  const [resolvedSite, setResolvedSite] = useState<SiteDocument | null>(
    () => getSiteBySlug(slug) ?? null
  );
  const [loading, setLoading] = useState<boolean>(() => !getSiteBySlug(slug));
  const [copied, setCopied] = useState(false);
  const trackedSlugRef = useRef<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      const found = await resolvePublicSite(slug);
      if (!active) return;
      setResolvedSite(found);
      setLoading(false);
    }
    void load();
    return () => {
      active = false;
    };
  }, [slug, resolvePublicSite]);

  const liveSite = getSiteBySlug(slug) ?? resolvedSite;
  const liveSiteSlug = liveSite?.slug;
  const liveSiteStatus = liveSite?.status;
  const liveSiteTitle = liveSite?.seo.metaTitle || (liveSite ? `${liveSite.profile.name} — Webixo` : '');
  const liveSiteDescription = liveSite?.seo.metaDescription || '';

  useEffect(() => {
    if (!liveSiteSlug || liveSiteStatus !== 'published') return;

    const prevTitle = document.title;
    if (liveSiteTitle) {
      document.title = liveSiteTitle;
    }
    const metaDesc = document.querySelector('meta[name="description"]');
    const prevDesc = metaDesc?.getAttribute('content') || '';
    if (metaDesc && liveSiteDescription) {
      metaDesc.setAttribute('content', liveSiteDescription);
    }

    if (trackedSlugRef.current !== liveSiteSlug) {
      trackedSlugRef.current = liveSiteSlug;
      recordSiteMetric(liveSiteSlug, 'pageViews');
    }

    return () => {
      document.title = prevTitle;
      if (metaDesc) metaDesc.setAttribute('content', prevDesc);
    };
  }, [liveSiteSlug, liveSiteStatus, liveSiteTitle, liveSiteDescription, recordSiteMetric]);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard permission errors inside restricted iframes
    }
  };

  if (loading && !liveSite) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center p-6">
        <p className="text-xs font-mono text-[#71717A]">Loading {slug}.webixo.in...</p>
      </div>
    );
  }

  if (!liveSite) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center p-6">
        <div className="max-w-md w-full border border-[#E4E4E7] rounded-xl p-8 bg-[#FAFAFA] text-center">
          <p className="text-xs font-mono text-[#71717A]">{slug}.webixo.in</p>
          <h1 className="text-xl font-semibold text-[#18181B] mt-2">Site not found</h1>
          <p className="text-sm text-[#52525B] mt-2">
            This Webixo address has not been published yet. Claim it now and publish your own
            website in minutes.
          </p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <Button onClick={() => navigateTo(`/dashboard?create=1&slug=${encodeURIComponent(slug)}`)}>
              Claim {slug}
            </Button>
            <Button variant="secondary" onClick={() => navigateTo('/')}>
              Return home
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (liveSite.status === 'suspended') {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center p-6">
        <div className="max-w-md w-full border border-[#E4E4E7] rounded-xl p-8 bg-[#FAFAFA] text-center">
          <p className="text-xs font-mono text-[#B91C1C]">Site suspended</p>
          <h1 className="text-xl font-semibold text-[#18181B] mt-2">{liveSite.profile.name}</h1>
          <p className="text-sm text-[#52525B] mt-2">
            This website is temporarily unavailable following a platform moderation review.
          </p>
          <div className="mt-6">
            <Button variant="secondary" onClick={() => navigateTo('/')}>
              Back to Webixo
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div data-testid="public-site-page" className="min-h-screen flex flex-col">
      {/* Subtle Top Utility Bar */}
      <div className="h-10 px-4 bg-[#FAFAFA] border-b border-[#E4E4E7] flex items-center justify-between gap-3 text-xs text-[#71717A]">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => navigateTo('/dashboard')}
            className="inline-flex items-center gap-1.5 text-[#52525B] hover:text-[#18181B] transition-colors whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span>Builder</span>
          </button>
          {liveSite.status === 'draft' && (
            <span className="font-mono text-[11px] text-[#B45309] whitespace-nowrap">
              Draft preview (not yet published)
            </span>
          )}
        </div>

        <div className="flex items-center gap-3 min-w-0">
          <span className="font-mono text-[#52525B] truncate hidden sm:inline">
            {liveSite.plan === 'pro' && liveSite.customDomain
              ? liveSite.customDomain
              : `${liveSite.slug}.webixo.in`}
          </span>
          <button
            type="button"
            onClick={() => void handleCopyLink()}
            className="inline-flex items-center gap-1 text-[#52525B] hover:text-[#18181B] whitespace-nowrap"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#15803D]" strokeWidth={1.75} />
                <span className="text-[#15803D]">Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>Copy link</span>
              </>
            )}
          </button>
        </div>
      </div>

      <div className="flex-1">
        <SiteRenderer
          site={liveSite}
          platformConfig={platformConfig}
          previewMode="desktop"
          onSubmitEnquiry={(payload) => submitEnquiry(liveSite.slug, payload)}
          onWhatsAppClick={() => recordSiteMetric(liveSite.slug, 'whatsappClicks')}
        />
      </div>
    </div>
  );
}
