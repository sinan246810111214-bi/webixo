import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  MapPin,
  MessageCircle,
} from 'lucide-react';
import type {
  HeroAspectOption,
  HeroFitOption,
  HeroFocalOption,
} from '../../types/webixo';
import { formatINR, sanitizeExternalUrl, sanitizeImageSrc } from '../../lib/webixo-logic';
import { cn } from '../../lib/utils';
import {
  CustomSectionsRenderer,
  getResponsiveGridColsClass,
} from './CustomSectionsRenderer';
import { ScrollReveal } from './ScrollReveal';
import type { SpecialtyTemplateSharedProps } from './LuxuryJewelryTemplate';

function getHeroAspectClass(aspect?: HeroAspectOption): string {
  switch (aspect) {
    case '4:3':
      return 'aspect-[4/3]';
    case '1:1':
      return 'aspect-square';
    case '21:9':
      return 'aspect-[21/9]';
    case '16:9':
    default:
      return 'aspect-[16/9]';
  }
}

function getHeroFocalClass(focal?: HeroFocalOption): string {
  switch (focal) {
    case 'top':
      return 'object-top';
    case 'bottom':
      return 'object-bottom';
    case 'center':
    default:
      return 'object-center';
  }
}

function renderAccentedLastWords(headline: string, accent: string) {
  const words = headline.trim().split(/\s+/).filter(Boolean);
  if (words.length <= 2) return headline;
  const splitIdx = Math.max(1, words.length - 2);
  return (
    <>
      {words.slice(0, splitIdx).join(' ')}{' '}
      <span style={{ color: accent }}>{words.slice(splitIdx).join(' ')}</span>
    </>
  );
}

function EditorialImage({
  src,
  alt,
  fit = 'cover',
  focal = 'center',
  surfaceColor,
  mutedColor,
  className,
}: {
  src?: string;
  alt: string;
  fit?: HeroFitOption;
  focal?: HeroFocalOption;
  surfaceColor: string;
  mutedColor: string;
  className?: string;
}) {
  const safeSrc = sanitizeImageSrc(src);
  const [failed, setFailed] = useState(false);

  if (!safeSrc || failed) {
    return (
      <div
        style={{ backgroundColor: surfaceColor, color: mutedColor }}
        className={cn(
          'w-full h-full flex items-center justify-center text-xs font-medium px-6 text-center',
          className
        )}
      >
        {alt}
      </div>
    );
  }

  return (
    <img
      src={safeSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={cn(
        'w-full h-full',
        fit === 'contain' ? 'object-contain' : 'object-cover',
        getHeroFocalClass(focal),
        className
      )}
    />
  );
}

export function DigitalMarketerTemplate({
  site,
  palette,
  scrollAnimation,
  isMobile,
  isEmbeddedPreview,
  initials,
  hasCustomLogo,
  directWhatsappUrl,
  onWhatsAppClick,
  senderName,
  senderEmail,
  message,
  formErrors,
  formSubmitted,
  web3FormsDelivered,
  submitting,
  onChangeSenderName,
  onChangeSenderEmail,
  onChangeMessage,
  onResetFormSubmitted,
  onSubmitEnquiry,
}: SpecialtyTemplateSharedProps) {
  const [activeChannel, setActiveChannel] = useState<string>('All');

  const heroLayout = site.theme.heroLayout ?? 'default';
  const heroAspect = site.theme.heroAspect ?? '16:9';
  const heroFit = site.theme.heroFit ?? 'cover';
  const heroFocal = site.theme.heroFocal ?? 'center';
  const safeHeroImage = sanitizeImageSrc(site.profile.heroImageUrl);
  const safeLogo = sanitizeImageSrc(site.profile.logoUrl);

  const channels = useMemo(() => {
    const set = new Set<string>();
    site.items.forEach((item) => {
      if (item.category?.trim()) set.add(item.category.trim());
    });
    return ['All', ...Array.from(set)];
  }, [site.items]);

  const filteredItems = useMemo(() => {
    if (activeChannel === 'All' || !channels.includes(activeChannel)) return site.items;
    return site.items.filter((item) => item.category?.trim() === activeChannel);
  }, [site.items, activeChannel, channels]);

  const headingStyle: React.CSSProperties = {
    fontFamily: palette.headingFontStack,
    color: palette.text,
  };

  const cardStyle: React.CSSProperties = {
    backgroundColor: palette.surface,
    borderColor: palette.border,
    borderRadius: palette.cardRadius,
  };

  const inputStyle: React.CSSProperties = {
    backgroundColor: palette.bg,
    color: palette.text,
    borderColor: palette.border,
    borderRadius: palette.buttonRadius === '9999px' ? '12px' : palette.buttonRadius,
  };

  const primaryButtonStyle: React.CSSProperties = {
    backgroundColor: palette.accent,
    borderColor: palette.accent,
    color: palette.accentText,
    borderRadius: palette.buttonRadius,
  };

  const effectiveCols = site.theme.gridColumns ?? 2;

  return (
    <div
      data-testid="marketer-template-root"
      style={{
        backgroundColor: palette.bg,
        color: palette.text,
        fontFamily: palette.bodyFontStack,
      }}
      className="relative overflow-x-hidden"
    >
      {/* Strict 3-Zone Top Bar */}
      <header
        style={{ borderColor: palette.border }}
        className={cn('border-b', isMobile ? 'px-4 py-4' : 'px-4 sm:px-8 md:px-12 py-4 sm:py-5')}
      >
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-3 md:gap-8">
          <a href="#marketer-home" className="flex items-center gap-2.5 min-w-0">
            {hasCustomLogo && safeLogo ? (
              <div
                data-testid="site-custom-logo"
                style={{
                  width: `${Math.min(palette.logoSizePx, 38)}px`,
                  height: `${Math.min(palette.logoSizePx, 38)}px`,
                  borderRadius: palette.logoRadius,
                  borderColor: palette.border,
                  backgroundColor: palette.surface,
                }}
                className="border overflow-hidden flex items-center justify-center shrink-0"
              >
                <img
                  src={safeLogo}
                  alt={`${site.profile.name} logo`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain p-1"
                />
              </div>
            ) : (
              <span
                data-testid="site-monogram-logo"
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: palette.logoRadius,
                  backgroundColor: palette.accent,
                  color: palette.accentText,
                }}
                className="text-xs font-mono font-bold inline-flex items-center justify-center shrink-0 select-none"
              >
                {initials}
              </span>
            )}
            <span
              style={headingStyle}
              className="text-sm sm:text-base font-bold tracking-tight truncate"
            >
              {site.profile.name}
            </span>
          </a>

          {!isMobile && (
            <nav
              aria-label="Growth strategist navigation"
              className="hidden md:flex items-center gap-7 text-xs font-medium"
              style={{ color: palette.muted }}
            >
              <a
                href="#marketer-channels"
                className="whitespace-nowrap shrink-0 hover:opacity-100 opacity-85 transition-opacity"
                style={{ color: palette.text }}
              >
                Services
              </a>
              <a
                href="#marketer-process"
                className="whitespace-nowrap shrink-0 hover:opacity-100 opacity-80 transition-opacity"
              >
                Process
              </a>
              <a
                href="#marketer-proof"
                className="whitespace-nowrap shrink-0 hover:opacity-100 opacity-80 transition-opacity"
              >
                Results
              </a>
              <a
                href="#marketer-audit"
                className="whitespace-nowrap shrink-0 hover:opacity-100 opacity-80 transition-opacity"
              >
                Free Audit
              </a>
            </nav>
          )}

          <a
            href="#marketer-audit"
            style={primaryButtonStyle}
            className="h-9 px-4 text-xs font-semibold inline-flex items-center gap-1.5 border whitespace-nowrap shrink-0 transition-opacity hover:opacity-90"
          >
            <span>Book free audit</span>
            <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} />
          </a>
        </div>
      </header>

      {/* Performance Marketer Hero */}
      <section
        id="marketer-home"
        style={{ borderColor: palette.border }}
        className={cn('border-b', isMobile ? 'px-5 pt-10 pb-12' : 'px-8 md:px-12 pt-14 pb-16')}
      >
        <div className="max-w-6xl mx-auto">
          {safeHeroImage && heroLayout === 'backdrop' ? (
            <div
              data-testid="site-hero-image-frame"
              style={{ borderRadius: palette.cardRadius, borderColor: palette.border }}
              className="relative overflow-hidden border p-8 md:p-14 text-white"
            >
              <EditorialImage
                src={safeHeroImage}
                alt={site.profile.name}
                fit={heroFit}
                focal={heroFocal}
                surfaceColor={palette.surface}
                mutedColor={palette.muted}
                className="absolute inset-0"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-r from-[#0B1220]/95 via-[#0B1220]/75 to-[#0B1220]/40"
              />
              <div className="relative z-10 max-w-2xl">
                <p className="text-xs font-mono text-white/75 mb-4">
                  {site.profile.role}
                  {site.profile.location ? ` · ${site.profile.location}` : ''}
                </p>
                <h1
                  style={{ fontFamily: palette.headingFontStack }}
                  className={cn(
                    'font-bold tracking-[-0.03em] leading-[1.06] [text-wrap:balance] text-white',
                    isMobile ? 'text-3xl' : 'text-[clamp(2.4rem,4.5vw,3.9rem)]'
                  )}
                >
                  {renderAccentedLastWords(site.profile.headline, palette.accent)}
                </h1>
                <p className="mt-5 text-sm md:text-base leading-relaxed text-white/80">
                  {site.profile.bio.split('. ').slice(0, 2).join('. ')}
                  {site.profile.bio.includes('. ') ? '.' : ''}
                </p>
                <div className="mt-7">
                  <a
                    href="#marketer-audit"
                    style={primaryButtonStyle}
                    className="h-11 px-6 text-xs font-semibold inline-flex items-center gap-2 border whitespace-nowrap"
                  >
                    <span>Request free growth audit</span>
                    <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
                  </a>
                </div>
              </div>
            </div>
          ) : (
            <div
              className={cn(
                'grid gap-10 items-stretch',
                isMobile || heroLayout === 'banner' || heroLayout === 'none'
                  ? 'grid-cols-1'
                  : 'grid-cols-1 lg:grid-cols-12'
              )}
            >
              <div
                className={cn(
                  'flex flex-col justify-between',
                  isMobile || heroLayout === 'banner' || heroLayout === 'none'
                    ? 'max-w-3xl'
                    : 'lg:col-span-6'
                )}
              >
                <div>
                  <p style={{ color: palette.accent }} className="text-xs font-mono font-medium mb-4">
                    {site.profile.role}
                    {site.profile.location ? ` · ${site.profile.location}` : ''}
                  </p>
                  <h1
                    style={headingStyle}
                    className={cn(
                      'font-bold tracking-[-0.03em] leading-[1.06] [text-wrap:balance]',
                      isMobile
                        ? 'text-3xl'
                        : isEmbeddedPreview
                        ? 'text-4xl'
                        : 'text-[clamp(2.4rem,4.5vw,3.9rem)]'
                    )}
                  >
                    {renderAccentedLastWords(site.profile.headline, palette.accent)}
                  </h1>
                  <p
                    style={{ color: palette.muted }}
                    className="mt-5 text-sm md:text-[15px] leading-[1.7] max-w-xl"
                  >
                    {site.profile.bio.split('. ').slice(0, 2).join('. ')}
                    {site.profile.bio.includes('. ') ? '.' : ''}
                  </p>
                </div>

                <div className="mt-8 flex flex-wrap items-center gap-5">
                  <a
                    href="#marketer-audit"
                    style={primaryButtonStyle}
                    className="h-11 px-6 text-xs font-semibold inline-flex items-center gap-2 border whitespace-nowrap transition-opacity hover:opacity-90"
                  >
                    <span>Request free growth audit</span>
                    <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
                  </a>
                  <a
                    href={directWhatsappUrl}
                    target="_blank"
                    rel="noreferrer"
                    onClick={() => onWhatsAppClick?.()}
                    style={{ color: palette.text, borderColor: palette.border }}
                    className="h-11 px-3 text-xs font-medium inline-flex items-center gap-1.5 border-b whitespace-nowrap hover:opacity-80"
                  >
                    <span>WhatsApp strategy call</span>
                    <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                  </a>
                </div>
              </div>

              {safeHeroImage && (heroLayout === 'default' || heroLayout === 'split') && (
                <figure
                  data-testid="site-hero-image-frame"
                  style={cardStyle}
                  className={cn(
                    'border overflow-hidden flex flex-col',
                    isMobile ? '' : 'lg:col-span-6'
                  )}
                >
                  <div className={cn('w-full flex-1 overflow-hidden', getHeroAspectClass(heroAspect))}>
                    <EditorialImage
                      src={safeHeroImage}
                      alt={`${site.profile.name} workspace`}
                      fit={heroFit}
                      focal={heroFocal}
                      surfaceColor={palette.surface}
                      mutedColor={palette.muted}
                    />
                  </div>
                  {site.profile.heroCaption && (
                    <figcaption
                      style={{ borderColor: palette.border, color: palette.muted }}
                      className="px-4 py-3 text-[11px] font-mono border-t"
                    >
                      {site.profile.heroCaption}
                    </figcaption>
                  )}
                </figure>
              )}
            </div>
          )}

          {/* Full-Width 4-Column Quantified Performance Proof Strip */}
          <div
            style={{ borderColor: palette.border }}
            className={cn(
              'mt-12 pt-7 border-t grid gap-6',
              isMobile ? 'grid-cols-2' : 'grid-cols-2 md:grid-cols-4'
            )}
          >
            <div>
              <p style={{ color: palette.subtle }} className="text-[11px] font-mono">
                Blended Paid ROAS
              </p>
              <p style={{ color: palette.accent }} className="text-xl font-bold font-mono tabular-nums mt-1">
                4.6x
              </p>
            </div>
            <div>
              <p style={{ color: palette.subtle }} className="text-[11px] font-mono">
                Qualified Inbound Lift
              </p>
              <p style={headingStyle} className="text-xl font-bold font-mono tabular-nums mt-1">
                +180% / 6 mo
              </p>
            </div>
            <div>
              <p style={{ color: palette.subtle }} className="text-[11px] font-mono">
                Active Retainers
              </p>
              <p style={headingStyle} className="text-xl font-bold font-mono tabular-nums mt-1">
                40+ Brands
              </p>
            </div>
            <div>
              <p style={{ color: palette.subtle }} className="text-[11px] font-mono">
                Audit Turnaround
              </p>
              <p style={headingStyle} className="text-xl font-bold font-mono tabular-nums mt-1">
                48 Hours
              </p>
            </div>
          </div>
        </div>
      </section>

      <CustomSectionsRenderer
        sections={site.customSections}
        placement="before-items"
        palette={palette}
        isMobile={isMobile}
        maxWidthClass="max-w-6xl"
      />

      {/* Growth Channels & Case Studies with Horizontal Slide Reveal */}
      <section
        id="marketer-channels"
        style={{ borderColor: palette.border }}
        className={cn('border-b', isMobile ? 'px-5 py-12' : 'px-8 md:px-12 py-20')}
      >
        <div className="max-w-6xl mx-auto">
          <ScrollReveal styleType={scrollAnimation} direction="left" disabled={isEmbeddedPreview}>
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
              <div>
                <p style={{ color: palette.accent }} className="text-xs font-mono font-medium mb-2">
                  Acquisition Channels &amp; Retainers
                </p>
                <h2 style={headingStyle} className="text-2xl md:text-3xl font-bold tracking-tight">
                  Focused systems built for measurable revenue.
                </h2>
              </div>

              {channels.length > 1 && (
                <div
                  role="tablist"
                  aria-label="Filter marketing services"
                  style={{ borderColor: palette.border, backgroundColor: palette.surface }}
                  className="inline-flex flex-wrap items-center gap-1 p-1 border rounded-lg self-start"
                >
                  {channels.map((ch) => {
                    const active = activeChannel === ch;
                    return (
                      <button
                        key={ch}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setActiveChannel(ch)}
                        style={
                          active
                            ? { backgroundColor: palette.accent, color: palette.accentText }
                            : { color: palette.muted }
                        }
                        className="h-8 px-3 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
                      >
                        {ch === 'All' ? 'All Channels' : ch}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </ScrollReveal>

          <div
            className={cn(
              'grid gap-6',
              getResponsiveGridColsClass(effectiveCols, 2, isMobile)
            )}
          >
            {filteredItems.map((item, idx) => {
              const safeLink = sanitizeExternalUrl(item.linkUrl);
              return (
                <ScrollReveal
                  key={item.id}
                  styleType={scrollAnimation}
                  direction={idx % 2 === 0 ? 'left' : 'right'}
                  delayMs={Math.min(idx * 75, 240)}
                  disabled={isEmbeddedPreview}
                >
                  <article
                    data-testid="marketer-service-card"
                    style={cardStyle}
                    className="border p-6 md:p-7 flex flex-col justify-between gap-5 h-full"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-3 text-xs font-mono">
                        <span style={{ color: palette.subtle }}>
                          <span style={{ color: palette.accent }} className="font-semibold tabular-nums">
                            0{idx + 1}
                          </span>
                          {item.category ? ` · ${item.category}` : ''}
                        </span>
                        {item.priceInr ? (
                          <span style={headingStyle} className="font-semibold tabular-nums">
                            {formatINR(item.priceInr)} / mo
                          </span>
                        ) : null}
                      </div>

                      <h3 style={headingStyle} className="text-lg md:text-xl font-bold tracking-tight mt-3">
                        {item.title}
                      </h3>
                      <p style={{ color: palette.muted }} className="text-sm leading-relaxed mt-2">
                        {item.summary}
                      </p>
                    </div>

                    <div
                      style={{ borderColor: palette.border }}
                      className="pt-4 border-t flex items-center justify-between gap-3 text-xs"
                    >
                      <span style={{ color: palette.accent }} className="font-mono font-medium">
                        {item.spec || 'Weekly KPI reporting included'}
                      </span>
                      {safeLink && (
                        <a
                          href={safeLink}
                          target="_blank"
                          rel="noreferrer"
                          style={{ color: palette.text }}
                          className="inline-flex items-center gap-1 hover:underline underline-offset-4 whitespace-nowrap"
                        >
                          <span>Case study</span>
                          <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                        </a>
                      )}
                    </div>
                  </article>
                </ScrollReveal>
              );
            })}
          </div>
        </div>
      </section>

      <CustomSectionsRenderer
        sections={site.customSections}
        placement="after-items"
        palette={palette}
        isMobile={isMobile}
        maxWidthClass="max-w-6xl"
      />

      {/* 3-Step Process & Client Proof */}
      <section
        id="marketer-process"
        style={{ borderColor: palette.border }}
        className={cn('border-b', isMobile ? 'px-5 py-12' : 'px-8 md:px-12 py-20')}
      >
        <div
          className={cn(
            'max-w-6xl mx-auto grid gap-12 items-start',
            isMobile ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-12'
          )}
        >
          <ScrollReveal
            styleType={scrollAnimation}
            direction="left"
            disabled={isEmbeddedPreview}
            className={cn(isMobile ? '' : 'lg:col-span-6')}
          >
            <p style={{ color: palette.accent }} className="text-xs font-mono font-medium mb-2">
              How We Scale
            </p>
            <h2 style={headingStyle} className="text-2xl md:text-3xl font-bold tracking-tight">
              No vanity metrics. Direct accountability on leads and pipeline.
            </h2>
            <p style={{ color: palette.muted }} className="mt-4 text-sm leading-[1.7]">
              {site.profile.bio}
            </p>

            <div style={{ borderColor: palette.border }} className="mt-8 border-t divide-y">
              {[
                {
                  step: '01',
                  title: 'Crawl, Tracking & Funnel Audit',
                  desc: 'Fix GA4/Meta Pixel attribution, landing speed, and keyword intent gaps in week one.',
                },
                {
                  step: '02',
                  title: 'Campaign & Local SEO Execution',
                  desc: 'Launch high-intent Search, Meta Lead Forms, and structured Google Business pages.',
                },
                {
                  step: '03',
                  title: 'Weekly Cost-Per-Lead Optimization',
                  desc: 'Trim wasted ad spend every Friday and scale winning creative angles.',
                },
              ].map((row) => (
                <div
                  key={row.step}
                  style={{ borderColor: palette.border }}
                  className="py-4 flex items-start gap-4"
                >
                  <span style={{ color: palette.accent }} className="text-xs font-mono font-bold mt-0.5">
                    {row.step}
                  </span>
                  <div>
                    <p style={{ color: palette.text }} className="text-sm font-semibold">
                      {row.title}
                    </p>
                    <p style={{ color: palette.muted }} className="text-xs mt-1 leading-relaxed">
                      {row.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </ScrollReveal>

          <ScrollReveal
            styleType={scrollAnimation}
            direction="right"
            disabled={isEmbeddedPreview}
            className={cn('space-y-4', isMobile ? '' : 'lg:col-span-6')}
          >
            <div id="marketer-proof">
              <p style={{ color: palette.subtle }} className="text-xs font-mono mb-3">
                Verified Client Outcomes
              </p>
              <div className="space-y-4">
                {site.testimonials.map((review) => (
                  <figure key={review.id} style={cardStyle} className="border p-6">
                    <blockquote style={{ color: palette.text }} className="text-sm leading-relaxed">
                      “{review.quote}”
                    </blockquote>
                    <figcaption
                      style={{ borderColor: palette.border }}
                      className="mt-4 pt-4 border-t text-xs flex items-center justify-between gap-2"
                    >
                      <span style={{ color: palette.text }} className="font-semibold">
                        {review.author}
                      </span>
                      <span style={{ color: palette.muted }}>{review.role}</span>
                    </figcaption>
                  </figure>
                ))}
              </div>
            </div>
          </ScrollReveal>
        </div>
      </section>

      <CustomSectionsRenderer
        sections={site.customSections}
        placement="before-contact"
        palette={palette}
        isMobile={isMobile}
        maxWidthClass="max-w-6xl"
      />

      {/* Free Growth Audit Lead Form */}
      <section
        id="marketer-audit"
        style={{ backgroundColor: palette.surface }}
        className={cn(isMobile ? 'px-5 py-12' : 'px-8 md:px-12 py-20')}
      >
        <ScrollReveal styleType={scrollAnimation} direction="left" disabled={isEmbeddedPreview}>
          <div
            className={cn(
              'max-w-6xl mx-auto grid gap-10 items-start',
              isMobile ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-12'
            )}
          >
            <div className={cn(isMobile ? '' : 'lg:col-span-5')}>
              <p style={{ color: palette.accent }} className="text-xs font-mono font-medium mb-2">
                Free 10-Minute Video Audit
              </p>
              <h2 style={headingStyle} className="text-2xl md:text-3xl font-bold tracking-tight">
                Find where your website and ad budget are leaking leads.
              </h2>
              <p style={{ color: palette.muted }} className="mt-3 text-sm leading-relaxed">
                Send your website URL and monthly growth target. Replies come directly from{' '}
                <span style={{ color: palette.text }} className="font-medium">
                  {site.profile.emailPublic || 'my desk'}
                </span>
                .
              </p>
              {site.profile.location && (
                <p
                  style={{ color: palette.subtle }}
                  className="mt-4 text-xs inline-flex items-center gap-1.5"
                >
                  <MapPin className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} />
                  <span>{site.profile.location}</span>
                </p>
              )}
              {site.profile.whatsappNumber && (
                <div className="mt-6">
                  <a
                    href={directWhatsappUrl}
                    target="_blank"
                    rel="noreferrer"
                    onClick={() => onWhatsAppClick?.()}
                    style={{
                      borderColor: palette.border,
                      backgroundColor: palette.bg,
                      color: palette.text,
                      borderRadius: palette.buttonRadius,
                    }}
                    className="h-10 px-4 text-xs font-semibold inline-flex items-center gap-2 border whitespace-nowrap hover:opacity-90"
                  >
                    <MessageCircle className="w-4 h-4" strokeWidth={1.5} />
                    <span>Message directly on WhatsApp</span>
                  </a>
                </div>
              )}
            </div>

            <div className={cn(isMobile ? '' : 'lg:col-span-7')}>
              {formSubmitted ? (
                <div
                  style={{
                    backgroundColor: palette.bg,
                    borderColor: palette.border,
                    borderRadius: palette.cardRadius,
                  }}
                  className="border p-6 space-y-2"
                >
                  <p
                    className="text-sm font-semibold flex items-center gap-2"
                    style={{ color: palette.accent }}
                  >
                    <Check className="w-4 h-4" strokeWidth={2} />
                    <span>
                      Audit request received
                      {web3FormsDelivered ? ' · Delivered via Web3Forms' : ''}
                    </span>
                  </p>
                  <p style={{ color: palette.muted }} className="text-xs">
                    I will review your site and send your tailored growth plan within 48 hours.
                  </p>
                  <button
                    type="button"
                    onClick={onResetFormSubmitted}
                    style={{ color: palette.text }}
                    className="text-xs font-medium underline underline-offset-4 pt-1"
                  >
                    Submit another website
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={onSubmitEnquiry}
                  noValidate
                  style={{
                    backgroundColor: palette.bg,
                    borderColor: palette.border,
                    borderRadius: palette.cardRadius,
                  }}
                  className="border p-6 space-y-4"
                >
                  <div
                    className={cn(
                      'grid gap-4',
                      isMobile ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'
                    )}
                  >
                    <div>
                      <label
                        htmlFor={`dm-name-${site.slug}`}
                        style={{ color: palette.muted }}
                        className="block text-xs font-medium mb-1.5"
                      >
                        Your name
                      </label>
                      <input
                        id={`dm-name-${site.slug}`}
                        type="text"
                        value={senderName}
                        onChange={(e) => onChangeSenderName(e.target.value)}
                        placeholder="Nikhil George"
                        style={inputStyle}
                        className="w-full h-10 px-3 text-sm border focus:outline-none"
                      />
                      {formErrors.senderName && (
                        <p className="text-xs text-[#F87171] mt-1">{formErrors.senderName}</p>
                      )}
                    </div>
                    <div>
                      <label
                        htmlFor={`dm-email-${site.slug}`}
                        style={{ color: palette.muted }}
                        className="block text-xs font-medium mb-1.5"
                      >
                        Work email
                      </label>
                      <input
                        id={`dm-email-${site.slug}`}
                        type="email"
                        value={senderEmail}
                        onChange={(e) => onChangeSenderEmail(e.target.value)}
                        placeholder="nikhil@company.in"
                        style={inputStyle}
                        className="w-full h-10 px-3 text-sm border focus:outline-none"
                      />
                      {formErrors.senderEmail && (
                        <p className="text-xs text-[#F87171] mt-1">{formErrors.senderEmail}</p>
                      )}
                    </div>
                  </div>
                  <div>
                    <label
                      htmlFor={`dm-msg-${site.slug}`}
                      style={{ color: palette.muted }}
                      className="block text-xs font-medium mb-1.5"
                    >
                      Website URL &amp; current goal
                    </label>
                    <textarea
                      id={`dm-msg-${site.slug}`}
                      rows={3}
                      value={message}
                      onChange={(e) => onChangeMessage(e.target.value)}
                      placeholder="Share your website link, target city/market, and SEO or Meta/Google Ads goal..."
                      style={inputStyle}
                      className="w-full p-3 text-sm border focus:outline-none resize-y"
                    />
                    {formErrors.message && (
                      <p className="text-xs text-[#F87171] mt-1">{formErrors.message}</p>
                    )}
                  </div>
                  <button
                    type="submit"
                    disabled={submitting}
                    style={primaryButtonStyle}
                    className="h-10 px-6 text-xs font-semibold border transition-opacity hover:opacity-90 disabled:opacity-50"
                  >
                    {submitting ? 'Sending...' : 'Request free audit'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </ScrollReveal>
      </section>
    </div>
  );
}
