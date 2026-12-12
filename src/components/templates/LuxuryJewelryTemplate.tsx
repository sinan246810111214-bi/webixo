import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  MapPin,
  MessageCircle,
  Plus,
  ShoppingBag,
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
import { formatINR, sanitizeExternalUrl, sanitizeImageSrc } from '../../lib/webixo-logic';
import { cn } from '../../lib/utils';
import {
  CustomSectionsRenderer,
  getResponsiveGridColsClass,
} from './CustomSectionsRenderer';
import { ScrollReveal } from './ScrollReveal';

export interface SpecialtyTemplateSharedProps {
  site: SiteDocument;
  palette: ResolvedThemePalette;
  scrollAnimation: ScrollAnimationStyle;
  isMobile: boolean;
  isEmbeddedPreview: boolean;
  initials: string;
  hasCustomLogo: boolean;
  directWhatsappUrl: string;
  onWhatsAppClick?: () => void;
  cartCount: number;
  onAddToCart: (item: SiteItem) => void;
  onOpenCart: () => void;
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

function LuxuryImage({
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

export function LuxuryJewelryTemplate({
  site,
  palette,
  scrollAnimation,
  isMobile,
  isEmbeddedPreview,
  initials,
  hasCustomLogo,
  directWhatsappUrl,
  onWhatsAppClick,
  cartCount,
  onAddToCart,
  onOpenCart,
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
  const [activeCategory, setActiveCategory] = useState<string>('All');

  const heroLayout = site.theme.heroLayout ?? 'default';
  const heroAspect = site.theme.heroAspect ?? '16:9';
  const heroFit = site.theme.heroFit ?? 'cover';
  const heroFocal = site.theme.heroFocal ?? 'center';
  const safeHeroImage = sanitizeImageSrc(site.profile.heroImageUrl);
  const safeLogo = sanitizeImageSrc(site.profile.logoUrl);

  const categories = useMemo(() => {
    const set = new Set<string>();
    site.items.forEach((item) => {
      if (item.category?.trim()) set.add(item.category.trim());
    });
    return ['All', ...Array.from(set)];
  }, [site.items]);

  const filteredItems = useMemo(() => {
    if (activeCategory === 'All' || !categories.includes(activeCategory)) return site.items;
    return site.items.filter((item) => item.category?.trim() === activeCategory);
  }, [site.items, activeCategory, categories]);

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

  const effectiveCols = site.theme.gridColumns ?? 3;

  return (
    <div
      data-testid="jewelry-template-root"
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
          {/* Zone 1: Brand Wordmark */}
          <a href="#jewelry-home" className="flex items-center gap-2.5 min-w-0">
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
                className="text-xs font-serif font-semibold inline-flex items-center justify-center shrink-0 select-none"
              >
                {initials}
              </span>
            )}
            <span
              style={headingStyle}
              className="text-base sm:text-lg font-semibold tracking-tight truncate"
            >
              {site.profile.name}
            </span>
          </a>

          {/* Zone 2: Concise Navigation */}
          {!isMobile && (
            <nav
              aria-label="Jewelry boutique navigation"
              className="hidden md:flex items-center gap-7 text-xs font-medium"
              style={{ color: palette.muted }}
            >
              <a
                href="#jewelry-collection"
                className="whitespace-nowrap shrink-0 hover:opacity-100 opacity-85 transition-opacity"
                style={{ color: palette.text }}
              >
                Collection
              </a>
              <a
                href="#jewelry-craft"
                className="whitespace-nowrap shrink-0 hover:opacity-100 opacity-80 transition-opacity"
              >
                Craftsmanship
              </a>
              <a
                href="#jewelry-reviews"
                className="whitespace-nowrap shrink-0 hover:opacity-100 opacity-80 transition-opacity"
              >
                Clients
              </a>
              <a
                href="#jewelry-concierge"
                className="whitespace-nowrap shrink-0 hover:opacity-100 opacity-80 transition-opacity"
              >
                Boutique
              </a>
            </nav>
          )}

          {/* Zone 3: Single Primary Bag Action */}
          <button
            type="button"
            onClick={onOpenCart}
            aria-label={`Open order bag (${cartCount} items)`}
            style={primaryButtonStyle}
            className="h-9 px-4 text-xs font-medium inline-flex items-center gap-2 border whitespace-nowrap shrink-0 transition-opacity duration-150 hover:opacity-90"
          >
            <ShoppingBag className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span>Bag</span>
            <span className="font-mono tabular-nums">({cartCount})</span>
          </button>
        </div>
      </header>

      {/* Luxury Storefront Hero */}
      <section
        id="jewelry-home"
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
              <LuxuryImage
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
                className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/55 to-black/25"
              />
              <div className="relative z-10 max-w-2xl">
                <p className="text-xs font-mono text-white/80 mb-3">
                  {site.profile.role}
                  {site.profile.location ? ` · ${site.profile.location}` : ''}
                </p>
                <h1
                  style={{ fontFamily: palette.headingFontStack }}
                  className={cn(
                    'font-semibold tracking-[-0.02em] leading-[1.08] [text-wrap:balance] text-white',
                    isMobile ? 'text-3xl' : 'text-[clamp(2.35rem,4.4vw,3.85rem)]'
                  )}
                >
                  {site.profile.headline}
                </h1>
                <p className="mt-4 text-sm md:text-base leading-relaxed text-white/85">
                  {site.profile.bio.split('. ').slice(0, 2).join('. ')}
                  {site.profile.bio.includes('. ') ? '.' : ''}
                </p>
                <div className="mt-7">
                  <a
                    href="#jewelry-collection"
                    style={primaryButtonStyle}
                    className="h-11 px-6 text-xs font-medium inline-flex items-center gap-2 border whitespace-nowrap transition-opacity hover:opacity-90"
                  >
                    <span>Explore collection</span>
                    <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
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
                  <p style={{ color: palette.accent }} className="text-xs font-mono mb-4">
                    {site.profile.role}
                  </p>
                  <h1
                    style={headingStyle}
                    className={cn(
                      'font-semibold tracking-[-0.02em] leading-[1.08] [text-wrap:balance]',
                      isMobile
                        ? 'text-3xl'
                        : isEmbeddedPreview
                        ? 'text-4xl'
                        : 'text-[clamp(2.35rem,4.4vw,3.75rem)]'
                    )}
                  >
                    {site.profile.headline}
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
                    href="#jewelry-collection"
                    style={primaryButtonStyle}
                    className="h-11 px-6 text-xs font-medium inline-flex items-center gap-2 border whitespace-nowrap transition-opacity hover:opacity-90"
                  >
                    <span>Explore collection</span>
                    <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
                  </a>
                  <a
                    href={directWhatsappUrl}
                    target="_blank"
                    rel="noreferrer"
                    onClick={() => onWhatsAppClick?.()}
                    style={{ color: palette.text, borderColor: palette.border }}
                    className="h-11 px-3 text-xs font-medium inline-flex items-center gap-1.5 border-b whitespace-nowrap hover:opacity-80"
                  >
                    <span>Book private video viewing</span>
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
                    <LuxuryImage
                      src={safeHeroImage}
                      alt={site.profile.name}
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

          {safeHeroImage && heroLayout === 'banner' && (
            <figure
              data-testid="site-hero-image-frame"
              style={cardStyle}
              className="mt-10 border overflow-hidden"
            >
              <div className={cn('w-full overflow-hidden', getHeroAspectClass(heroAspect))}>
                <LuxuryImage
                  src={safeHeroImage}
                  alt={site.profile.name}
                  fit={heroFit}
                  focal={heroFocal}
                  surfaceColor={palette.surface}
                  mutedColor={palette.muted}
                />
              </div>
            </figure>
          )}

          {/* Full-Width 4-Column Hallmark & Boutique Strip */}
          <div
            style={{ borderColor: palette.border }}
            className={cn(
              'mt-12 pt-7 border-t grid gap-6',
              isMobile ? 'grid-cols-2' : 'grid-cols-2 md:grid-cols-4'
            )}
          >
            <div>
              <p style={{ color: palette.subtle }} className="text-[11px] font-mono">
                Purity Assurance
              </p>
              <p style={headingStyle} className="text-sm font-semibold mt-1">
                BIS 916 &amp; IGI Certified
              </p>
            </div>
            <div>
              <p style={{ color: palette.subtle }} className="text-[11px] font-mono">
                Curated Vault
              </p>
              <p style={headingStyle} className="text-sm font-semibold font-mono tabular-nums mt-1">
                {String(site.items.length).padStart(2, '0')} Signature Pieces
              </p>
            </div>
            <div>
              <p style={{ color: palette.subtle }} className="text-[11px] font-mono">
                Boutique Salon
              </p>
              <p style={{ color: palette.text }} className="text-sm font-medium mt-1 truncate">
                {site.profile.location || 'Kochi, Kerala'}
              </p>
            </div>
            <div>
              <p style={{ color: palette.subtle }} className="text-[11px] font-mono">
                Dispatch
              </p>
              <p style={{ color: palette.text }} className="text-sm font-medium mt-1">
                Insured Pan-India Delivery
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

      {/* Featured Fine Jewelry Collection */}
      <section
        id="jewelry-collection"
        style={{ borderColor: palette.border }}
        className={cn('border-b', isMobile ? 'px-5 py-12' : 'px-8 md:px-12 py-20')}
      >
        <div className="max-w-6xl mx-auto">
          <ScrollReveal styleType={scrollAnimation} disabled={isEmbeddedPreview}>
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
              <div>
                <p style={{ color: palette.accent }} className="text-xs font-mono mb-2">
                  Signature Collection
                </p>
                <h2 style={headingStyle} className="text-2xl md:text-3xl font-semibold tracking-tight">
                  Handcrafted pieces ready to reserve
                </h2>
              </div>

              {categories.length > 1 && (
                <div
                  role="tablist"
                  aria-label="Filter jewelry by category"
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
                            ? { backgroundColor: palette.accent, color: palette.accentText }
                            : { color: palette.muted }
                        }
                        className="h-8 px-3 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150"
                      >
                        {cat === 'All' ? 'All Pieces' : cat}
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
              getResponsiveGridColsClass(effectiveCols, 3, isMobile)
            )}
          >
            {filteredItems.map((piece, idx) => {
              const available = piece.inStock !== false;
              return (
                <ScrollReveal
                  key={piece.id}
                  styleType={scrollAnimation}
                  delayMs={Math.min(idx * 70, 280)}
                  disabled={isEmbeddedPreview}
                >
                  <article
                    data-testid="jewelry-product-card"
                    style={cardStyle}
                    className="group border overflow-hidden flex flex-col h-full transition-transform duration-200 hover:-translate-y-0.5"
                  >
                    <div
                      style={{ borderColor: palette.border }}
                      className="aspect-[4/3] w-full overflow-hidden border-b"
                    >
                      <LuxuryImage
                        src={piece.imageUrl}
                        alt={piece.title}
                        surfaceColor={palette.bg}
                        mutedColor={palette.muted}
                        className="transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    </div>

                    <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                      <div>
                        <p style={{ color: palette.subtle }} className="text-[11px] font-mono">
                          {piece.category || 'Fine Jewelry'}
                          {piece.spec ? ` · ${piece.spec}` : ''}
                        </p>
                        <h3 style={headingStyle} className="text-lg font-semibold tracking-tight mt-1.5">
                          {piece.title}
                        </h3>
                        <p
                          style={{ color: palette.muted }}
                          className="text-xs leading-relaxed mt-2 line-clamp-2"
                        >
                          {piece.summary}
                        </p>
                      </div>

                      <div
                        style={{ borderColor: palette.border }}
                        className="pt-4 border-t flex items-center justify-between gap-3"
                      >
                        <div>
                          <p
                            style={headingStyle}
                            className="text-base font-semibold font-mono tabular-nums"
                          >
                            {formatINR(piece.priceInr ?? 0)}
                          </p>
                          <p
                            style={{ color: available ? palette.accent : palette.subtle }}
                            className="text-[11px]"
                          >
                            {available ? 'Ready in vault' : 'Made to order'}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => onAddToCart(piece)}
                          style={primaryButtonStyle}
                          className="h-9 px-3.5 text-xs font-medium inline-flex items-center gap-1.5 border whitespace-nowrap shrink-0 transition-opacity hover:opacity-90"
                        >
                          <Plus className="w-3.5 h-3.5" strokeWidth={1.75} />
                          <span>Add to bag</span>
                        </button>
                      </div>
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

      {/* Craftsmanship Story & Client Notes */}
      <section
        id="jewelry-craft"
        style={{ borderColor: palette.border }}
        className={cn('border-b', isMobile ? 'px-5 py-12' : 'px-8 md:px-12 py-20')}
      >
        <ScrollReveal styleType={scrollAnimation} disabled={isEmbeddedPreview}>
          <div
            className={cn(
              'max-w-6xl mx-auto grid gap-12 items-start',
              isMobile ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-12'
            )}
          >
            <div className={cn(isMobile ? '' : 'lg:col-span-6')}>
              <p style={{ color: palette.accent }} className="text-xs font-mono mb-2">
                Atelier &amp; Heritage
              </p>
              <h2 style={headingStyle} className="text-2xl md:text-3xl font-semibold tracking-tight">
                Heirloom goldsmithing shaped for modern wear.
              </h2>
              <p
                style={{ color: palette.muted }}
                className="mt-4 text-sm md:text-[15px] leading-[1.75]"
              >
                {site.profile.bio}
              </p>
            </div>

            <div id="jewelry-reviews" className={cn('space-y-4', isMobile ? '' : 'lg:col-span-6')}>
              <p style={{ color: palette.subtle }} className="text-xs font-mono mb-2">
                Collector Notes
              </p>
              {site.testimonials.map((review) => (
                <figure key={review.id} style={cardStyle} className="border p-6">
                  <blockquote style={{ color: palette.text }} className="text-sm leading-relaxed">
                    “{review.quote}”
                  </blockquote>
                  <figcaption
                    style={{ borderColor: palette.border }}
                    className="mt-4 pt-3.5 border-t text-xs flex items-center justify-between gap-2"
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
      </section>

      <CustomSectionsRenderer
        sections={site.customSections}
        placement="before-contact"
        palette={palette}
        isMobile={isMobile}
        maxWidthClass="max-w-6xl"
      />

      {/* Boutique Concierge & Private Appointment Form */}
      <section
        id="jewelry-concierge"
        style={{ backgroundColor: palette.surface }}
        className={cn(isMobile ? 'px-5 py-12' : 'px-8 md:px-12 py-20')}
      >
        <ScrollReveal styleType={scrollAnimation} disabled={isEmbeddedPreview}>
          <div
            className={cn(
              'max-w-6xl mx-auto grid gap-10 items-start',
              isMobile ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-12'
            )}
          >
            <div className={cn(isMobile ? '' : 'lg:col-span-5')}>
              <p style={{ color: palette.accent }} className="text-xs font-mono mb-2">
                Private Concierge
              </p>
              <h2 style={headingStyle} className="text-2xl md:text-3xl font-semibold tracking-tight">
                Reserve a private viewing or bespoke bridal order.
              </h2>
              <p style={{ color: palette.muted }} className="mt-3 text-sm leading-relaxed">
                Share the pieces you wish to try in person or over WhatsApp video call. Direct
                enquiries reach{' '}
                <span style={{ color: palette.text }} className="font-medium">
                  {site.profile.emailPublic || 'our boutique desk'}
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
                    className="h-10 px-4 text-xs font-medium inline-flex items-center gap-2 border whitespace-nowrap hover:opacity-90"
                  >
                    <MessageCircle className="w-4 h-4" strokeWidth={1.5} />
                    <span>WhatsApp Boutique Concierge</span>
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
                      Appointment request received
                      {web3FormsDelivered ? ' · Delivered via Web3Forms' : ''}
                    </span>
                  </p>
                  <p style={{ color: palette.muted }} className="text-xs">
                    Our jewelry specialist will confirm your viewing slot shortly.
                  </p>
                  <button
                    type="button"
                    onClick={onResetFormSubmitted}
                    style={{ color: palette.text }}
                    className="text-xs font-medium underline underline-offset-4 pt-1"
                  >
                    Send another enquiry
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
                        htmlFor={`jw-name-${site.slug}`}
                        style={{ color: palette.muted }}
                        className="block text-xs font-medium mb-1.5"
                      >
                        Your name
                      </label>
                      <input
                        id={`jw-name-${site.slug}`}
                        type="text"
                        value={senderName}
                        onChange={(e) => onChangeSenderName(e.target.value)}
                        placeholder="Aishwarya Menon"
                        style={inputStyle}
                        className="w-full h-10 px-3 text-sm border focus:outline-none"
                      />
                      {formErrors.senderName && (
                        <p className="text-xs text-[#DC2626] mt-1">{formErrors.senderName}</p>
                      )}
                    </div>
                    <div>
                      <label
                        htmlFor={`jw-email-${site.slug}`}
                        style={{ color: palette.muted }}
                        className="block text-xs font-medium mb-1.5"
                      >
                        Email address
                      </label>
                      <input
                        id={`jw-email-${site.slug}`}
                        type="email"
                        value={senderEmail}
                        onChange={(e) => onChangeSenderEmail(e.target.value)}
                        placeholder="aishwarya@domain.in"
                        style={inputStyle}
                        className="w-full h-10 px-3 text-sm border focus:outline-none"
                      />
                      {formErrors.senderEmail && (
                        <p className="text-xs text-[#DC2626] mt-1">{formErrors.senderEmail}</p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor={`jw-msg-${site.slug}`}
                      style={{ color: palette.muted }}
                      className="block text-xs font-medium mb-1.5"
                    >
                      Piece interest or bespoke request
                    </label>
                    <textarea
                      id={`jw-msg-${site.slug}`}
                      rows={3}
                      value={message}
                      onChange={(e) => onChangeMessage(e.target.value)}
                      placeholder="Bridal necklace viewing, ring sizing, or custom gold weight enquiry..."
                      style={inputStyle}
                      className="w-full p-3 text-sm border focus:outline-none resize-y"
                    />
                    {formErrors.message && (
                      <p className="text-xs text-[#DC2626] mt-1">{formErrors.message}</p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    style={primaryButtonStyle}
                    className="h-10 px-6 text-xs font-medium border transition-opacity hover:opacity-90 disabled:opacity-50"
                  >
                    {submitting ? 'Sending...' : 'Request boutique viewing'}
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
