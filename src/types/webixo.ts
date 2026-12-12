export type TemplateType =
  | 'universal'
  | 'jewelry'
  | 'marketer'
  | 'designer'
  | 'agency'
  | 'restaurant'
  | 'coach'
  | 'ecommerce'
  | 'business'
  | 'portfolio';
export type ThemeMode =
  | 'light'
  | 'warm'
  | 'emerald'
  | 'obsidian'
  | 'slate'
  | 'champagne'
  | 'navy'
  | 'terracotta'
  | 'crimson'
  | 'dark'
  | 'custom';
export type ScrollAnimationStyle = 'none' | 'rise' | 'curtain' | 'slide' | 'zoom';
export type FontStyle = 'sans' | 'serif';
export type CustomFontFamily =
  | 'Plus Jakarta Sans'
  | 'DM Sans'
  | 'Manrope'
  | 'Outfit'
  | 'Source Serif 4'
  | 'Playfair Display'
  | 'Lora'
  | 'JetBrains Mono';
export type CardRadiusOption = 'none' | 'sm' | 'md' | 'xl';
export type ButtonRadiusOption = 'none' | 'sm' | 'md' | 'full';
export type LogoShapeOption = 'square' | 'rounded' | 'circle';
export type LogoSizeOption = 'sm' | 'md' | 'lg';
export type HeroLayoutOption = 'default' | 'split' | 'banner' | 'backdrop' | 'none';
export type HeroAspectOption = '16:9' | '4:3' | '1:1' | '21:9';
export type HeroFitOption = 'cover' | 'contain';
export type HeroFocalOption = 'center' | 'top' | 'bottom';
export type GridColumnsOption = 1 | 2 | 3 | 4;
export type CustomSectionType = 'text-image' | 'columns' | 'gallery' | 'cta-banner';
export type CustomSectionPlacement = 'before-items' | 'after-items' | 'before-contact';
export type CustomSectionSurface = 'default' | 'surface' | 'accent' | 'custom';
export type PlanType = 'free' | 'pro';
export type SiteStatus = 'draft' | 'published' | 'suspended';
export type EnquiryStatus = 'new' | 'replied' | 'archived';

export interface SocialLink {
  id: string;
  label: string;
  url: string;
}

export interface SiteTheme {
  mode: ThemeMode;
  accent: string;
  font: FontStyle;
  headingFont?: CustomFontFamily;
  bodyFont?: CustomFontFamily;
  bgColor?: string;
  surfaceColor?: string;
  textColor?: string;
  borderColor?: string;
  cardRadius?: CardRadiusOption;
  buttonRadius?: ButtonRadiusOption;
  logoShape?: LogoShapeOption;
  logoSize?: LogoSizeOption;
  gridColumns?: GridColumnsOption;
  heroLayout?: HeroLayoutOption;
  heroAspect?: HeroAspectOption;
  heroFit?: HeroFitOption;
  heroFocal?: HeroFocalOption;
  scrollAnimation?: ScrollAnimationStyle;
}

export interface SiteSeo {
  metaTitle: string;
  metaDescription: string;
  faviconText: string;
}

export interface SiteProfile {
  name: string;
  role: string;
  headline: string;
  bio: string;
  logoUrl?: string;
  avatarUrl: string;
  heroImageUrl: string;
  heroCaption?: string;
  location: string;
  mapQuery: string;
  whatsappNumber: string;
  emailPublic: string;
  web3formsAccessKey?: string;
  socials: SocialLink[];
}

export interface SiteItem {
  id: string;
  title: string;
  summary: string;
  imageUrl?: string;
  linkUrl?: string;
  iconName?: string;
  priceInr?: number;
  spec?: string;
  inStock?: boolean;
  category?: string;
}

export interface CustomSectionColumn {
  id: string;
  title: string;
  body: string;
  imageUrl?: string;
}

export interface CustomSection {
  id: string;
  type: CustomSectionType;
  placement: CustomSectionPlacement;
  title: string;
  subtitle?: string;
  body?: string;
  imageUrl?: string;
  imagePosition?: 'left' | 'right';
  columnsCount?: GridColumnsOption;
  columns?: CustomSectionColumn[];
  buttonLabel?: string;
  buttonUrl?: string;
  surface?: CustomSectionSurface;
  customBg?: string;
  customText?: string;
}

export interface TestimonialItem {
  id: string;
  quote: string;
  author: string;
  role: string;
}

export interface SiteDocument {
  id: string;
  ownerId: string;
  ownerName: string;
  slug: string;
  template: TemplateType;
  status: SiteStatus;
  plan: PlanType;
  customDomain: string;
  theme: SiteTheme;
  seo: SiteSeo;
  profile: SiteProfile;
  items: SiteItem[];
  customSections?: CustomSection[];
  testimonials: TestimonialItem[];
  pageViews: number;
  whatsappClicks: number;
  wordCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface EnquiryDocument {
  id: string;
  siteId: string;
  senderName: string;
  senderEmail: string;
  message: string;
  status: EnquiryStatus;
  createdAt: string;
  updatedAt: string;
}

export interface PlatformConfig {
  footerPrefix: string;
  anchorVariations: string[];
  targetUrl: string;
  linkRel: 'dofollow' | 'noopener';
  promoEnabled: boolean;
  promoHeadline: string;
  promoBody: string;
  promoCtaLabel: string;
  promoCtaUrl: string;
  updatedAt: string;
}

export interface UserAccount {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  plan: PlanType;
  role: 'user' | 'admin';
  createdAt: string;
  updatedAt: string;
}

export interface CartItem {
  item: SiteItem;
  quantity: number;
}
