import type {
  ButtonRadiusOption,
  CardRadiusOption,
  CartItem,
  CustomFontFamily,
  CustomSection,
  CustomSectionColumn,
  GridColumnsOption,
  HeroAspectOption,
  HeroFitOption,
  HeroFocalOption,
  HeroLayoutOption,
  LogoShapeOption,
  LogoSizeOption,
  ScrollAnimationStyle,
  SiteDocument,
  SiteItem,
  SiteTheme,
  TemplateType,
  ThemeMode,
} from '../types/webixo';

export const SLUG_REGEX = /^[a-z0-9][a-z0-9-]{0,58}[a-z0-9]$/;
export const HEX_COLOR_REGEX = /^#[0-9a-fA-F]{6}$/;
export const WEB3FORMS_KEY_REGEX = /^[a-zA-Z0-9-]{20,64}$/;
export const MIN_PUBLISH_WORDS = 150;
export const MIN_META_TITLE_LEN = 10;
export const MIN_META_DESC_LEN = 40;

export const ALLOWED_FONTS: readonly CustomFontFamily[] = [
  'Plus Jakarta Sans',
  'DM Sans',
  'Manrope',
  'Outfit',
  'Source Serif 4',
  'Playfair Display',
  'Lora',
  'JetBrains Mono',
] as const;

export interface TemplateCatalogEntry {
  id: TemplateType;
  label: string;
  shortLabel: string;
  demoSlug: string;
  audience: string;
  colorName: string;
  defaultMode: ThemeMode;
  defaultAccent: string;
  defaultFont: 'sans' | 'serif';
  defaultHeadingFont: CustomFontFamily;
  defaultBodyFont: CustomFontFamily;
  defaultScrollAnimation: ScrollAnimationStyle;
  motionLabel: string;
}

export const TEMPLATE_CATALOG: readonly TemplateCatalogEntry[] = [
  {
    id: 'universal',
    label: 'Universal All-Purpose',
    shortLabel: 'Universal',
    demoSlug: 'aravind-works',
    audience: 'Works for any business, brand, studio, consultant, or startup',
    colorName: 'Nordic Slate & Cobalt',
    defaultMode: 'slate',
    defaultAccent: '#1D4ED8',
    defaultFont: 'sans',
    defaultHeadingFont: 'Plus Jakarta Sans',
    defaultBodyFont: 'DM Sans',
    defaultScrollAnimation: 'rise',
    motionLabel: 'Rise on scroll',
  },
  {
    id: 'jewelry',
    label: 'Fine Jewelry Boutique',
    shortLabel: 'Jewelry',
    demoSlug: 'zara-jewels',
    audience: 'Gold, diamond, bridal & handcrafted jewelry stores with WhatsApp bag',
    colorName: 'Champagne Ivory & Gold',
    defaultMode: 'champagne',
    defaultAccent: '#9A6B2F',
    defaultFont: 'serif',
    defaultHeadingFont: 'Playfair Display',
    defaultBodyFont: 'Plus Jakarta Sans',
    defaultScrollAnimation: 'curtain',
    motionLabel: 'Luxury curtain',
  },
  {
    id: 'marketer',
    label: 'Digital Marketer',
    shortLabel: 'Marketer',
    demoSlug: 'sinan-growth',
    audience: 'Freelance SEO, Meta Ads, Google Ads & performance growth consultants',
    colorName: 'Signal Navy & Amber',
    defaultMode: 'navy',
    defaultAccent: '#F59E0B',
    defaultFont: 'sans',
    defaultHeadingFont: 'Outfit',
    defaultBodyFont: 'Plus Jakarta Sans',
    defaultScrollAnimation: 'slide',
    motionLabel: 'Horizontal slide',
  },
  {
    id: 'designer',
    label: 'Graphic Designer',
    shortLabel: 'Designer',
    demoSlug: 'kiran-varma',
    audience: 'Graphic designers, brand directors, illustrators & visual studios',
    colorName: 'Gallery Obsidian & Vermilion',
    defaultMode: 'obsidian',
    defaultAccent: '#EA380C',
    defaultFont: 'sans',
    defaultHeadingFont: 'Outfit',
    defaultBodyFont: 'Plus Jakarta Sans',
    defaultScrollAnimation: 'rise',
    motionLabel: 'Gallery rise',
  },
  {
    id: 'restaurant',
    label: 'Cafe & Kitchen',
    shortLabel: 'Cafe & Food',
    demoSlug: 'malabar-roast',
    audience: 'Cafes, bakeries, cloud kitchens & specialty dining with menu filters',
    colorName: 'Terracotta Linen & Espresso',
    defaultMode: 'terracotta',
    defaultAccent: '#B45309',
    defaultFont: 'serif',
    defaultHeadingFont: 'Lora',
    defaultBodyFont: 'DM Sans',
    defaultScrollAnimation: 'none',
    motionLabel: 'Static crisp',
  },
  {
    id: 'coach',
    label: 'Fitness & Coaching',
    shortLabel: 'Coach & Gym',
    demoSlug: 'vikram-athletics',
    audience: 'Personal trainers, strength labs, yoga coaches & performance academies',
    colorName: 'Carbon Charcoal & Crimson',
    defaultMode: 'crimson',
    defaultAccent: '#DC2626',
    defaultFont: 'sans',
    defaultHeadingFont: 'Outfit',
    defaultBodyFont: 'Manrope',
    defaultScrollAnimation: 'zoom',
    motionLabel: 'Scale zoom',
  },
  {
    id: 'agency',
    label: 'Studio & Agency',
    shortLabel: 'Agency',
    demoSlug: 'webvk-studio',
    audience: 'Web studios, creative agencies & full-service digital teams',
    colorName: 'Fresh Mint & Emerald',
    defaultMode: 'emerald',
    defaultAccent: '#16A34A',
    defaultFont: 'sans',
    defaultHeadingFont: 'Plus Jakarta Sans',
    defaultBodyFont: 'Plus Jakarta Sans',
    defaultScrollAnimation: 'none',
    motionLabel: 'Static crisp',
  },
  {
    id: 'ecommerce',
    label: 'Mini E-Commerce',
    shortLabel: 'Mini Store',
    demoSlug: 'kora-objects',
    audience: 'Small-batch sellers & D2C shops with direct INR WhatsApp checkout',
    colorName: 'Pure Chalk & Ink',
    defaultMode: 'light',
    defaultAccent: '#18181B',
    defaultFont: 'sans',
    defaultHeadingFont: 'Plus Jakarta Sans',
    defaultBodyFont: 'Plus Jakarta Sans',
    defaultScrollAnimation: 'none',
    motionLabel: 'Static crisp',
  },
  {
    id: 'business',
    label: 'Minimal Business',
    shortLabel: 'Business',
    demoSlug: 'studio-kalarikkal',
    audience: 'Local practices, architecture studios, clinics & service firms',
    colorName: 'Warm Stone & Espresso',
    defaultMode: 'warm',
    defaultAccent: '#18181B',
    defaultFont: 'serif',
    defaultHeadingFont: 'Source Serif 4',
    defaultBodyFont: 'Source Serif 4',
    defaultScrollAnimation: 'none',
    motionLabel: 'Static crisp',
  },
  {
    id: 'portfolio',
    label: 'Minimal Portfolio',
    shortLabel: 'Portfolio',
    demoSlug: 'ananya-menon',
    audience: 'Freelancers, writers, engineers & independent creators',
    colorName: 'Swiss White & Ink',
    defaultMode: 'light',
    defaultAccent: '#18181B',
    defaultFont: 'sans',
    defaultHeadingFont: 'Plus Jakarta Sans',
    defaultBodyFont: 'Plus Jakarta Sans',
    defaultScrollAnimation: 'none',
    motionLabel: 'Static crisp',
  },
] as const;

export const ALLOWED_TEMPLATE_TYPES: readonly TemplateType[] = TEMPLATE_CATALOG.map((t) => t.id);

export const ALLOWED_SCROLL_ANIMATIONS: readonly ScrollAnimationStyle[] = [
  'none',
  'rise',
  'curtain',
  'slide',
  'zoom',
] as const;

export function getTemplateCatalogEntry(template: TemplateType): TemplateCatalogEntry {
  return TEMPLATE_CATALOG.find((entry) => entry.id === template) ?? TEMPLATE_CATALOG[0];
}

export function resolveSiteScrollAnimation(
  template: TemplateType,
  explicit?: ScrollAnimationStyle
): ScrollAnimationStyle {
  if (explicit && ALLOWED_SCROLL_ANIMATIONS.includes(explicit)) {
    return explicit;
  }
  return getTemplateCatalogEntry(template).defaultScrollAnimation;
}

export function isValidHexColor(value: string | undefined): value is string {
  return typeof value === 'string' && HEX_COLOR_REGEX.test(value.trim());
}

export function sanitizeHexColor(value: string | undefined, fallback: string): string {
  return isValidHexColor(value) ? value.trim().toUpperCase() : fallback;
}

export function isSafeExternalUrl(url: string | undefined): boolean {
  if (!url || !url.trim()) return true;
  const trimmed = url.trim();
  if (trimmed.startsWith('/')) return !trimmed.startsWith('//');
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function sanitizeExternalUrl(url: string | undefined): string {
  if (!url) return '';
  const trimmed = url.trim();
  return isSafeExternalUrl(trimmed) ? trimmed : '';
}

export function isSafeImageSrc(src: string | undefined): boolean {
  if (!src || !src.trim()) return true;
  const trimmed = src.trim();
  if (trimmed.startsWith('/')) return !trimmed.startsWith('//');
  if (
    /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i.test(trimmed) &&
    trimmed.length <= 250_000
  ) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function sanitizeImageSrc(src: string | undefined): string {
  if (!src) return '';
  const trimmed = src.trim();
  return isSafeImageSrc(trimmed) ? trimmed : '';
}

export function isValidWeb3FormsKey(key: string | undefined): boolean {
  if (!key || !key.trim()) return false;
  return WEB3FORMS_KEY_REGEX.test(key.trim());
}

export function sanitizeWeb3FormsKey(key: string | undefined): string {
  if (!key) return '';
  const trimmed = key.trim();
  return WEB3FORMS_KEY_REGEX.test(trimmed) ? trimmed : '';
}

export function buildWeb3FormsPayload(input: {
  accessKey: string;
  siteName: string;
  senderName: string;
  senderEmail: string;
  message: string;
}): Record<string, string | boolean> {
  return {
    access_key: sanitizeWeb3FormsKey(input.accessKey),
    subject: `New enquiry from ${input.siteName} (Webixo)`,
    from_name: input.siteName.trim().slice(0, 80) || 'Webixo Website',
    name: input.senderName.trim().slice(0, 100),
    email: input.senderEmail.trim().slice(0, 160),
    message: input.message.trim().slice(0, 2000),
    botcheck: false,
  };
}

function relativeLuminance(hex: string): number {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const toLinear = (c: number) =>
    c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

export function computeContrastRatio(hexA: string, hexB: string): number {
  if (!isValidHexColor(hexA) || !isValidHexColor(hexB)) return 1;
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2));
}

export function getFontStack(font: CustomFontFamily): string {
  if (font === 'Source Serif 4' || font === 'Playfair Display' || font === 'Lora') {
    return `"${font}", Georgia, Cambria, serif`;
  }
  if (font === 'JetBrains Mono') {
    return `"JetBrains Mono", ui-monospace, SFMono-Regular, monospace`;
  }
  return `"${font}", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
}

export function getCardRadiusPx(option: CardRadiusOption | undefined): string {
  switch (option) {
    case 'none':
      return '0px';
    case 'sm':
      return '6px';
    case 'xl':
      return '20px';
    case 'md':
    default:
      return '12px';
  }
}

export function getButtonRadiusPx(option: ButtonRadiusOption | undefined): string {
  switch (option) {
    case 'none':
      return '0px';
    case 'sm':
      return '6px';
    case 'full':
      return '9999px';
    case 'md':
    default:
      return '8px';
  }
}

export function getLogoRadiusPx(option: LogoShapeOption | undefined): string {
  switch (option) {
    case 'square':
      return '0px';
    case 'circle':
      return '9999px';
    case 'rounded':
    default:
      return '10px';
  }
}

export function getLogoSizePx(option: LogoSizeOption | undefined): number {
  switch (option) {
    case 'sm':
      return 34;
    case 'lg':
      return 56;
    case 'md':
    default:
      return 44;
  }
}

export interface ResolvedThemePalette {
  bg: string;
  surface: string;
  text: string;
  muted: string;
  subtle: string;
  border: string;
  accent: string;
  accentText: string;
  headingFontStack: string;
  bodyFontStack: string;
  cardRadius: string;
  buttonRadius: string;
  logoRadius: string;
  logoSizePx: number;
}

export function resolveSiteThemePalette(theme: SiteTheme): ResolvedThemePalette {
  let bg = '#FFFFFF';
  let surface = '#FAFAFA';
  let text = '#18181B';
  let muted = '#52525B';
  let subtle = '#71717A';
  let border = '#E4E4E7';

  if (theme.mode === 'dark') {
    bg = '#111113';
    surface = '#18181B';
    text = '#FAFAFA';
    muted = '#A1A1AA';
    subtle = '#71717A';
    border = '#27272A';
  } else if (theme.mode === 'warm') {
    bg = '#FAF8F5';
    surface = '#F4F0E8';
    text = '#1C1917';
    muted = '#57534E';
    subtle = '#78716C';
    border = '#E6E0D6';
  } else if (theme.mode === 'emerald') {
    bg = '#FFFFFF';
    surface = '#F6FCF8';
    text = '#0F172A';
    muted = '#475569';
    subtle = '#64748B';
    border = '#DFECE4';
  } else if (theme.mode === 'obsidian') {
    bg = '#09090B';
    surface = '#131316';
    text = '#FAFAFA';
    muted = '#A1A1AA';
    subtle = '#71717A';
    border = '#27272A';
  } else if (theme.mode === 'slate') {
    bg = '#F8FAFC';
    surface = '#FFFFFF';
    text = '#0F172A';
    muted = '#475569';
    subtle = '#64748B';
    border = '#E2E8F0';
  } else if (theme.mode === 'champagne') {
    bg = '#FBF8F3';
    surface = '#F3ECE1';
    text = '#1F1812';
    muted = '#5C4F42';
    subtle = '#7C6D5E';
    border = '#E6DAC8';
  } else if (theme.mode === 'navy') {
    bg = '#0B1220';
    surface = '#131D31';
    text = '#F8FAFC';
    muted = '#94A3B8';
    subtle = '#64748B';
    border = '#1E293B';
  } else if (theme.mode === 'terracotta') {
    bg = '#FAF6F1';
    surface = '#F2E9DE';
    text = '#231A14';
    muted = '#5E4B3E';
    subtle = '#7F6A5B';
    border = '#E5D8C8';
  } else if (theme.mode === 'crimson') {
    bg = '#121215';
    surface = '#1B1B20';
    text = '#FAFAFA';
    muted = '#A1A1AA';
    subtle = '#71717A';
    border = '#27272F';
  } else if (theme.mode === 'custom') {
    bg = sanitizeHexColor(theme.bgColor, '#FFFFFF');
    surface = sanitizeHexColor(theme.surfaceColor, '#FAFAFA');
    text = sanitizeHexColor(theme.textColor, '#18181B');
    border = sanitizeHexColor(theme.borderColor, '#E4E4E7');
    const isDarkCustom = relativeLuminance(bg) < 0.25;
    muted = isDarkCustom ? '#A1A1AA' : '#52525B';
    subtle = isDarkCustom ? '#71717A' : '#71717A';
  }

  const defaultAccentByMode: Record<ThemeMode, string> = {
    light: '#18181B',
    warm: '#18181B',
    emerald: '#16A34A',
    obsidian: '#EA380C',
    slate: '#1D4ED8',
    champagne: '#9A6B2F',
    navy: '#F59E0B',
    terracotta: '#B45309',
    crimson: '#DC2626',
    dark: '#2563EB',
    custom: '#18181B',
  };
  const defaultAccent = defaultAccentByMode[theme.mode] ?? '#18181B';
  const accent = sanitizeHexColor(theme.accent, defaultAccent);
  const accentText = computeContrastRatio(accent, '#FFFFFF') >= 3.0 ? '#FFFFFF' : '#0F172A';

  const defaultFont: CustomFontFamily =
    theme.font === 'serif' ? 'Source Serif 4' : 'Plus Jakarta Sans';
  const headingFont =
    theme.headingFont && ALLOWED_FONTS.includes(theme.headingFont)
      ? theme.headingFont
      : defaultFont;
  const bodyFont =
    theme.bodyFont && ALLOWED_FONTS.includes(theme.bodyFont) ? theme.bodyFont : defaultFont;

  return {
    bg,
    surface,
    text,
    muted,
    subtle,
    border,
    accent,
    accentText,
    headingFontStack: getFontStack(headingFont),
    bodyFontStack: getFontStack(bodyFont),
    cardRadius: getCardRadiusPx(theme.cardRadius),
    buttonRadius: getButtonRadiusPx(theme.buttonRadius),
    logoRadius: getLogoRadiusPx(theme.logoShape),
    logoSizePx: getLogoSizePx(theme.logoSize),
  };
}

export function countWords(text: string): number {
  const cleaned = text.trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).filter(Boolean).length;
}

export function calculateSiteWordCount(site: SiteDocument): number {
  const parts: string[] = [
    site.profile.name,
    site.profile.role,
    site.profile.headline,
    site.profile.bio,
    site.profile.location,
  ];

  for (const item of site.items) {
    parts.push(item.title, item.summary, item.spec ?? '', item.category ?? '');
  }

  for (const section of site.customSections ?? []) {
    parts.push(section.title, section.subtitle ?? '', section.body ?? '');
    for (const col of section.columns ?? []) {
      parts.push(col.title, col.body);
    }
  }

  for (const review of site.testimonials) {
    parts.push(review.quote, review.author, review.role);
  }

  return countWords(parts.join(' '));
}

export interface PublishReadinessResult {
  ready: boolean;
  wordCount: number;
  missingWords: number;
  issues: string[];
}

export function evaluatePublishReadiness(site: SiteDocument): PublishReadinessResult {
  const wordCount = calculateSiteWordCount(site);
  const missingWords = Math.max(0, MIN_PUBLISH_WORDS - wordCount);
  const issues: string[] = [];

  if (site.status === 'suspended') {
    issues.push('This site has been suspended by platform moderation.');
  }
  if (!SLUG_REGEX.test(site.slug)) {
    issues.push('Subdomain slug must be 2–60 lowercase letters, numbers, or hyphens.');
  }
  if (wordCount < MIN_PUBLISH_WORDS) {
    issues.push(
      `Add at least ${missingWords} more word${missingWords === 1 ? '' : 's'} to meet the 150-word Google indexing threshold.`
    );
  }
  if (site.seo.metaTitle.trim().length < MIN_META_TITLE_LEN) {
    issues.push(`Meta Title must be at least ${MIN_META_TITLE_LEN} characters.`);
  }
  if (site.seo.metaDescription.trim().length < MIN_META_DESC_LEN) {
    issues.push(`Meta Description must be at least ${MIN_META_DESC_LEN} characters.`);
  }

  return {
    ready: issues.length === 0,
    wordCount,
    missingWords,
    issues,
  };
}

export function normalizeSlug(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[_\s]+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60);
}

export function selectAnchorText(slug: string, variations: string[]): string {
  const clean = variations.map((v) => v.trim()).filter(Boolean);
  if (clean.length === 0) return 'Webixo';
  let hash = 0;
  for (let i = 0; i < slug.length; i += 1) {
    hash = (hash * 31 + slug.charCodeAt(i)) >>> 0;
  }
  return clean[hash % clean.length];
}

export function formatINR(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(safe);
}

export function computeCartTotal(cart: CartItem[]): number {
  return cart.reduce((sum, entry) => {
    const unit = entry.item.priceInr ?? 0;
    return sum + unit * Math.max(0, entry.quantity);
  }, 0);
}

export function buildWhatsAppOrderUrl(
  whatsappNumber: string,
  storeName: string,
  cart: CartItem[],
  customerNote?: string
): string {
  const digits = whatsappNumber.replace(/\D/g, '');
  const total = computeCartTotal(cart);
  const lines: string[] = [
    `Hello ${storeName}, I would like to place an order:`,
    '',
    ...cart.map((entry, idx) => {
      const unit = entry.item.priceInr ?? 0;
      const subtotal = unit * entry.quantity;
      return `${idx + 1}. ${entry.item.title} x ${entry.quantity} — ${formatINR(subtotal)}`;
    }),
    '',
    `Total: ${formatINR(total)}`,
  ];

  if (customerNote && customerNote.trim().length > 0) {
    lines.push(`Delivery note: ${customerNote.trim()}`);
  }

  const encoded = encodeURIComponent(lines.join('\n'));
  return `https://wa.me/${digits}?text=${encoded}`;
}

export function buildDirectWhatsAppUrl(whatsappNumber: string, businessName: string): string {
  const digits = whatsappNumber.replace(/\D/g, '');
  const message = encodeURIComponent(
    `Hello ${businessName}, I visited your website on Webixo and would like to enquire.`
  );
  return `https://wa.me/${digits}?text=${message}`;
}

export interface EnquiryValidationResult {
  valid: boolean;
  errors: {
    senderName?: string;
    senderEmail?: string;
    message?: string;
  };
}

export function validateEnquiryInput(input: {
  senderName: string;
  senderEmail: string;
  message: string;
}): EnquiryValidationResult {
  const errors: EnquiryValidationResult['errors'] = {};
  const name = input.senderName.trim();
  const email = input.senderEmail.trim();
  const message = input.message.trim();

  if (name.length < 2 || name.length > 100) {
    errors.senderName = 'Please enter your name (2–100 characters).';
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 160) {
    errors.senderEmail = 'Please enter a valid email address.';
  }
  if (message.length < 5 || message.length > 2000) {
    errors.message = 'Please include a short message (at least 5 characters).';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function sanitizeSitePayload(site: SiteDocument): SiteDocument {
  const clamp = (value: string, max: number) => value.slice(0, max);
  const cleanItems: SiteItem[] = site.items.slice(0, 24).map((item) => ({
    id: clamp(item.id, 60),
    title: clamp(item.title, 120),
    summary: clamp(item.summary, 400),
    imageUrl: sanitizeImageSrc(item.imageUrl ? clamp(item.imageUrl, 250_000) : ''),
    linkUrl: sanitizeExternalUrl(item.linkUrl ? clamp(item.linkUrl, 300) : ''),
    iconName: item.iconName ? clamp(item.iconName, 40) : '',
    priceInr: typeof item.priceInr === 'number' ? Math.max(0, Math.round(item.priceInr)) : 0,
    spec: item.spec ? clamp(item.spec, 120) : '',
    inStock: item.inStock ?? true,
    category: item.category ? clamp(item.category, 60) : '',
  }));

  const validGridCol = (val: unknown): GridColumnsOption | undefined =>
    val === 1 || val === 2 || val === 3 || val === 4 ? val : undefined;

  const validHeroLayout = (val: unknown): HeroLayoutOption | undefined =>
    val === 'default' || val === 'split' || val === 'banner' || val === 'backdrop' || val === 'none'
      ? val
      : undefined;

  const validHeroAspect = (val: unknown): HeroAspectOption | undefined =>
    val === '16:9' || val === '4:3' || val === '1:1' || val === '21:9' ? val : undefined;

  const validHeroFit = (val: unknown): HeroFitOption | undefined =>
    val === 'cover' || val === 'contain' ? val : undefined;

  const validHeroFocal = (val: unknown): HeroFocalOption | undefined =>
    val === 'center' || val === 'top' || val === 'bottom' ? val : undefined;

  const cleanCustomSections: CustomSection[] = (site.customSections ?? [])
    .slice(0, 12)
    .map((sec, idx) => {
      const cleanCols: CustomSectionColumn[] = (sec.columns ?? [])
        .slice(0, 8)
        .map((col, cIdx) => ({
          id: clamp(col.id || `col-${cIdx + 1}`, 60),
          title: clamp(col.title || '', 120),
          body: clamp(col.body || '', 500),
          imageUrl: sanitizeImageSrc(col.imageUrl ? clamp(col.imageUrl, 250_000) : ''),
        }));
      return {
        id: clamp(sec.id || `sec-${idx + 1}`, 60),
        type:
          sec.type === 'text-image' ||
          sec.type === 'columns' ||
          sec.type === 'gallery' ||
          sec.type === 'cta-banner'
            ? sec.type
            : 'text-image',
        placement:
          sec.placement === 'before-items' ||
          sec.placement === 'after-items' ||
          sec.placement === 'before-contact'
            ? sec.placement
            : 'after-items',
        title: clamp(sec.title || 'Custom Section', 140),
        subtitle: sec.subtitle ? clamp(sec.subtitle, 240) : '',
        body: sec.body ? clamp(sec.body, 2000) : '',
        imageUrl: sanitizeImageSrc(sec.imageUrl ? clamp(sec.imageUrl, 250_000) : ''),
        imagePosition: sec.imagePosition === 'left' ? 'left' : 'right',
        columnsCount: validGridCol(sec.columnsCount) ?? 3,
        columns: cleanCols,
        buttonLabel: sec.buttonLabel ? clamp(sec.buttonLabel, 60) : '',
        buttonUrl: sanitizeExternalUrl(sec.buttonUrl ? clamp(sec.buttonUrl, 300) : ''),
        surface:
          sec.surface === 'default' ||
          sec.surface === 'surface' ||
          sec.surface === 'accent' ||
          sec.surface === 'custom'
            ? sec.surface
            : 'default',
        customBg: isValidHexColor(sec.customBg) ? sec.customBg.trim().toUpperCase() : undefined,
        customText: isValidHexColor(sec.customText)
          ? sec.customText.trim().toUpperCase()
          : undefined,
      };
    });

  const normalizedSlug = normalizeSlug(site.slug || site.id) || 'my-site';

  const validScrollAnim = (val: unknown): ScrollAnimationStyle | undefined =>
    val === 'none' || val === 'rise' || val === 'curtain' || val === 'slide' || val === 'zoom'
      ? val
      : undefined;

  const fallbackAccentByMode: Record<ThemeMode, string> = {
    light: '#18181B',
    warm: '#18181B',
    emerald: '#16A34A',
    obsidian: '#EA380C',
    slate: '#1D4ED8',
    champagne: '#9A6B2F',
    navy: '#F59E0B',
    terracotta: '#B45309',
    crimson: '#DC2626',
    dark: '#2563EB',
    custom: '#18181B',
  };

  const safeTheme: SiteTheme = {
    mode: site.theme.mode,
    accent: sanitizeHexColor(
      site.theme.accent,
      fallbackAccentByMode[site.theme.mode] ?? '#18181B'
    ),
    font: site.theme.font,
    headingFont:
      site.theme.headingFont && ALLOWED_FONTS.includes(site.theme.headingFont)
        ? site.theme.headingFont
        : site.theme.font === 'serif'
        ? 'Source Serif 4'
        : 'Plus Jakarta Sans',
    bodyFont:
      site.theme.bodyFont && ALLOWED_FONTS.includes(site.theme.bodyFont)
        ? site.theme.bodyFont
        : site.theme.font === 'serif'
        ? 'Source Serif 4'
        : 'Plus Jakarta Sans',
    bgColor: sanitizeHexColor(site.theme.bgColor, '#FFFFFF'),
    surfaceColor: sanitizeHexColor(site.theme.surfaceColor, '#FAFAFA'),
    textColor: sanitizeHexColor(site.theme.textColor, '#18181B'),
    borderColor: sanitizeHexColor(site.theme.borderColor, '#E4E4E7'),
    cardRadius: site.theme.cardRadius ?? 'md',
    buttonRadius: site.theme.buttonRadius ?? 'md',
    logoShape: site.theme.logoShape ?? 'rounded',
    logoSize: site.theme.logoSize ?? 'md',
    ...(validGridCol(site.theme.gridColumns) ? { gridColumns: validGridCol(site.theme.gridColumns) } : {}),
    ...(validHeroLayout(site.theme.heroLayout) ? { heroLayout: validHeroLayout(site.theme.heroLayout) } : {}),
    ...(validHeroAspect(site.theme.heroAspect) ? { heroAspect: validHeroAspect(site.theme.heroAspect) } : {}),
    ...(validHeroFit(site.theme.heroFit) ? { heroFit: validHeroFit(site.theme.heroFit) } : {}),
    ...(validHeroFocal(site.theme.heroFocal) ? { heroFocal: validHeroFocal(site.theme.heroFocal) } : {}),
    ...(validScrollAnim(site.theme.scrollAnimation)
      ? { scrollAnimation: validScrollAnim(site.theme.scrollAnimation) }
      : {}),
  };

  const sanitized: SiteDocument = {
    ...site,
    id: normalizedSlug,
    slug: normalizedSlug,
    ownerName: clamp(site.ownerName.trim() || 'Webixo Creator', 100),
    customDomain: clamp(site.customDomain.trim(), 120),
    theme: safeTheme,
    seo: {
      metaTitle: clamp(site.seo.metaTitle, 120),
      metaDescription: clamp(site.seo.metaDescription, 300),
      faviconText: clamp(site.seo.faviconText, 8),
    },
    profile: {
      name: clamp(site.profile.name.trim() || 'Untitled Site', 100),
      role: clamp(site.profile.role, 120),
      headline: clamp(site.profile.headline, 180),
      bio: clamp(site.profile.bio, 2000),
      logoUrl: sanitizeImageSrc(site.profile.logoUrl ? clamp(site.profile.logoUrl, 250_000) : ''),
      avatarUrl: sanitizeImageSrc(clamp(site.profile.avatarUrl, 250_000)),
      heroImageUrl: sanitizeImageSrc(clamp(site.profile.heroImageUrl, 250_000)),
      heroCaption: site.profile.heroCaption ? clamp(site.profile.heroCaption, 140) : '',
      location: clamp(site.profile.location, 120),
      mapQuery: clamp(site.profile.mapQuery, 200),
      whatsappNumber: clamp(site.profile.whatsappNumber, 24),
      emailPublic: clamp(site.profile.emailPublic, 120),
      web3formsAccessKey: sanitizeWeb3FormsKey(site.profile.web3formsAccessKey),
      socials: site.profile.socials.slice(0, 6).map((s) => ({
        id: clamp(s.id, 40),
        label: clamp(s.label, 40),
        url: sanitizeExternalUrl(clamp(s.url, 300)),
      })),
    },
    items: cleanItems,
    customSections: cleanCustomSections,
    testimonials: site.testimonials.slice(0, 10).map((t) => ({
      id: clamp(t.id, 40),
      quote: clamp(t.quote, 400),
      author: clamp(t.author, 80),
      role: clamp(t.role, 80),
    })),
    pageViews: Math.max(0, Math.floor(site.pageViews)),
    whatsappClicks: Math.max(0, Math.floor(site.whatsappClicks)),
    wordCount: 0,
  };

  sanitized.wordCount = calculateSiteWordCount(sanitized);
  return sanitized;
}
