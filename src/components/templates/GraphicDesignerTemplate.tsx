import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  Expand,
  MapPin,
  MessageCircle,
  X,
} from 'lucide-react';
import type {
  HeroAspectOption,
  HeroFitOption,
  HeroFocalOption,
  ScrollAnimationStyle,
  SiteDocument,
  SiteItem,
} from '../../types/webixo';
import type { ResolvedThemePalette } from '../../lib/webixo-logic';
import { sanitizeExternalUrl, sanitizeImageSrc } from '../../lib/webixo-logic';
import { cn } from '../../lib/utils';
import {
  CustomSectionsRenderer,
  getResponsiveGridColsClass,
} from './CustomSectionsRenderer';
import { ScrollReveal } from './ScrollReveal';

interface GraphicDesignerTemplateProps {
  site: SiteDocument;
  palette: ResolvedThemePalette;
  scrollAnimation?: ScrollAnimationStyle;
  isMobile: boolean;
  isEmbeddedPreview: boolean;
  initials: string;
  hasCustomLogo: boolean;
  directWhatsappUrl: string;
  onWhatsAppClick?: () => void;
  senderName: string;
  senderEmail: string;
  message: string;
  formErrors: {
    senderName?: string;
    senderEmail?: string;
    message?: string;
  };
  formSubmitted: boolean;
  web3FormsDelivered: boolean;
  submitting: boolean;
  onChangeSenderName: (value: string) => void;
  onChangeSenderEmail: (value: string) => void;
  onChangeMessage: (value: string) => void;
  onResetFormSubmitted: () => void;
  onSubmitEnquiry: (e: React.FormEvent) => void;
}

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

function renderAccentedHeadline(headline: string, accent: string) {
  const words = headline.trim().split(/\s+/).filter(Boolean);
  if (words.length <= 1) return headline;
  const lastIndex = words.length - 1;
  return words.map((word, idx) => (
    <React.Fragment key={`${word}-${idx}`}>
      {idx > 0 ? ' ' : ''}
      {idx === lastIndex ? <span style={{ color: accent }}>{word}</span> : word}
    </React.Fragment>
  ));
}

function GalleryPlateImage({
  src,
  alt,
  fit = 'cover',
  focal = 'center',
  className,
}: {
  src?: string;
  alt: string;
  fit?: HeroFitOption;
  focal?: HeroFocalOption;
  className?: string;
}) {
  const safeSrc = sanitizeImageSrc(src);
  const [failed, setFailed] = useState(false);

  if (!safeSrc || failed) {
    return (
      <div
        className={cn(
          'w-full h-full flex items-center justify-center bg-[#18181B] text-[#A1A1AA] text-xs font-medium px-6 text-center',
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
        fit === 'contain' ? 'object-contain bg-[#131316]' : 'object-cover',
        getHeroFocalClass(focal),
        className
      )}
    />
  );
}

export function GraphicDesignerTemplate({
  site,
  palette,
  scrollAnimation = 'rise',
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
}: GraphicDesignerTemplateProps) {
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const heroLayout = site.theme.heroLayout ?? 'default';
  const heroAspect = site.theme.heroAspect ?? '16:9';
  const heroFit = site.theme.heroFit ?? 'cover';
  const heroFocal = site.theme.heroFocal ?? 'center';
  const safeHeroImage = sanitizeImageSrc(site.profile.heroImageUrl);
  const safeLogo = sanitizeImageSrc(site.profile.logoUrl);

  const categories = useMemo(() => {
    const unique = new Set<string>();
    site.items.forEach((item) => {
      const cat = item.category?.trim();
      if (cat) unique.add(cat);
    });
    return ['All', ...Array.from(unique)];
  }, [site.items]);

  const filteredItems = useMemo(() => {
    if (activeCategory === 'All') return site.items;
    return site.items.filter((item) => item.category?.trim() === activeCategory);
  }, [site.items, activeCategory]);

  // Keep activeCategory valid when items change in editor
  useEffect(() => {
    if (activeCategory !== 'All' && !categories.includes(activeCategory)) {
      setActiveCategory('All');
    }
  }, [activeCategory, categories]);

  // Keyboard controls for fullscreen artwork lightbox
  useEffect(() => {
    if (lightboxIndex === null) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxIndex(null);
      } else if (e.key === 'ArrowRight' && filteredItems.length > 1) {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev + 1) % filteredItems.length
        );
      } else if (e.key === 'ArrowLeft' && filteredItems.length > 1) {
        setLightboxIndex((prev) =>
          prev === null
            ? null
            : (prev - 1 + filteredItems.length) % filteredItems.length
        );
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lightboxIndex, filteredItems.length]);

  const activeLightboxItem: SiteItem | null =
    lightboxIndex !== null ? filteredItems[lightboxIndex] ?? null : null;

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

  const disciplinesList = useMemo(() => {
    const parsed = site.profile.role
      .split(/[·,/|]/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (parsed.length >= 2) return parsed.slice(0, 4);
    return ['Brand Identity', 'Poster & Type', 'Packaging Design', 'Editorial Print'];
  }, [site.profile.role]);

  return (
    <div
      data-testid="designer-template-root"
      style={{
        backgroundColor: palette.bg,
        color: palette.text,
        fontFamily: palette.bodyFontStack,
      }}
      className="relative"
    >
      {/* Strict 3-Zone Top Bar */}
      <header
        style={{ borderColor: palette.border }}
        className={cn(
          'border-b',
          isMobile ? 'px-5 py-4' : 'px-8 md:px-12 py-5'
        )}
      >
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-8">
          {/* Zone 1: Brand Mark / Wordmark */}
          <a
            href="#designer-home"
            className="flex items-center gap-3 min-w-0 shrink-0"
          >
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
              className="text-base font-bold tracking-tight whitespace-nowrap"
            >
              {site.profile.name}
            </span>
          </a>

          {/* Zone 2: Concise Single-Line Navigation Links */}
          {!isMobile && (
            <nav
              aria-label="Portfolio navigation"
              className="hidden md:flex items-center gap-7 text-xs font-medium"
              style={{ color: palette.muted }}
            >
              <a
                href="#designer-work"
                className="whitespace-nowrap shrink-0 hover:opacity-100 opacity-85 transition-opacity"
                style={{ color: palette.text }}
              >
                Work
              </a>
              <a
                href="#designer-practice"
                className="whitespace-nowrap shrink-0 hover:opacity-100 opacity-80 transition-opacity"
              >
                Practice
              </a>
              <a
                href="#designer-reviews"
                className="whitespace-nowrap shrink-0 hover:opacity-100 opacity-80 transition-opacity"
              >
                Clients
              </a>
              <a
                href="#designer-contact"
                className="whitespace-nowrap shrink-0 hover:opacity-100 opacity-80 transition-opacity"
              >
                Contact
              </a>
            </nav>
          )}

          {/* Zone 3: Single Primary Action */}
          <a
            href="#designer-contact"
            style={primaryButtonStyle}
            className="h-9 px-4 text-xs font-semibold inline-flex items-center gap-1.5 border whitespace-nowrap shrink-0 transition-opacity duration-150 hover:opacity-90"
          >
            <span>Book a project</span>
            <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} />
          </a>
        </div>
      </header>

      {/* Exhibition Hero */}
      <section
        id="designer-home"
        style={{ borderColor: palette.border }}
        className={cn(
          'border-b',
          isMobile ? 'px-5 pt-10 pb-12' : 'px-8 md:px-12 pt-14 pb-16'
        )}
      >
        <div className="max-w-6xl mx-auto">
          {safeHeroImage && heroLayout === 'backdrop' ? (
            <div
              data-testid="site-hero-image-frame"
              style={{
                borderRadius: palette.cardRadius,
                borderColor: palette.border,
              }}
              className="relative overflow-hidden border p-7 md:p-14 text-white"
            >
              <GalleryPlateImage
                src={safeHeroImage}
                alt={`${site.profile.name} exhibition artwork`}
                fit={heroFit}
                focal={heroFocal}
                className="absolute inset-0"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/65 to-black/35"
              />
              <div className="relative z-10 max-w-3xl">
                <p className="text-xs font-mono tracking-tight text-white/75 mb-4">
                  {site.profile.role}
                  {site.profile.location ? ` · ${site.profile.location}` : ''}
                </p>
                <h1
                  style={{ fontFamily: palette.headingFontStack }}
                  className={cn(
                    'font-bold tracking-[-0.035em] leading-[1.04] [text-wrap:balance] text-white',
                    isMobile
                      ? 'text-3xl'
                      : isEmbeddedPreview
                      ? 'text-4xl'
                      : 'text-[clamp(2.5rem,4.8vw,4.25rem)]'
                  )}
                >
                  {renderAccentedHeadline(site.profile.headline, palette.accent)}
                </h1>
                <p className="mt-5 text-sm md:text-base leading-relaxed text-white/80 max-w-xl">
                  {site.profile.bio.split('. ')[0]}
                  {site.profile.bio.includes('. ') ? '.' : ''}
                </p>
                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <a
                    href="#designer-work"
                    style={primaryButtonStyle}
                    className="h-11 px-6 text-xs font-semibold inline-flex items-center gap-2 border whitespace-nowrap transition-opacity hover:opacity-90"
                  >
                    <span>Explore selected works</span>
                    <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
                  </a>
                </div>
                {site.profile.heroCaption && (
                  <p className="mt-6 text-xs font-mono text-white/65">
                    {site.profile.heroCaption}
                  </p>
                )}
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
              {/* Left Typographic Impact Column */}
              <div
                className={cn(
                  'flex flex-col justify-between',
                  isMobile || heroLayout === 'banner' || heroLayout === 'none'
                    ? 'max-w-3xl'
                    : 'lg:col-span-6'
                )}
              >
                <div>
                  <p
                    style={{ color: palette.muted }}
                    className="text-xs font-mono tracking-tight mb-5"
                  >
                    {site.profile.role}
                    {site.profile.location ? ` · ${site.profile.location}` : ''}
                  </p>

                  <h1
                    style={headingStyle}
                    className={cn(
                      'font-bold tracking-[-0.035em] leading-[1.04] [text-wrap:balance]',
                      isMobile
                        ? 'text-3xl'
                        : isEmbeddedPreview
                        ? 'text-4xl'
                        : 'text-[clamp(2.5rem,4.6vw,4.15rem)]'
                    )}
                  >
                    {renderAccentedHeadline(site.profile.headline, palette.accent)}
                  </h1>

                  <p
                    style={{ color: palette.muted }}
                    className="mt-6 text-sm md:text-[15px] leading-[1.7] max-w-xl"
                  >
                    {site.profile.bio.split('. ').slice(0, 2).join('. ')}
                    {site.profile.bio.includes('. ') ? '.' : ''}
                  </p>
                </div>

                <div className="mt-8 flex flex-wrap items-center gap-5">
                  <a
                    href="#designer-work"
                    style={primaryButtonStyle}
                    className="h-11 px-6 text-xs font-semibold inline-flex items-center gap-2 border whitespace-nowrap transition-opacity duration-150 hover:opacity-90"
                  >
                    <span>Explore selected works</span>
                    <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
                  </a>

                  <a
                    href={directWhatsappUrl}
                    target="_blank"
                    rel="noreferrer"
                    onClick={() => onWhatsAppClick?.()}
                    style={{ color: palette.text, borderColor: palette.border }}
                    className="h-11 px-4 text-xs font-medium inline-flex items-center gap-2 border-b hover:opacity-80 transition-opacity whitespace-nowrap"
                  >
                    <span>Start a WhatsApp brief</span>
                    <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                  </a>
                </div>
              </div>

              {/* Right Exhibition Plate (Default & Split modes) */}
              {safeHeroImage && (heroLayout === 'default' || heroLayout === 'split') && (
                <figure
                  data-testid="site-hero-image-frame"
                  style={cardStyle}
                  className={cn(
                    'border overflow-hidden flex flex-col',
                    isMobile ? '' : 'lg:col-span-6'
                  )}
                >
                  <div
                    className={cn(
                      'w-full flex-1 overflow-hidden',
                      getHeroAspectClass(heroAspect)
                    )}
                  >
                    <GalleryPlateImage
                      src={safeHeroImage}
                      alt={`${site.profile.name} featured artwork`}
                      fit={heroFit}
                      focal={heroFocal}
                    />
                  </div>
                  {site.profile.heroCaption && (
                    <figcaption
                      style={{ borderColor: palette.border, color: palette.muted }}
                      className="px-4 py-3 text-[11px] font-mono border-t flex items-center justify-between gap-4"
                    >
                      <span className="truncate">{site.profile.heroCaption}</span>
                      <span className="shrink-0 tabular-nums" style={{ color: palette.accent }}>
                        01
                      </span>
                    </figcaption>
                  )}
                </figure>
              )}
            </div>
          )}

          {/* Banner Hero Mode */}
          {safeHeroImage && heroLayout === 'banner' && (
            <figure
              data-testid="site-hero-image-frame"
              style={cardStyle}
              className="mt-10 border overflow-hidden"
            >
              <div className={cn('w-full overflow-hidden', getHeroAspectClass(heroAspect))}>
                <GalleryPlateImage
                  src={safeHeroImage}
                  alt={`${site.profile.name} banner artwork`}
                  fit={heroFit}
                  focal={heroFocal}
                />
              </div>
              {site.profile.heroCaption && (
                <figcaption
                  style={{ borderColor: palette.border, color: palette.muted }}
                  className="px-4 py-3 text-xs font-mono border-t"
                >
                  {site.profile.heroCaption}
                </figcaption>
              )}
            </figure>
          )}

          {/* Full-Width Credentials & Portfolio Links Strip Below Hero Split */}
          <div
            style={{ borderColor: palette.border }}
            className={cn(
              'mt-12 pt-7 border-t grid gap-6',
              isMobile ? 'grid-cols-2' : 'grid-cols-2 md:grid-cols-4'
            )}
          >
            <div>
              <p style={{ color: palette.subtle }} className="text-[11px] font-mono">
                Curated Archive
              </p>
              <p
                style={headingStyle}
                className="text-lg font-bold font-mono tabular-nums mt-1"
              >
                {String(site.items.length).padStart(2, '0')} Works
              </p>
            </div>
            <div>
              <p style={{ color: palette.subtle }} className="text-[11px] font-mono">
                Primary Disciplines
              </p>
              <p style={{ color: palette.text }} className="text-sm font-semibold mt-1 truncate">
                {disciplinesList.slice(0, 2).join(' · ')}
              </p>
            </div>
            <div>
              <p style={{ color: palette.subtle }} className="text-[11px] font-mono">
                Studio Base
              </p>
              <p style={{ color: palette.text }} className="text-sm font-semibold mt-1 truncate">
                {site.profile.location || 'Remote Worldwide'}
              </p>
            </div>
            <div>
              <p style={{ color: palette.subtle }} className="text-[11px] font-mono">
                Portfolios
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-x-3.5 gap-y-1 text-xs font-medium">
                {site.profile.socials.slice(0, 3).map((social) => {
                  const safeUrl = sanitizeExternalUrl(social.url);
                  if (!safeUrl) return null;
                  return (
                    <a
                      key={social.id}
                      href={safeUrl}
                      target="_blank"
                      rel="noreferrer"
                      style={{ color: palette.text }}
                      className="inline-flex items-center gap-0.5 hover:underline underline-offset-4 whitespace-nowrap"
                    >
                      <span>{social.label}</span>
                      <ArrowUpRight className="w-3 h-3 opacity-60" strokeWidth={1.5} />
                    </a>
                  );
                })}
              </div>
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

      {/* Interactive Filterable Exhibition Gallery */}
      <section
        id="designer-work"
        style={{ borderColor: palette.border }}
        className={cn(
          'border-b',
          isMobile ? 'px-5 py-12' : 'px-8 md:px-12 py-20'
        )}
      >
        <ScrollReveal styleType={scrollAnimation} disabled={isEmbeddedPreview}>
          <div className="max-w-6xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div>
              <p style={{ color: palette.accent }} className="text-xs font-mono font-medium mb-2">
                Selected Works · 2025—2026
              </p>
              <h2
                style={headingStyle}
                className="text-2xl md:text-3xl font-bold tracking-tight"
              >
                Exhibition Archive
              </h2>
            </div>

            {/* Interactive Category Filter Bar */}
            {categories.length > 1 && (
              <div
                role="tablist"
                aria-label="Filter design projects by discipline"
                style={{ borderColor: palette.border, backgroundColor: palette.surface }}
                className="inline-flex flex-wrap items-center gap-1 p-1 border rounded-lg self-start"
              >
                {categories.map((cat) => {
                  const active = activeCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setActiveCategory(cat)}
                      style={
                        active
                          ? {
                              backgroundColor: palette.accent,
                              color: palette.accentText,
                            }
                          : { color: palette.muted }
                      }
                      className="h-8 px-3 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150"
                    >
                      {cat === 'All' ? 'All Works' : cat}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {filteredItems.length === 0 ? (
            <div style={cardStyle} className="border p-10 text-center">
              <p style={{ color: palette.muted }} className="text-sm">
                No portfolio plates in this category yet. Add visual projects in Content &amp; Items.
              </p>
            </div>
          ) : (
            <div
              className={cn(
                'grid gap-6',
                getResponsiveGridColsClass(effectiveCols, 2, isMobile)
              )}
            >
              {filteredItems.map((work, idx) => {
                const isLeadFeature =
                  activeCategory === 'All' &&
                  idx === 0 &&
                  !isMobile &&
                  effectiveCols >= 2 &&
                  filteredItems.length >= 3;
                const safeProjectLink = sanitizeExternalUrl(work.linkUrl);

                return (
                  <article
                    key={work.id}
                    data-testid="designer-gallery-plate"
                    style={cardStyle}
                    className={cn(
                      'group border overflow-hidden flex flex-col',
                      isLeadFeature ? 'sm:col-span-2' : ''
                    )}
                  >
                    {/* Clickable Artwork Frame -> Opens Lightbox */}
                    <button
                      type="button"
                      onClick={() => setLightboxIndex(idx)}
                      aria-label={`Inspect ${work.title} in full view`}
                      style={{ borderColor: palette.border }}
                      className={cn(
                        'relative w-full overflow-hidden border-b text-left block focus-visible:outline-none focus-visible:ring-2',
                        isLeadFeature ? 'aspect-[16/9]' : 'aspect-[4/3]'
                      )}
                    >
                      <GalleryPlateImage
                        src={work.imageUrl}
                        alt={work.title}
                        className="transition-transform duration-200 ease-out group-hover:scale-[1.02]"
                      />
                      <span
                        className="absolute bottom-3 right-3 h-8 px-2.5 rounded-md bg-black/75 text-white text-[11px] font-medium inline-flex items-center gap-1.5 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-150"
                      >
                        <Expand className="w-3.5 h-3.5" strokeWidth={1.5} />
                        <span>Inspect plate</span>
                      </span>
                    </button>

                    {/* Clean Unboxed Exhibition Metadata */}
                    <div className="p-5 md:p-6 flex-1 flex flex-col justify-between gap-4">
                      <div>
                        <div className="flex items-center justify-between gap-3 text-[11px] font-mono">
                          <span style={{ color: palette.subtle }} className="truncate">
                            <span style={{ color: palette.accent }} className="tabular-nums font-semibold">
                              {String(idx + 1).padStart(2, '0')}
                            </span>
                            {work.category ? ` · ${work.category}` : ''}
                            {work.spec ? ` · ${work.spec}` : ''}
                          </span>
                          {safeProjectLink && (
                            <a
                              href={safeProjectLink}
                              target="_blank"
                              rel="noreferrer"
                              aria-label={`Open ${work.title} case study`}
                              style={{ color: palette.muted }}
                              className="inline-flex items-center gap-1 hover:opacity-100 opacity-75 shrink-0 whitespace-nowrap"
                            >
                              <span>Case study</span>
                              <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                            </a>
                          )}
                        </div>

                        <h3
                          style={headingStyle}
                          className={cn(
                            'font-bold tracking-tight mt-2',
                            isLeadFeature ? 'text-xl md:text-2xl' : 'text-base md:text-lg'
                          )}
                        >
                          {work.title}
                        </h3>

                        <p
                          style={{ color: palette.muted }}
                          className="text-sm leading-relaxed mt-2 line-clamp-2"
                        >
                          {work.summary}
                        </p>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
          </div>
        </ScrollReveal>
      </section>

      <CustomSectionsRenderer
        sections={site.customSections}
        placement="after-items"
        palette={palette}
        isMobile={isMobile}
        maxWidthClass="max-w-6xl"
      />

      {/* Practice Philosophy & Client Notes */}
      <section
        id="designer-practice"
        style={{ borderColor: palette.border }}
        className={cn(
          'border-b',
          isMobile ? 'px-5 py-12' : 'px-8 md:px-12 py-20'
        )}
      >
        <ScrollReveal styleType={scrollAnimation} disabled={isEmbeddedPreview}>
        <div
          className={cn(
            'max-w-6xl mx-auto grid gap-12 items-start',
            isMobile ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-12'
          )}
        >
          <div className={cn(isMobile ? '' : 'lg:col-span-6')}>
            <p style={{ color: palette.accent }} className="text-xs font-mono font-medium mb-2">
              Studio Practice
            </p>
            <h2
              style={headingStyle}
              className="text-2xl md:text-3xl font-bold tracking-tight leading-snug"
            >
              Crafted with grid discipline, typographic clarity, and print precision.
            </h2>
            <p
              style={{ color: palette.muted }}
              className="mt-5 text-sm md:text-[15px] leading-[1.75]"
            >
              {site.profile.bio}
            </p>

            {/* Clean Editorial Capabilities List */}
            <div
              style={{ borderColor: palette.border }}
              className="mt-8 border-t divide-y"
            >
              {disciplinesList.map((discipline, idx) => (
                <div
                  key={discipline}
                  style={{ borderColor: palette.border }}
                  className="py-3.5 flex items-center justify-between gap-4 text-sm"
                >
                  <span style={{ color: palette.text }} className="font-medium">
                    {discipline}
                  </span>
                  <span
                    style={{ color: palette.subtle }}
                    className="text-xs font-mono tabular-nums"
                  >
                    0{idx + 1}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div
            id="designer-reviews"
            className={cn('space-y-4', isMobile ? '' : 'lg:col-span-6')}
          >
            <p style={{ color: palette.subtle }} className="text-xs font-mono mb-2">
              Client Notes
            </p>
            {site.testimonials.length > 0 ? (
              site.testimonials.map((review) => (
                <figure key={review.id} style={cardStyle} className="border p-6">
                  <blockquote
                    style={{ color: palette.text }}
                    className="text-sm md:text-[15px] leading-relaxed"
                  >
                    “{review.quote}”
                  </blockquote>
                  <figcaption
                    style={{ borderColor: palette.border }}
                    className="mt-5 pt-4 border-t text-xs flex items-center justify-between gap-2"
                  >
                    <span style={{ color: palette.text }} className="font-semibold">
                      {review.author}
                    </span>
                    <span style={{ color: palette.muted }}>{review.role}</span>
                  </figcaption>
                </figure>
              ))
            ) : (
              <div style={cardStyle} className="border p-6">
                <p style={{ color: palette.muted }} className="text-sm leading-relaxed">
                  Accepting select identity, packaging, and editorial print commissions. Share your
                  scope below for a clear schedule and fee proposal.
                </p>
              </div>
            )}
          </div>
        </div>
        </ScrollReveal>
      </section>

      <CustomSectionsRenderer
        sections={site.customSections}
        placement="before-contact"
        palette={palette}
        isMobile={isMobile}
        maxWidthClass="max-w-6xl"
      />

      {/* Commission Contact Form + Direct WhatsApp */}
      <section
        id="designer-contact"
        style={{ backgroundColor: palette.surface }}
        className={cn(isMobile ? 'px-5 py-12' : 'px-8 md:px-12 py-20')}
      >
        <div
          className={cn(
            'max-w-6xl mx-auto grid gap-10 items-start',
            isMobile ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-12'
          )}
        >
          <div className={cn(isMobile ? '' : 'lg:col-span-5')}>
            <p style={{ color: palette.accent }} className="text-xs font-mono font-medium mb-2">
              Commission Enquiry
            </p>
            <h2
              style={headingStyle}
              className="text-2xl md:text-3xl font-bold tracking-tight leading-snug"
            >
              Let&apos;s build something memorable.
            </h2>
            <p style={{ color: palette.muted }} className="mt-3 text-sm leading-relaxed">
              Send a brief note on your brand, deliverables, and timeline. Enquiries go directly to{' '}
              <span style={{ color: palette.text }} className="font-medium">
                {site.profile.emailPublic || 'my studio inbox'}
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
                  className="h-10 px-4 text-xs font-semibold inline-flex items-center gap-2 border transition-opacity hover:opacity-90 whitespace-nowrap"
                >
                  <MessageCircle className="w-4 h-4" strokeWidth={1.5} />
                  <span>Message on WhatsApp</span>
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
                <div
                  className="flex items-center gap-2 text-sm font-semibold"
                  style={{ color: palette.accent }}
                >
                  <Check className="w-4 h-4" strokeWidth={2} />
                  <span>
                    Brief received by {site.profile.name}
                    {web3FormsDelivered ? ' · Delivered via Web3Forms' : ''}
                  </span>
                </div>
                <p style={{ color: palette.muted }} className="text-xs">
                  {web3FormsDelivered
                    ? 'Your brief was saved and emailed directly via Web3Forms.'
                    : 'Thank you for reaching out. Expect a reply within 24 hours.'}
                </p>
                <button
                  type="button"
                  onClick={onResetFormSubmitted}
                  style={{ color: palette.text }}
                  className="text-xs font-medium underline underline-offset-4 pt-1"
                >
                  Send another brief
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
                      htmlFor={`gd-name-${site.slug}`}
                      style={{ color: palette.muted }}
                      className="block text-xs font-medium mb-1.5"
                    >
                      Your name
                    </label>
                    <input
                      id={`gd-name-${site.slug}`}
                      type="text"
                      value={senderName}
                      onChange={(e) => onChangeSenderName(e.target.value)}
                      placeholder="Devika Nair"
                      style={inputStyle}
                      className="w-full h-10 px-3 text-sm border focus:outline-none"
                    />
                    {formErrors.senderName && (
                      <p className="text-xs text-[#F87171] mt-1">{formErrors.senderName}</p>
                    )}
                  </div>
                  <div>
                    <label
                      htmlFor={`gd-email-${site.slug}`}
                      style={{ color: palette.muted }}
                      className="block text-xs font-medium mb-1.5"
                    >
                      Email address
                    </label>
                    <input
                      id={`gd-email-${site.slug}`}
                      type="email"
                      value={senderEmail}
                      onChange={(e) => onChangeSenderEmail(e.target.value)}
                      placeholder="devika@brand.in"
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
                    htmlFor={`gd-msg-${site.slug}`}
                    style={{ color: palette.muted }}
                    className="block text-xs font-medium mb-1.5"
                  >
                    Project brief &amp; deliverables
                  </label>
                  <textarea
                    id={`gd-msg-${site.slug}`}
                    rows={3}
                    value={message}
                    onChange={(e) => onChangeMessage(e.target.value)}
                    placeholder="Brand identity, packaging line, poster series, or editorial print..."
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
                  className="h-10 px-6 text-xs font-semibold border transition-opacity duration-150 hover:opacity-90 disabled:opacity-50"
                >
                  {submitting ? 'Sending brief...' : 'Send project brief'}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* Fullscreen Artwork Lightbox Viewer */}
      {activeLightboxItem && lightboxIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Artwork preview: ${activeLightboxItem.title}`}
          data-testid="designer-artwork-lightbox"
          onClick={() => setLightboxIndex(null)}
          className={cn(
            isEmbeddedPreview ? 'absolute inset-0 z-40' : 'fixed inset-0 z-50',
            'bg-black/90 p-4 md:p-8 flex items-center justify-center'
          )}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              backgroundColor: palette.bg,
              borderColor: palette.border,
              borderRadius: palette.cardRadius,
            }}
            className="w-full max-w-4xl max-h-full overflow-y-auto border"
          >
            {/* Lightbox Header */}
            <div
              style={{ borderColor: palette.border }}
              className="px-5 py-3.5 border-b flex items-center justify-between gap-4"
            >
              <div className="flex items-center gap-3 text-xs font-mono min-w-0">
                <span style={{ color: palette.accent }} className="tabular-nums font-semibold">
                  {String(lightboxIndex + 1).padStart(2, '0')} /{' '}
                  {String(filteredItems.length).padStart(2, '0')}
                </span>
                {activeLightboxItem.category && (
                  <span style={{ color: palette.muted }} className="truncate">
                    · {activeLightboxItem.category}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {filteredItems.length > 1 && (
                  <>
                    <button
                      type="button"
                      aria-label="Previous artwork"
                      onClick={() =>
                        setLightboxIndex(
                          (lightboxIndex - 1 + filteredItems.length) % filteredItems.length
                        )
                      }
                      style={{ borderColor: palette.border, color: palette.text }}
                      className="w-8 h-8 rounded-md border inline-flex items-center justify-center hover:opacity-80"
                    >
                      <ArrowLeft className="w-4 h-4" strokeWidth={1.5} />
                    </button>
                    <button
                      type="button"
                      aria-label="Next artwork"
                      onClick={() =>
                        setLightboxIndex((lightboxIndex + 1) % filteredItems.length)
                      }
                      style={{ borderColor: palette.border, color: palette.text }}
                      className="w-8 h-8 rounded-md border inline-flex items-center justify-center hover:opacity-80"
                    >
                      <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
                    </button>
                  </>
                )}
                <button
                  type="button"
                  aria-label="Close artwork viewer"
                  onClick={() => setLightboxIndex(null)}
                  style={{ borderColor: palette.border, color: palette.text }}
                  className="w-8 h-8 rounded-md border inline-flex items-center justify-center hover:opacity-80 ml-1"
                >
                  <X className="w-4 h-4" strokeWidth={1.5} />
                </button>
              </div>
            </div>

            {/* Unobstructed High-Resolution Artwork */}
            <div className="bg-[#050507] aspect-[16/10] w-full overflow-hidden">
              <GalleryPlateImage
                src={activeLightboxItem.imageUrl}
                alt={activeLightboxItem.title}
                fit="contain"
              />
            </div>

            {/* Lightbox Credits & Description */}
            <div className="p-5 md:p-6 flex flex-col md:flex-row md:items-start justify-between gap-4">
              <div>
                <h3 style={headingStyle} className="text-lg font-bold tracking-tight">
                  {activeLightboxItem.title}
                </h3>
                {activeLightboxItem.spec && (
                  <p style={{ color: palette.subtle }} className="text-xs font-mono mt-1">
                    {activeLightboxItem.spec}
                  </p>
                )}
                <p style={{ color: palette.muted }} className="text-sm leading-relaxed mt-3 max-w-2xl">
                  {activeLightboxItem.summary}
                </p>
              </div>

              {sanitizeExternalUrl(activeLightboxItem.linkUrl) && (
                <a
                  href={sanitizeExternalUrl(activeLightboxItem.linkUrl)}
                  target="_blank"
                  rel="noreferrer"
                  style={primaryButtonStyle}
                  className="h-9 px-4 text-xs font-semibold inline-flex items-center gap-1.5 border whitespace-nowrap shrink-0"
                >
                  <span>Full case study</span>
                  <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.75} />
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
