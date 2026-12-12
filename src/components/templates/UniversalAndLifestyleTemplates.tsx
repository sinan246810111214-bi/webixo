import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Clock,
  MapPin,
  MessageCircle,
  Plus,
  ShoppingBag,
} from 'lucide-react';
import type { HeroAspectOption, HeroFitOption, HeroFocalOption } from '../../types/webixo';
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

function SafeMedia({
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

/* ============================================================================
 * 1. UNIVERSAL ALL-PURPOSE TEMPLATE (Nordic Slate + Cobalt | Scroll: 'rise')
 * ============================================================================ */
export function UniversalTemplate(props: SpecialtyTemplateSharedProps) {
  const {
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
  } = props;

  const [activeCategory, setActiveCategory] = useState<string>('All');
  const heroLayout = site.theme.heroLayout ?? 'default';
  const heroAspect = site.theme.heroAspect ?? '16:9';
  const heroFit = site.theme.heroFit ?? 'cover';
  const heroFocal = site.theme.heroFocal ?? 'center';
  const safeHeroImage = sanitizeImageSrc(site.profile.heroImageUrl);
  const safeLogo = sanitizeImageSrc(site.profile.logoUrl);

  const hasPricedItems = useMemo(
    () => site.items.some((item) => (item.priceInr ?? 0) > 0),
    [site.items]
  );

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
      data-testid="universal-template-root"
      style={{
        backgroundColor: palette.bg,
        color: palette.text,
        fontFamily: palette.bodyFontStack,
      }}
      className="relative overflow-x-hidden"
    >
      {/* Strict 3-Zone Top Bar */}
      <header
        style={{ borderColor: palette.border, backgroundColor: palette.surface }}
        className={cn('border-b', isMobile ? 'px-4 py-4' : 'px-4 sm:px-8 md:px-12 py-4 sm:py-5')}
      >
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-3 md:gap-8">
          <a href="#uni-home" className="flex items-center gap-2.5 min-w-0">
            {hasCustomLogo && safeLogo ? (
              <div
                data-testid="site-custom-logo"
                style={{
                  width: `${Math.min(palette.logoSizePx, 38)}px`,
                  height: `${Math.min(palette.logoSizePx, 38)}px`,
                  borderRadius: palette.logoRadius,
                  borderColor: palette.border,
                  backgroundColor: palette.bg,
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
            <span style={headingStyle} className="text-sm sm:text-base font-bold tracking-tight truncate">
              {site.profile.name}
            </span>
          </a>

          {!isMobile && (
            <nav
              aria-label="Primary navigation"
              className="hidden md:flex items-center gap-7 text-xs font-medium"
              style={{ color: palette.muted }}
            >
              <a href="#uni-offerings" style={{ color: palette.text }} className="whitespace-nowrap shrink-0">
                Offerings
              </a>
              <a href="#uni-about" className="whitespace-nowrap shrink-0 hover:opacity-100 opacity-80">
                About
              </a>
              <a href="#uni-reviews" className="whitespace-nowrap shrink-0 hover:opacity-100 opacity-80">
                Clients
              </a>
              <a href="#uni-contact" className="whitespace-nowrap shrink-0 hover:opacity-100 opacity-80">
                Contact
              </a>
            </nav>
          )}

          {hasPricedItems && cartCount > 0 ? (
            <button
              type="button"
              onClick={onOpenCart}
              style={primaryButtonStyle}
              className="h-9 px-4 text-xs font-semibold inline-flex items-center gap-2 border whitespace-nowrap shrink-0"
            >
              <ShoppingBag className="w-3.5 h-3.5" strokeWidth={1.5} />
              <span>Order ({cartCount})</span>
            </button>
          ) : (
            <a
              href="#uni-contact"
              style={primaryButtonStyle}
              className="h-9 px-4 text-xs font-semibold inline-flex items-center gap-1.5 border whitespace-nowrap shrink-0 hover:opacity-90"
            >
              <span>Get in touch</span>
              <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} />
            </a>
          )}
        </div>
      </header>

      {/* Modular Split Hero */}
      <section
        id="uni-home"
        style={{ borderColor: palette.border }}
        className={cn('border-b', isMobile ? 'px-5 pt-10 pb-12' : 'px-8 md:px-12 pt-14 pb-16')}
      >
        <div className="max-w-6xl mx-auto">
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
                    'font-bold tracking-[-0.03em] leading-[1.08] [text-wrap:balance]',
                    isMobile
                      ? 'text-3xl'
                      : isEmbeddedPreview
                      ? 'text-4xl'
                      : 'text-[clamp(2.35rem,4.3vw,3.75rem)]'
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

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <a
                  href="#uni-offerings"
                  style={primaryButtonStyle}
                  className="h-11 px-6 text-xs font-semibold inline-flex items-center gap-2 border whitespace-nowrap hover:opacity-90"
                >
                  <span>Explore offerings</span>
                  <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
                </a>
                {site.profile.whatsappNumber && (
                  <a
                    href={directWhatsappUrl}
                    target="_blank"
                    rel="noreferrer"
                    onClick={() => onWhatsAppClick?.()}
                    style={{
                      color: palette.text,
                      borderColor: palette.border,
                      backgroundColor: palette.surface,
                      borderRadius: palette.buttonRadius,
                    }}
                    className="h-11 px-5 text-xs font-medium inline-flex items-center gap-2 border whitespace-nowrap hover:opacity-85"
                  >
                    <MessageCircle className="w-4 h-4" strokeWidth={1.5} />
                    <span>WhatsApp directly</span>
                  </a>
                )}
              </div>
            </div>

            {safeHeroImage && heroLayout !== 'none' && (
              <figure
                data-testid="site-hero-image-frame"
                style={cardStyle}
                className={cn(
                  'border overflow-hidden flex flex-col',
                  isMobile || heroLayout === 'banner' ? '' : 'lg:col-span-6'
                )}
              >
                <div className={cn('w-full flex-1 overflow-hidden', getHeroAspectClass(heroAspect))}>
                  <SafeMedia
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

          {/* 4-Column Universal Highlights Row */}
          <div
            style={{ borderColor: palette.border }}
            className={cn(
              'mt-12 pt-7 border-t grid gap-6',
              isMobile ? 'grid-cols-2' : 'grid-cols-2 md:grid-cols-4'
            )}
          >
            <div>
              <p style={{ color: palette.subtle }} className="text-[11px] font-mono">
                Featured Catalog
              </p>
              <p style={headingStyle} className="text-base font-bold font-mono tabular-nums mt-1">
                {String(site.items.length).padStart(2, '0')} Offerings
              </p>
            </div>
            <div>
              <p style={{ color: palette.subtle }} className="text-[11px] font-mono">
                Base Location
              </p>
              <p style={{ color: palette.text }} className="text-sm font-semibold mt-1 truncate">
                {site.profile.location || 'India & Remote'}
              </p>
            </div>
            <div>
              <p style={{ color: palette.subtle }} className="text-[11px] font-mono">
                Direct Desk
              </p>
              <p style={{ color: palette.text }} className="text-sm font-semibold mt-1 truncate">
                {site.profile.emailPublic || '24h Response'}
              </p>
            </div>
            <div>
              <p style={{ color: palette.subtle }} className="text-[11px] font-mono">
                Channels
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-3 text-xs font-medium">
                {site.profile.socials.slice(0, 2).map((s) => {
                  const safeUrl = sanitizeExternalUrl(s.url);
                  if (!safeUrl) return null;
                  return (
                    <a
                      key={s.id}
                      href={safeUrl}
                      target="_blank"
                      rel="noreferrer"
                      style={{ color: palette.accent }}
                      className="inline-flex items-center gap-0.5 hover:underline underline-offset-4"
                    >
                      <span>{s.label}</span>
                      <ArrowUpRight className="w-3 h-3" strokeWidth={1.5} />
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

      {/* Adaptive Offerings Grid (works for services, products, OR projects!) */}
      <section
        id="uni-offerings"
        style={{ borderColor: palette.border }}
        className={cn('border-b', isMobile ? 'px-5 py-12' : 'px-8 md:px-12 py-20')}
      >
        <div className="max-w-6xl mx-auto">
          <ScrollReveal styleType={scrollAnimation} disabled={isEmbeddedPreview}>
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
              <div>
                <p style={{ color: palette.accent }} className="text-xs font-mono font-medium mb-2">
                  What We Offer
                </p>
                <h2 style={headingStyle} className="text-2xl md:text-3xl font-bold tracking-tight">
                  Services, work, and curated solutions
                </h2>
              </div>

              {categories.length > 1 && (
                <div
                  role="tablist"
                  aria-label="Filter offerings"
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
                        className="h-8 px-3 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors"
                      >
                        {cat === 'All' ? 'All' : cat}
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
            {filteredItems.map((item, idx) => {
              const safeImg = sanitizeImageSrc(item.imageUrl);
              const safeLink = sanitizeExternalUrl(item.linkUrl);
              const hasPrice = (item.priceInr ?? 0) > 0;
              return (
                <ScrollReveal
                  key={item.id}
                  styleType={scrollAnimation}
                  delayMs={Math.min(idx * 65, 240)}
                  disabled={isEmbeddedPreview}
                >
                  <article
                    data-testid="universal-item-card"
                    style={cardStyle}
                    className="border overflow-hidden flex flex-col justify-between h-full"
                  >
                    <div>
                      {safeImg && (
                        <div
                          style={{ borderColor: palette.border }}
                          className="aspect-[16/10] w-full overflow-hidden border-b"
                        >
                          <SafeMedia
                            src={safeImg}
                            alt={item.title}
                            surfaceColor={palette.bg}
                            mutedColor={palette.muted}
                          />
                        </div>
                      )}
                      <div className="p-5">
                        <p style={{ color: palette.subtle }} className="text-[11px] font-mono">
                          <span style={{ color: palette.accent }} className="font-semibold">
                            0{idx + 1}
                          </span>
                          {item.category ? ` · ${item.category}` : ''}
                          {item.spec ? ` · ${item.spec}` : ''}
                        </p>
                        <h3 style={headingStyle} className="text-base font-bold tracking-tight mt-2">
                          {item.title}
                        </h3>
                        <p style={{ color: palette.muted }} className="text-sm leading-relaxed mt-2">
                          {item.summary}
                        </p>
                      </div>
                    </div>

                    {(hasPrice || safeLink) && (
                      <div
                        style={{ borderColor: palette.border }}
                        className="px-5 py-3.5 border-t flex items-center justify-between gap-3"
                      >
                        {hasPrice ? (
                          <>
                            <span style={headingStyle} className="text-sm font-bold font-mono tabular-nums">
                              {formatINR(item.priceInr ?? 0)}
                            </span>
                            <button
                              type="button"
                              onClick={() => onAddToCart(item)}
                              style={primaryButtonStyle}
                              className="h-8 px-3 text-xs font-medium inline-flex items-center gap-1 border whitespace-nowrap"
                            >
                              <Plus className="w-3.5 h-3.5" strokeWidth={1.75} />
                              <span>Select</span>
                            </button>
                          </>
                        ) : (
                          <a
                            href={safeLink}
                            target="_blank"
                            rel="noreferrer"
                            style={{ color: palette.accent }}
                            className="text-xs font-semibold inline-flex items-center gap-1 hover:underline underline-offset-4"
                          >
                            <span>View details</span>
                            <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                          </a>
                        )}
                      </div>
                    )}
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

      {/* About & Testimonials */}
      <section
        id="uni-about"
        style={{ borderColor: palette.border }}
        className={cn('border-b', isMobile ? 'px-5 py-12' : 'px-8 md:px-12 py-20')}
      >
        <ScrollReveal styleType={scrollAnimation} disabled={isEmbeddedPreview}>
          <div
            className={cn(
              'max-w-6xl mx-auto grid gap-10 items-start',
              isMobile ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-12'
            )}
          >
            <div className={cn(isMobile ? '' : 'lg:col-span-6')}>
              <p style={{ color: palette.accent }} className="text-xs font-mono font-medium mb-2">
                About {site.profile.name}
              </p>
              <h2 style={headingStyle} className="text-2xl md:text-3xl font-bold tracking-tight">
                Built around reliability, clarity, and lasting partnerships.
              </h2>
              <p style={{ color: palette.muted }} className="mt-4 text-sm md:text-[15px] leading-[1.75]">
                {site.profile.bio}
              </p>
            </div>

            <div id="uni-reviews" className={cn('space-y-4', isMobile ? '' : 'lg:col-span-6')}>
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

      {/* Universal Contact Section */}
      <section
        id="uni-contact"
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
              <p style={{ color: palette.accent }} className="text-xs font-mono font-medium mb-2">
                Start a Conversation
              </p>
              <h2 style={headingStyle} className="text-2xl md:text-3xl font-bold tracking-tight">
                Ready when you are.
              </h2>
              <p style={{ color: palette.muted }} className="mt-3 text-sm leading-relaxed">
                Send your enquiry below or reach us directly on WhatsApp for a quick response.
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
                  <p className="text-sm font-semibold flex items-center gap-2" style={{ color: palette.accent }}>
                    <Check className="w-4 h-4" strokeWidth={2} />
                    <span>
                      Message received{web3FormsDelivered ? ' · Delivered via Web3Forms' : ''}
                    </span>
                  </p>
                  <button
                    type="button"
                    onClick={onResetFormSubmitted}
                    style={{ color: palette.text }}
                    className="text-xs font-medium underline underline-offset-4"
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
                  <div className={cn('grid gap-4', isMobile ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2')}>
                    <div>
                      <label htmlFor={`u-name-${site.slug}`} style={{ color: palette.muted }} className="block text-xs font-medium mb-1.5">
                        Your name
                      </label>
                      <input
                        id={`u-name-${site.slug}`}
                        type="text"
                        value={senderName}
                        onChange={(e) => onChangeSenderName(e.target.value)}
                        placeholder="Your full name"
                        style={inputStyle}
                        className="w-full h-10 px-3 text-sm border focus:outline-none"
                      />
                      {formErrors.senderName && <p className="text-xs text-[#DC2626] mt-1">{formErrors.senderName}</p>}
                    </div>
                    <div>
                      <label htmlFor={`u-email-${site.slug}`} style={{ color: palette.muted }} className="block text-xs font-medium mb-1.5">
                        Email address
                      </label>
                      <input
                        id={`u-email-${site.slug}`}
                        type="email"
                        value={senderEmail}
                        onChange={(e) => onChangeSenderEmail(e.target.value)}
                        placeholder="you@domain.in"
                        style={inputStyle}
                        className="w-full h-10 px-3 text-sm border focus:outline-none"
                      />
                      {formErrors.senderEmail && <p className="text-xs text-[#DC2626] mt-1">{formErrors.senderEmail}</p>}
                    </div>
                  </div>
                  <div>
                    <label htmlFor={`u-msg-${site.slug}`} style={{ color: palette.muted }} className="block text-xs font-medium mb-1.5">
                      How can we help?
                    </label>
                    <textarea
                      id={`u-msg-${site.slug}`}
                      rows={3}
                      value={message}
                      onChange={(e) => onChangeMessage(e.target.value)}
                      placeholder="Share your requirements, timeline, or question..."
                      style={inputStyle}
                      className="w-full p-3 text-sm border focus:outline-none resize-y"
                    />
                    {formErrors.message && <p className="text-xs text-[#DC2626] mt-1">{formErrors.message}</p>}
                  </div>
                  <button
                    type="submit"
                    disabled={submitting}
                    style={primaryButtonStyle}
                    className="h-10 px-6 text-xs font-semibold border hover:opacity-90 disabled:opacity-50"
                  >
                    {submitting ? 'Sending...' : 'Send message'}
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

/* ============================================================================
 * 2. CAFE & KITCHEN TEMPLATE (Terracotta Linen | Scroll: 'none' static crisp)
 * ============================================================================ */
export function RestaurantTemplate(props: SpecialtyTemplateSharedProps) {
  const {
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
  } = props;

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

  return (
    <div
      data-testid="restaurant-template-root"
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
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-3 md:gap-8">
          <a href="#cafe-home" className="flex items-center gap-2.5 min-w-0">
            {hasCustomLogo && safeLogo ? (
              <div
                style={{
                  width: `${Math.min(palette.logoSizePx, 36)}px`,
                  height: `${Math.min(palette.logoSizePx, 36)}px`,
                  borderRadius: palette.logoRadius,
                  borderColor: palette.border,
                  backgroundColor: palette.surface,
                }}
                className="border overflow-hidden flex items-center justify-center shrink-0"
              >
                <img src={safeLogo} alt={`${site.profile.name} logo`} referrerPolicy="no-referrer" className="w-full h-full object-contain p-1" />
              </div>
            ) : (
              <span
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: palette.logoRadius,
                  backgroundColor: palette.accent,
                  color: palette.accentText,
                }}
                className="text-xs font-serif font-semibold inline-flex items-center justify-center shrink-0"
              >
                {initials}
              </span>
            )}
            <span style={headingStyle} className="text-base sm:text-lg font-semibold tracking-tight truncate">
              {site.profile.name}
            </span>
          </a>

          {!isMobile && (
            <nav
              aria-label="Cafe navigation"
              className="hidden md:flex items-center gap-7 text-xs font-medium"
              style={{ color: palette.muted }}
            >
              <a href="#cafe-menu" style={{ color: palette.text }} className="whitespace-nowrap shrink-0">
                Menu
              </a>
              <a href="#cafe-story" className="whitespace-nowrap shrink-0 hover:opacity-100 opacity-80">
                Our Story
              </a>
              <a href="#cafe-visit" className="whitespace-nowrap shrink-0 hover:opacity-100 opacity-80">
                Reserve
              </a>
            </nav>
          )}

          <button
            type="button"
            onClick={onOpenCart}
            style={primaryButtonStyle}
            className="h-9 px-4 text-xs font-medium inline-flex items-center gap-2 border whitespace-nowrap shrink-0 hover:opacity-90"
          >
            <ShoppingBag className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span>Order ({cartCount})</span>
          </button>
        </div>
      </header>

      {/* Warm Editorial Culinary Hero */}
      <section
        id="cafe-home"
        style={{ borderColor: palette.border }}
        className={cn('border-b', isMobile ? 'px-5 pt-10 pb-12' : 'px-8 md:px-12 pt-14 pb-16')}
      >
        <div className="max-w-5xl mx-auto">
          <div className="max-w-3xl">
            <p style={{ color: palette.accent }} className="text-xs font-mono mb-3">
              {site.profile.role}
              {site.profile.location ? ` · ${site.profile.location}` : ''}
            </p>
            <h1
              style={headingStyle}
              className={cn(
                'font-semibold tracking-[-0.02em] leading-[1.1] [text-wrap:balance]',
                isMobile ? 'text-3xl' : 'text-[clamp(2.25rem,4.1vw,3.5rem)]'
              )}
            >
              {site.profile.headline}
            </h1>
            <p style={{ color: palette.muted }} className="mt-4 text-sm md:text-[15px] leading-[1.7] max-w-2xl">
              {site.profile.bio.split('. ').slice(0, 2).join('. ')}
              {site.profile.bio.includes('. ') ? '.' : ''}
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-4">
              <a
                href="#cafe-menu"
                style={primaryButtonStyle}
                className="h-10 px-5 text-xs font-medium inline-flex items-center gap-2 border whitespace-nowrap"
              >
                <span>View today&apos;s menu</span>
                <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
              </a>
              <a
                href={directWhatsappUrl}
                target="_blank"
                rel="noreferrer"
                onClick={() => onWhatsAppClick?.()}
                style={{ color: palette.text, borderColor: palette.border }}
                className="h-10 px-3 text-xs font-medium inline-flex items-center gap-1.5 border-b whitespace-nowrap"
              >
                <span>Reserve table on WhatsApp</span>
                <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.5} />
              </a>
            </div>
          </div>

          {safeHeroImage && heroLayout !== 'none' && (
            <figure
              data-testid="site-hero-image-frame"
              style={cardStyle}
              className="mt-10 border overflow-hidden"
            >
              <div className={cn('w-full overflow-hidden', getHeroAspectClass(heroAspect))}>
                <SafeMedia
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

          <div
            style={{ borderColor: palette.border }}
            className={cn(
              'mt-10 pt-6 border-t grid gap-6',
              isMobile ? 'grid-cols-2' : 'grid-cols-2 md:grid-cols-4'
            )}
          >
            <div>
              <p style={{ color: palette.subtle }} className="text-[11px] font-mono">
                Opening Hours
              </p>
              <p style={headingStyle} className="text-sm font-semibold mt-1 inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>8:00 AM – 10:00 PM</span>
              </p>
            </div>
            <div>
              <p style={{ color: palette.subtle }} className="text-[11px] font-mono">
                Location
              </p>
              <p style={{ color: palette.text }} className="text-sm font-medium mt-1 truncate">
                {site.profile.location || 'Fort Kochi'}
              </p>
            </div>
            <div>
              <p style={{ color: palette.subtle }} className="text-[11px] font-mono">
                Kitchen Focus
              </p>
              <p style={{ color: palette.text }} className="text-sm font-medium mt-1">
                Small-Batch Roasts &amp; Bakes
              </p>
            </div>
            <div>
              <p style={{ color: palette.subtle }} className="text-[11px] font-mono">
                Pickup &amp; Tables
              </p>
              <p style={{ color: palette.text }} className="text-sm font-medium mt-1">
                Direct WhatsApp Ordering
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
        maxWidthClass="max-w-5xl"
      />

      {/* Editorial Menu Ledger */}
      <section
        id="cafe-menu"
        style={{ borderColor: palette.border }}
        className={cn('border-b', isMobile ? 'px-5 py-12' : 'px-8 md:px-12 py-20')}
      >
        <ScrollReveal styleType={scrollAnimation} disabled={isEmbeddedPreview}>
          <div className="max-w-5xl mx-auto">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
              <div>
                <p style={{ color: palette.accent }} className="text-xs font-mono mb-2">
                  Daily Menu
                </p>
                <h2 style={headingStyle} className="text-2xl md:text-3xl font-semibold tracking-tight">
                  Freshly brewed &amp; baked every morning
                </h2>
              </div>

              {categories.length > 1 && (
                <div
                  role="tablist"
                  aria-label="Filter menu sections"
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
                        className="h-8 px-3 rounded-md text-xs font-medium whitespace-nowrap shrink-0"
                      >
                        {cat === 'All' ? 'Full Menu' : cat}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className={cn('grid gap-5', isMobile ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2')}>
              {filteredItems.map((dish) => (
                <article
                  key={dish.id}
                  data-testid="restaurant-menu-item"
                  style={cardStyle}
                  className="border p-5 flex items-start justify-between gap-4"
                >
                  <div className="min-w-0 flex-1">
                    <p style={{ color: palette.subtle }} className="text-[11px] font-mono">
                      {dish.category || 'House Special'}
                      {dish.spec ? ` · ${dish.spec}` : ''}
                    </p>
                    <h3 style={headingStyle} className="text-base font-semibold mt-1">
                      {dish.title}
                    </h3>
                    <p style={{ color: palette.muted }} className="text-xs leading-relaxed mt-1.5">
                      {dish.summary}
                    </p>
                  </div>

                  <div className="flex flex-col items-end gap-2.5 shrink-0">
                    <span style={headingStyle} className="text-sm font-semibold font-mono tabular-nums">
                      {formatINR(dish.priceInr ?? 0)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onAddToCart(dish)}
                      style={{
                        borderColor: palette.border,
                        backgroundColor: palette.bg,
                        color: palette.text,
                        borderRadius: palette.buttonRadius,
                      }}
                      className="h-8 px-3 text-xs font-medium inline-flex items-center gap-1 border hover:opacity-85"
                    >
                      <Plus className="w-3 h-3" strokeWidth={1.75} />
                      <span>Add</span>
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </ScrollReveal>
      </section>

      <CustomSectionsRenderer
        sections={site.customSections}
        placement="after-items"
        palette={palette}
        isMobile={isMobile}
        maxWidthClass="max-w-5xl"
      />

      {/* Story & Reservation */}
      <section
        id="cafe-story"
        style={{ backgroundColor: palette.surface }}
        className={cn(isMobile ? 'px-5 py-12' : 'px-8 md:px-12 py-20')}
      >
        <div
          id="cafe-visit"
          className={cn(
            'max-w-5xl mx-auto grid gap-10 items-start',
            isMobile ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'
          )}
        >
          <div>
            <p style={{ color: palette.accent }} className="text-xs font-mono mb-2">
              Our Table
            </p>
            <h2 style={headingStyle} className="text-2xl font-semibold tracking-tight">
              Visit us or book a group table
            </h2>
            <p style={{ color: palette.muted }} className="mt-3 text-sm leading-relaxed">
              {site.profile.bio}
            </p>
            {site.testimonials[0] && (
              <figure
                style={{ backgroundColor: palette.bg, borderColor: palette.border, borderRadius: palette.cardRadius }}
                className="mt-6 border p-5"
              >
                <blockquote style={{ color: palette.text }} className="text-xs leading-relaxed">
                  “{site.testimonials[0].quote}”
                </blockquote>
                <figcaption style={{ color: palette.muted }} className="mt-3 text-[11px] font-medium">
                  — {site.testimonials[0].author}, {site.testimonials[0].role}
                </figcaption>
              </figure>
            )}
          </div>

          <div>
            {formSubmitted ? (
              <div
                style={{ backgroundColor: palette.bg, borderColor: palette.border, borderRadius: palette.cardRadius }}
                className="border p-6 space-y-2"
              >
                <p className="text-sm font-semibold flex items-center gap-2" style={{ color: palette.accent }}>
                  <Check className="w-4 h-4" strokeWidth={2} />
                  <span>
                    Reservation request sent{web3FormsDelivered ? ' · Delivered via Web3Forms' : ''}
                  </span>
                </p>
                <button type="button" onClick={onResetFormSubmitted} style={{ color: palette.text }} className="text-xs underline underline-offset-4">
                  Book another table
                </button>
              </div>
            ) : (
              <form
                onSubmit={onSubmitEnquiry}
                noValidate
                style={{ backgroundColor: palette.bg, borderColor: palette.border, borderRadius: palette.cardRadius }}
                className="border p-6 space-y-4"
              >
                <div>
                  <label htmlFor={`cf-name-${site.slug}`} style={{ color: palette.muted }} className="block text-xs font-medium mb-1.5">
                    Guest name
                  </label>
                  <input
                    id={`cf-name-${site.slug}`}
                    type="text"
                    value={senderName}
                    onChange={(e) => onChangeSenderName(e.target.value)}
                    placeholder="Sneha Varghese"
                    style={inputStyle}
                    className="w-full h-10 px-3 text-sm border focus:outline-none"
                  />
                  {formErrors.senderName && <p className="text-xs text-[#DC2626] mt-1">{formErrors.senderName}</p>}
                </div>
                <div>
                  <label htmlFor={`cf-email-${site.slug}`} style={{ color: palette.muted }} className="block text-xs font-medium mb-1.5">
                    Email address
                  </label>
                  <input
                    id={`cf-email-${site.slug}`}
                    type="email"
                    value={senderEmail}
                    onChange={(e) => onChangeSenderEmail(e.target.value)}
                    placeholder="sneha@domain.in"
                    style={inputStyle}
                    className="w-full h-10 px-3 text-sm border focus:outline-none"
                  />
                  {formErrors.senderEmail && <p className="text-xs text-[#DC2626] mt-1">{formErrors.senderEmail}</p>}
                </div>
                <div>
                  <label htmlFor={`cf-msg-${site.slug}`} style={{ color: palette.muted }} className="block text-xs font-medium mb-1.5">
                    Date, time &amp; party size
                  </label>
                  <textarea
                    id={`cf-msg-${site.slug}`}
                    rows={3}
                    value={message}
                    onChange={(e) => onChangeMessage(e.target.value)}
                    placeholder="Saturday 10:30 AM · Table for 4 · Window seating if available..."
                    style={inputStyle}
                    className="w-full p-3 text-sm border focus:outline-none resize-y"
                  />
                  {formErrors.message && <p className="text-xs text-[#DC2626] mt-1">{formErrors.message}</p>}
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  style={primaryButtonStyle}
                  className="h-10 px-5 text-xs font-medium border hover:opacity-90 disabled:opacity-50"
                >
                  {submitting ? 'Sending...' : 'Request table reservation'}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

/* ============================================================================
 * 3. FITNESS & COACHING TEMPLATE (Carbon Crimson | Scroll: 'zoom')
 * ============================================================================ */
export function CoachTemplate(props: SpecialtyTemplateSharedProps) {
  const {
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
  } = props;

  const heroLayout = site.theme.heroLayout ?? 'default';
  const heroAspect = site.theme.heroAspect ?? '16:9';
  const heroFit = site.theme.heroFit ?? 'cover';
  const heroFocal = site.theme.heroFocal ?? 'center';
  const safeHeroImage = sanitizeImageSrc(site.profile.heroImageUrl);
  const safeLogo = sanitizeImageSrc(site.profile.logoUrl);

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
      data-testid="coach-template-root"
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
          <a href="#coach-home" className="flex items-center gap-2.5 min-w-0">
            {hasCustomLogo && safeLogo ? (
              <div
                style={{
                  width: `${Math.min(palette.logoSizePx, 36)}px`,
                  height: `${Math.min(palette.logoSizePx, 36)}px`,
                  borderRadius: palette.logoRadius,
                  borderColor: palette.border,
                  backgroundColor: palette.surface,
                }}
                className="border overflow-hidden flex items-center justify-center shrink-0"
              >
                <img src={safeLogo} alt={`${site.profile.name} logo`} referrerPolicy="no-referrer" className="w-full h-full object-contain p-1" />
              </div>
            ) : (
              <span
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: palette.logoRadius,
                  backgroundColor: palette.accent,
                  color: palette.accentText,
                }}
                className="text-xs font-mono font-bold inline-flex items-center justify-center shrink-0"
              >
                {initials}
              </span>
            )}
            <span style={headingStyle} className="text-sm sm:text-base font-bold tracking-tight truncate">
              {site.profile.name}
            </span>
          </a>

          {!isMobile && (
            <nav
              aria-label="Coaching navigation"
              className="hidden md:flex items-center gap-7 text-xs font-medium"
              style={{ color: palette.muted }}
            >
              <a href="#coach-programs" style={{ color: palette.text }} className="whitespace-nowrap shrink-0">
                Programs
              </a>
              <a href="#coach-results" className="whitespace-nowrap shrink-0 hover:opacity-100 opacity-80">
                Results
              </a>
              <a href="#coach-apply" className="whitespace-nowrap shrink-0 hover:opacity-100 opacity-80">
                Apply
              </a>
            </nav>
          )}

          <a
            href="#coach-apply"
            style={primaryButtonStyle}
            className="h-9 px-4 text-xs font-semibold inline-flex items-center gap-1.5 border whitespace-nowrap shrink-0 hover:opacity-90"
          >
            <span>Start training</span>
            <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} />
          </a>
        </div>
      </header>

      {/* High-Impact Athletic Hero */}
      <section
        id="coach-home"
        style={{ borderColor: palette.border }}
        className={cn('border-b', isMobile ? 'px-5 pt-10 pb-12' : 'px-8 md:px-12 pt-14 pb-16')}
      >
        <div className="max-w-6xl mx-auto">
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
                <p style={{ color: palette.accent }} className="text-xs font-mono font-semibold mb-4">
                  {site.profile.role}
                  {site.profile.location ? ` · ${site.profile.location}` : ''}
                </p>
                <h1
                  style={headingStyle}
                  className={cn(
                    'font-bold tracking-[-0.03em] leading-[1.04] [text-wrap:balance]',
                    isMobile
                      ? 'text-3xl'
                      : isEmbeddedPreview
                      ? 'text-4xl'
                      : 'text-[clamp(2.5rem,4.7vw,4.1rem)]'
                  )}
                >
                  {site.profile.headline}
                </h1>
                <p style={{ color: palette.muted }} className="mt-5 text-sm md:text-[15px] leading-[1.7] max-w-xl">
                  {site.profile.bio.split('. ').slice(0, 2).join('. ')}
                  {site.profile.bio.includes('. ') ? '.' : ''}
                </p>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <a
                  href="#coach-programs"
                  style={primaryButtonStyle}
                  className="h-11 px-6 text-xs font-semibold inline-flex items-center gap-2 border whitespace-nowrap hover:opacity-90"
                >
                  <span>View coaching tracks</span>
                  <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
                </a>
                <a
                  href={directWhatsappUrl}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => onWhatsAppClick?.()}
                  style={{ color: palette.text, borderColor: palette.border }}
                  className="h-11 px-3 text-xs font-medium inline-flex items-center gap-1.5 border-b whitespace-nowrap"
                >
                  <span>Book free assessment</span>
                  <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                </a>
              </div>
            </div>

            {safeHeroImage && heroLayout !== 'none' && (
              <figure
                data-testid="site-hero-image-frame"
                style={cardStyle}
                className={cn(
                  'border overflow-hidden flex flex-col',
                  isMobile || heroLayout === 'banner' ? '' : 'lg:col-span-6'
                )}
              >
                <div className={cn('w-full flex-1 overflow-hidden', getHeroAspectClass(heroAspect))}>
                  <SafeMedia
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
          </div>

          <div
            style={{ borderColor: palette.border }}
            className={cn(
              'mt-12 pt-7 border-t grid gap-6',
              isMobile ? 'grid-cols-2' : 'grid-cols-2 md:grid-cols-4'
            )}
          >
            <div>
              <p style={{ color: palette.subtle }} className="text-[11px] font-mono">
                Athletes Coached
              </p>
              <p style={{ color: palette.accent }} className="text-xl font-bold font-mono tabular-nums mt-1">
                340+
              </p>
            </div>
            <div>
              <p style={{ color: palette.subtle }} className="text-[11px] font-mono">
                Cycle Duration
              </p>
              <p style={headingStyle} className="text-xl font-bold font-mono tabular-nums mt-1">
                12 Weeks
              </p>
            </div>
            <div>
              <p style={{ color: palette.subtle }} className="text-[11px] font-mono">
                Studio Base
              </p>
              <p style={{ color: palette.text }} className="text-sm font-semibold mt-1 truncate">
                {site.profile.location || 'Kochi & Online'}
              </p>
            </div>
            <div>
              <p style={{ color: palette.subtle }} className="text-[11px] font-mono">
                Check-Ins
              </p>
              <p style={{ color: palette.text }} className="text-sm font-semibold mt-1">
                Weekly Form &amp; Macro Audit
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

      {/* Coaching Programs with Scale Zoom Scroll Reveal */}
      <section
        id="coach-programs"
        style={{ borderColor: palette.border }}
        className={cn('border-b', isMobile ? 'px-5 py-12' : 'px-8 md:px-12 py-20')}
      >
        <div className="max-w-6xl mx-auto">
          <ScrollReveal styleType={scrollAnimation} disabled={isEmbeddedPreview}>
            <div className="mb-10">
              <p style={{ color: palette.accent }} className="text-xs font-mono font-semibold mb-2">
                Training Programs
              </p>
              <h2 style={headingStyle} className="text-2xl md:text-3xl font-bold tracking-tight">
                Structured strength, mobility, and conditioning tracks.
              </h2>
            </div>
          </ScrollReveal>

          <div
            className={cn(
              'grid gap-6',
              getResponsiveGridColsClass(effectiveCols, 3, isMobile)
            )}
          >
            {site.items.map((program, idx) => (
              <ScrollReveal
                key={program.id}
                styleType={scrollAnimation}
                delayMs={Math.min(idx * 80, 260)}
                disabled={isEmbeddedPreview}
              >
                <article
                  data-testid="coach-program-card"
                  style={cardStyle}
                  className="border p-6 flex flex-col justify-between gap-6 h-full"
                >
                  <div>
                    <p style={{ color: palette.subtle }} className="text-[11px] font-mono">
                      <span style={{ color: palette.accent }} className="font-semibold">
                        0{idx + 1}
                      </span>
                      {program.category ? ` · ${program.category}` : ''}
                    </p>
                    <h3 style={headingStyle} className="text-lg font-bold tracking-tight mt-2">
                      {program.title}
                    </h3>
                    <p style={{ color: palette.muted }} className="text-sm leading-relaxed mt-2">
                      {program.summary}
                    </p>
                    {program.spec && (
                      <p style={{ color: palette.subtle }} className="text-xs font-mono mt-4">
                        {program.spec}
                      </p>
                    )}
                  </div>

                  <div
                    style={{ borderColor: palette.border }}
                    className="pt-4 border-t flex items-center justify-between gap-3"
                  >
                    <span style={headingStyle} className="text-base font-bold font-mono tabular-nums">
                      {program.priceInr ? `${formatINR(program.priceInr)} / mo` : 'Custom Plan'}
                    </span>
                    <a
                      href={directWhatsappUrl}
                      target="_blank"
                      rel="noreferrer"
                      onClick={() => onWhatsAppClick?.()}
                      style={primaryButtonStyle}
                      className="h-9 px-3.5 text-xs font-semibold inline-flex items-center gap-1 border whitespace-nowrap"
                    >
                      <span>Join track</span>
                      <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.75} />
                    </a>
                  </div>
                </article>
              </ScrollReveal>
            ))}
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

      {/* Athlete Testimonials + Assessment Form */}
      <section
        id="coach-results"
        style={{ backgroundColor: palette.surface }}
        className={cn(isMobile ? 'px-5 py-12' : 'px-8 md:px-12 py-20')}
      >
        <ScrollReveal styleType={scrollAnimation} disabled={isEmbeddedPreview}>
          <div
            id="coach-apply"
            className={cn(
              'max-w-6xl mx-auto grid gap-10 items-start',
              isMobile ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-12'
            )}
          >
            <div className={cn('space-y-4', isMobile ? '' : 'lg:col-span-5')}>
              <p style={{ color: palette.accent }} className="text-xs font-mono font-semibold">
                Member Outcomes
              </p>
              <h2 style={headingStyle} className="text-2xl md:text-3xl font-bold tracking-tight">
                Real strength gains, zero gimmicks.
              </h2>
              {site.testimonials.map((review) => (
                <figure
                  key={review.id}
                  style={{ backgroundColor: palette.bg, borderColor: palette.border, borderRadius: palette.cardRadius }}
                  className="border p-5"
                >
                  <blockquote style={{ color: palette.text }} className="text-sm leading-relaxed">
                    “{review.quote}”
                  </blockquote>
                  <figcaption style={{ color: palette.muted }} className="mt-3 text-xs font-medium">
                    — {review.author} · {review.role}
                  </figcaption>
                </figure>
              ))}
            </div>

            <div className={cn(isMobile ? '' : 'lg:col-span-7')}>
              {formSubmitted ? (
                <div
                  style={{ backgroundColor: palette.bg, borderColor: palette.border, borderRadius: palette.cardRadius }}
                  className="border p-6 space-y-2"
                >
                  <p className="text-sm font-semibold flex items-center gap-2" style={{ color: palette.accent }}>
                    <Check className="w-4 h-4" strokeWidth={2} />
                    <span>
                      Application received{web3FormsDelivered ? ' · Delivered via Web3Forms' : ''}
                    </span>
                  </p>
                  <button type="button" onClick={onResetFormSubmitted} style={{ color: palette.text }} className="text-xs underline underline-offset-4">
                    Submit another application
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={onSubmitEnquiry}
                  noValidate
                  style={{ backgroundColor: palette.bg, borderColor: palette.border, borderRadius: palette.cardRadius }}
                  className="border p-6 space-y-4"
                >
                  <h3 style={headingStyle} className="text-lg font-bold tracking-tight">
                    Apply for 1-on-1 or Online Coaching
                  </h3>
                  <div className={cn('grid gap-4', isMobile ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2')}>
                    <div>
                      <label htmlFor={`ch-name-${site.slug}`} style={{ color: palette.muted }} className="block text-xs font-medium mb-1.5">
                        Your name
                      </label>
                      <input
                        id={`ch-name-${site.slug}`}
                        type="text"
                        value={senderName}
                        onChange={(e) => onChangeSenderName(e.target.value)}
                        placeholder="Arjun Das"
                        style={inputStyle}
                        className="w-full h-10 px-3 text-sm border focus:outline-none"
                      />
                      {formErrors.senderName && <p className="text-xs text-[#F87171] mt-1">{formErrors.senderName}</p>}
                    </div>
                    <div>
                      <label htmlFor={`ch-email-${site.slug}`} style={{ color: palette.muted }} className="block text-xs font-medium mb-1.5">
                        Email address
                      </label>
                      <input
                        id={`ch-email-${site.slug}`}
                        type="email"
                        value={senderEmail}
                        onChange={(e) => onChangeSenderEmail(e.target.value)}
                        placeholder="arjun@domain.in"
                        style={inputStyle}
                        className="w-full h-10 px-3 text-sm border focus:outline-none"
                      />
                      {formErrors.senderEmail && <p className="text-xs text-[#F87171] mt-1">{formErrors.senderEmail}</p>}
                    </div>
                  </div>
                  <div>
                    <label htmlFor={`ch-msg-${site.slug}`} style={{ color: palette.muted }} className="block text-xs font-medium mb-1.5">
                      Training goal &amp; weekly availability
                    </label>
                    <textarea
                      id={`ch-msg-${site.slug}`}
                      rows={3}
                      value={message}
                      onChange={(e) => onChangeMessage(e.target.value)}
                      placeholder="Strength recomposition, marathon prep, 4 days/week schedule..."
                      style={inputStyle}
                      className="w-full p-3 text-sm border focus:outline-none resize-y"
                    />
                    {formErrors.message && <p className="text-xs text-[#F87171] mt-1">{formErrors.message}</p>}
                  </div>
                  <button
                    type="submit"
                    disabled={submitting}
                    style={primaryButtonStyle}
                    className="h-10 px-6 text-xs font-semibold border hover:opacity-90 disabled:opacity-50"
                  >
                    {submitting ? 'Submitting...' : 'Book free fitness assessment'}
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
