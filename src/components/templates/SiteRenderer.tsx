import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Briefcase,
  Building2,
  Check,
  Compass,
  Globe,
  Layers,
  MapPin,
  MessageCircle,
  Minus,
  PenTool,
  Play,
  Plus,
  ShoppingBag,
  Trash2,
  TrendingUp,
  Zap,
} from 'lucide-react';
import type {
  CartItem,
  HeroAspectOption,
  HeroFitOption,
  HeroFocalOption,
  PlatformConfig,
  SiteDocument,
  SiteItem,
} from '../../types/webixo';
import {
  buildDirectWhatsAppUrl,
  buildWeb3FormsPayload,
  buildWhatsAppOrderUrl,
  computeCartTotal,
  formatINR,
  isValidWeb3FormsKey,
  resolveSiteScrollAnimation,
  resolveSiteThemePalette,
  sanitizeExternalUrl,
  sanitizeImageSrc,
  selectAnchorText,
  validateEnquiryInput,
} from '../../lib/webixo-logic';
import { cn } from '../../lib/utils';
import { SlideOverSheet } from '../ui/primitives';
import {
  CustomSectionsRenderer,
  getResponsiveGridColsClass,
} from './CustomSectionsRenderer';
import { GraphicDesignerTemplate } from './GraphicDesignerTemplate';
import { LuxuryJewelryTemplate } from './LuxuryJewelryTemplate';
import { DigitalMarketerTemplate } from './DigitalMarketerTemplate';
import {
  CoachTemplate,
  RestaurantTemplate,
  UniversalTemplate,
} from './UniversalAndLifestyleTemplates';

interface SiteRendererProps {
  site: SiteDocument;
  platformConfig: PlatformConfig;
  previewMode?: 'desktop' | 'mobile';
  isEmbeddedPreview?: boolean;
  onSubmitEnquiry?: (payload: {
    senderName: string;
    senderEmail: string;
    message: string;
  }) => Promise<void> | void;
  onWhatsAppClick?: () => void;
}

const SERVICE_ICONS: Record<string, React.ComponentType<{ className?: string; strokeWidth?: number }>> = {
  Compass,
  Layers,
  Building2,
  Briefcase,
  PenTool,
  Globe,
  TrendingUp,
  Zap,
};

function renderAgencyHeadline(headline: string, accent: string) {
  const words = headline.trim().split(/\s+/).filter(Boolean);
  if (words.length <= 1) return headline;
  const highlightIndex = words.length >= 3 ? 2 : 1;
  return words.map((word, idx) => (
    <React.Fragment key={`${word}-${idx}`}>
      {idx > 0 ? ' ' : ''}
      {idx === highlightIndex ? (
        <span style={{ color: accent }}>{word}</span>
      ) : (
        word
      )}
    </React.Fragment>
  ));
}

function renderTwoToneBrand(name: string, accent: string, baseColor: string) {
  const trimmed = name.trim() || 'Studio';
  const parts = trimmed.split(/\s+/);
  if (parts.length >= 2) {
    return (
      <span>
        <span style={{ color: baseColor }}>{parts[0]} </span>
        <span style={{ color: accent }}>{parts.slice(1).join(' ')}</span>
      </span>
    );
  }
  if (trimmed.length >= 4) {
    const splitAt = Math.ceil(trimmed.length * 0.6);
    return (
      <span>
        <span style={{ color: baseColor }}>{trimmed.slice(0, splitAt)}</span>
        <span style={{ color: accent }}>{trimmed.slice(splitAt)}</span>
      </span>
    );
  }
  return <span style={{ color: baseColor }}>{trimmed}</span>;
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

function ResilientImage({
  src,
  alt,
  className,
  fallbackTitle,
  fit = 'cover',
  focal = 'center',
}: {
  src?: string;
  alt: string;
  className?: string;
  fallbackTitle: string;
  fit?: HeroFitOption;
  focal?: HeroFocalOption;
}) {
  const safeSrc = sanitizeImageSrc(src);
  const [failed, setFailed] = useState(false);

  if (!safeSrc || failed) {
    return (
      <div
        className={cn(
          'flex items-center justify-center bg-[#F4F4F5] text-[#71717A] text-xs font-medium px-4 text-center',
          className
        )}
      >
        {fallbackTitle}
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
        fit === 'contain' ? 'object-contain bg-[#F4F4F5]' : 'object-cover',
        getHeroFocalClass(focal),
        className
      )}
    />
  );
}

function HeroImageFrame({
  src,
  alt,
  caption,
  aspect,
  fit,
  focal,
  cardStyle,
  borderColor,
  mutedColor,
  className,
}: {
  src?: string;
  alt: string;
  caption?: string;
  aspect?: HeroAspectOption;
  fit?: HeroFitOption;
  focal?: HeroFocalOption;
  cardStyle: React.CSSProperties;
  borderColor: string;
  mutedColor: string;
  className?: string;
}) {
  return (
    <figure
      data-testid="site-hero-image-frame"
      style={cardStyle}
      className={cn('w-full overflow-hidden border', className)}
    >
      <div className={cn('w-full overflow-hidden', getHeroAspectClass(aspect))}>
        <ResilientImage
          src={src}
          alt={alt}
          fallbackTitle={alt}
          fit={fit}
          focal={focal}
          className="w-full h-full"
        />
      </div>
      {caption && (
        <figcaption
          style={{ borderColor, color: mutedColor }}
          className="px-4 py-2.5 text-xs border-t leading-relaxed"
        >
          {caption}
        </figcaption>
      )}
    </figure>
  );
}

function BrandLogoMark({
  logoUrl,
  name,
  initials,
  sizePx,
  borderRadius,
  accent,
  accentText,
  borderColor,
  surfaceColor,
}: {
  logoUrl?: string;
  name: string;
  initials: string;
  sizePx: number;
  borderRadius: string;
  accent: string;
  accentText: string;
  borderColor: string;
  surfaceColor: string;
}) {
  const safeLogo = sanitizeImageSrc(logoUrl);
  const [failed, setFailed] = useState(false);

  if (safeLogo && !failed) {
    return (
      <div
        data-testid="site-custom-logo"
        style={{
          width: `${sizePx}px`,
          height: `${sizePx}px`,
          borderRadius,
          borderColor,
          backgroundColor: surfaceColor,
        }}
        className="border overflow-hidden flex items-center justify-center shrink-0"
      >
        <img
          src={safeLogo}
          alt={`${name} logo`}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="w-full h-full object-contain p-1"
        />
      </div>
    );
  }

  return (
    <div
      data-testid="site-monogram-logo"
      style={{
        width: `${sizePx}px`,
        height: `${sizePx}px`,
        borderRadius,
        backgroundColor: accent,
        color: accentText,
      }}
      className="text-xs font-mono font-semibold flex items-center justify-center shrink-0 select-none"
    >
      {initials}
    </div>
  );
}

export function SiteRenderer({
  site,
  platformConfig,
  previewMode = 'desktop',
  isEmbeddedPreview = false,
  onSubmitEnquiry,
  onWhatsAppClick,
}: SiteRendererProps) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [deliveryNote, setDeliveryNote] = useState('');

  const [senderName, setSenderName] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [message, setMessage] = useState('');
  const [formErrors, setFormErrors] = useState<{
    senderName?: string;
    senderEmail?: string;
    message?: string;
  }>({});
  const [formSubmitted, setFormSubmitted] = useState(false);
  const [web3FormsDelivered, setWeb3FormsDelivered] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const isMobile = previewMode === 'mobile';
  const palette = useMemo(() => resolveSiteThemePalette(site.theme), [site.theme]);
  const scrollAnimation = useMemo(
    () => resolveSiteScrollAnimation(site.template, site.theme.scrollAnimation),
    [site.template, site.theme.scrollAnimation]
  );
  const heroLayout = site.theme.heroLayout ?? 'default';
  const heroAspect = site.theme.heroAspect ?? '16:9';
  const heroFit = site.theme.heroFit ?? 'cover';
  const heroFocal = site.theme.heroFocal ?? 'center';
  const safeHeroImage = sanitizeImageSrc(site.profile.heroImageUrl);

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

  const cartCount = useMemo(
    () => cart.reduce((sum, entry) => sum + entry.quantity, 0),
    [cart]
  );
  const cartTotal = useMemo(() => computeCartTotal(cart), [cart]);

  const addToCart = (item: SiteItem) => {
    setCart((prev) => {
      const existing = prev.find((c) => c.item.id === item.id);
      if (existing) {
        return prev.map((c) =>
          c.item.id === item.id ? { ...c, quantity: c.quantity + 1 } : c
        );
      }
      return [...prev, { item, quantity: 1 }];
    });
  };

  const updateCartQty = (itemId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) =>
          c.item.id === itemId ? { ...c, quantity: c.quantity + delta } : c
        )
        .filter((c) => c.quantity > 0)
    );
  };

  const handleEnquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateEnquiryInput({ senderName, senderEmail, message });
    if (!validation.valid) {
      setFormErrors(validation.errors);
      return;
    }
    setFormErrors({});
    setSubmitting(true);
    setWeb3FormsDelivered(false);
    try {
      await onSubmitEnquiry?.({ senderName, senderEmail, message });
      const accessKey = site.profile.web3formsAccessKey?.trim() ?? '';
      if (!isEmbeddedPreview && isValidWeb3FormsKey(accessKey)) {
        try {
          const payload = buildWeb3FormsPayload({
            accessKey,
            siteName: site.profile.name,
            senderName,
            senderEmail,
            message,
          });
          const res = await fetch('https://api.web3forms.com/submit', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Accept: 'application/json',
            },
            body: JSON.stringify(payload),
          });
          const data = await res.json().catch(() => ({}));
          if (res.ok && data?.success) {
            setWeb3FormsDelivered(true);
          }
        } catch {
          // Enquiry is still safely saved in Webixo Inbox even if external delivery is offline.
        }
      }
      setFormSubmitted(true);
      setSenderName('');
      setSenderEmail('');
      setMessage('');
    } finally {
      setSubmitting(false);
    }
  };

  const anchorText = selectAnchorText(site.slug, platformConfig.anchorVariations);
  const safeFooterUrl = sanitizeExternalUrl(platformConfig.targetUrl) || 'https://marketersinanvk.in';
  const whatsappOrderUrl = buildWhatsAppOrderUrl(
    site.profile.whatsappNumber,
    site.profile.name,
    cart,
    deliveryNote
  );
  const directWhatsappUrl = buildDirectWhatsAppUrl(
    site.profile.whatsappNumber,
    site.profile.name
  );

  const initials =
    site.seo.faviconText?.trim() ||
    site.profile.name
      .split(' ')
      .map((part) => part[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();

  const hasCustomLogo = Boolean(sanitizeImageSrc(site.profile.logoUrl));

  return (
    <div
      data-testid="site-renderer-root"
      style={{
        backgroundColor: palette.bg,
        color: palette.text,
        fontFamily: palette.bodyFontStack,
      }}
      className="relative min-h-full transition-colors duration-150"
    >
      {/* TEMPLATE 1: MINIMAL PORTFOLIO */}
      {site.template === 'portfolio' && (
        <div
          className={cn(
            'mx-auto',
            isMobile ? 'px-5 py-10 max-w-full' : 'px-8 md:px-12 py-16 max-w-4xl'
          )}
        >
          {/* Editorial Header */}
          <header style={{ borderColor: palette.border }} className="pb-12 border-b">
            {safeHeroImage && heroLayout === 'backdrop' ? (
              <div
                data-testid="site-hero-image-frame"
                style={{
                  borderRadius: palette.cardRadius,
                  borderColor: palette.border,
                }}
                className="relative overflow-hidden border p-6 md:p-10 text-white"
              >
                <ResilientImage
                  src={safeHeroImage}
                  alt={site.profile.name}
                  fallbackTitle={site.profile.name}
                  fit={heroFit}
                  focal={heroFocal}
                  className="absolute inset-0 w-full h-full"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/60 to-black/35"
                />
                <div className="relative z-10 max-w-2xl">
                  <div className="flex items-center gap-3.5">
                    {hasCustomLogo ? (
                      <BrandLogoMark
                        logoUrl={site.profile.logoUrl}
                        name={site.profile.name}
                        initials={initials}
                        sizePx={palette.logoSizePx}
                        borderRadius={palette.logoRadius}
                        accent={palette.accent}
                        accentText={palette.accentText}
                        borderColor="rgba(255,255,255,0.25)"
                        surfaceColor="rgba(255,255,255,0.92)"
                      />
                    ) : (
                      <div
                        style={{
                          width: `${Math.max(48, palette.logoSizePx)}px`,
                          height: `${Math.max(48, palette.logoSizePx)}px`,
                          borderRadius: palette.logoRadius,
                        }}
                        className="overflow-hidden border border-white/30 shrink-0"
                      >
                        <ResilientImage
                          src={site.profile.avatarUrl}
                          alt={site.profile.name}
                          fallbackTitle={initials}
                          className="w-full h-full"
                        />
                      </div>
                    )}
                    <div className="min-w-0">
                      <h1
                        style={{ fontFamily: palette.headingFontStack }}
                        className="text-2xl font-semibold tracking-tight truncate text-white"
                      >
                        {site.profile.name}
                      </h1>
                      <p className="text-sm mt-0.5 text-white/80">
                        {site.profile.role}
                        {site.profile.location ? ` · ${site.profile.location}` : ''}
                      </p>
                    </div>
                  </div>
                  {site.profile.headline && (
                    <p
                      style={{ fontFamily: palette.headingFontStack }}
                      className="mt-7 text-2xl md:text-3xl font-semibold tracking-tight leading-snug text-white"
                    >
                      {site.profile.headline}
                    </p>
                  )}
                  <p className="mt-3 text-sm leading-relaxed text-white/85">
                    {site.profile.bio}
                  </p>
                  {site.profile.heroCaption && (
                    <p className="mt-4 text-xs text-white/70">{site.profile.heroCaption}</p>
                  )}
                </div>
              </div>
            ) : (
              <div
                className={cn(
                  safeHeroImage && heroLayout === 'split' && !isMobile
                    ? 'grid grid-cols-1 lg:grid-cols-12 gap-8 items-center'
                    : ''
                )}
              >
                <div className={cn(safeHeroImage && heroLayout === 'split' && !isMobile ? 'lg:col-span-7' : '')}>
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-4 min-w-0">
                      {hasCustomLogo ? (
                        <BrandLogoMark
                          logoUrl={site.profile.logoUrl}
                          name={site.profile.name}
                          initials={initials}
                          sizePx={palette.logoSizePx}
                          borderRadius={palette.logoRadius}
                          accent={palette.accent}
                          accentText={palette.accentText}
                          borderColor={palette.border}
                          surfaceColor={palette.surface}
                        />
                      ) : (
                        <div
                          style={{
                            width: `${Math.max(48, palette.logoSizePx)}px`,
                            height: `${Math.max(48, palette.logoSizePx)}px`,
                            borderRadius: palette.logoRadius,
                            borderColor: palette.border,
                          }}
                          className="overflow-hidden border shrink-0"
                        >
                          <ResilientImage
                            src={site.profile.avatarUrl}
                            alt={site.profile.name}
                            fallbackTitle={initials}
                            className="w-full h-full"
                          />
                        </div>
                      )}
                      <div className="min-w-0">
                        <h1 style={headingStyle} className="text-2xl font-semibold tracking-tight truncate">
                          {site.profile.name}
                        </h1>
                        <p style={{ color: palette.muted }} className="text-sm mt-0.5">
                          {site.profile.role}
                          {site.profile.location ? ` · ${site.profile.location}` : ''}
                        </p>
                      </div>
                    </div>
                  </div>

                  {site.profile.headline && (
                    <p
                      style={headingStyle}
                      className={cn(
                        'mt-8 font-medium tracking-tight',
                        isMobile ? 'text-xl leading-snug' : 'text-2xl leading-snug max-w-2xl'
                      )}
                    >
                      {site.profile.headline}
                    </p>
                  )}

                  <p style={{ color: palette.muted }} className="mt-4 text-sm leading-relaxed max-w-2xl">
                    {site.profile.bio}
                  </p>

                  {/* Text-based social links */}
                  {site.profile.socials.length > 0 && (
                    <nav
                      aria-label="Social profiles"
                      className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium"
                    >
                      {site.profile.socials.map((social) => {
                        const safeUrl = sanitizeExternalUrl(social.url);
                        if (!safeUrl) return null;
                        return (
                          <a
                            key={social.id}
                            href={safeUrl}
                            target="_blank"
                            rel="noreferrer"
                            style={{ color: palette.text }}
                            className="inline-flex items-center gap-1 underline-offset-4 hover:underline transition-colors duration-150"
                          >
                            <span>{social.label}</span>
                            <ArrowUpRight className="w-3.5 h-3.5 opacity-60" strokeWidth={1.5} />
                          </a>
                        );
                      })}
                    </nav>
                  )}
                </div>

                {safeHeroImage && heroLayout === 'split' && (
                  <div className={cn(isMobile ? 'mt-7' : 'lg:col-span-5')}>
                    <HeroImageFrame
                      src={safeHeroImage}
                      alt={site.profile.name}
                      caption={site.profile.heroCaption}
                      aspect={heroAspect}
                      fit={heroFit}
                      focal={heroFocal}
                      cardStyle={cardStyle}
                      borderColor={palette.border}
                      mutedColor={palette.muted}
                    />
                  </div>
                )}
              </div>
            )}

            {safeHeroImage && (heroLayout === 'banner' || heroLayout === 'default') && (
              <HeroImageFrame
                src={safeHeroImage}
                alt={site.profile.name}
                caption={site.profile.heroCaption}
                aspect={heroAspect}
                fit={heroFit}
                focal={heroFocal}
                cardStyle={cardStyle}
                borderColor={palette.border}
                mutedColor={palette.muted}
                className="mt-8"
              />
            )}
          </header>

          <CustomSectionsRenderer
            sections={site.customSections}
            placement="before-items"
            palette={palette}
            isMobile={isMobile}
            contained
          />

          {/* Project Showcase Grid (configurable 1-4 columns) */}
          <section style={{ borderColor: palette.border }} className="py-12 border-b">
            <div className="flex items-baseline justify-between mb-8">
              <h2 style={headingStyle} className="text-sm font-semibold tracking-tight">
                Selected Work
              </h2>
              <span style={{ color: palette.subtle }} className="text-xs font-mono tabular-nums">
                {site.items.length} projects
              </span>
            </div>

            {site.items.length === 0 ? (
              <p style={{ color: palette.muted }} className="text-sm py-8">
                No projects added yet. Add your first project in the Content Manager.
              </p>
            ) : (
              <div
                className={cn(
                  'grid gap-8',
                  getResponsiveGridColsClass(site.theme.gridColumns, 2, isMobile)
                )}
              >
                {site.items.map((project) => {
                  const safeProjectLink = sanitizeExternalUrl(project.linkUrl);
                  return (
                    <article key={project.id} className="group flex flex-col">
                      <div
                        style={cardStyle}
                        className="aspect-[4/3] w-full overflow-hidden border mb-3.5"
                      >
                        <ResilientImage
                          src={project.imageUrl}
                          alt={project.title}
                          fallbackTitle={project.title}
                          className="w-full h-full transition-transform duration-150 ease-out group-hover:scale-[1.02]"
                        />
                      </div>
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 style={headingStyle} className="text-base font-semibold tracking-tight">
                            {project.title}
                          </h3>
                          {project.category && (
                            <p style={{ color: palette.subtle }} className="text-xs mt-0.5">
                              {project.category}
                            </p>
                          )}
                        </div>
                        {safeProjectLink && (
                          <a
                            href={safeProjectLink}
                            target="_blank"
                            rel="noreferrer"
                            aria-label={`Open ${project.title}`}
                            style={{
                              borderColor: palette.border,
                              color: palette.muted,
                              borderRadius: palette.buttonRadius,
                            }}
                            className="p-1.5 border transition-colors duration-150 shrink-0"
                          >
                            <ArrowUpRight className="w-4 h-4" strokeWidth={1.5} />
                          </a>
                        )}
                      </div>
                      <p
                        style={{ color: palette.muted }}
                        className="text-sm mt-2 leading-relaxed line-clamp-2"
                      >
                        {project.summary}
                      </p>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          <CustomSectionsRenderer
            sections={site.customSections}
            placement="after-items"
            palette={palette}
            isMobile={isMobile}
            contained
          />

          <CustomSectionsRenderer
            sections={site.customSections}
            placement="before-contact"
            palette={palette}
            isMobile={isMobile}
            contained
          />

          {/* Minimal Border-Only Contact Form */}
          <section className="py-12">
            <div className={cn('grid gap-8', isMobile ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-5')}>
              <div className={isMobile ? '' : 'md:col-span-2'}>
                <h2 style={headingStyle} className="text-lg font-semibold tracking-tight">
                  Start a conversation
                </h2>
                <p style={{ color: palette.muted }} className="text-sm mt-2 leading-relaxed">
                  Share a short note about your timeline and scope. Enquiries go straight to{' '}
                  {site.profile.emailPublic || 'my inbox'}.
                </p>
              </div>
              <form
                onSubmit={handleEnquirySubmit}
                noValidate
                className={cn('space-y-4', isMobile ? '' : 'md:col-span-3')}
              >
                <div>
                  <label
                    htmlFor={`name-${site.slug}`}
                    style={{ color: palette.muted }}
                    className="block text-xs font-medium mb-1.5"
                  >
                    Your name
                  </label>
                  <input
                    id={`name-${site.slug}`}
                    type="text"
                    value={senderName}
                    onChange={(e) => setSenderName(e.target.value)}
                    placeholder="Rohan Nair"
                    style={inputStyle}
                    className="w-full h-10 border px-3 text-sm focus:outline-none"
                  />
                  {formErrors.senderName && (
                    <p className="text-xs text-[#DC2626] mt-1">{formErrors.senderName}</p>
                  )}
                </div>
                <div>
                  <label
                    htmlFor={`email-${site.slug}`}
                    style={{ color: palette.muted }}
                    className="block text-xs font-medium mb-1.5"
                  >
                    Email address
                  </label>
                  <input
                    id={`email-${site.slug}`}
                    type="email"
                    value={senderEmail}
                    onChange={(e) => setSenderEmail(e.target.value)}
                    placeholder="rohan@company.in"
                    style={inputStyle}
                    className="w-full h-10 border px-3 text-sm focus:outline-none"
                  />
                  {formErrors.senderEmail && (
                    <p className="text-xs text-[#DC2626] mt-1">{formErrors.senderEmail}</p>
                  )}
                </div>
                <div>
                  <label
                    htmlFor={`msg-${site.slug}`}
                    style={{ color: palette.muted }}
                    className="block text-xs font-medium mb-1.5"
                  >
                    Project brief
                  </label>
                  <textarea
                    id={`msg-${site.slug}`}
                    rows={3}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Tell me about what you are building..."
                    style={inputStyle}
                    className="w-full border px-3 py-2.5 text-sm focus:outline-none"
                  />
                  {formErrors.message && (
                    <p className="text-xs text-[#DC2626] mt-1">{formErrors.message}</p>
                  )}
                </div>

                {formSubmitted && (
                  <p className="text-xs text-[#15803D] font-medium flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5" strokeWidth={1.75} />
                    Enquiry sent. Thank you for reaching out
                    {web3FormsDelivered ? ' · Delivered via Web3Forms.' : '.'}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  style={primaryButtonStyle}
                  className="h-10 px-5 text-sm font-medium border transition-opacity duration-150 hover:opacity-90 disabled:opacity-50"
                >
                  {submitting ? 'Sending...' : 'Send enquiry'}
                </button>
              </form>
            </div>
          </section>
        </div>
      )}

      {/* TEMPLATE 2: MINIMAL BUSINESS WEBSITE */}
      {site.template === 'business' && (
        <div
          className={cn(
            'mx-auto',
            isMobile ? 'px-5 py-8 max-w-full' : 'px-8 md:px-12 py-12 max-w-5xl'
          )}
        >
          {/* Crisp Business Header */}
          <header
            style={{ borderColor: palette.border }}
            className="flex items-center justify-between gap-3 pb-6 border-b"
          >
            <div className="flex items-center gap-3 min-w-0">
              <BrandLogoMark
                logoUrl={site.profile.logoUrl}
                name={site.profile.name}
                initials={initials}
                sizePx={palette.logoSizePx}
                borderRadius={palette.logoRadius}
                accent={palette.accent}
                accentText={palette.accentText}
                borderColor={palette.border}
                surfaceColor={palette.surface}
              />
              <span
                style={headingStyle}
                className="text-base font-semibold tracking-tight truncate"
              >
                {site.profile.name}
              </span>
            </div>
            <a
              href={directWhatsappUrl}
              target="_blank"
              rel="noreferrer"
              onClick={() => onWhatsAppClick?.()}
              style={primaryButtonStyle}
              className="h-9 px-4 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 border transition-opacity duration-150 hover:opacity-90"
            >
              <span>Book consultation</span>
              <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.5} />
            </a>
          </header>

          {/* Business Hero */}
          <section style={{ borderColor: palette.border }} className="py-12 border-b">
            {safeHeroImage && heroLayout === 'backdrop' ? (
              <div
                data-testid="site-hero-image-frame"
                style={{
                  borderRadius: palette.cardRadius,
                  borderColor: palette.border,
                }}
                className="relative overflow-hidden border p-7 md:p-12 text-white"
              >
                <ResilientImage
                  src={safeHeroImage}
                  alt={`${site.profile.name} studio`}
                  fallbackTitle={site.profile.name}
                  fit={heroFit}
                  focal={heroFocal}
                  className="absolute inset-0 w-full h-full"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/65 to-black/35"
                />
                <div className="relative z-10 max-w-2xl">
                  <p className="text-xs font-medium text-white/80">{site.profile.role}</p>
                  <h1
                    style={{ fontFamily: palette.headingFontStack }}
                    className={cn(
                      'mt-3 font-semibold tracking-tight text-white',
                      isMobile ? 'text-2xl leading-tight' : 'text-4xl leading-[1.15]'
                    )}
                  >
                    {site.profile.headline}
                  </h1>
                  <p className="mt-4 text-sm leading-relaxed text-white/85">
                    {site.profile.bio}
                  </p>
                  {site.profile.heroCaption && (
                    <p className="mt-4 text-xs text-white/70">{site.profile.heroCaption}</p>
                  )}
                </div>
              </div>
            ) : safeHeroImage && heroLayout === 'split' ? (
              <div
                className={cn(
                  'grid items-center gap-8',
                  isMobile ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-12'
                )}
              >
                <div className={cn(isMobile ? '' : 'lg:col-span-6')}>
                  <p style={{ color: palette.subtle }} className="text-xs font-medium">
                    {site.profile.role}
                  </p>
                  <h1
                    style={headingStyle}
                    className={cn(
                      'mt-3 font-semibold tracking-tight',
                      isMobile ? 'text-2xl leading-tight' : 'text-4xl leading-[1.15]'
                    )}
                  >
                    {site.profile.headline}
                  </h1>
                  <p style={{ color: palette.muted }} className="mt-4 text-sm leading-relaxed">
                    {site.profile.bio}
                  </p>
                </div>
                <div className={cn(isMobile ? '' : 'lg:col-span-6')}>
                  <HeroImageFrame
                    src={safeHeroImage}
                    alt={`${site.profile.name} studio`}
                    caption={site.profile.heroCaption}
                    aspect={heroAspect}
                    fit={heroFit}
                    focal={heroFocal}
                    cardStyle={cardStyle}
                    borderColor={palette.border}
                    mutedColor={palette.muted}
                  />
                </div>
              </div>
            ) : (
              <>
                <p style={{ color: palette.subtle }} className="text-xs font-medium">
                  {site.profile.role}
                </p>
                <h1
                  style={headingStyle}
                  className={cn(
                    'mt-3 font-semibold tracking-tight max-w-3xl',
                    isMobile ? 'text-2xl leading-tight' : 'text-4xl leading-[1.15]'
                  )}
                >
                  {site.profile.headline}
                </h1>
                <p style={{ color: palette.muted }} className="mt-4 text-sm leading-relaxed max-w-2xl">
                  {site.profile.bio}
                </p>

                {safeHeroImage && heroLayout !== 'none' && (
                  <HeroImageFrame
                    src={safeHeroImage}
                    alt={`${site.profile.name} studio`}
                    caption={site.profile.heroCaption}
                    aspect={heroAspect}
                    fit={heroFit}
                    focal={heroFocal}
                    cardStyle={cardStyle}
                    borderColor={palette.border}
                    mutedColor={palette.muted}
                    className="mt-8"
                  />
                )}
              </>
            )}
          </section>

          <CustomSectionsRenderer
            sections={site.customSections}
            placement="before-items"
            palette={palette}
            isMobile={isMobile}
            contained
          />

          {/* Services Grid (configurable 1-4 columns) */}
          <section style={{ borderColor: palette.border }} className="py-12 border-b">
            <div className="mb-8">
              <h2 style={headingStyle} className="text-lg font-semibold tracking-tight">
                Core Services
              </h2>
              <p style={{ color: palette.muted }} className="text-sm mt-1">
                Disciplined execution tailored to your scope and budget.
              </p>
            </div>

            <div
              className={cn(
                'grid gap-5',
                getResponsiveGridColsClass(site.theme.gridColumns, 3, isMobile)
              )}
            >
              {site.items.map((service, idx) => {
                const IconComponent =
                  (service.iconName && SERVICE_ICONS[service.iconName]) || Compass;
                return (
                  <div
                    key={service.id}
                    style={cardStyle}
                    className="border p-6 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-5">
                        <span style={{ color: palette.text }}>
                          <IconComponent className="w-5 h-5" strokeWidth={1.5} />
                        </span>
                        <span
                          style={{ color: palette.subtle }}
                          className="text-xs font-mono tabular-nums"
                        >
                          0{idx + 1}
                        </span>
                      </div>
                      <h3 style={headingStyle} className="text-base font-semibold tracking-tight">
                        {service.title}
                      </h3>
                      <p style={{ color: palette.muted }} className="text-sm mt-2 leading-relaxed">
                        {service.summary}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <CustomSectionsRenderer
            sections={site.customSections}
            placement="after-items"
            palette={palette}
            isMobile={isMobile}
            contained
          />

          {/* Minimalist Client Quotes */}
          {site.testimonials.length > 0 && (
            <section style={{ borderColor: palette.border }} className="py-12 border-b">
              <h2 style={headingStyle} className="text-lg font-semibold tracking-tight mb-8">
                Client Notes
              </h2>
              <div
                className={cn(
                  'grid gap-6',
                  isMobile ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'
                )}
              >
                {site.testimonials.map((review) => (
                  <figure key={review.id} style={cardStyle} className="border p-6">
                    <blockquote style={{ color: palette.text }} className="text-sm leading-relaxed">
                      “{review.quote}”
                    </blockquote>
                    <figcaption
                      style={{ borderColor: palette.border }}
                      className="mt-4 pt-4 border-t text-xs"
                    >
                      <span style={{ color: palette.text }} className="font-semibold">
                        {review.author}
                      </span>
                      <span style={{ color: palette.subtle }} className="mx-1.5">
                        ·
                      </span>
                      <span style={{ color: palette.muted }}>{review.role}</span>
                    </figcaption>
                  </figure>
                ))}
              </div>
            </section>
          )}

          <CustomSectionsRenderer
            sections={site.customSections}
            placement="before-contact"
            palette={palette}
            isMobile={isMobile}
            contained
          />

          {/* Embedded Google Map + Enquiry */}
          <section className="py-12">
            <div
              className={cn(
                'grid gap-8',
                isMobile ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'
              )}
            >
              <div>
                <h2 style={headingStyle} className="text-lg font-semibold tracking-tight">
                  Visit Our Studio
                </h2>
                <p style={{ color: palette.muted }} className="text-sm mt-2 flex items-start gap-2">
                  <MapPin className="w-4 h-4 mt-0.5 shrink-0" strokeWidth={1.5} />
                  <span>{site.profile.location}</span>
                </p>
                <div
                  style={cardStyle}
                  className="mt-5 aspect-[16/10] w-full overflow-hidden border"
                >
                  <iframe
                    title={`Map showing ${site.profile.location}`}
                    src={`https://maps.google.com/maps?q=${encodeURIComponent(
                      site.profile.mapQuery || site.profile.location || 'Kochi, Kerala'
                    )}&t=&z=13&ie=UTF8&iwloc=&output=embed`}
                    loading="lazy"
                    className="w-full h-full border-0"
                  />
                </div>
              </div>

              <form onSubmit={handleEnquirySubmit} noValidate className="space-y-4">
                <h2 style={headingStyle} className="text-lg font-semibold tracking-tight">
                  Request a Call Back
                </h2>
                <div>
                  <label
                    htmlFor={`b-name-${site.slug}`}
                    style={{ color: palette.muted }}
                    className="block text-xs font-medium mb-1.5"
                  >
                    Full name
                  </label>
                  <input
                    id={`b-name-${site.slug}`}
                    type="text"
                    value={senderName}
                    onChange={(e) => setSenderName(e.target.value)}
                    placeholder="Your name"
                    style={inputStyle}
                    className="w-full h-10 border px-3 text-sm focus:outline-none"
                  />
                  {formErrors.senderName && (
                    <p className="text-xs text-[#DC2626] mt-1">{formErrors.senderName}</p>
                  )}
                </div>
                <div>
                  <label
                    htmlFor={`b-email-${site.slug}`}
                    style={{ color: palette.muted }}
                    className="block text-xs font-medium mb-1.5"
                  >
                    Email address
                  </label>
                  <input
                    id={`b-email-${site.slug}`}
                    type="email"
                    value={senderEmail}
                    onChange={(e) => setSenderEmail(e.target.value)}
                    placeholder="you@domain.in"
                    style={inputStyle}
                    className="w-full h-10 border px-3 text-sm focus:outline-none"
                  />
                  {formErrors.senderEmail && (
                    <p className="text-xs text-[#DC2626] mt-1">{formErrors.senderEmail}</p>
                  )}
                </div>
                <div>
                  <label
                    htmlFor={`b-msg-${site.slug}`}
                    style={{ color: palette.muted }}
                    className="block text-xs font-medium mb-1.5"
                  >
                    How can we help?
                  </label>
                  <textarea
                    id={`b-msg-${site.slug}`}
                    rows={3}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Project type, location, and expected start month..."
                    style={inputStyle}
                    className="w-full border px-3 py-2.5 text-sm focus:outline-none"
                  />
                  {formErrors.message && (
                    <p className="text-xs text-[#DC2626] mt-1">{formErrors.message}</p>
                  )}
                </div>
                {formSubmitted && (
                  <p className="text-xs text-[#15803D] font-medium flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5" strokeWidth={1.75} />
                    Thank you. Our team will respond within one business day
                    {web3FormsDelivered ? ' · Delivered via Web3Forms.' : '.'}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={submitting}
                  style={primaryButtonStyle}
                  className="h-10 px-5 text-sm font-medium border transition-opacity duration-150 hover:opacity-90"
                >
                  {submitting ? 'Sending...' : 'Send enquiry'}
                </button>
              </form>
            </div>
          </section>

          {/* Subtle Non-Intrusive Floating WhatsApp Button */}
          {site.profile.whatsappNumber && (
            <a
              href={directWhatsappUrl}
              target="_blank"
              rel="noreferrer"
              onClick={() => onWhatsAppClick?.()}
              aria-label={`Message ${site.profile.name} on WhatsApp`}
              style={{
                backgroundColor: palette.surface,
                borderColor: palette.border,
                color: palette.text,
                borderRadius: palette.buttonRadius,
              }}
              className={cn(
                isEmbeddedPreview ? 'sticky bottom-4 float-right mr-1' : 'fixed bottom-5 right-5 z-30',
                'inline-flex items-center gap-2 h-10 px-4 border text-xs font-medium transition-colors duration-150'
              )}
            >
              <MessageCircle className="w-4 h-4 text-[#15803D]" strokeWidth={1.5} />
              <span>WhatsApp</span>
            </a>
          )}
        </div>
      )}

      {/* TEMPLATE 3: MINI E-COMMERCE WEBSITE */}
      {site.template === 'ecommerce' && (
        <div
          className={cn(
            'mx-auto',
            isMobile ? 'px-5 py-8 max-w-full' : 'px-8 md:px-12 py-12 max-w-5xl'
          )}
        >
          {/* Store Header */}
          <header
            style={{ borderColor: palette.border }}
            className="flex items-center justify-between gap-3 pb-6 border-b"
          >
            <div className="flex items-center gap-3 min-w-0">
              <BrandLogoMark
                logoUrl={site.profile.logoUrl}
                name={site.profile.name}
                initials={initials}
                sizePx={palette.logoSizePx}
                borderRadius={palette.logoRadius}
                accent={palette.accent}
                accentText={palette.accentText}
                borderColor={palette.border}
                surfaceColor={palette.surface}
              />
              <div className="min-w-0">
                <h1 style={headingStyle} className="text-lg font-semibold tracking-tight truncate">
                  {site.profile.name}
                </h1>
                <p style={{ color: palette.subtle }} className="text-xs mt-0.5 truncate">
                  {site.profile.location}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label="Open order bag"
              style={{
                borderColor: palette.border,
                backgroundColor: palette.surface,
                color: palette.text,
                borderRadius: palette.buttonRadius,
              }}
              className="h-9 px-3.5 border inline-flex items-center gap-2 text-xs font-medium shrink-0 transition-colors duration-150"
            >
              <ShoppingBag className="w-4 h-4" strokeWidth={1.5} />
              <span>Bag</span>
              <span className="font-mono tabular-nums">({cartCount})</span>
            </button>
          </header>

          {/* Store Intro + Optional Hero Frame */}
          <section style={{ borderColor: palette.border }} className="py-10 border-b">
            {safeHeroImage && heroLayout === 'backdrop' ? (
              <div
                data-testid="site-hero-image-frame"
                style={{
                  borderRadius: palette.cardRadius,
                  borderColor: palette.border,
                }}
                className="relative overflow-hidden border p-7 md:p-10 text-white"
              >
                <ResilientImage
                  src={safeHeroImage}
                  alt={site.profile.name}
                  fallbackTitle={site.profile.name}
                  fit={heroFit}
                  focal={heroFocal}
                  className="absolute inset-0 w-full h-full"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/55 to-black/30"
                />
                <div className="relative z-10 max-w-2xl">
                  <h2
                    style={{ fontFamily: palette.headingFontStack }}
                    className={cn(
                      'font-semibold tracking-tight text-white',
                      isMobile ? 'text-2xl leading-snug' : 'text-3xl leading-snug'
                    )}
                  >
                    {site.profile.headline}
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-white/85">
                    {site.profile.bio}
                  </p>
                  {site.profile.heroCaption && (
                    <p className="mt-3 text-xs text-white/70">{site.profile.heroCaption}</p>
                  )}
                </div>
              </div>
            ) : safeHeroImage && heroLayout === 'split' ? (
              <div
                className={cn(
                  'grid items-center gap-8',
                  isMobile ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-12'
                )}
              >
                <div className={cn(isMobile ? '' : 'lg:col-span-6')}>
                  <h2
                    style={headingStyle}
                    className={cn(
                      'font-semibold tracking-tight',
                      isMobile ? 'text-2xl leading-snug' : 'text-3xl leading-snug'
                    )}
                  >
                    {site.profile.headline}
                  </h2>
                  <p style={{ color: palette.muted }} className="mt-3 text-sm leading-relaxed">
                    {site.profile.bio}
                  </p>
                </div>
                <div className={cn(isMobile ? '' : 'lg:col-span-6')}>
                  <HeroImageFrame
                    src={safeHeroImage}
                    alt={site.profile.name}
                    caption={site.profile.heroCaption}
                    aspect={heroAspect}
                    fit={heroFit}
                    focal={heroFocal}
                    cardStyle={cardStyle}
                    borderColor={palette.border}
                    mutedColor={palette.muted}
                  />
                </div>
              </div>
            ) : (
              <>
                <h2
                  style={headingStyle}
                  className={cn(
                    'font-semibold tracking-tight max-w-2xl',
                    isMobile ? 'text-2xl leading-snug' : 'text-3xl leading-snug'
                  )}
                >
                  {site.profile.headline}
                </h2>
                <p style={{ color: palette.muted }} className="mt-3 text-sm leading-relaxed max-w-2xl">
                  {site.profile.bio}
                </p>
                {safeHeroImage && heroLayout !== 'none' && (
                  <HeroImageFrame
                    src={safeHeroImage}
                    alt={site.profile.name}
                    caption={site.profile.heroCaption}
                    aspect={heroAspect}
                    fit={heroFit}
                    focal={heroFocal}
                    cardStyle={cardStyle}
                    borderColor={palette.border}
                    mutedColor={palette.muted}
                    className="mt-7"
                  />
                )}
              </>
            )}
          </section>

          <CustomSectionsRenderer
            sections={site.customSections}
            placement="before-items"
            palette={palette}
            isMobile={isMobile}
            contained
          />

          {/* Apple-Store-Inspired Product Grid (configurable 1-4 columns) */}
          <section className="py-10">
            <div className="flex items-baseline justify-between mb-6">
              <h3 style={headingStyle} className="text-sm font-semibold tracking-tight">
                Catalog
              </h3>
              <span style={{ color: palette.subtle }} className="text-xs font-mono tabular-nums">
                {site.items.length} objects · INR (₹)
              </span>
            </div>

            <div
              className={cn(
                'grid gap-6',
                getResponsiveGridColsClass(site.theme.gridColumns, 2, isMobile)
              )}
            >
              {site.items.map((product) => {
                const inCart = cart.find((c) => c.item.id === product.id);
                const available = product.inStock !== false;
                return (
                  <article
                    key={product.id}
                    style={cardStyle}
                    className="border overflow-hidden flex flex-col justify-between"
                  >
                    <div
                      style={{ borderColor: palette.border }}
                      className="aspect-[4/5] w-full overflow-hidden border-b"
                    >
                      <ResilientImage
                        src={product.imageUrl}
                        alt={product.title}
                        fallbackTitle={product.title}
                        className="w-full h-full"
                      />
                    </div>
                    <div className="p-5 flex-1 flex flex-col justify-between">
                      <div>
                        <div className="flex items-baseline justify-between gap-3">
                          <h4 style={headingStyle} className="text-base font-semibold tracking-tight">
                            {product.title}
                          </h4>
                          <span
                            style={{ color: palette.text }}
                            className="text-sm font-mono font-medium tabular-nums shrink-0"
                          >
                            {formatINR(product.priceInr ?? 0)}
                          </span>
                        </div>
                        <p style={{ color: palette.subtle }} className="text-xs mt-1.5">
                          {product.spec || product.category}
                          <span aria-hidden="true"> · </span>
                          <span className={available ? 'text-[#15803D]' : 'text-[#B91C1C]'}>
                            {available ? 'In stock' : 'Sold out'}
                          </span>
                        </p>
                        <p style={{ color: palette.muted }} className="text-sm mt-2.5 leading-relaxed">
                          {product.summary}
                        </p>
                      </div>

                      <div
                        style={{ borderColor: palette.border }}
                        className="mt-5 pt-4 border-t flex items-center justify-between gap-3"
                      >
                        {inCart ? (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              aria-label={`Decrease quantity of ${product.title}`}
                              onClick={() => updateCartQty(product.id, -1)}
                              style={{
                                borderColor: palette.border,
                                borderRadius: palette.buttonRadius,
                              }}
                              className="w-8 h-8 border inline-flex items-center justify-center"
                            >
                              <Minus className="w-3.5 h-3.5" strokeWidth={1.5} />
                            </button>
                            <span className="w-6 text-center text-xs font-mono tabular-nums">
                              {inCart.quantity}
                            </span>
                            <button
                              type="button"
                              aria-label={`Increase quantity of ${product.title}`}
                              onClick={() => updateCartQty(product.id, 1)}
                              style={{
                                borderColor: palette.border,
                                borderRadius: palette.buttonRadius,
                              }}
                              className="w-8 h-8 border inline-flex items-center justify-center"
                            >
                              <Plus className="w-3.5 h-3.5" strokeWidth={1.5} />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={!available}
                            onClick={() => addToCart(product)}
                            style={
                              available
                                ? primaryButtonStyle
                                : {
                                    borderRadius: palette.buttonRadius,
                                    borderColor: palette.border,
                                    color: palette.subtle,
                                  }
                            }
                            className={cn(
                              'h-9 px-4 text-xs font-medium border transition-opacity duration-150',
                              available ? 'hover:opacity-90' : 'bg-transparent cursor-not-allowed'
                            )}
                          >
                            {available ? 'Add to bag' : 'Out of stock'}
                          </button>
                        )}

                        {inCart && (
                          <button
                            type="button"
                            onClick={() => setCartOpen(true)}
                            style={{ color: palette.text }}
                            className="text-xs font-medium underline underline-offset-4"
                          >
                            Checkout ({formatINR((product.priceInr ?? 0) * inCart.quantity)})
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          <CustomSectionsRenderer
            sections={site.customSections}
            placement="after-items"
            palette={palette}
            isMobile={isMobile}
            contained
          />

          <CustomSectionsRenderer
            sections={site.customSections}
            placement="before-contact"
            palette={palette}
            isMobile={isMobile}
            contained
          />
        </div>
      )}

      {/* ================================================================= */}
      {/* TEMPLATE 4: STUDIO & AGENCY (Emerald Growth Studio Layout)        */}
      {/* ================================================================= */}
      {site.template === 'agency' && (
        <div
          data-testid="agency-template-root"
          className="relative overflow-hidden"
          style={{ backgroundColor: palette.bg }}
        >
          {/* Subtle top-right botanical accent wash matching studio hero */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 right-0 w-[520px] h-[520px] rounded-full opacity-[0.11] blur-3xl"
            style={{
              background: `radial-gradient(circle, ${palette.accent} 0%, transparent 70%)`,
              transform: 'translate(22%, -18%)',
            }}
          />

          {/* 3-Zone Studio Top Navigation */}
          <header
            style={{ borderColor: palette.border }}
            className={cn(
              'relative z-10 border-b',
              isMobile ? 'px-5 py-4' : 'px-8 md:px-12 py-5'
            )}
          >
            <div className="max-w-6xl mx-auto flex items-center justify-between gap-6">
              <div className="flex items-center gap-2.5 min-w-0 shrink-0">
                {hasCustomLogo && (
                  <BrandLogoMark
                    logoUrl={site.profile.logoUrl}
                    name={site.profile.name}
                    initials={initials}
                    sizePx={Math.min(palette.logoSizePx, 40)}
                    borderRadius={palette.logoRadius}
                    accent={palette.accent}
                    accentText={palette.accentText}
                    borderColor={palette.border}
                    surfaceColor={palette.surface}
                  />
                )}
                <span
                  style={{ fontFamily: palette.headingFontStack }}
                  className="text-xl font-extrabold tracking-tight whitespace-nowrap"
                >
                  {renderTwoToneBrand(site.profile.name, palette.accent, palette.text)}
                </span>
              </div>

              {!isMobile && (
                <nav
                  aria-label="Studio navigation"
                  className="hidden md:flex items-center gap-7 text-sm font-medium"
                  style={{ color: palette.muted }}
                >
                  <a
                    href="#agency-home"
                    className="whitespace-nowrap shrink-0 pb-0.5 border-b-2 transition-colors"
                    style={{ color: palette.text, borderColor: palette.accent }}
                  >
                    Home
                  </a>
                  <a
                    href="#agency-services"
                    className="whitespace-nowrap shrink-0 hover:opacity-80 transition-opacity"
                  >
                    Services
                  </a>
                  <a
                    href="#agency-about"
                    className="whitespace-nowrap shrink-0 hover:opacity-80 transition-opacity"
                  >
                    About
                  </a>
                  <a
                    href="#agency-contact"
                    className="whitespace-nowrap shrink-0 hover:opacity-80 transition-opacity"
                  >
                    Contact
                  </a>
                </nav>
              )}

              <a
                href="#agency-contact"
                style={{
                  backgroundColor: palette.text,
                  color: palette.bg,
                  borderRadius: palette.buttonRadius,
                }}
                className="h-9 px-4 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-opacity duration-150 hover:opacity-90"
              >
                <span>Get Started</span>
                <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} />
              </a>
            </div>
          </header>

          {/* Split Studio Hero + Live Device Showcase */}
          <section
            id="agency-home"
            className={cn(
              'relative z-10 max-w-6xl mx-auto',
              isMobile ? 'px-5 pt-10 pb-12' : 'px-8 md:px-12 pt-14 pb-16'
            )}
          >
            {safeHeroImage && heroLayout === 'backdrop' ? (
              <div
                data-testid="site-hero-image-frame"
                style={{
                  borderRadius: palette.cardRadius,
                  borderColor: palette.border,
                }}
                className="relative overflow-hidden border p-7 md:p-12 text-white"
              >
                <ResilientImage
                  src={safeHeroImage}
                  alt={`${site.profile.name} hero`}
                  fallbackTitle={site.profile.name}
                  fit={heroFit}
                  focal={heroFocal}
                  className="absolute inset-0 w-full h-full"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-r from-[#071014]/90 via-[#071014]/70 to-[#071014]/35"
                />
                <div className="relative z-10 max-w-2xl">
                  <p className="text-xs font-medium tracking-tight mb-4 text-white/80">
                    Website Studio · {site.profile.location}
                  </p>
                  <h1
                    style={{ fontFamily: palette.headingFontStack }}
                    className={cn(
                      'font-extrabold tracking-[-0.03em] leading-[1.06] [text-wrap:balance] text-white',
                      isMobile
                        ? 'text-3xl'
                        : isEmbeddedPreview
                        ? 'text-3xl xl:text-4xl'
                        : 'text-[clamp(2.25rem,4.1vw,3.55rem)]'
                    )}
                  >
                    {renderAgencyHeadline(site.profile.headline, palette.accent)}
                  </h1>
                  {site.profile.role && (
                    <p className="font-semibold tracking-tight mt-4 text-white/85 text-base md:text-lg">
                      {site.profile.role}
                    </p>
                  )}
                  <p className="mt-4 text-sm md:text-[15px] leading-[1.65] text-white/80 max-w-lg">
                    {site.profile.bio.split('. ')[0]}
                    {site.profile.bio.includes('. ') ? '.' : ''}
                  </p>
                  <div className="mt-7 flex flex-wrap items-center gap-4">
                    <a
                      href={directWhatsappUrl}
                      target="_blank"
                      rel="noreferrer"
                      onClick={() => onWhatsAppClick?.()}
                      style={primaryButtonStyle}
                      className="h-11 px-6 text-sm font-semibold inline-flex items-center gap-2 border transition-opacity duration-150 hover:opacity-90 whitespace-nowrap"
                    >
                      <span>Start Building Now</span>
                      <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
                    </a>
                  </div>
                  {site.profile.heroCaption && (
                    <p className="mt-5 text-xs text-white/70">{site.profile.heroCaption}</p>
                  )}
                </div>
              </div>
            ) : (
              <>
                <div
                  className={cn(
                    'grid items-center gap-10',
                    isMobile || heroLayout === 'banner' || heroLayout === 'none'
                      ? 'grid-cols-1'
                      : 'grid-cols-1 lg:grid-cols-12'
                  )}
                >
                  {/* Left Proposition Column */}
                  <div
                    className={cn(
                      isMobile || heroLayout === 'banner' || heroLayout === 'none'
                        ? 'max-w-3xl'
                        : 'lg:col-span-6'
                    )}
                  >
                    <p
                      style={{ color: palette.subtle }}
                      className="text-xs font-medium tracking-tight mb-4"
                    >
                      Website Studio · {site.profile.location}
                    </p>

                    <h1
                      style={headingStyle}
                      className={cn(
                        'font-extrabold tracking-[-0.03em] leading-[1.06] [text-wrap:balance]',
                        isMobile
                          ? 'text-3xl'
                          : isEmbeddedPreview
                          ? 'text-3xl xl:text-4xl'
                          : 'text-[clamp(2.25rem,4.1vw,3.55rem)]'
                      )}
                    >
                      {renderAgencyHeadline(site.profile.headline, palette.accent)}
                    </h1>

                    {site.profile.role && (
                      <p
                        style={{ color: palette.muted }}
                        className={cn(
                          'font-semibold tracking-tight mt-4',
                          isMobile || isEmbeddedPreview ? 'text-base' : 'text-xl'
                        )}
                      >
                        {site.profile.role}
                      </p>
                    )}

                    <p
                      style={{ color: palette.muted }}
                      className="mt-4 text-sm md:text-[15px] leading-[1.65] max-w-lg"
                    >
                      {site.profile.bio.split('. ')[0]}
                      {site.profile.bio.includes('. ') ? '.' : ''}
                    </p>

                    <div className="mt-7 flex flex-wrap items-center gap-4">
                      <a
                        href={directWhatsappUrl}
                        target="_blank"
                        rel="noreferrer"
                        onClick={() => onWhatsAppClick?.()}
                        style={primaryButtonStyle}
                        className="h-11 px-6 text-sm font-semibold inline-flex items-center gap-2 border transition-opacity duration-150 hover:opacity-90 whitespace-nowrap"
                      >
                        <span>Start Building Now</span>
                        <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
                      </a>

                      <a
                        href="#agency-services"
                        style={{ color: palette.text }}
                        className="h-11 px-2 text-sm font-medium inline-flex items-center gap-2.5 hover:opacity-80 transition-opacity whitespace-nowrap"
                      >
                        <span
                          style={{
                            borderColor: palette.border,
                            backgroundColor: palette.surface,
                          }}
                          className="w-9 h-9 rounded-full border inline-flex items-center justify-center shrink-0"
                        >
                          <Play className="w-3.5 h-3.5 fill-current ml-0.5" strokeWidth={1.5} />
                        </span>
                        <span>Watch Demo</span>
                      </a>
                    </div>
                  </div>

                  {/* Right Visual: Clean Framed Hero Photo when 'split', or Laptop+Phone Showcase when 'default' */}
                  {heroLayout === 'split' && safeHeroImage && (
                    <div className={cn(isMobile ? 'mt-2' : 'lg:col-span-6')}>
                      <HeroImageFrame
                        src={safeHeroImage}
                        alt={`${site.profile.name} hero`}
                        caption={site.profile.heroCaption}
                        aspect={heroAspect}
                        fit={heroFit}
                        focal={heroFocal}
                        cardStyle={cardStyle}
                        borderColor={palette.border}
                        mutedColor={palette.muted}
                      />
                    </div>
                  )}

                  {heroLayout === 'default' && (
                    <div className={cn('relative', isMobile ? 'mt-2' : 'lg:col-span-6')}>
                      {/* Clean geometric emerald backdrop circle */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -top-6 right-4 w-56 h-56 md:w-72 md:h-72 rounded-full opacity-20"
                        style={{ backgroundColor: palette.accent }}
                      />

                      <div className="relative z-10 pb-4">
                        {/* Dark Laptop Screen Frame */}
                        <div
                          data-testid="site-hero-image-frame"
                          className="rounded-xl border-[5px] border-[#111827] bg-[#0B1215] overflow-hidden shadow-sm"
                        >
                          <div className="relative min-h-[240px] md:min-h-[290px] flex flex-col justify-between p-4 md:p-5">
                            <ResilientImage
                              src={site.profile.heroImageUrl}
                              alt={`${site.profile.name} showcase`}
                              fallbackTitle={site.profile.name}
                              fit={heroFit}
                              focal={heroFocal}
                              className="absolute inset-0 w-full h-full opacity-55"
                            />
                            <div
                              aria-hidden="true"
                              className="absolute inset-0 bg-gradient-to-r from-[#071014]/95 via-[#071014]/80 to-[#071014]/35"
                            />

                            {/* Mini Laptop Header */}
                            <div className="relative z-10 flex items-center justify-between gap-2 text-[10px] text-white/80">
                              <span className="font-bold text-white tracking-tight truncate">
                                {site.profile.name}
                              </span>
                              <div className="hidden sm:flex items-center gap-3 text-[9px] text-white/70">
                                <span>Home</span>
                                <span>Services</span>
                                <span>Contact</span>
                              </div>
                              <span
                                style={{ backgroundColor: palette.accent, color: palette.accentText }}
                                className="px-2 py-0.5 rounded-full text-[9px] font-semibold shrink-0"
                              >
                                Get Started
                              </span>
                            </div>

                            {/* Mini Laptop Hero Copy */}
                            <div className="relative z-10 my-5 max-w-[70%]">
                              <p className="text-lg md:text-2xl font-bold leading-tight tracking-tight text-white">
                                Grow Your Business{' '}
                                <span style={{ color: palette.accent }}>Online</span>
                              </p>
                              <p className="text-[11px] text-white/75 mt-1.5">
                                Smart Solutions for Digital Growth.
                              </p>
                              <span
                                style={{ backgroundColor: palette.accent, color: palette.accentText }}
                                className="mt-3 inline-flex items-center gap-1 px-3 py-1 rounded-full text-[10px] font-semibold"
                              >
                                <span>Explore More</span>
                                <ArrowRight className="w-2.5 h-2.5" strokeWidth={2} />
                              </span>
                            </div>

                            {/* Mini Laptop Proof Strip */}
                            <div className="relative z-10 grid grid-cols-3 gap-2 pt-2 border-t border-white/10">
                              {[
                                { value: '10K+', label: 'Happy Clients' },
                                { value: '99%', label: 'Success Rate' },
                                { value: '24/7', label: 'Support' },
                              ].map((stat) => (
                                <div key={stat.label}>
                                  <p className="text-xs md:text-sm font-bold font-mono tabular-nums text-white">
                                    {stat.value}
                                  </p>
                                  <p className="text-[9px] text-white/65">{stat.label}</p>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                        {/* Laptop Silver Base */}
                        <div className="mx-auto w-[92%] h-2.5 rounded-b-lg bg-[#E4E4E7] border-x border-b border-[#D4D4D8]" />

                        {site.profile.heroCaption && (
                          <p
                            style={{ color: palette.muted }}
                            className="mt-3 text-xs text-center"
                          >
                            {site.profile.heroCaption}
                          </p>
                        )}

                        {/* Overlapping Dark Mobile Preview Frame */}
                        {!isMobile && !isEmbeddedPreview && (
                          <div className="hidden sm:block absolute -right-2 bottom-1 w-[132px] rounded-[20px] border-[4px] border-[#111827] bg-[#0B1215] overflow-hidden shadow-md">
                            <div className="relative h-[225px] p-3 flex flex-col justify-between">
                              <ResilientImage
                                src={site.profile.heroImageUrl}
                                alt={`${site.profile.name} mobile view`}
                                fallbackTitle={site.profile.name}
                                fit={heroFit}
                                focal={heroFocal}
                                className="absolute inset-0 w-full h-full opacity-50"
                              />
                              <div
                                aria-hidden="true"
                                className="absolute inset-0 bg-gradient-to-b from-[#071014]/90 via-[#071014]/70 to-[#071014]/90"
                              />
                              <div className="relative z-10 flex items-center justify-between text-[9px] text-white font-semibold">
                                <span className="truncate">{site.profile.name.split(' ')[0]}</span>
                                <span className="w-3 h-0.5 bg-white/70 rounded" />
                              </div>
                              <div className="relative z-10 my-auto">
                                <p className="text-xs font-bold leading-snug text-white">
                                  Grow Your Business{' '}
                                  <span style={{ color: palette.accent }}>Online</span>
                                </p>
                                <span
                                  style={{ backgroundColor: palette.accent, color: palette.accentText }}
                                  className="mt-2 inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[8px] font-semibold"
                                >
                                  <span>Explore More</span>
                                  <ArrowRight className="w-2 h-2" strokeWidth={2} />
                                </span>
                              </div>
                              <div className="relative z-10 h-14 rounded-lg overflow-hidden border border-white/15">
                                <ResilientImage
                                  src={site.profile.heroImageUrl}
                                  alt="Mobile preview visual"
                                  fallbackTitle={site.profile.name}
                                  fit={heroFit}
                                  focal={heroFocal}
                                  className="w-full h-full"
                                />
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {heroLayout === 'banner' && safeHeroImage && (
                  <HeroImageFrame
                    src={safeHeroImage}
                    alt={`${site.profile.name} banner`}
                    caption={site.profile.heroCaption}
                    aspect={heroAspect}
                    fit={heroFit}
                    focal={heroFocal}
                    cardStyle={cardStyle}
                    borderColor={palette.border}
                    mutedColor={palette.muted}
                    className="mt-10"
                  />
                )}
              </>
            )}

            {/* Feature Strip Directly Below Hero (configurable 1-4 columns) */}
            <div
              id="agency-services"
              className={cn(
                'grid gap-4 mt-12',
                getResponsiveGridColsClass(site.theme.gridColumns, 4, isMobile)
              )}
            >
              {site.items.map((item) => {
                const IconComp = SERVICE_ICONS[item.iconName ?? 'Globe'] ?? Globe;
                return (
                  <article
                    key={item.id}
                    style={cardStyle}
                    className="border p-5 flex flex-col items-center text-center transition-colors duration-150"
                  >
                    <div
                      style={{
                        backgroundColor: `${palette.accent}1A`,
                        color: palette.accent,
                      }}
                      className="w-11 h-11 rounded-xl flex items-center justify-center mb-3.5"
                    >
                      <IconComp className="w-5 h-5" strokeWidth={1.6} />
                    </div>
                    <h2
                      style={headingStyle}
                      className="text-sm font-bold tracking-tight"
                    >
                      {item.title}
                    </h2>
                    <p
                      style={{ color: palette.muted }}
                      className="text-xs leading-relaxed mt-1.5"
                    >
                      {item.summary}
                    </p>
                  </article>
                );
              })}
            </div>
          </section>

          <CustomSectionsRenderer
            sections={site.customSections}
            placement="before-items"
            palette={palette}
            isMobile={isMobile}
            maxWidthClass="max-w-6xl"
          />

          <CustomSectionsRenderer
            sections={site.customSections}
            placement="after-items"
            palette={palette}
            isMobile={isMobile}
            maxWidthClass="max-w-6xl"
          />

          {/* About & Client Proof Section */}
          <section
            id="agency-about"
            style={{ borderColor: palette.border }}
            className={cn(
              'relative z-10 border-t',
              isMobile ? 'px-5 py-12' : 'px-8 md:px-12 py-16'
            )}
          >
            <div
              className={cn(
                'max-w-6xl mx-auto grid gap-10 items-start',
                isMobile ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-12'
              )}
            >
              <div className={cn(isMobile ? '' : 'lg:col-span-5')}>
                <p style={{ color: palette.accent }} className="text-xs font-semibold mb-2">
                  About {site.profile.name}
                </p>
                <h2
                  style={headingStyle}
                  className="text-2xl font-bold tracking-tight leading-snug"
                >
                  Built for speed, clarity, and measurable local growth.
                </h2>
                <p
                  style={{ color: palette.muted }}
                  className="mt-4 text-sm leading-[1.7]"
                >
                  {site.profile.bio}
                </p>
                <p
                  style={{ color: palette.subtle }}
                  className="mt-4 text-xs inline-flex items-center gap-1.5"
                >
                  <MapPin className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} />
                  <span>{site.profile.location}</span>
                </p>
              </div>

              <div className={cn('space-y-4', isMobile ? '' : 'lg:col-span-7')}>
                {site.testimonials.length > 0 ? (
                  <div
                    className={cn(
                      'grid gap-4',
                      isMobile ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'
                    )}
                  >
                    {site.testimonials.map((review) => (
                      <blockquote
                        key={review.id}
                        style={cardStyle}
                        className="border p-6 flex flex-col justify-between gap-4"
                      >
                        <p
                          style={{ color: palette.text }}
                          className="text-sm leading-relaxed"
                        >
                          “{review.quote}”
                        </p>
                        <div>
                          <p
                            style={{ color: palette.text }}
                            className="text-xs font-semibold"
                          >
                            {review.author}
                          </p>
                          <p style={{ color: palette.subtle }} className="text-xs mt-0.5">
                            {review.role}
                          </p>
                        </div>
                      </blockquote>
                    ))}
                  </div>
                ) : (
                  <div style={cardStyle} className="border p-6">
                    <p style={{ color: palette.muted }} className="text-sm leading-relaxed">
                      Direct collaboration from discovery through launch. Reach out below to
                      discuss your website, e-commerce storefront, or marketing campaign.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </section>

          <CustomSectionsRenderer
            sections={site.customSections}
            placement="before-contact"
            palette={palette}
            isMobile={isMobile}
            maxWidthClass="max-w-6xl"
          />

          {/* Studio Contact & WhatsApp Lead Capture */}
          <section
            id="agency-contact"
            style={{ borderColor: palette.border, backgroundColor: palette.surface }}
            className={cn(
              'relative z-10 border-t',
              isMobile ? 'px-5 py-12' : 'px-8 md:px-12 py-16'
            )}
          >
            <div
              className={cn(
                'max-w-6xl mx-auto grid gap-10 items-start',
                isMobile ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-12'
              )}
            >
              <div className={cn(isMobile ? '' : 'lg:col-span-5')}>
                <h2 style={headingStyle} className="text-2xl font-bold tracking-tight">
                  Let&apos;s grow your business together.
                </h2>
                <p style={{ color: palette.muted }} className="mt-3 text-sm leading-relaxed">
                  Tell us about your project timeline and goals. Enquiries go straight to{' '}
                  <span style={{ color: palette.text }} className="font-medium">
                    {site.profile.emailPublic}
                  </span>
                  , or message us directly on WhatsApp.
                </p>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <a
                    href={directWhatsappUrl}
                    target="_blank"
                    rel="noreferrer"
                    onClick={() => onWhatsAppClick?.()}
                    style={primaryButtonStyle}
                    className="h-10 px-5 text-xs font-semibold inline-flex items-center gap-2 border transition-opacity hover:opacity-90"
                  >
                    <MessageCircle className="w-4 h-4" strokeWidth={1.6} />
                    <span>Chat on WhatsApp</span>
                  </a>
                </div>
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
                    <div className="flex items-center gap-2 text-sm font-semibold" style={{ color: palette.accent }}>
                      <Check className="w-4 h-4" strokeWidth={2} />
                      <span>
                        Enquiry sent to {site.profile.name}
                        {web3FormsDelivered ? ' · Delivered via Web3Forms' : ''}
                      </span>
                    </div>
                    <p style={{ color: palette.muted }} className="text-xs">
                      {web3FormsDelivered
                        ? 'Your message was saved and emailed directly via Web3Forms.'
                        : 'Thank you for reaching out. We will respond shortly.'}
                    </p>
                    <button
                      type="button"
                      onClick={() => setFormSubmitted(false)}
                      style={{ color: palette.text }}
                      className="text-xs font-medium underline underline-offset-4 pt-1"
                    >
                      Send another message
                    </button>
                  </div>
                ) : (
                  <form
                    onSubmit={handleEnquirySubmit}
                    style={{
                      backgroundColor: palette.bg,
                      borderColor: palette.border,
                      borderRadius: palette.cardRadius,
                    }}
                    className="border p-6 space-y-4"
                    noValidate
                  >
                    <div className={cn('grid gap-4', isMobile ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2')}>
                      <div>
                        <label
                          htmlFor={`agency-name-${site.slug}`}
                          style={{ color: palette.muted }}
                          className="block text-xs font-medium mb-1.5"
                        >
                          Your name
                        </label>
                        <input
                          id={`agency-name-${site.slug}`}
                          type="text"
                          value={senderName}
                          onChange={(e) => setSenderName(e.target.value)}
                          placeholder="Arjun Menon"
                          style={inputStyle}
                          className="w-full h-10 px-3 text-sm border focus:outline-none"
                        />
                        {formErrors.senderName && (
                          <p className="text-xs text-[#B91C1C] mt-1">{formErrors.senderName}</p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor={`agency-email-${site.slug}`}
                          style={{ color: palette.muted }}
                          className="block text-xs font-medium mb-1.5"
                        >
                          Email address
                        </label>
                        <input
                          id={`agency-email-${site.slug}`}
                          type="email"
                          value={senderEmail}
                          onChange={(e) => setSenderEmail(e.target.value)}
                          placeholder="arjun@company.in"
                          style={inputStyle}
                          className="w-full h-10 px-3 text-sm border focus:outline-none"
                        />
                        {formErrors.senderEmail && (
                          <p className="text-xs text-[#B91C1C] mt-1">{formErrors.senderEmail}</p>
                        )}
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor={`agency-message-${site.slug}`}
                        style={{ color: palette.muted }}
                        className="block text-xs font-medium mb-1.5"
                      >
                        Project details
                      </label>
                      <textarea
                        id={`agency-message-${site.slug}`}
                        rows={3}
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder="Tell us about the website or campaign you want to launch..."
                        style={inputStyle}
                        className="w-full p-3 text-sm border focus:outline-none resize-y"
                      />
                      {formErrors.message && (
                        <p className="text-xs text-[#B91C1C] mt-1">{formErrors.message}</p>
                      )}
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      style={primaryButtonStyle}
                      className="h-10 px-6 text-sm font-semibold border transition-opacity duration-150 hover:opacity-90 disabled:opacity-50"
                    >
                      {submitting ? 'Sending...' : 'Send enquiry'}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </section>
        </div>
      )}

      {/* TEMPLATE 5: GRAPHIC DESIGNER EXHIBITION PORTFOLIO */}
      {site.template === 'designer' && (
        <GraphicDesignerTemplate
          site={site}
          palette={palette}
          scrollAnimation={scrollAnimation}
          isMobile={isMobile}
          isEmbeddedPreview={isEmbeddedPreview}
          initials={initials}
          hasCustomLogo={hasCustomLogo}
          directWhatsappUrl={directWhatsappUrl}
          onWhatsAppClick={onWhatsAppClick}
          senderName={senderName}
          senderEmail={senderEmail}
          message={message}
          formErrors={formErrors}
          formSubmitted={formSubmitted}
          web3FormsDelivered={web3FormsDelivered}
          submitting={submitting}
          onChangeSenderName={setSenderName}
          onChangeSenderEmail={setSenderEmail}
          onChangeMessage={setMessage}
          onResetFormSubmitted={() => setFormSubmitted(false)}
          onSubmitEnquiry={handleEnquirySubmit}
        />
      )}

      {/* TEMPLATE 6: FINE JEWELRY BOUTIQUE */}
      {site.template === 'jewelry' && (
        <LuxuryJewelryTemplate
          site={site}
          palette={palette}
          scrollAnimation={scrollAnimation}
          isMobile={isMobile}
          isEmbeddedPreview={isEmbeddedPreview}
          initials={initials}
          hasCustomLogo={hasCustomLogo}
          directWhatsappUrl={directWhatsappUrl}
          onWhatsAppClick={onWhatsAppClick}
          cartCount={cartCount}
          onAddToCart={addToCart}
          onOpenCart={() => setCartOpen(true)}
          senderName={senderName}
          senderEmail={senderEmail}
          message={message}
          formErrors={formErrors}
          formSubmitted={formSubmitted}
          web3FormsDelivered={web3FormsDelivered}
          submitting={submitting}
          onChangeSenderName={setSenderName}
          onChangeSenderEmail={setSenderEmail}
          onChangeMessage={setMessage}
          onResetFormSubmitted={() => setFormSubmitted(false)}
          onSubmitEnquiry={handleEnquirySubmit}
        />
      )}

      {/* TEMPLATE 7: DIGITAL MARKETING FREELANCER */}
      {site.template === 'marketer' && (
        <DigitalMarketerTemplate
          site={site}
          palette={palette}
          scrollAnimation={scrollAnimation}
          isMobile={isMobile}
          isEmbeddedPreview={isEmbeddedPreview}
          initials={initials}
          hasCustomLogo={hasCustomLogo}
          directWhatsappUrl={directWhatsappUrl}
          onWhatsAppClick={onWhatsAppClick}
          cartCount={cartCount}
          onAddToCart={addToCart}
          onOpenCart={() => setCartOpen(true)}
          senderName={senderName}
          senderEmail={senderEmail}
          message={message}
          formErrors={formErrors}
          formSubmitted={formSubmitted}
          web3FormsDelivered={web3FormsDelivered}
          submitting={submitting}
          onChangeSenderName={setSenderName}
          onChangeSenderEmail={setSenderEmail}
          onChangeMessage={setMessage}
          onResetFormSubmitted={() => setFormSubmitted(false)}
          onSubmitEnquiry={handleEnquirySubmit}
        />
      )}

      {/* TEMPLATE 8: UNIVERSAL ALL-PURPOSE */}
      {site.template === 'universal' && (
        <UniversalTemplate
          site={site}
          palette={palette}
          scrollAnimation={scrollAnimation}
          isMobile={isMobile}
          isEmbeddedPreview={isEmbeddedPreview}
          initials={initials}
          hasCustomLogo={hasCustomLogo}
          directWhatsappUrl={directWhatsappUrl}
          onWhatsAppClick={onWhatsAppClick}
          cartCount={cartCount}
          onAddToCart={addToCart}
          onOpenCart={() => setCartOpen(true)}
          senderName={senderName}
          senderEmail={senderEmail}
          message={message}
          formErrors={formErrors}
          formSubmitted={formSubmitted}
          web3FormsDelivered={web3FormsDelivered}
          submitting={submitting}
          onChangeSenderName={setSenderName}
          onChangeSenderEmail={setSenderEmail}
          onChangeMessage={setMessage}
          onResetFormSubmitted={() => setFormSubmitted(false)}
          onSubmitEnquiry={handleEnquirySubmit}
        />
      )}

      {/* TEMPLATE 9: CAFE & KITCHEN */}
      {site.template === 'restaurant' && (
        <RestaurantTemplate
          site={site}
          palette={palette}
          scrollAnimation={scrollAnimation}
          isMobile={isMobile}
          isEmbeddedPreview={isEmbeddedPreview}
          initials={initials}
          hasCustomLogo={hasCustomLogo}
          directWhatsappUrl={directWhatsappUrl}
          onWhatsAppClick={onWhatsAppClick}
          cartCount={cartCount}
          onAddToCart={addToCart}
          onOpenCart={() => setCartOpen(true)}
          senderName={senderName}
          senderEmail={senderEmail}
          message={message}
          formErrors={formErrors}
          formSubmitted={formSubmitted}
          web3FormsDelivered={web3FormsDelivered}
          submitting={submitting}
          onChangeSenderName={setSenderName}
          onChangeSenderEmail={setSenderEmail}
          onChangeMessage={setMessage}
          onResetFormSubmitted={() => setFormSubmitted(false)}
          onSubmitEnquiry={handleEnquirySubmit}
        />
      )}

      {/* TEMPLATE 10: FITNESS & COACHING */}
      {site.template === 'coach' && (
        <CoachTemplate
          site={site}
          palette={palette}
          scrollAnimation={scrollAnimation}
          isMobile={isMobile}
          isEmbeddedPreview={isEmbeddedPreview}
          initials={initials}
          hasCustomLogo={hasCustomLogo}
          directWhatsappUrl={directWhatsappUrl}
          onWhatsAppClick={onWhatsAppClick}
          cartCount={cartCount}
          onAddToCart={addToCart}
          onOpenCart={() => setCartOpen(true)}
          senderName={senderName}
          senderEmail={senderEmail}
          message={message}
          formErrors={formErrors}
          formSubmitted={formSubmitted}
          web3FormsDelivered={web3FormsDelivered}
          submitting={submitting}
          onChangeSenderName={setSenderName}
          onChangeSenderEmail={setSenderEmail}
          onChangeMessage={setMessage}
          onResetFormSubmitted={() => setFormSubmitted(false)}
          onSubmitEnquiry={handleEnquirySubmit}
        />
      )}

      {/* SHARED WHATSAPP CHECKOUT CART DRAWER (Mini Store, Jewelry, Cafe & Universal) */}
      {(site.template === 'ecommerce' ||
        site.template === 'jewelry' ||
        site.template === 'restaurant' ||
        site.template === 'universal') && (
        <SlideOverSheet
          open={cartOpen}
          onClose={() => setCartOpen(false)}
          title="Order Summary"
          subtitle={`Direct WhatsApp checkout with ${site.profile.name}`}
        >
          {cart.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-sm text-[#52525B]">Your bag is currently empty.</p>
              <p className="text-xs text-[#71717A] mt-1">
                Add items from the catalog to compile a WhatsApp order.
              </p>
            </div>
          ) : (
            <div className="flex flex-col h-full justify-between gap-6">
              <div className="divide-y divide-[#E4E4E7]">
                {cart.map((entry) => (
                  <div key={entry.item.id} className="py-4 flex items-start justify-between gap-4">
                    <div>
                      <p className="text-sm font-medium text-[#18181B]">{entry.item.title}</p>
                      <p className="text-xs font-mono tabular-nums text-[#71717A] mt-0.5">
                        {formatINR(entry.item.priceInr ?? 0)} × {entry.quantity}
                      </p>
                      <div className="flex items-center gap-2 mt-2">
                        <button
                          type="button"
                          aria-label={`Remove one ${entry.item.title}`}
                          onClick={() => updateCartQty(entry.item.id, -1)}
                          className="w-7 h-7 rounded-md border border-[#E4E4E7] inline-flex items-center justify-center text-[#18181B]"
                        >
                          <Minus className="w-3 h-3" strokeWidth={1.5} />
                        </button>
                        <span className="text-xs font-mono tabular-nums w-5 text-center text-[#18181B]">
                          {entry.quantity}
                        </span>
                        <button
                          type="button"
                          aria-label={`Add one ${entry.item.title}`}
                          onClick={() => updateCartQty(entry.item.id, 1)}
                          className="w-7 h-7 rounded-md border border-[#E4E4E7] inline-flex items-center justify-center text-[#18181B]"
                        >
                          <Plus className="w-3 h-3" strokeWidth={1.5} />
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete ${entry.item.title} from bag`}
                          onClick={() => updateCartQty(entry.item.id, -entry.quantity)}
                          className="ml-2 text-[#71717A] hover:text-[#B91C1C]"
                        >
                          <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                        </button>
                      </div>
                    </div>
                    <p className="text-sm font-mono font-medium tabular-nums text-[#18181B]">
                      {formatINR((entry.item.priceInr ?? 0) * entry.quantity)}
                    </p>
                  </div>
                ))}
              </div>

              <div className="border-t border-[#E4E4E7] pt-5 space-y-4">
                <div>
                  <label
                    htmlFor="wa-delivery-note"
                    className="block text-xs font-medium text-[#52525B] mb-1.5"
                  >
                    Delivery city or note (optional)
                  </label>
                  <input
                    id="wa-delivery-note"
                    type="text"
                    value={deliveryNote}
                    onChange={(e) => setDeliveryNote(e.target.value)}
                    placeholder="e.g., Kochi 682001 · UPI payment preferred"
                    className="w-full h-10 rounded-lg border border-[#E4E4E7] px-3 text-sm text-[#18181B] focus:border-[#18181B] focus:outline-none"
                  />
                </div>

                <div className="flex items-baseline justify-between">
                  <span className="text-sm text-[#52525B]">Estimated total</span>
                  <span className="text-lg font-mono font-semibold tabular-nums text-[#18181B]">
                    {formatINR(cartTotal)}
                  </span>
                </div>

                <a
                  href={whatsappOrderUrl}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => onWhatsAppClick?.()}
                  style={primaryButtonStyle}
                  className="w-full h-11 text-sm font-medium inline-flex items-center justify-center gap-2 border transition-opacity duration-150 hover:opacity-90"
                >
                  <MessageCircle className="w-4 h-4" strokeWidth={1.5} />
                  <span>Order on WhatsApp ({formatINR(cartTotal)})</span>
                </a>
              </div>
            </div>
          )}
        </SlideOverSheet>
      )}

      {/* GLOBAL FOOTER & SEO BACKLINK ENGINE (Free Plan Only) */}
      {site.plan === 'free' && (
        <footer
          data-testid="webixo-global-footer"
          style={{ borderColor: palette.border }}
          className={cn(
            'border-t py-6 text-xs',
            isMobile ? 'px-5' : 'px-8 md:px-12'
          )}
        >
          <div className="max-w-5xl mx-auto flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <p style={{ color: palette.subtle }}>{platformConfig.footerPrefix}</p>
            <a
              href={safeFooterUrl}
              rel={platformConfig.linkRel}
              target="_blank"
              style={{ color: palette.muted }}
              className="font-medium underline-offset-4 hover:underline transition-colors duration-150"
            >
              {anchorText}
            </a>
          </div>
        </footer>
      )}
    </div>
  );
}
