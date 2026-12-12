import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Globe,
  Monitor,
  Smartphone,
} from 'lucide-react';
import { useWebixo } from '../../context/WebixoContext';
import { navigateTo } from '../../lib/utils';
import {
  TEMPLATE_CATALOG,
  calculateSiteWordCount,
  getTemplateCatalogEntry,
} from '../../lib/webixo-logic';
import { SiteRenderer } from '../templates/SiteRenderer';
import { Button } from '../ui/primitives';
import type { TemplateType, ThemeMode } from '../../types/webixo';

const HERO_THEME_SWATCHES: { mode: ThemeMode; label: string; accent: string }[] = [
  { mode: 'light', label: 'Light', accent: '#18181B' },
  { mode: 'slate', label: 'Slate', accent: '#1D4ED8' },
  { mode: 'champagne', label: 'Gold', accent: '#9A6B2F' },
  { mode: 'emerald', label: 'Mint', accent: '#16A34A' },
  { mode: 'navy', label: 'Navy', accent: '#F59E0B' },
  { mode: 'obsidian', label: 'Obsidian', accent: '#EA380C' },
];

export function LandingPage() {
  const { sites, platformConfig, setActiveSiteId, createNewSite } = useWebixo();
  const [selectedTab, setSelectedTab] = useState<TemplateType>('universal');
  const [heroTheme, setHeroTheme] = useState<ThemeMode>('light');
  const [heroDevice, setHeroDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [heroTagline, setHeroTagline] = useState(
    'Thoughtful digital systems and editorial identities for founder-led teams.'
  );

  const activeTemplateTab = getTemplateCatalogEntry(selectedTab);

  const showcasedSite = useMemo(() => {
    const match = sites.find((s) => s.template === selectedTab);
    return match ?? sites[0];
  }, [sites, selectedTab]);

  const heroPreviewSite = useMemo(() => {
    const base = sites.find((s) => s.template === 'portfolio') ?? sites[0];
    const swatch = HERO_THEME_SWATCHES.find((item) => item.mode === heroTheme);
    return {
      ...base,
      theme: {
        ...base.theme,
        mode: heroTheme,
        accent: swatch ? swatch.accent : base.theme.accent,
      },
      profile: {
        ...base.profile,
        headline: heroTagline,
      },
    };
  }, [sites, heroTheme, heroTagline]);

  const handleUseTemplate = async (template: TemplateType) => {
    const match = sites.find((s) => s.template === template);
    if (match) {
      setActiveSiteId(match.slug);
    } else {
      await createNewSite(template, `My ${getTemplateCatalogEntry(template).shortLabel} site`);
    }
    navigateTo('/dashboard');
  };

  return (
    <div className="min-h-screen bg-white text-[#18181B]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white border-b border-[#E4E4E7]">
        <div className="max-w-[1200px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              navigateTo('/');
            }}
            className="text-lg font-bold tracking-tight text-[#18181B] whitespace-nowrap shrink-0"
          >
            Webixo
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#52525B]"
          >
            <a
              href="#templates"
              className="hover:text-[#18181B] transition-colors duration-150 whitespace-nowrap shrink-0"
            >
              10 Templates
            </a>
            <a
              href="#architecture"
              className="hover:text-[#18181B] transition-colors duration-150 whitespace-nowrap shrink-0"
            >
              SEO & Speed
            </a>
            <a
              href="#pricing"
              className="hover:text-[#18181B] transition-colors duration-150 whitespace-nowrap shrink-0"
            >
              Pricing
            </a>
            <a
              href="/site/zara-jewels"
              onClick={(e) => {
                e.preventDefault();
                navigateTo('/site/zara-jewels');
              }}
              className="hover:text-[#18181B] transition-colors duration-150 whitespace-nowrap shrink-0"
            >
              Jewelry Demo
            </a>
          </nav>

          <div className="shrink-0">
            <Button size="sm" onClick={() => navigateTo('/dashboard?create=1')}>
              Create website
            </Button>
          </div>
        </div>
      </header>

      <main>
        {/* Editorial Hero Section */}
        <section className="max-w-[1200px] mx-auto px-6 pt-12 md:pt-20 pb-16 md:pb-24 border-b border-[#E4E4E7]">
          <div className="max-w-3xl">
            <p className="text-xs font-mono text-[#71717A] mb-4">
              webixo.in · Built by Oxixo Marketing Team
            </p>
            <h1 className="text-[clamp(2.25rem,4.2vw,3.5rem)] font-bold leading-[1.08] tracking-[-0.03em] text-[#18181B]">
              Calm, fast websites for freelancers, local studios, and small shops.
            </h1>
            <p className="mt-6 text-base md:text-lg text-[#52525B] max-w-2xl leading-[1.6]">
              Publish a distraction-free universal site, jewelry boutique, marketer portfolio, or
              WhatsApp mini-store on your own{' '}
              <span className="font-mono text-[#18181B] text-sm">username.webixo.in</span> address.
              Ten distinct color systems, selective scroll animations, and automatic Google
              indexing.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Button size="lg" onClick={() => navigateTo('/dashboard?create=1')}>
                <span>Create &amp; publish for free</span>
                <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
              </Button>
              <a
                href="#templates"
                className="h-11 px-4 inline-flex items-center gap-1.5 text-sm font-medium text-[#52525B] hover:text-[#18181B] transition-colors duration-150"
              >
                <span>Explore 10 templates</span>
                <ArrowUpRight className="w-4 h-4" strokeWidth={1.5} />
              </a>
            </div>
          </div>

          {/* Interactive Browser-Frame Editor Preview */}
          <div className="mt-14 border border-[#E4E4E7] rounded-xl overflow-hidden bg-[#FAFAFA]">
            {/* Browser Chrome */}
            <div className="h-11 px-4 bg-white border-b border-[#E4E4E7] flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
                  <span className="w-2.5 h-2.5 rounded-full border border-[#D4D4D8]" />
                  <span className="w-2.5 h-2.5 rounded-full border border-[#D4D4D8]" />
                  <span className="w-2.5 h-2.5 rounded-full border border-[#D4D4D8]" />
                </div>
                <div className="h-7 px-3 rounded-md bg-[#FAFAFA] border border-[#E4E4E7] flex items-center gap-1.5 text-xs font-mono text-[#52525B] truncate">
                  <Globe className="w-3.5 h-3.5 text-[#71717A] shrink-0" strokeWidth={1.5} />
                  <span className="truncate">ananya-menon.webixo.in</span>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  aria-label="Desktop preview"
                  onClick={() => setHeroDevice('desktop')}
                  className={`h-7 w-7 rounded-md inline-flex items-center justify-center border transition-colors duration-150 ${
                    heroDevice === 'desktop'
                      ? 'bg-[#18181B] text-white border-[#18181B]'
                      : 'bg-white text-[#52525B] border-[#E4E4E7] hover:text-[#18181B]'
                  }`}
                >
                  <Monitor className="w-3.5 h-3.5" strokeWidth={1.5} />
                </button>
                <button
                  type="button"
                  aria-label="Mobile preview"
                  onClick={() => setHeroDevice('mobile')}
                  className={`h-7 w-7 rounded-md inline-flex items-center justify-center border transition-colors duration-150 ${
                    heroDevice === 'mobile'
                      ? 'bg-[#18181B] text-white border-[#18181B]'
                      : 'bg-white text-[#52525B] border-[#E4E4E7] hover:text-[#18181B]'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" strokeWidth={1.5} />
                </button>
              </div>
            </div>

            {/* Split-Screen Interactive Sample */}
            <div className="grid grid-cols-1 lg:grid-cols-12">
              <div className="lg:col-span-4 p-6 bg-[#FAFAFA] border-b lg:border-b-0 lg:border-r border-[#E4E4E7] flex flex-col justify-between gap-6">
                <div className="space-y-5">
                  <div>
                    <p className="text-xs font-medium text-[#18181B]">Try the live editor</p>
                    <p className="text-xs text-[#71717A] mt-0.5">
                      Edit the headline or surface theme below to see real-time updates.
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="hero-headline-input"
                      className="block text-xs font-medium text-[#52525B] mb-1.5"
                    >
                      Hero headline
                    </label>
                    <textarea
                      id="hero-headline-input"
                      rows={3}
                      value={heroTagline}
                      onChange={(e) => setHeroTagline(e.target.value)}
                      className="w-full rounded-lg border border-[#E4E4E7] bg-white px-3 py-2 text-xs text-[#18181B] leading-relaxed focus:border-[#18181B] focus:outline-none"
                    />
                  </div>

                  <div>
                    <p className="text-xs font-medium text-[#52525B] mb-1.5">Surface color combo</p>
                    <div className="grid grid-cols-3 gap-1 p-1 bg-white border border-[#E4E4E7] rounded-lg">
                      {HERO_THEME_SWATCHES.map((item) => (
                        <button
                          key={item.mode}
                          type="button"
                          onClick={() => setHeroTheme(item.mode)}
                          className={`h-8 rounded-md text-[11px] font-medium transition-colors duration-150 ${
                            heroTheme === item.mode
                              ? 'bg-[#18181B] text-white'
                              : 'text-[#52525B] hover:text-[#18181B]'
                          }`}
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-[#E4E4E7] flex items-center justify-between gap-3">
                  <span className="text-xs font-mono tabular-nums text-[#71717A]">
                    {calculateSiteWordCount(heroPreviewSite)} words · SEO ready
                  </span>
                  <Button size="sm" onClick={() => navigateTo('/dashboard')}>
                    Open full editor
                  </Button>
                </div>
              </div>

              <div className="lg:col-span-8 bg-[#F4F4F5] p-4 md:p-6 max-h-[520px] overflow-y-auto flex justify-center">
                <div
                  className={`border border-[#E4E4E7] rounded-lg overflow-hidden bg-white transition-all duration-150 ${
                    heroDevice === 'mobile' ? 'w-[375px]' : 'w-full'
                  }`}
                >
                  <SiteRenderer
                    site={heroPreviewSite}
                    platformConfig={platformConfig}
                    previewMode={heroDevice}
                    isEmbeddedPreview
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 10-Template Interactive Showcase */}
        <section id="templates" className="max-w-[1200px] mx-auto px-6 py-24 border-b border-[#E4E4E7]">
          <div className="max-w-2xl mb-8">
            <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-[#18181B]">
              Ten distinct templates. Curated palettes &amp; selective motion.
            </h2>
            <p className="text-sm md:text-base text-[#52525B] mt-2">
              From a universal all-purpose layout to fine jewelry, digital marketing, cafes, and
              fitness studios — each model pairs its own color system with scroll reveal only where
              it adds polish.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Website templates"
            data-testid="landing-template-tablist"
            className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 p-1.5 bg-[#FAFAFA] border border-[#E4E4E7] rounded-xl mb-6"
          >
            {TEMPLATE_CATALOG.map((tab) => {
              const active = selectedTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedTab(tab.id)}
                  className={`px-3 py-2.5 rounded-lg text-left transition-colors duration-150 ${
                    active
                      ? 'bg-white text-[#18181B] border border-[#18181B]'
                      : 'text-[#52525B] hover:text-[#18181B] border border-transparent hover:bg-white/70'
                  }`}
                >
                  <span className="block text-xs font-semibold truncate">{tab.shortLabel}</span>
                  <span className="block text-[11px] font-mono text-[#71717A] truncate mt-0.5">
                    {tab.motionLabel}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Template Metadata Bar */}
          <div className="border border-[#E4E4E7] rounded-xl overflow-hidden bg-white">
            <div className="px-5 py-3.5 bg-[#FAFAFA] border-b border-[#E4E4E7] flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#52525B]">
                <span className="font-mono text-[#18181B]">
                  {showcasedSite.slug}.webixo.in
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-[#18181B]">{activeTemplateTab.colorName}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono">{activeTemplateTab.motionLabel}</span>
                <span aria-hidden="true">·</span>
                <span>{activeTemplateTab.audience}</span>
              </div>

              <div className="flex items-center gap-3">
                <a
                  href={`/site/${showcasedSite.slug}`}
                  onClick={(e) => {
                    e.preventDefault();
                    navigateTo(`/site/${showcasedSite.slug}`);
                  }}
                  className="text-xs font-medium text-[#52525B] hover:text-[#18181B] inline-flex items-center gap-1 whitespace-nowrap"
                >
                  <span>Open live site</span>
                  <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                </a>
                <Button size="sm" onClick={() => void handleUseTemplate(selectedTab)}>
                  Customize template
                </Button>
              </div>
            </div>

            <div className="max-h-[640px] overflow-y-auto">
              <SiteRenderer
                site={showcasedSite}
                platformConfig={platformConfig}
                previewMode="desktop"
                isEmbeddedPreview
              />
            </div>
          </div>
        </section>

        {/* Architecture & Indexing Section (Asymmetric Editorial Grid) */}
        <section id="architecture" className="max-w-[1200px] mx-auto px-6 py-24 border-b border-[#E4E4E7]">
          <div className="max-w-2xl mb-12">
            <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-[#18181B]">
              Built to be found by Google and answered on WhatsApp.
            </h2>
            <p className="text-sm md:text-base text-[#52525B] mt-2">
              Every technical decision prioritizes clean HTML structure, real local discovery, and
              direct customer enquiries.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
            <div className="md:col-span-7 border border-[#E4E4E7] rounded-xl p-7 bg-[#FAFAFA]">
              <p className="text-xs font-mono text-[#71717A]">01. Search Readiness Gate</p>
              <h3 className="text-lg font-semibold text-[#18181B] mt-2">
                Enforced 150-word floor & complete meta tags before publishing
              </h3>
              <p className="text-sm text-[#52525B] mt-2 leading-relaxed">
                Thin pages fail to index. Webixo checks word count, Meta Title, and Meta Description
                in real time before publishing, then automatically registers your URL in our dynamic{' '}
                <a href="/sitemap.xml" className="font-mono text-xs text-[#18181B] underline underline-offset-4">
                  /sitemap.xml
                </a>{' '}
                and{' '}
                <a href="/robots.txt" className="font-mono text-xs text-[#18181B] underline underline-offset-4">
                  /robots.txt
                </a>
                .
              </p>
            </div>

            <div className="md:col-span-5 border border-[#E4E4E7] rounded-xl p-7 bg-white">
              <p className="text-xs font-mono text-[#71717A]">02. Zero-Commission Storefront</p>
              <h3 className="text-lg font-semibold text-[#18181B] mt-2">
                Native WhatsApp Cart Checkout in INR
              </h3>
              <p className="text-sm text-[#52525B] mt-2 leading-relaxed">
                Buyers select products in your clean catalog and send a formatted item-by-item order
                summary straight to your WhatsApp number.
              </p>
            </div>

            <div className="md:col-span-5 border border-[#E4E4E7] rounded-xl p-7 bg-white">
              <p className="text-xs font-mono text-[#71717A]">03. Multi-Tenant Routing</p>
              <h3 className="text-lg font-semibold text-[#18181B] mt-2">
                Instant slug publishing & custom domains
              </h3>
              <p className="text-sm text-[#52525B] mt-2 leading-relaxed">
                Claim <span className="font-mono text-xs text-[#18181B]">yourname.webixo.in</span>{' '}
                immediately on Free, or connect your own root domain on Pro.
              </p>
            </div>

            <div className="md:col-span-7 border border-[#E4E4E7] rounded-xl p-7 bg-[#FAFAFA]">
              <p className="text-xs font-mono text-[#71717A]">04. Calm Workspace</p>
              <h3 className="text-lg font-semibold text-[#18181B] mt-2">
                Notion-like dashboard with built-in Enquiry Inbox & Analytics
              </h3>
              <p className="text-sm text-[#52525B] mt-2 leading-relaxed">
                Manage projects, services, or inventory from one structured table, reply to contact
                leads in your inbox, and track Page Views alongside WhatsApp Clicks without third-party
                scripts.
              </p>
            </div>
          </div>
        </section>

        {/* Simple 2-Column Pricing Comparison */}
        <section id="pricing" className="max-w-[1200px] mx-auto px-6 py-24">
          <div className="max-w-xl mb-12">
            <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-[#18181B]">
              Two transparent plans. No hidden tiers.
            </h2>
            <p className="text-sm md:text-base text-[#52525B] mt-2">
              Start free forever with full access to all ten templates. Upgrade only when you want
              your own custom domain and zero Webixo footer credit.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl">
            {/* Free Plan */}
            <div className="border border-[#E4E4E7] rounded-xl p-8 bg-white flex flex-col justify-between">
              <div>
                <p className="text-xs font-medium text-[#71717A]">For freelancers & early shops</p>
                <h3 className="text-xl font-bold text-[#18181B] mt-1">Free</h3>
                <div className="mt-4 flex items-baseline gap-1.5">
                  <span className="text-3xl font-bold font-mono tabular-nums text-[#18181B]">
                    ₹0
                  </span>
                  <span className="text-sm text-[#71717A]">/ forever</span>
                </div>

                <ul className="mt-8 space-y-3 text-sm text-[#52525B] border-t border-[#E4E4E7] pt-6">
                  {[
                    'All 10 templates (Universal, Jewelry, Marketer, Designer, Cafe, Coach & more)',
                    'Subdomain routing (username.webixo.in & /site/username)',
                    '10 curated color combos, custom hex palette & optional scroll motion',
                    'WhatsApp cart checkout, Web3Forms & built-in Enquiry Inbox',
                    'Dynamic sitemap.xml & robots.txt indexing',
                    'Includes understated Webixo footer credit',
                  ].map((line) => (
                    <li key={line} className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-[#18181B] mt-0.5 shrink-0" strokeWidth={1.5} />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-8">
                <Button variant="secondary" className="w-full" onClick={() => navigateTo('/dashboard?create=1')}>
                  Create &amp; publish for free
                </Button>
              </div>
            </div>

            {/* Pro Plan */}
            <div className="border border-[#18181B] rounded-xl p-8 bg-[#FAFAFA] flex flex-col justify-between">
              <div>
                <p className="text-xs font-medium text-[#52525B]">For established studios & brands</p>
                <h3 className="text-xl font-bold text-[#18181B] mt-1">Pro</h3>
                <div className="mt-4 flex items-baseline gap-1.5">
                  <span className="text-3xl font-bold font-mono tabular-nums text-[#18181B]">
                    ₹999
                  </span>
                  <span className="text-sm text-[#71717A]">/ year</span>
                </div>

                <ul className="mt-8 space-y-3 text-sm text-[#18181B] border-t border-[#E4E4E7] pt-6">
                  {[
                    'Everything included in the Free plan',
                    'Connect your own custom domain (yourbrand.in)',
                    'Removes Webixo & Oxixo global footer credit',
                    'Priority sitemap ping & technical SEO review',
                    'Direct support from Oxixo Marketing Team',
                    'Simple annual billing — ₹83/month equivalent',
                  ].map((line) => (
                    <li key={line} className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-[#18181B] mt-0.5 shrink-0" strokeWidth={1.5} />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-8">
                <Button className="w-full" onClick={() => navigateTo('/dashboard')}>
                  Start free & upgrade anytime
                </Button>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Minimal Footer */}
      <footer className="border-t border-[#E4E4E7] bg-[#FAFAFA]">
        <div className="max-w-[1200px] mx-auto px-6 py-10 flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs text-[#71717A]">
          <p className="text-[#18181B] font-medium">
            Webixo — Created by Oxixo Marketing Team
          </p>
          <div className="flex flex-wrap items-center gap-4">
            {[
              { slug: 'aravind-works', label: 'Universal' },
              { slug: 'zara-jewels', label: 'Fine Jewelry' },
              { slug: 'sinan-growth', label: 'Digital Marketer' },
              { slug: 'kiran-varma', label: 'Graphic Designer' },
              { slug: 'malabar-roast', label: 'Cafe & Kitchen' },
              { slug: 'vikram-athletics', label: 'Coach & Gym' },
              { slug: 'kora-objects', label: 'Mini Store' },
            ].map((demo) => (
              <a
                key={demo.slug}
                href={`/site/${demo.slug}`}
                onClick={(e) => {
                  e.preventDefault();
                  navigateTo(`/site/${demo.slug}`);
                }}
                className="hover:text-[#18181B] transition-colors"
              >
                {demo.label}
              </a>
            ))}
            <a href="/sitemap.xml" className="font-mono hover:text-[#18181B] transition-colors">
              sitemap.xml
            </a>
            <a href="/robots.txt" className="font-mono hover:text-[#18181B] transition-colors">
              robots.txt
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
