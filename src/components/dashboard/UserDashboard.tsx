import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  BarChart3,
  Check,
  Columns3,
  Copy,
  ExternalLink,
  FileText,
  Globe,
  Inbox,
  KeyRound,
  LayoutTemplate,
  Lock,
  LogIn,
  LogOut,
  MessageCircle,
  Monitor,
  Palette,
  Plus,
  Search,
  ShieldCheck,
  Smartphone,
  Trash2,
  Unlock,
  Upload,
  X,
} from 'lucide-react';
import { useWebixo } from '../../context/WebixoContext';
import { ACCENT_PRESETS, GENERATED_ASSETS } from '../../lib/seed-data';
import {
  ALLOWED_FONTS,
  TEMPLATE_CATALOG,
  computeContrastRatio,
  evaluatePublishReadiness,
  formatINR,
  getFontStack,
  getTemplateCatalogEntry,
  isSafeImageSrc,
  isValidHexColor,
  normalizeSlug,
  resolveSiteScrollAnimation,
  resolveSiteThemePalette,
} from '../../lib/webixo-logic';
import { cn, navigateTo } from '../../lib/utils';
import type {
  ButtonRadiusOption,
  CardRadiusOption,
  CustomFontFamily,
  EnquiryStatus,
  LogoShapeOption,
  LogoSizeOption,
  ScrollAnimationStyle,
  SiteDocument,
  SiteItem,
  TemplateType,
  ThemeMode,
} from '../../types/webixo';
import { SiteRenderer } from '../templates/SiteRenderer';
import { Button, Input, Label, Textarea } from '../ui/primitives';
import { HeroMediaCard } from './HeroMediaCard';
import { CustomSectionsEditor } from './CustomSectionsEditor';
import { Web3FormsSettingsCard } from './Web3FormsSettingsCard';
import { processAndUploadImage } from '../../lib/image-upload';

type DashboardTab =
  | 'editor'
  | 'theme'
  | 'sections'
  | 'content'
  | 'enquiries'
  | 'seo'
  | 'analytics'
  | 'security';

const NAV_ITEMS: {
  id: DashboardTab;
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}[] = [
  { id: 'editor', label: 'Split Editor', icon: LayoutTemplate },
  { id: 'theme', label: 'Brand & Theme', icon: Palette },
  { id: 'sections', label: 'Sections & Columns', icon: Columns3 },
  { id: 'content', label: 'Content & Items', icon: FileText },
  { id: 'enquiries', label: 'Enquiry Inbox', icon: Inbox },
  { id: 'seo', label: 'SEO & Domain', icon: Search },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'security', label: 'Site Password', icon: Lock },
];

const ASSET_CHOICES = [
  { label: '22K Gold Temple Necklace', url: GENERATED_ASSETS.jewelryNecklace },
  { label: 'Solitaire Diamond Ring', url: GENERATED_ASSETS.jewelryRing },
  { label: 'Gold Filigree Bangles', url: GENERATED_ASSETS.jewelryBangles },
  { label: 'Growth Marketer Desk', url: GENERATED_ASSETS.marketerDesk },
  { label: 'Malabar Cafe Table', url: GENERATED_ASSETS.restaurantTable },
  { label: 'Strength & Conditioning Lab', url: GENERATED_ASSETS.coachGym },
  { label: 'Studio Portrait', url: GENERATED_ASSETS.portfolioAvatar },
  { label: 'Brand Monograph', url: GENERATED_ASSETS.portfolioIdentity },
  { label: 'Aluminum Dock', url: GENERATED_ASSETS.portfolioInterface },
  { label: 'Architecture Studio', url: GENERATED_ASSETS.businessStudio },
  { label: 'Stoneware Dripper', url: GENERATED_ASSETS.ecomDripper },
  { label: 'Handloom Tote', url: GENERATED_ASSETS.ecomTote },
  { label: 'Modern Glass Tower', url: GENERATED_ASSETS.agencyTower },
  { label: 'Swiss Poster Exhibition', url: GENERATED_ASSETS.gdPosterWall },
  { label: 'Brand Identity Stationery', url: GENERATED_ASSETS.gdBrandIdentity },
  { label: 'Botanical Packaging', url: GENERATED_ASSETS.gdPackaging },
  { label: 'Editorial Monograph', url: GENERATED_ASSETS.gdEditorial },
  { label: 'Bauhaus Vinyl Sleeve', url: GENERATED_ASSETS.gdVinylArt },
];

const ALLOWED_LOGO_MIMES = new Set(['image/png', 'image/jpeg', 'image/webp']);

async function resizeLogoFileToDataUrl(file: File): Promise<string> {
  if (!ALLOWED_LOGO_MIMES.has(file.type)) {
    throw new Error('Upload a PNG, JPG, or WebP logo file (SVG files are blocked for security).');
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('Logo image must be under 5 MB.');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not decode this image file.'));
      el.src = objectUrl;
    });

    const maxDim = 256;
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height, 1));
    const targetW = Math.max(1, Math.round(img.width * scale));
    const targetH = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Browser canvas is unavailable.');
    }
    ctx.drawImage(img, 0, 0, targetW, targetH);

    let dataUrl = canvas.toDataURL('image/webp', 0.9);
    if (!dataUrl.startsWith('data:image/webp')) {
      dataUrl = canvas.toDataURL('image/png');
    }
    if (dataUrl.length > 115_000) {
      dataUrl = canvas.toDataURL('image/jpeg', 0.82);
    }
    if (!isSafeImageSrc(dataUrl)) {
      throw new Error('Processed logo exceeded maximum allowed size.');
    }
    return dataUrl;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function ColorField({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (hex: string) => void;
}) {
  const safeSwatch = isValidHexColor(value) ? value : '#18181B';
  return (
    <div>
      <Label htmlFor={id}>{label}</Label>
      <div className="flex items-center gap-2">
        <input
          type="color"
          aria-label={`${label} color picker`}
          value={safeSwatch}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          className="h-9 w-10 rounded-lg border border-[#E4E4E7] bg-white p-0.5 cursor-pointer shrink-0"
        />
        <Input
          id={id}
          value={value}
          maxLength={7}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          className="h-9 font-mono text-xs uppercase"
          placeholder="#18181B"
        />
      </div>
    </div>
  );
}

export function UserDashboard() {
  const {
    user,
    authError,
    signIn,
    signOut,
    sites,
    activeSite,
    setActiveSiteId,
    saveSite,
    publishSite,
    unpublishSite,
    createNewSite,
    enquiries,
    updateEnquiryStatus,
    deleteEnquiry,
    platformConfig,
    promoDismissed,
    dismissPromo,
    isSiteProtected,
    isSiteUnlocked,
    setSitePassword,
    verifySitePassword,
    removeSitePassword,
    lockSiteSession,
  } = useWebixo();

  const [activeTab, setActiveTab] = useState<DashboardTab>('editor');
  const [draft, setDraft] = useState<SiteDocument>(activeSite);
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [publishError, setPublishError] = useState<string[] | null>(null);
  const [saving, setSaving] = useState(false);

  // Published Live confirmation modal state
  const [publishedModal, setPublishedModal] = useState<{
    slug: string;
    name: string;
    publicUrl: string;
    publicPath: string;
    savedToCloud: boolean;
  } | null>(null);
  const [copiedLiveUrl, setCopiedLiveUrl] = useState(false);

  // Logo upload state
  const logoFileInputRef = useRef<HTMLInputElement | null>(null);
  const [logoUrlInput, setLogoUrlInput] = useState('');
  const [logoError, setLogoError] = useState<string | null>(null);

  // Create New Website modal wizard state
  const [showCreateModal, setShowCreateModal] = useState<boolean>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('create') === '1';
  });
  const [newSiteName, setNewSiteName] = useState('');
  const [newSiteSlug, setNewSiteSlug] = useState<string>(() => {
    const params = new URLSearchParams(window.location.search);
    return normalizeSlug(params.get('slug') || '');
  });
  const [slugTouched, setSlugTouched] = useState<boolean>(() => {
    const params = new URLSearchParams(window.location.search);
    return Boolean(params.get('slug'));
  });
  const [slugStatus, setSlugStatus] = useState<{
    checking: boolean;
    available?: boolean;
    reason?: string;
  }>({ checking: false });
  const [newSiteTemplate, setNewSiteTemplate] = useState<TemplateType>('universal');
  const [newSiteRole, setNewSiteRole] = useState('');
  const [newSiteLocation, setNewSiteLocation] = useState('Kochi, Kerala');
  const [newSiteWhatsapp, setNewSiteWhatsapp] = useState('+91 ');
  const [newSitePassword, setNewSitePassword] = useState('');
  const [createError, setCreateError] = useState<string | null>(null);
  const [creatingSite, setCreatingSite] = useState(false);

  // Content manager editor state
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [itemTitle, setItemTitle] = useState('');
  const [itemSummary, setItemSummary] = useState('');
  const [itemImage, setItemImage] = useState<string>(GENERATED_ASSETS.portfolioIdentity);
  const [itemPrice, setItemPrice] = useState('1800');
  const [itemSpec, setItemSpec] = useState('');
  const [itemCategory, setItemCategory] = useState('');
  const [itemIcon, setItemIcon] = useState('Compass');
  const [itemInStock, setItemInStock] = useState(true);
  const [itemFormError, setItemFormError] = useState<string | null>(null);

  // Enquiry filter
  const [enquiryFilter, setEnquiryFilter] = useState<'all' | EnquiryStatus>('all');

  // Site Admin Lock & Security state
  const [unlockPassword, setUnlockPassword] = useState('');
  const [unlockError, setUnlockError] = useState<string | null>(null);
  const [unlocking, setUnlocking] = useState(false);

  const [siteCurrentPwd, setSiteCurrentPwd] = useState('');
  const [siteNewPwd, setSiteNewPwd] = useState('');
  const [siteConfirmPwd, setSiteConfirmPwd] = useState('');
  const [removePwdInput, setRemovePwdInput] = useState('');
  const [securityFeedback, setSecurityFeedback] = useState<{
    type: 'ok' | 'error';
    text: string;
  } | null>(null);
  const [securityBusy, setSecurityBusy] = useState(false);

  useEffect(() => {
    setDraft(activeSite);
    setLogoUrlInput(
      activeSite.profile.logoUrl && !activeSite.profile.logoUrl.startsWith('data:')
        ? activeSite.profile.logoUrl
        : ''
    );
    setLogoError(null);
    setPublishError(null);
    setUnlockPassword('');
    setUnlockError(null);
    setSecurityFeedback(null);
  }, [activeSite]);

  // Real-time slug availability check inside Create Website modal
  useEffect(() => {
    if (!showCreateModal) return;
    const candidate = normalizeSlug(newSiteSlug);
    if (candidate.length < 2) {
      setSlugStatus({ checking: false });
      return;
    }
    let active = true;
    setSlugStatus({ checking: true });
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(`/api/sites/check-slug?slug=${encodeURIComponent(candidate)}`, {
          cache: 'no-store',
        });
        const data = (await res.json()) as {
          valid?: boolean;
          available?: boolean;
          reason?: string;
        };
        if (!active) return;
        setSlugStatus({
          checking: false,
          available: Boolean(data.valid && data.available),
          reason: data.reason,
        });
      } catch {
        if (!active) return;
        setSlugStatus({ checking: false });
      }
    }, 250);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [showCreateModal, newSiteSlug]);

  const siteProtected = isSiteProtected(draft.slug);
  const siteUnlocked = isSiteUnlocked(draft.slug);
  const siteLockedOut = siteProtected && !siteUnlocked;

  const readiness = useMemo(() => evaluatePublishReadiness(draft), [draft]);
  const resolvedPalette = useMemo(() => resolveSiteThemePalette(draft.theme), [draft.theme]);
  const contrastRatio = useMemo(
    () => computeContrastRatio(resolvedPalette.bg, resolvedPalette.text),
    [resolvedPalette.bg, resolvedPalette.text]
  );

  const siteEnquiries = useMemo(() => {
    const list = enquiries.filter((e) => e.siteId === draft.slug || e.siteId === draft.id);
    if (enquiryFilter === 'all') return list;
    return list.filter((e) => e.status === enquiryFilter);
  }, [enquiries, draft.slug, draft.id, enquiryFilter]);

  const unreadCount = useMemo(
    () =>
      enquiries.filter(
        (e) => (e.siteId === draft.slug || e.siteId === draft.id) && e.status === 'new'
      ).length,
    [enquiries, draft.slug, draft.id]
  );

  const handleLogoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setLogoError(null);
    try {
      const dataUrl = await resizeLogoFileToDataUrl(file);
      setDraft((prev) => ({
        ...prev,
        profile: { ...prev.profile, logoUrl: dataUrl },
      }));
      setLogoUrlInput('');
      setSaveMessage('Brand logo updated in live preview. Click Save draft to store.');
      window.setTimeout(() => setSaveMessage(null), 3000);
    } catch (err) {
      setLogoError(err instanceof Error ? err.message : 'Unable to load logo image.');
    }
  };

  const handleApplyLogoUrl = () => {
    const trimmed = logoUrlInput.trim();
    if (!trimmed) {
      setDraft((prev) => ({ ...prev, profile: { ...prev.profile, logoUrl: '' } }));
      setLogoError(null);
      return;
    }
    if (!isSafeImageSrc(trimmed)) {
      setLogoError('Enter a valid https:// image URL (PNG, JPG, or WebP).');
      return;
    }
    setLogoError(null);
    setDraft((prev) => ({ ...prev, profile: { ...prev.profile, logoUrl: trimmed } }));
  };

  const handleRemoveLogo = () => {
    setLogoError(null);
    setLogoUrlInput('');
    setDraft((prev) => ({ ...prev, profile: { ...prev.profile, logoUrl: '' } }));
  };

  const handleUnlockSite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!unlockPassword) {
      setUnlockError('Enter the site admin password.');
      return;
    }
    setUnlocking(true);
    setUnlockError(null);
    const res = await verifySitePassword(draft.slug, unlockPassword);
    setUnlocking(false);
    if (!res.ok) {
      setUnlockError(res.error || 'Incorrect site admin password.');
      return;
    }
    setUnlockPassword('');
  };

  const handleSaveSitePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSecurityFeedback(null);
    if (siteNewPwd.length < 6) {
      setSecurityFeedback({
        type: 'error',
        text: 'Site admin password must be at least 6 characters long.',
      });
      return;
    }
    if (siteNewPwd !== siteConfirmPwd) {
      setSecurityFeedback({ type: 'error', text: 'New password and confirmation do not match.' });
      return;
    }
    setSecurityBusy(true);
    const res = await setSitePassword(
      draft.slug,
      siteNewPwd,
      siteProtected ? siteCurrentPwd : undefined
    );
    setSecurityBusy(false);
    if (!res.ok) {
      setSecurityFeedback({ type: 'error', text: res.error || 'Could not update site password.' });
      return;
    }
    setSiteCurrentPwd('');
    setSiteNewPwd('');
    setSiteConfirmPwd('');
    setSecurityFeedback({
      type: 'ok',
      text: siteProtected
        ? 'Site admin password updated and re-hashed securely.'
        : 'Site admin password enabled. This site now requires your password to edit.',
    });
  };

  const handleRemoveSitePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSecurityFeedback(null);
    setSecurityBusy(true);
    const res = await removeSitePassword(draft.slug, removePwdInput);
    setSecurityBusy(false);
    if (!res.ok) {
      setSecurityFeedback({ type: 'error', text: res.error || 'Could not remove site password.' });
      return;
    }
    setRemovePwdInput('');
    setSecurityFeedback({
      type: 'ok',
      text: 'Site admin password removed.',
    });
  };

  const handleSaveDraft = async () => {
    setSaving(true);
    setPublishError(null);
    const res = await saveSite(draft);
    setSaving(false);
    setSaveMessage(
      res.savedToCloud
        ? 'Saved to cloud Firestore.'
        : 'Saved to workspace. Sign in with Google to sync across devices.'
    );
    window.setTimeout(() => setSaveMessage(null), 3500);
  };

  const handlePublish = async () => {
    const check = evaluatePublishReadiness(draft);
    if (!check.ready) {
      setPublishError(check.issues);
      setActiveTab('seo');
      return;
    }

    setSaving(true);
    setPublishError(null);
    const res = await publishSite(draft);
    setSaving(false);

    if (!res.ok || !res.site) {
      setPublishError(res.issues || [res.error || 'Unable to publish site right now.']);
      return;
    }

    setDraft(res.site);
    setCopiedLiveUrl(false);
    setPublishedModal({
      slug: res.site.slug,
      name: res.site.profile.name,
      publicUrl: res.publicUrl || `${window.location.origin}/site/${res.site.slug}`,
      publicPath: res.publicPath || `/site/${res.site.slug}`,
      savedToCloud: Boolean(res.savedToCloud),
    });
  };

  const handleUnpublish = async () => {
    setSaving(true);
    const res = await unpublishSite(draft);
    setSaving(false);
    if (!res.ok) {
      setPublishError([res.error || 'Could not unpublish site.']);
      return;
    }
    setDraft((prev) => ({ ...prev, status: 'draft' }));
    setSaveMessage('Site reverted to draft.');
    window.setTimeout(() => setSaveMessage(null), 3000);
  };

  const handleCreateSiteSubmit = async (publishImmediately: boolean) => {
    setCreateError(null);
    const cleanName = newSiteName.trim();
    if (cleanName.length < 2) {
      setCreateError('Enter your website or brand name (at least 2 characters).');
      return;
    }
    const cleanSlug = normalizeSlug(newSiteSlug || cleanName);
    if (cleanSlug.length < 2) {
      setCreateError('Enter a valid URL slug (at least 2 letters or numbers).');
      return;
    }
    if (slugStatus.available === false) {
      setCreateError('This website address is already taken. Choose another slug.');
      return;
    }
    if (newSitePassword.trim().length > 0 && newSitePassword.trim().length < 6) {
      setCreateError('Site admin password must be at least 6 characters (or leave blank).');
      return;
    }

    setCreatingSite(true);
    try {
      const created = await createNewSite({
        template: newSiteTemplate,
        name: cleanName,
        slug: cleanSlug,
        role: newSiteRole.trim() || undefined,
        location: newSiteLocation.trim() || undefined,
        whatsappNumber: newSiteWhatsapp.trim().length > 4 ? newSiteWhatsapp.trim() : undefined,
        sitePassword: newSitePassword.trim() || undefined,
      });

      setShowCreateModal(false);
      setNewSiteName('');
      setNewSiteSlug('');
      setSlugTouched(false);
      setNewSiteRole('');
      setNewSitePassword('');
      setActiveTab('editor');

      // Clean ?create=1 query parameter without full reload
      if (window.location.search.includes('create=')) {
        window.history.replaceState({}, '', '/dashboard');
      }

      if (publishImmediately) {
        const pubRes = await publishSite(created);
        if (pubRes.ok && pubRes.site) {
          setDraft(pubRes.site);
          setCopiedLiveUrl(false);
          setPublishedModal({
            slug: pubRes.site.slug,
            name: pubRes.site.profile.name,
            publicUrl: pubRes.publicUrl || `${window.location.origin}/site/${pubRes.site.slug}`,
            publicPath: pubRes.publicPath || `/site/${pubRes.site.slug}`,
            savedToCloud: Boolean(pubRes.savedToCloud),
          });
        } else {
          setPublishError(pubRes.issues || [pubRes.error || 'Draft created, but publishing failed.']);
        }
      } else {
        setSaveMessage(`Created "${created.profile.name}". Customize it and click Publish site when ready.`);
        window.setTimeout(() => setSaveMessage(null), 4000);
      }
    } finally {
      setCreatingSite(false);
    }
  };

  const handleCopyPublishedUrl = async () => {
    if (!publishedModal) return;
    try {
      await navigator.clipboard.writeText(publishedModal.publicUrl);
      setCopiedLiveUrl(true);
      window.setTimeout(() => setCopiedLiveUrl(false), 2000);
    } catch {
      // Ignore clipboard restrictions inside iframes
    }
  };

  const resetItemForm = () => {
    setEditingItemId(null);
    setItemTitle('');
    setItemSummary('');
    setItemImage(
      draft.template === 'ecommerce'
        ? GENERATED_ASSETS.ecomDripper
        : GENERATED_ASSETS.portfolioIdentity
    );
    setItemPrice('1800');
    setItemSpec('');
    setItemCategory('');
    setItemIcon('Compass');
    setItemInStock(true);
    setItemFormError(null);
  };

  const startEditItem = (item: SiteItem) => {
    setEditingItemId(item.id);
    setItemTitle(item.title);
    setItemSummary(item.summary);
    setItemImage(item.imageUrl || GENERATED_ASSETS.portfolioIdentity);
    setItemPrice(String(item.priceInr ?? 0));
    setItemSpec(item.spec || '');
    setItemCategory(item.category || '');
    setItemIcon(item.iconName || 'Compass');
    setItemInStock(item.inStock !== false);
    setItemFormError(null);
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (itemTitle.trim().length < 2) {
      setItemFormError('Enter a title (at least 2 characters).');
      return;
    }
    if (itemSummary.trim().length < 8) {
      setItemFormError('Enter a concise summary (at least 8 characters).');
      return;
    }

    const parsedPrice = Number(itemPrice);
    if (draft.template === 'ecommerce' && (!Number.isFinite(parsedPrice) || parsedPrice <= 0)) {
      setItemFormError('Enter a valid INR price greater than 0.');
      return;
    }

    const nextItem: SiteItem = {
      id: editingItemId || `item-${Date.now().toString(36)}`,
      title: itemTitle.trim(),
      summary: itemSummary.trim(),
      imageUrl: itemImage.trim(),
      priceInr: draft.template === 'ecommerce' ? Math.round(parsedPrice) : 0,
      spec: itemSpec.trim(),
      category: itemCategory.trim(),
      iconName: itemIcon,
      inStock: itemInStock,
      linkUrl: `/site/${draft.slug}`,
    };

    const nextItems = editingItemId
      ? draft.items.map((i) => (i.id === editingItemId ? nextItem : i))
      : [...draft.items, nextItem];

    const updatedSite: SiteDocument = { ...draft, items: nextItems };
    setDraft(updatedSite);
    await saveSite(updatedSite);
    resetItemForm();
    setSaveMessage(editingItemId ? 'Item updated.' : 'Item added to site.');
    window.setTimeout(() => setSaveMessage(null), 2500);
  };

  const handleDeleteItem = async (id: string) => {
    const updatedSite: SiteDocument = {
      ...draft,
      items: draft.items.filter((i) => i.id !== id),
    };
    setDraft(updatedSite);
    await saveSite(updatedSite);
  };

  const itemNoun =
    draft.template === 'portfolio'
      ? 'Project'
      : draft.template === 'business' || draft.template === 'agency'
      ? 'Service'
      : 'Product';

  const isSplitView =
    activeTab === 'editor' || activeTab === 'theme' || activeTab === 'sections';
  const currentHeadingFont: CustomFontFamily =
    draft.theme.headingFont ??
    (draft.theme.font === 'serif' ? 'Source Serif 4' : 'Plus Jakarta Sans');
  const currentBodyFont: CustomFontFamily =
    draft.theme.bodyFont ??
    (draft.theme.font === 'serif' ? 'Source Serif 4' : 'Plus Jakarta Sans');

  return (
    <div className="min-h-screen bg-white text-[#18181B] flex flex-col lg:flex-row">
      {/* Notion / Linear Left Sidebar */}
      <aside className="w-full lg:w-[248px] shrink-0 bg-[#FAFAFA] border-b lg:border-b-0 lg:border-r border-[#E4E4E7] flex flex-col justify-between lg:h-screen lg:sticky lg:top-0">
        <div className="flex flex-col min-h-0">
          <div className="h-14 px-5 border-b border-[#E4E4E7] flex items-center justify-between gap-3">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                navigateTo('/');
              }}
              className="text-base font-bold tracking-tight text-[#18181B]"
            >
              Webixo
            </a>
            <div className="flex items-center gap-3">
              {!user && (
                <button
                  type="button"
                  onClick={() => void signIn()}
                  className="lg:hidden text-xs font-medium text-[#18181B] inline-flex items-center gap-1"
                >
                  <LogIn className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span>Sign in</span>
                </button>
              )}
            </div>
          </div>

          {/* Site Switcher */}
          <div className="p-3.5 lg:p-4 border-b border-[#E4E4E7] space-y-2.5">
            <div className="flex items-center justify-between">
              <label htmlFor="site-switcher" className="text-xs font-medium text-[#71717A]">
                Your websites
              </label>
              <span className="text-[11px] font-mono tabular-nums text-[#71717A]">
                {sites.length}
              </span>
            </div>

            <select
              id="site-switcher"
              value={draft.slug}
              onChange={(e) => setActiveSiteId(e.target.value)}
              className="w-full h-9 rounded-lg border border-[#E4E4E7] bg-white px-2.5 text-xs font-medium text-[#18181B] focus:border-[#18181B] focus:outline-none"
            >
              {sites.map((s) => (
                <option key={s.slug} value={s.slug}>
                  {isSiteProtected(s.slug) ? '🔒 ' : ''}
                  {s.profile.name} ({s.status === 'published' ? 'Live' : 'Draft'})
                </option>
              ))}
            </select>

            <Button
              size="sm"
              className="w-full"
              onClick={() => {
                setCreateError(null);
                setShowCreateModal(true);
              }}
            >
              <Plus className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>Create new website</span>
            </Button>
          </div>

          {/* Navigation Links */}
          <nav
            aria-label="Dashboard sections"
            className="p-2.5 lg:p-3 flex lg:flex-col gap-1 lg:gap-0.5 overflow-x-auto"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={cn(
                    'lg:w-full h-9 px-3 rounded-lg text-xs font-medium flex items-center justify-between gap-2 whitespace-nowrap shrink-0 transition-colors duration-150',
                    active
                      ? 'bg-white text-[#18181B] border border-[#E4E4E7]'
                      : 'text-[#52525B] hover:text-[#18181B] hover:bg-[#F4F4F5] border border-transparent'
                  )}
                >
                  <span className="inline-flex items-center gap-2">
                    <Icon className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                    <span>{item.label}</span>
                  </span>
                  {item.id === 'enquiries' && unreadCount > 0 && !siteLockedOut && (
                    <span className="font-mono tabular-nums text-[11px] text-[#18181B]">
                      {unreadCount}
                    </span>
                  )}
                  {item.id === 'security' && siteProtected && (
                    <span className="text-[10px] font-mono text-[#15803D]">ON</span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Account & Firebase Auth Block (Desktop rail) */}
        <div className="hidden lg:block p-4 border-t border-[#E4E4E7] space-y-2">
          {user ? (
            <div className="space-y-2">
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#18181B] truncate">
                  {user.displayName || 'Signed in'}
                </p>
                <p className="text-[11px] text-[#71717A] truncate">{user.email}</p>
              </div>
              <Button size="sm" variant="secondary" className="w-full" onClick={() => void signOut()}>
                <LogOut className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>Sign out</span>
              </Button>
            </div>
          ) : (
            <div className="space-y-2">
              <p className="text-[11px] text-[#71717A] leading-relaxed">
                Saved locally. Sign in with Google to sync across devices.
              </p>
              <Button size="sm" variant="secondary" className="w-full" onClick={() => void signIn()}>
                <LogIn className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>Sign in with Google</span>
              </Button>
              {authError && <p className="text-[11px] text-[#B91C1C]">{authError}</p>}
            </div>
          )}
        </div>
      </aside>

      {/* Main Workspace Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Subtle Promo Notice */}
        {platformConfig.promoEnabled && !promoDismissed && !siteLockedOut && (
          <div
            data-testid="oxixo-promo-banner"
            className="bg-[#FAFAFA] border-b border-[#E4E4E7] px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
          >
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[#52525B] min-w-0">
              <span className="font-semibold text-[#18181B]">{platformConfig.promoHeadline}</span>
              <span className="hidden sm:inline">{platformConfig.promoBody}</span>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <a
                href={platformConfig.promoCtaUrl}
                target="_blank"
                rel="noreferrer"
                className="font-medium text-[#18181B] underline underline-offset-4 inline-flex items-center gap-1 whitespace-nowrap"
              >
                <span>{platformConfig.promoCtaLabel}</span>
                <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.5} />
              </a>
              <button
                type="button"
                aria-label="Dismiss promo notice"
                onClick={dismissPromo}
                className="text-[#71717A] hover:text-[#18181B] p-1"
              >
                <X className="w-3.5 h-3.5" strokeWidth={1.5} />
              </button>
            </div>
          </div>
        )}

        {/* Top Contextual Header */}
        <header className="min-h-14 px-4 sm:px-6 py-2.5 bg-white border-b border-[#E4E4E7] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shrink-0">
          <div className="flex items-center gap-2 text-xs text-[#71717A] min-w-0 overflow-hidden">
            <span className="font-mono text-[#18181B] truncate">{draft.slug}.webixo.in</span>
            <span aria-hidden="true" className="shrink-0">/</span>
            <span className="capitalize whitespace-nowrap shrink-0">
              {siteLockedOut ? 'Locked' : draft.status}
            </span>
            {!siteLockedOut && (
              <>
                <span aria-hidden="true" className="hidden sm:inline shrink-0">·</span>
                <span className="hidden sm:inline font-mono tabular-nums whitespace-nowrap shrink-0">
                  {readiness.wordCount} words
                </span>
                <span aria-hidden="true" className="hidden md:inline shrink-0">·</span>
                <span className="hidden md:inline capitalize whitespace-nowrap shrink-0">
                  {draft.plan} plan
                </span>
              </>
            )}
          </div>

          {!siteLockedOut && (
            <div className="flex items-center gap-2 shrink-0 flex-wrap">
              {siteProtected && (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => lockSiteSession(draft.slug)}
                >
                  <Lock className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span>Lock site</span>
                </Button>
              )}

              <a
                href={`/site/${draft.slug}`}
                onClick={(e) => {
                  e.preventDefault();
                  navigateTo(`/site/${draft.slug}`);
                }}
                className="h-8 px-3 rounded-lg border border-[#E4E4E7] text-xs font-medium text-[#52525B] hover:text-[#18181B] hover:bg-[#FAFAFA] inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
              >
                <span>View live</span>
                <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.5} />
              </a>

              <Button
                size="sm"
                variant="secondary"
                disabled={saving}
                onClick={() => void handleSaveDraft()}
              >
                Save draft
              </Button>

              {draft.status === 'published' ? (
                <>
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={saving}
                    onClick={() => void handleUnpublish()}
                  >
                    Unpublish
                  </Button>
                  <Button size="sm" disabled={saving} onClick={() => void handlePublish()}>
                    {saving ? 'Publishing...' : 'Publish updates'}
                  </Button>
                </>
              ) : (
                <Button size="sm" disabled={saving} onClick={() => void handlePublish()}>
                  {saving ? 'Publishing...' : 'Publish site'}
                </Button>
              )}
            </div>
          )}
        </header>

        {/* SITE ADMIN LOCK SCREEN */}
        {siteLockedOut ? (
          <div
            data-testid="site-admin-lock-screen"
            className="flex-1 flex items-center justify-center p-6 bg-[#FAFAFA]"
          >
            <div className="w-full max-w-sm border border-[#E4E4E7] rounded-xl bg-white p-7 space-y-5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] flex items-center justify-center text-[#18181B] shrink-0">
                  <Lock className="w-4 h-4" strokeWidth={1.5} />
                </div>
                <div className="min-w-0">
                  <h1 className="text-base font-semibold text-[#18181B]">Site Admin Locked</h1>
                  <p className="text-xs font-mono text-[#71717A] truncate">
                    {draft.slug}.webixo.in
                  </p>
                </div>
              </div>

              <p className="text-xs text-[#52525B] leading-relaxed">
                This website is protected by a site admin password. Enter your password to edit
                branding, content, enquiries, and SEO settings.
              </p>

              <form onSubmit={handleUnlockSite} className="space-y-4">
                <div>
                  <Label htmlFor="site-unlock-password">Site admin password</Label>
                  <Input
                    id="site-unlock-password"
                    type="password"
                    autoComplete="current-password"
                    value={unlockPassword}
                    onChange={(e) => setUnlockPassword(e.target.value)}
                    placeholder="Enter site password"
                  />
                </div>

                {unlockError && (
                  <p className="text-xs text-[#B91C1C] flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
                    <span>{unlockError}</span>
                  </p>
                )}

                <Button type="submit" disabled={unlocking} className="w-full">
                  <Unlock className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span>{unlocking ? 'Verifying...' : 'Unlock site editor'}</span>
                </Button>
              </form>
            </div>
          </div>
        ) : (
          <>
            {/* Feedback Banner */}
            {(saveMessage || publishError) && (
              <div className="px-6 py-3 border-b border-[#E4E4E7] bg-[#FAFAFA] text-xs">
                {saveMessage && (
                  <p className="text-[#15803D] font-medium flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5" strokeWidth={1.75} />
                    <span>{saveMessage}</span>
                  </p>
                )}
                {publishError && (
                  <div className="text-[#B91C1C] space-y-1">
                    <p className="font-semibold flex items-center gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5" strokeWidth={1.75} />
                      <span>Complete SEO requirements before publishing:</span>
                    </p>
                    <ul className="list-disc pl-5 space-y-0.5">
                      {publishError.map((issue) => (
                        <li key={issue}>{issue}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {/* SPLIT-SCREEN EDITOR & BRAND / THEME CUSTOMIZER */}
            {isSplitView && (
              <div className="flex-1 grid grid-cols-1 xl:grid-cols-12 min-h-[calc(100vh-3.5rem)]">
                {/* Left Form Column (#FAFAFA) */}
                <div className="xl:col-span-5 bg-[#FAFAFA] border-b xl:border-b-0 xl:border-r border-[#E4E4E7] p-6 overflow-y-auto xl:max-h-[calc(100vh-3.5rem)]">
                  {activeTab === 'editor' && (
                    <div className="space-y-6 max-w-lg">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h1 className="text-base font-semibold text-[#18181B]">Site Content</h1>
                          <p className="text-xs text-[#71717A] mt-0.5">
                            Changes update the live preview immediately.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setActiveTab('theme')}
                          className="text-xs font-medium text-[#18181B] underline underline-offset-4 whitespace-nowrap"
                        >
                          Logo & colors
                        </button>
                      </div>

                      {/* Template Model Selector (10 Distinct Templates) */}
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <Label className="mb-0">Template model (10 layouts)</Label>
                          <span className="text-[11px] font-mono text-[#71717A]">
                            {getTemplateCatalogEntry(draft.template).colorName}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 p-1.5 bg-white border border-[#E4E4E7] rounded-lg">
                          {TEMPLATE_CATALOG.map((tpl) => (
                            <button
                              key={tpl.id}
                              type="button"
                              onClick={() =>
                                setDraft((prev) => ({
                                  ...prev,
                                  template: tpl.id,
                                  theme: {
                                    ...prev.theme,
                                    mode: tpl.defaultMode,
                                    accent: tpl.defaultAccent,
                                    font: tpl.defaultFont,
                                    headingFont: tpl.defaultHeadingFont,
                                    bodyFont: tpl.defaultBodyFont,
                                    scrollAnimation: tpl.defaultScrollAnimation,
                                  },
                                }))
                              }
                              className={cn(
                                'px-2 py-2 rounded-md text-left transition-colors duration-150',
                                draft.template === tpl.id
                                  ? 'bg-[#18181B] text-white'
                                  : 'text-[#52525B] hover:text-[#18181B] hover:bg-[#FAFAFA]'
                              )}
                            >
                              <span className="block text-xs font-medium truncate">
                                {tpl.shortLabel}
                              </span>
                              <span
                                className={cn(
                                  'block text-[10px] font-mono truncate mt-0.5',
                                  draft.template === tpl.id ? 'text-[#A1A1AA]' : 'text-[#71717A]'
                                )}
                              >
                                {tpl.motionLabel}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <Label htmlFor="editor-name">Site / Brand name</Label>
                          <Input
                            id="editor-name"
                            value={draft.profile.name}
                            onChange={(e) =>
                              setDraft((prev) => ({
                                ...prev,
                                profile: { ...prev.profile, name: e.target.value },
                              }))
                            }
                          />
                        </div>
                        <div>
                          <Label htmlFor="editor-role">Role or category</Label>
                          <Input
                            id="editor-role"
                            value={draft.profile.role}
                            onChange={(e) =>
                              setDraft((prev) => ({
                                ...prev,
                                profile: { ...prev.profile, role: e.target.value },
                              }))
                            }
                          />
                        </div>
                      </div>

                      <div>
                        <Label htmlFor="editor-headline">Hero headline</Label>
                        <Input
                          id="editor-headline"
                          value={draft.profile.headline}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              profile: { ...prev.profile, headline: e.target.value },
                            }))
                          }
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <Label htmlFor="editor-bio" className="mb-0">
                            About / Bio copy
                          </Label>
                          <span
                            className={cn(
                              'text-[11px] font-mono tabular-nums',
                              readiness.wordCount >= 150 ? 'text-[#15803D]' : 'text-[#B45309]'
                            )}
                          >
                            {readiness.wordCount} / 150 words
                          </span>
                        </div>
                        <Textarea
                          id="editor-bio"
                          rows={5}
                          value={draft.profile.bio}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              profile: { ...prev.profile, bio: e.target.value },
                            }))
                          }
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <Label htmlFor="editor-location">Location / City</Label>
                          <Input
                            id="editor-location"
                            value={draft.profile.location}
                            onChange={(e) =>
                              setDraft((prev) => ({
                                ...prev,
                                profile: { ...prev.profile, location: e.target.value },
                              }))
                            }
                          />
                        </div>
                        <div>
                          <Label htmlFor="editor-whatsapp">WhatsApp number (with +91)</Label>
                          <Input
                            id="editor-whatsapp"
                            value={draft.profile.whatsappNumber}
                            onChange={(e) =>
                              setDraft((prev) => ({
                                ...prev,
                                profile: { ...prev.profile, whatsappNumber: e.target.value },
                              }))
                            }
                            placeholder="+91 98470 00000"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <Label htmlFor="editor-email">Public contact email</Label>
                          <Input
                            id="editor-email"
                            type="email"
                            value={draft.profile.emailPublic}
                            onChange={(e) =>
                              setDraft((prev) => ({
                                ...prev,
                                profile: { ...prev.profile, emailPublic: e.target.value },
                              }))
                            }
                          />
                        </div>
                        <div>
                          <Label htmlFor="editor-map">Google Map search query</Label>
                          <Input
                            id="editor-map"
                            value={draft.profile.mapQuery}
                            onChange={(e) =>
                              setDraft((prev) => ({
                                ...prev,
                                profile: { ...prev.profile, mapQuery: e.target.value },
                              }))
                            }
                          />
                        </div>
                      </div>

                      <HeroMediaCard
                        draft={draft}
                        assetChoices={ASSET_CHOICES}
                        onChangeDraft={setDraft}
                      />

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E4E4E7]">
                        <button
                          type="button"
                          onClick={() => setActiveTab('sections')}
                          className="text-xs font-medium text-[#18181B] underline underline-offset-4"
                        >
                          + Add custom sections, columns &amp; images
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveTab('enquiries')}
                          className="text-xs font-medium text-[#52525B] hover:text-[#18181B] underline underline-offset-4"
                        >
                          Configure Web3Forms email
                        </button>
                      </div>
                    </div>
                  )}

                  {activeTab === 'theme' && (
                    <div className="space-y-8 max-w-lg pb-8">
                      <div>
                        <h1 className="text-base font-semibold text-[#18181B]">
                          Logo, Colors, Shapes & Fonts
                        </h1>
                        <p className="text-xs text-[#71717A] mt-0.5">
                          Customize every visual detail of your website with real-time preview.
                        </p>
                      </div>

                      {/* 1. CUSTOM BRAND LOGO */}
                      <section className="border border-[#E4E4E7] rounded-xl bg-white p-4 space-y-4">
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <h2 className="text-xs font-semibold text-[#18181B]">Brand Logo</h2>
                            <p className="text-[11px] text-[#71717A]">
                              Upload PNG/JPG/WebP or paste a secure HTTPS image URL.
                            </p>
                          </div>
                          {draft.profile.logoUrl && (
                            <button
                              type="button"
                              onClick={handleRemoveLogo}
                              className="text-xs text-[#B91C1C] hover:underline"
                            >
                              Remove
                            </button>
                          )}
                        </div>

                        <div className="flex items-center gap-3">
                          <div
                            style={{
                              borderRadius: resolvedPalette.logoRadius,
                            }}
                            className="w-12 h-12 border border-[#E4E4E7] bg-[#FAFAFA] overflow-hidden flex items-center justify-center shrink-0"
                          >
                            {draft.profile.logoUrl && isSafeImageSrc(draft.profile.logoUrl) ? (
                              <img
                                src={draft.profile.logoUrl}
                                alt="Logo preview"
                                className="w-full h-full object-contain p-1"
                              />
                            ) : (
                              <span className="text-xs font-mono text-[#71717A]">
                                {draft.seo.faviconText || 'LG'}
                              </span>
                            )}
                          </div>

                          <div className="flex-1 flex flex-wrap items-center gap-2">
                            <input
                              ref={logoFileInputRef}
                              type="file"
                              accept="image/png,image/jpeg,image/webp"
                              aria-label="Upload brand logo image"
                              onChange={(e) => void handleLogoFileChange(e)}
                              className="hidden"
                            />
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => logoFileInputRef.current?.click()}
                            >
                              <Upload className="w-3.5 h-3.5" strokeWidth={1.5} />
                              <span>Upload logo</span>
                            </Button>
                            <span className="text-[11px] text-[#71717A]">Max 256px · Safe raster</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <Input
                            id="custom-logo-url"
                            aria-label="Custom logo image URL"
                            value={logoUrlInput}
                            onChange={(e) => setLogoUrlInput(e.target.value)}
                            placeholder="https://yourdomain.in/logo.png"
                            className="h-9 text-xs font-mono"
                          />
                          <Button size="sm" variant="secondary" onClick={handleApplyLogoUrl}>
                            Apply URL
                          </Button>
                        </div>

                        {logoError && <p className="text-xs text-[#B91C1C]">{logoError}</p>}

                        <div className="grid grid-cols-2 gap-3 pt-1">
                          <div>
                            <Label>Logo shape</Label>
                            <div className="grid grid-cols-3 gap-1 p-1 bg-[#FAFAFA] border border-[#E4E4E7] rounded-lg">
                              {(
                                [
                                  { id: 'square', label: 'Square' },
                                  { id: 'rounded', label: 'Round' },
                                  { id: 'circle', label: 'Circle' },
                                ] as { id: LogoShapeOption; label: string }[]
                              ).map((opt) => (
                                <button
                                  key={opt.id}
                                  type="button"
                                  onClick={() =>
                                    setDraft((prev) => ({
                                      ...prev,
                                      theme: { ...prev.theme, logoShape: opt.id },
                                    }))
                                  }
                                  className={cn(
                                    'h-7 rounded-md text-[11px] font-medium transition-colors',
                                    (draft.theme.logoShape ?? 'rounded') === opt.id
                                      ? 'bg-[#18181B] text-white'
                                      : 'text-[#52525B] hover:text-[#18181B]'
                                  )}
                                >
                                  {opt.label}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div>
                            <Label>Logo size</Label>
                            <div className="grid grid-cols-3 gap-1 p-1 bg-[#FAFAFA] border border-[#E4E4E7] rounded-lg">
                              {(
                                [
                                  { id: 'sm', label: 'S' },
                                  { id: 'md', label: 'M' },
                                  { id: 'lg', label: 'L' },
                                ] as { id: LogoSizeOption; label: string }[]
                              ).map((opt) => (
                                <button
                                  key={opt.id}
                                  type="button"
                                  onClick={() =>
                                    setDraft((prev) => ({
                                      ...prev,
                                      theme: { ...prev.theme, logoSize: opt.id },
                                    }))
                                  }
                                  className={cn(
                                    'h-7 rounded-md text-[11px] font-mono font-medium transition-colors',
                                    (draft.theme.logoSize ?? 'md') === opt.id
                                      ? 'bg-[#18181B] text-white'
                                      : 'text-[#52525B] hover:text-[#18181B]'
                                  )}
                                >
                                  {opt.label}
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      </section>

                      {/* 2. COLORS & CUSTOM PALETTE */}
                      <section className="space-y-4">
                        <div>
                          <Label>Surface theme & color combo (11 presets)</Label>
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                            {(
                              [
                                { id: 'light', label: 'Crisp Light', swatch: 'bg-white border-[#E4E4E7]', accent: '#18181B' },
                                { id: 'warm', label: 'Warm Paper', swatch: 'bg-[#FAF8F5] border-[#DDD6CB]', accent: '#18181B' },
                                { id: 'slate', label: 'Nordic Slate', swatch: 'bg-[#F8FAFC] border-[#1D4ED8]', accent: '#1D4ED8' },
                                { id: 'champagne', label: 'Champagne Gold', swatch: 'bg-[#FBF8F3] border-[#9A6B2F]', accent: '#9A6B2F' },
                                { id: 'terracotta', label: 'Terracotta Linen', swatch: 'bg-[#FAF6F1] border-[#B45309]', accent: '#B45309' },
                                { id: 'emerald', label: 'Fresh Emerald', swatch: 'bg-[#DCFCE7] border-[#16A34A]', accent: '#16A34A' },
                                { id: 'obsidian', label: 'Gallery Obsidian', swatch: 'bg-[#09090B] border-[#EA380C]', accent: '#EA380C' },
                                { id: 'navy', label: 'Signal Navy', swatch: 'bg-[#0B1220] border-[#F59E0B]', accent: '#F59E0B' },
                                { id: 'crimson', label: 'Carbon Crimson', swatch: 'bg-[#121215] border-[#DC2626]', accent: '#DC2626' },
                                { id: 'dark', label: 'Ink Dark', swatch: 'bg-[#111113] border-[#27272A]', accent: '#FAFAFA' },
                                { id: 'custom', label: 'Custom Hex', swatch: 'bg-[#EEF2FF] border-[#2563EB]', accent: null },
                              ] as { id: ThemeMode; label: string; swatch: string; accent: string | null }[]
                            ).map((mode) => (
                              <button
                                key={mode.id}
                                type="button"
                                onClick={() =>
                                  setDraft((prev) => ({
                                    ...prev,
                                    theme: {
                                      ...prev.theme,
                                      mode: mode.id,
                                      accent: mode.accent ?? prev.theme.accent,
                                      bgColor: prev.theme.bgColor || resolvedPalette.bg,
                                      surfaceColor:
                                        prev.theme.surfaceColor || resolvedPalette.surface,
                                      textColor: prev.theme.textColor || resolvedPalette.text,
                                      borderColor: prev.theme.borderColor || resolvedPalette.border,
                                    },
                                  }))
                                }
                                className={cn(
                                  'p-2.5 rounded-lg border text-left transition-colors duration-150',
                                  draft.theme.mode === mode.id
                                    ? 'border-[#18181B] bg-white'
                                    : 'border-[#E4E4E7] bg-white hover:border-[#A1A1AA]'
                                )}
                              >
                                <div className={cn('w-full h-6 rounded border mb-1.5', mode.swatch)} />
                                <span className="text-xs font-medium text-[#18181B]">
                                  {mode.label}
                                </span>
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Custom Accent Picker + Presets */}
                        <div className="border border-[#E4E4E7] rounded-xl bg-white p-4 space-y-3">
                          <ColorField
                            id="theme-accent-hex"
                            label="Primary accent color (buttons & brand mark)"
                            value={draft.theme.accent}
                            onChange={(hex) =>
                              setDraft((prev) => ({
                                ...prev,
                                theme: { ...prev.theme, accent: hex },
                              }))
                            }
                          />
                          <div className="flex flex-wrap items-center gap-1.5">
                            {ACCENT_PRESETS.map((preset) => (
                              <button
                                key={preset.value}
                                type="button"
                                onClick={() =>
                                  setDraft((prev) => ({
                                    ...prev,
                                    theme: { ...prev.theme, accent: preset.value },
                                  }))
                                }
                                className={cn(
                                  'h-7 px-2.5 rounded-md border text-[11px] font-medium inline-flex items-center gap-1.5 transition-colors',
                                  draft.theme.accent.toUpperCase() === preset.value.toUpperCase()
                                    ? 'border-[#18181B] bg-[#FAFAFA] text-[#18181B]'
                                    : 'border-[#E4E4E7] bg-white text-[#52525B]'
                                )}
                              >
                                <span
                                  className="w-2.5 h-2.5 rounded-full"
                                  style={{ backgroundColor: preset.value }}
                                />
                                <span>{preset.name}</span>
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Full Custom Surface Pickers */}
                        {draft.theme.mode === 'custom' && (
                          <div
                            data-testid="custom-color-controls"
                            className="border border-[#E4E4E7] rounded-xl bg-white p-4 space-y-4"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-[#18181B]">
                                Custom Palette
                              </span>
                              <span
                                className={cn(
                                  'text-[11px] font-mono tabular-nums',
                                  contrastRatio >= 4.5 ? 'text-[#15803D]' : 'text-[#B45309]'
                                )}
                              >
                                Contrast {contrastRatio}:1 ·{' '}
                                {contrastRatio >= 4.5 ? 'WCAG AA' : 'Low contrast'}
                              </span>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <ColorField
                                id="theme-bg-hex"
                                label="Page background"
                                value={draft.theme.bgColor || '#FFFFFF'}
                                onChange={(hex) =>
                                  setDraft((prev) => ({
                                    ...prev,
                                    theme: { ...prev.theme, bgColor: hex },
                                  }))
                                }
                              />
                              <ColorField
                                id="theme-surface-hex"
                                label="Card surface"
                                value={draft.theme.surfaceColor || '#FAFAFA'}
                                onChange={(hex) =>
                                  setDraft((prev) => ({
                                    ...prev,
                                    theme: { ...prev.theme, surfaceColor: hex },
                                  }))
                                }
                              />
                              <ColorField
                                id="theme-text-hex"
                                label="Primary text"
                                value={draft.theme.textColor || '#18181B'}
                                onChange={(hex) =>
                                  setDraft((prev) => ({
                                    ...prev,
                                    theme: { ...prev.theme, textColor: hex },
                                  }))
                                }
                              />
                              <ColorField
                                id="theme-border-hex"
                                label="Borders & dividers"
                                value={draft.theme.borderColor || '#E4E4E7'}
                                onChange={(hex) =>
                                  setDraft((prev) => ({
                                    ...prev,
                                    theme: { ...prev.theme, borderColor: hex },
                                  }))
                                }
                              />
                            </div>
                          </div>
                        )}
                      </section>

                      {/* 3. CUSTOM SHAPES & CORNERS */}
                      <section className="border border-[#E4E4E7] rounded-xl bg-white p-4 space-y-4">
                        <h2 className="text-xs font-semibold text-[#18181B]">Shapes & Corners</h2>

                        <div>
                          <Label>Card & media frame shape</Label>
                          <div className="grid grid-cols-4 gap-1.5">
                            {(
                              [
                                { id: 'none', label: 'Sharp' },
                                { id: 'sm', label: 'Subtle' },
                                { id: 'md', label: 'Rounded' },
                                { id: 'xl', label: 'Soft' },
                              ] as { id: CardRadiusOption; label: string }[]
                            ).map((opt) => (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() =>
                                  setDraft((prev) => ({
                                    ...prev,
                                    theme: { ...prev.theme, cardRadius: opt.id },
                                  }))
                                }
                                className={cn(
                                  'h-8 rounded-lg border text-xs font-medium transition-colors',
                                  (draft.theme.cardRadius ?? 'md') === opt.id
                                    ? 'bg-[#18181B] text-white border-[#18181B]'
                                    : 'bg-[#FAFAFA] text-[#52525B] border-[#E4E4E7] hover:text-[#18181B]'
                                )}
                              >
                                {opt.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div>
                          <Label>Button corner shape</Label>
                          <div className="grid grid-cols-4 gap-1.5">
                            {(
                              [
                                { id: 'none', label: 'Sharp' },
                                { id: 'sm', label: 'Subtle' },
                                { id: 'md', label: 'Rounded' },
                                { id: 'full', label: 'Pill' },
                              ] as { id: ButtonRadiusOption; label: string }[]
                            ).map((opt) => (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() =>
                                  setDraft((prev) => ({
                                    ...prev,
                                    theme: { ...prev.theme, buttonRadius: opt.id },
                                  }))
                                }
                                className={cn(
                                  'h-8 rounded-lg border text-xs font-medium transition-colors',
                                  (draft.theme.buttonRadius ?? 'md') === opt.id
                                    ? 'bg-[#18181B] text-white border-[#18181B]'
                                    : 'bg-[#FAFAFA] text-[#52525B] border-[#E4E4E7] hover:text-[#18181B]'
                                )}
                              >
                                {opt.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Selective Scroll Animation Control */}
                        <div className="pt-3 border-t border-[#E4E4E7]">
                          <div className="flex items-center justify-between gap-2 mb-1.5">
                            <Label className="mb-0">Scroll reveal animation (live site)</Label>
                            <span className="text-[11px] font-mono text-[#71717A]">
                              Active: {resolveSiteScrollAnimation(draft.template, draft.theme.scrollAnimation)}
                            </span>
                          </div>
                          <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                            {(
                              [
                                { id: 'none', label: 'None (Static)' },
                                { id: 'rise', label: 'Editorial Rise' },
                                { id: 'curtain', label: 'Luxury Curtain' },
                                { id: 'slide', label: 'Side Slide' },
                                { id: 'zoom', label: 'Scale Zoom' },
                              ] as { id: ScrollAnimationStyle; label: string }[]
                            ).map((opt) => {
                              const currentAnim = resolveSiteScrollAnimation(
                                draft.template,
                                draft.theme.scrollAnimation
                              );
                              return (
                                <button
                                  key={opt.id}
                                  type="button"
                                  onClick={() =>
                                    setDraft((prev) => ({
                                      ...prev,
                                      theme: { ...prev.theme, scrollAnimation: opt.id },
                                    }))
                                  }
                                  className={cn(
                                    'h-8 px-2 rounded-lg border text-[11px] font-medium transition-colors whitespace-nowrap',
                                    currentAnim === opt.id
                                      ? 'bg-[#18181B] text-white border-[#18181B]'
                                      : 'bg-[#FAFAFA] text-[#52525B] border-[#E4E4E7] hover:text-[#18181B]'
                                  )}
                                >
                                  {opt.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </section>

                      {/* 4. CUSTOM FONTS */}
                      <section className="border border-[#E4E4E7] rounded-xl bg-white p-4 space-y-4">
                        <h2 className="text-xs font-semibold text-[#18181B]">Typography & Fonts</h2>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <Label htmlFor="heading-font-select">Heading font</Label>
                            <select
                              id="heading-font-select"
                              value={currentHeadingFont}
                              onChange={(e) => {
                                const font = e.target.value as CustomFontFamily;
                                const isSerif =
                                  font === 'Source Serif 4' ||
                                  font === 'Playfair Display' ||
                                  font === 'Lora';
                                setDraft((prev) => ({
                                  ...prev,
                                  theme: {
                                    ...prev.theme,
                                    headingFont: font,
                                    font: isSerif ? 'serif' : 'sans',
                                  },
                                }));
                              }}
                              className="w-full h-9 rounded-lg border border-[#E4E4E7] bg-white px-2.5 text-xs text-[#18181B] focus:border-[#18181B] focus:outline-none"
                            >
                              {ALLOWED_FONTS.map((f) => (
                                <option key={f} value={f}>
                                  {f}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <Label htmlFor="body-font-select">Body font</Label>
                            <select
                              id="body-font-select"
                              value={currentBodyFont}
                              onChange={(e) =>
                                setDraft((prev) => ({
                                  ...prev,
                                  theme: {
                                    ...prev.theme,
                                    bodyFont: e.target.value as CustomFontFamily,
                                  },
                                }))
                              }
                              className="w-full h-9 rounded-lg border border-[#E4E4E7] bg-white px-2.5 text-xs text-[#18181B] focus:border-[#18181B] focus:outline-none"
                            >
                              {ALLOWED_FONTS.map((f) => (
                                <option key={f} value={f}>
                                  {f}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div className="border border-[#E4E4E7] rounded-lg bg-[#FAFAFA] p-3.5">
                          <p
                            style={{ fontFamily: getFontStack(currentHeadingFont) }}
                            className="text-base font-semibold text-[#18181B] tracking-tight"
                          >
                            {draft.profile.name} — Editorial Specimen
                          </p>
                          <p
                            style={{ fontFamily: getFontStack(currentBodyFont) }}
                            className="text-xs text-[#52525B] mt-1 leading-relaxed"
                          >
                            Clean Swiss typography pairs {currentHeadingFont} headings with{' '}
                            {currentBodyFont} body copy.
                          </p>
                        </div>
                      </section>
                    </div>
                  )}

                  {activeTab === 'sections' && (
                    <CustomSectionsEditor draft={draft} onChangeDraft={setDraft} />
                  )}
                </div>

                {/* Right Framed Real-Time Browser / Mobile Preview */}
                <div className="xl:col-span-7 bg-[#F4F4F5] p-5 flex flex-col xl:max-h-[calc(100vh-3.5rem)]">
                  <div className="h-10 px-4 bg-white border border-[#E4E4E7] rounded-t-xl flex items-center justify-between gap-4 shrink-0">
                    <div className="flex items-center gap-2 text-xs font-mono text-[#52525B] truncate">
                      <Globe className="w-3.5 h-3.5 text-[#71717A] shrink-0" strokeWidth={1.5} />
                      <span className="truncate">
                        {draft.plan === 'pro' && draft.customDomain
                          ? draft.customDomain
                          : `${draft.slug}.webixo.in`}
                      </span>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        aria-label="Preview desktop layout"
                        onClick={() => setPreviewDevice('desktop')}
                        className={cn(
                          'h-7 w-7 rounded-md inline-flex items-center justify-center border transition-colors',
                          previewDevice === 'desktop'
                            ? 'bg-[#18181B] text-white border-[#18181B]'
                            : 'bg-white text-[#52525B] border-[#E4E4E7]'
                        )}
                      >
                        <Monitor className="w-3.5 h-3.5" strokeWidth={1.5} />
                      </button>
                      <button
                        type="button"
                        aria-label="Preview mobile layout"
                        onClick={() => setPreviewDevice('mobile')}
                        className={cn(
                          'h-7 w-7 rounded-md inline-flex items-center justify-center border transition-colors',
                          previewDevice === 'mobile'
                            ? 'bg-[#18181B] text-white border-[#18181B]'
                            : 'bg-white text-[#52525B] border-[#E4E4E7]'
                        )}
                      >
                        <Smartphone className="w-3.5 h-3.5" strokeWidth={1.5} />
                      </button>
                    </div>
                  </div>

                  <div className="flex-1 overflow-y-auto border-x border-b border-[#E4E4E7] rounded-b-xl bg-[#E4E4E7]/40 p-4 flex justify-center">
                    <div
                      className={cn(
                        'bg-white border border-[#E4E4E7] rounded-lg overflow-hidden h-fit transition-all duration-150',
                        previewDevice === 'mobile' ? 'w-[375px]' : 'w-full'
                      )}
                    >
                      <SiteRenderer
                        site={draft}
                        platformConfig={platformConfig}
                        previewMode={previewDevice}
                        isEmbeddedPreview
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* CONTENT / PRODUCT MANAGER */}
            {activeTab === 'content' && (
              <div className="p-6 md:p-8 max-w-5xl w-full space-y-8">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <h1 className="text-xl font-semibold text-[#18181B]">{itemNoun} Manager</h1>
                    <p className="text-xs text-[#71717A] mt-1">
                      Add, edit, or remove {itemNoun.toLowerCase()}s shown on{' '}
                      <span className="font-mono text-[#18181B]">{draft.slug}.webixo.in</span>.
                    </p>
                  </div>
                  <span className="text-xs font-mono tabular-nums text-[#71717A]">
                    {draft.items.length} / 24 items
                  </span>
                </div>

                {/* Add / Edit Item Form */}
                <form
                  onSubmit={handleSaveItem}
                  className="border border-[#E4E4E7] rounded-xl bg-[#FAFAFA] p-5 space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-[#18181B]">
                      {editingItemId ? `Edit ${itemNoun}` : `Add new ${itemNoun}`}
                    </h2>
                    {editingItemId && (
                      <button
                        type="button"
                        onClick={resetItemForm}
                        className="text-xs text-[#52525B] hover:text-[#18181B]"
                      >
                        Cancel edit
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="item-title">{itemNoun} title</Label>
                      <Input
                        id="item-title"
                        value={itemTitle}
                        onChange={(e) => setItemTitle(e.target.value)}
                        placeholder={
                          draft.template === 'ecommerce'
                            ? 'e.g., Ceramic Espresso Cup'
                            : draft.template === 'business' || draft.template === 'agency'
                            ? 'e.g., Custom Websites'
                            : 'e.g., FinTech Design System'
                        }
                      />
                    </div>

                    {draft.template === 'ecommerce' ? (
                      <div>
                        <Label htmlFor="item-price">Price (INR ₹)</Label>
                        <Input
                          id="item-price"
                          type="number"
                          min={1}
                          value={itemPrice}
                          onChange={(e) => setItemPrice(e.target.value)}
                        />
                      </div>
                    ) : draft.template === 'business' || draft.template === 'agency' ? (
                      <div>
                        <Label htmlFor="item-icon">Icon</Label>
                        <select
                          id="item-icon"
                          value={itemIcon}
                          onChange={(e) => setItemIcon(e.target.value)}
                          className="w-full h-10 rounded-lg border border-[#E4E4E7] bg-white px-3 text-sm text-[#18181B]"
                        >
                          {[
                            'Globe',
                            'TrendingUp',
                            'PenTool',
                            'Zap',
                            'Compass',
                            'Layers',
                            'Building2',
                            'Briefcase',
                          ].map((icon) => (
                            <option key={icon} value={icon}>
                              {icon}
                            </option>
                          ))}
                        </select>
                      </div>
                    ) : (
                      <div>
                        <Label htmlFor="item-category">Category & year</Label>
                        <Input
                          id="item-category"
                          value={itemCategory}
                          onChange={(e) => setItemCategory(e.target.value)}
                          placeholder="Product Design · 2026"
                        />
                      </div>
                    )}
                  </div>

                  <div>
                    <Label htmlFor="item-summary">Summary</Label>
                    <Textarea
                      id="item-summary"
                      rows={2}
                      value={itemSummary}
                      onChange={(e) => setItemSummary(e.target.value)}
                      placeholder="Concise description visible on the card..."
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {draft.template !== 'business' && draft.template !== 'agency' && (
                      <div className="space-y-2">
                        <Label htmlFor="item-image">Item image (upload, URL, or preset)</Label>
                        <div className="flex flex-wrap items-center gap-2">
                          <label className="h-9 px-3 rounded-lg border border-[#E4E4E7] bg-white hover:bg-[#FAFAFA] text-xs font-medium text-[#18181B] inline-flex items-center gap-1.5 cursor-pointer shrink-0">
                            <Upload className="w-3.5 h-3.5" strokeWidth={1.5} />
                            <span>Upload photo</span>
                            <input
                              type="file"
                              accept="image/png,image/jpeg,image/webp"
                              onChange={async (e) => {
                                const file = e.target.files?.[0];
                                e.target.value = '';
                                if (!file) return;
                                try {
                                  const url = await processAndUploadImage(file, {
                                    maxDim: 960,
                                    quality: 0.85,
                                  });
                                  setItemImage(url);
                                } catch {
                                  // Keep current item image on invalid file
                                }
                              }}
                              className="hidden"
                            />
                          </label>
                          <select
                            id="item-image"
                            value={
                              ASSET_CHOICES.some((a) => a.url === itemImage) ? itemImage : ''
                            }
                            onChange={(e) => {
                              if (e.target.value) setItemImage(e.target.value);
                            }}
                            className="flex-1 min-w-[140px] h-9 rounded-lg border border-[#E4E4E7] bg-white px-2.5 text-xs text-[#18181B]"
                          >
                            <option value="">Or pick preset...</option>
                            {ASSET_CHOICES.map((asset) => (
                              <option key={asset.url} value={asset.url}>
                                {asset.label}
                              </option>
                            ))}
                          </select>
                        </div>
                        <Input
                          aria-label="Item image URL"
                          value={itemImage && !itemImage.startsWith('data:') ? itemImage : ''}
                          onChange={(e) => setItemImage(e.target.value)}
                          placeholder="Or paste HTTPS image URL"
                          className="h-9 text-xs font-mono"
                        />
                      </div>
                    )}

                    {draft.template === 'ecommerce' && (
                      <div>
                        <Label htmlFor="item-spec">Short spec</Label>
                        <Input
                          id="item-spec"
                          value={itemSpec}
                          onChange={(e) => setItemSpec(e.target.value)}
                          placeholder="e.g., 250ml · Matte stoneware"
                        />
                      </div>
                    )}
                  </div>

                  {draft.template === 'ecommerce' && (
                    <label className="inline-flex items-center gap-2 text-xs text-[#52525B]">
                      <input
                        type="checkbox"
                        checked={itemInStock}
                        onChange={(e) => setItemInStock(e.target.checked)}
                        className="rounded border-[#E4E4E7]"
                      />
                      <span>Item is currently in stock</span>
                    </label>
                  )}

                  {itemFormError && <p className="text-xs text-[#B91C1C]">{itemFormError}</p>}

                  <div className="flex items-center gap-2">
                    <Button type="submit" size="sm">
                      {editingItemId ? `Update ${itemNoun}` : `Add ${itemNoun}`}
                    </Button>
                  </div>
                </form>

                {/* Clean Table List View */}
                <div className="border border-[#E4E4E7] rounded-xl overflow-hidden bg-white">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-[#E4E4E7] bg-[#FAFAFA] text-[11px] font-medium text-[#71717A]">
                          <th className="py-3 px-4">{itemNoun}</th>
                          <th className="py-3 px-4">Summary</th>
                          {draft.template === 'ecommerce' && (
                            <th className="py-3 px-4 text-right">Price</th>
                          )}
                          <th className="py-3 px-4 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E4E4E7] text-sm">
                        {draft.items.length === 0 ? (
                          <tr>
                            <td colSpan={4} className="py-10 text-center text-xs text-[#71717A]">
                              No {itemNoun.toLowerCase()}s yet. Use the form above to add your first
                              one.
                            </td>
                          </tr>
                        ) : (
                          draft.items.map((item) => (
                            <tr key={item.id} className="hover:bg-[#FAFAFA] transition-colors">
                              <td className="py-3.5 px-4 font-medium text-[#18181B] align-top">
                                <p>{item.title}</p>
                                {item.spec && (
                                  <p className="text-xs text-[#71717A] font-normal mt-0.5">
                                    {item.spec}
                                  </p>
                                )}
                              </td>
                              <td className="py-3.5 px-4 text-xs text-[#52525B] max-w-md align-top">
                                {item.summary}
                              </td>
                              {draft.template === 'ecommerce' && (
                                <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums text-[#18181B] align-top whitespace-nowrap">
                                  <p>{formatINR(item.priceInr ?? 0)}</p>
                                  <p
                                    className={cn(
                                      'text-[11px] font-sans mt-0.5',
                                      item.inStock !== false ? 'text-[#15803D]' : 'text-[#B91C1C]'
                                    )}
                                  >
                                    {item.inStock !== false ? 'In stock' : 'Sold out'}
                                  </p>
                                </td>
                              )}
                              <td className="py-3.5 px-4 text-right align-top whitespace-nowrap">
                                <div className="inline-flex items-center gap-2">
                                  <Button
                                    size="sm"
                                    variant="secondary"
                                    onClick={() => startEditItem(item)}
                                  >
                                    Edit
                                  </Button>
                                  <button
                                    type="button"
                                    aria-label={`Delete ${item.title}`}
                                    onClick={() => void handleDeleteItem(item.id)}
                                    className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-[#E4E4E7] text-[#71717A] hover:text-[#B91C1C] hover:border-[#FECACA]"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* ENQUIRY INBOX */}
            {activeTab === 'enquiries' && (
              <div className="p-6 md:p-8 max-w-5xl w-full space-y-6">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <h1 className="text-xl font-semibold text-[#18181B]">Enquiry Inbox</h1>
                    <p className="text-xs text-[#71717A] mt-1">
                      Leads submitted via the contact form on{' '}
                      <span className="font-mono text-[#18181B]">{draft.slug}.webixo.in</span>.
                    </p>
                  </div>

                  <div className="inline-flex items-center gap-1 p-1 bg-[#FAFAFA] border border-[#E4E4E7] rounded-lg">
                    {(['all', 'new', 'replied', 'archived'] as const).map((status) => (
                      <button
                        key={status}
                        type="button"
                        onClick={() => setEnquiryFilter(status)}
                        className={cn(
                          'h-8 px-3 rounded-md text-xs font-medium capitalize transition-colors',
                          enquiryFilter === status
                            ? 'bg-white text-[#18181B] border border-[#E4E4E7]'
                            : 'text-[#52525B] hover:text-[#18181B] border border-transparent'
                        )}
                      >
                        {status}
                      </button>
                    ))}
                  </div>
                </div>

                <Web3FormsSettingsCard draft={draft} onChangeDraft={setDraft} />

                <div className="border border-[#E4E4E7] rounded-xl overflow-hidden bg-white">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-[#E4E4E7] bg-[#FAFAFA] text-[11px] font-medium text-[#71717A]">
                          <th className="py-3 px-4">Sender</th>
                          <th className="py-3 px-4">Message</th>
                          <th className="py-3 px-4">Status</th>
                          <th className="py-3 px-4 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E4E4E7] text-sm">
                        {siteEnquiries.length === 0 ? (
                          <tr>
                            <td colSpan={4} className="py-12 text-center text-xs text-[#71717A]">
                              No enquiries matching this filter yet.
                            </td>
                          </tr>
                        ) : (
                          siteEnquiries.map((enq) => (
                            <tr key={enq.id} className="hover:bg-[#FAFAFA] transition-colors">
                              <td className="py-3.5 px-4 align-top whitespace-nowrap">
                                <p className="font-medium text-[#18181B] text-xs">
                                  {enq.senderName}
                                </p>
                                <p className="text-[11px] text-[#71717A] font-mono mt-0.5">
                                  {enq.senderEmail}
                                </p>
                              </td>
                              <td className="py-3.5 px-4 text-xs text-[#52525B] max-w-md align-top leading-relaxed">
                                {enq.message}
                              </td>
                              <td className="py-3.5 px-4 align-top text-xs capitalize whitespace-nowrap">
                                <span
                                  className={cn(
                                    'font-medium',
                                    enq.status === 'new'
                                      ? 'text-[#18181B]'
                                      : enq.status === 'replied'
                                      ? 'text-[#15803D]'
                                      : 'text-[#71717A]'
                                  )}
                                >
                                  {enq.status}
                                </span>
                              </td>
                              <td className="py-3.5 px-4 text-right align-top whitespace-nowrap">
                                <div className="inline-flex items-center gap-2">
                                  {enq.status !== 'replied' && (
                                    <Button
                                      size="sm"
                                      variant="secondary"
                                      onClick={() =>
                                        void updateEnquiryStatus(draft.slug, enq.id, 'replied')
                                      }
                                    >
                                      Mark replied
                                    </Button>
                                  )}
                                  <button
                                    type="button"
                                    aria-label={`Delete enquiry from ${enq.senderName}`}
                                    onClick={() => void deleteEnquiry(draft.slug, enq.id)}
                                    className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-[#E4E4E7] text-[#71717A] hover:text-[#B91C1C]"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* SEO & DOMAIN SETTINGS */}
            {activeTab === 'seo' && (
              <div className="p-6 md:p-8 max-w-4xl w-full space-y-8">
                <div>
                  <h1 className="text-xl font-semibold text-[#18181B]">SEO & Domain Settings</h1>
                  <p className="text-xs text-[#71717A] mt-1">
                    Configure metadata, subdomain routing, and verify Google indexing readiness.
                  </p>
                </div>

                {/* Readiness Gate Summary */}
                <div className="border border-[#E4E4E7] rounded-xl p-5 bg-[#FAFAFA] space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-[#18181B]">Google Indexing Gate</h2>
                    <span
                      className={cn(
                        'text-xs font-medium',
                        readiness.ready ? 'text-[#15803D]' : 'text-[#B45309]'
                      )}
                    >
                      {readiness.ready ? 'Ready to publish' : 'Action needed'}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-[#E4E4E7] text-xs">
                    <div>
                      <p className="text-[#71717A]">Word count (150 min)</p>
                      <p className="font-mono tabular-nums text-sm font-semibold text-[#18181B] mt-0.5">
                        {readiness.wordCount} words
                      </p>
                    </div>
                    <div>
                      <p className="text-[#71717A]">Meta title (10+ chars)</p>
                      <p className="font-mono tabular-nums text-sm font-semibold text-[#18181B] mt-0.5">
                        {draft.seo.metaTitle.trim().length} / 120 chars
                      </p>
                    </div>
                    <div>
                      <p className="text-[#71717A]">Meta description (40+ chars)</p>
                      <p className="font-mono tabular-nums text-sm font-semibold text-[#18181B] mt-0.5">
                        {draft.seo.metaDescription.trim().length} / 300 chars
                      </p>
                    </div>
                  </div>
                </div>

                <div className="space-y-5 max-w-2xl">
                  <div>
                    <Label htmlFor="seo-slug">Subdomain slug</Label>
                    <div className="flex items-center">
                      <Input
                        id="seo-slug"
                        value={draft.slug}
                        onChange={(e) => {
                          const next = normalizeSlug(e.target.value);
                          setDraft((prev) => ({ ...prev, slug: next }));
                        }}
                        className="rounded-r-none font-mono"
                      />
                      <span className="h-10 px-3 inline-flex items-center bg-[#FAFAFA] border border-l-0 border-[#E4E4E7] rounded-r-lg text-xs font-mono text-[#71717A] shrink-0">
                        .webixo.in
                      </span>
                    </div>
                    <p className="text-[11px] text-[#71717A] mt-1 font-mono">
                      Live path route: /site/{draft.slug}
                    </p>
                  </div>

                  <div>
                    <Label htmlFor="seo-title">Meta Title</Label>
                    <Input
                      id="seo-title"
                      maxLength={120}
                      value={draft.seo.metaTitle}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          seo: { ...prev.seo, metaTitle: e.target.value },
                        }))
                      }
                    />
                  </div>

                  <div>
                    <Label htmlFor="seo-desc">Meta Description</Label>
                    <Textarea
                      id="seo-desc"
                      rows={3}
                      maxLength={300}
                      value={draft.seo.metaDescription}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          seo: { ...prev.seo, metaDescription: e.target.value },
                        }))
                      }
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="seo-favicon">Favicon initials (max 3 chars)</Label>
                      <Input
                        id="seo-favicon"
                        maxLength={3}
                        value={draft.seo.faviconText}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            seo: { ...prev.seo, faviconText: e.target.value.toUpperCase() },
                          }))
                        }
                        className="font-mono uppercase"
                      />
                    </div>

                    <div>
                      <Label htmlFor="seo-domain">
                        Custom domain {draft.plan === 'free' ? '(Pro plan — ₹999/yr)' : '(Active)'}
                      </Label>
                      <Input
                        id="seo-domain"
                        disabled={draft.plan !== 'pro'}
                        value={draft.customDomain}
                        onChange={(e) =>
                          setDraft((prev) => ({ ...prev, customDomain: e.target.value }))
                        }
                        placeholder={
                          draft.plan === 'pro' ? 'yourbrand.in' : 'Upgrade to Pro to connect domain'
                        }
                        className="font-mono"
                      />
                    </div>
                  </div>

                  <div className="pt-2 flex flex-wrap items-center gap-3">
                    <Button onClick={() => void handleSaveDraft()} disabled={saving}>
                      Save SEO settings
                    </Button>
                    <a
                      href="/sitemap.xml"
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs font-mono text-[#52525B] hover:text-[#18181B] underline underline-offset-4"
                    >
                      Inspect /sitemap.xml
                    </a>
                    <a
                      href="/robots.txt"
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs font-mono text-[#52525B] hover:text-[#18181B] underline underline-offset-4"
                    >
                      Inspect /robots.txt
                    </a>
                  </div>
                </div>
              </div>
            )}

            {/* SIMPLE ANALYTICS */}
            {activeTab === 'analytics' && (
              <div className="p-6 md:p-8 max-w-5xl w-full space-y-8">
                <div>
                  <h1 className="text-xl font-semibold text-[#18181B]">Analytics</h1>
                  <p className="text-xs text-[#71717A] mt-1">
                    Clean, privacy-friendly traffic and WhatsApp conversion metrics for{' '}
                    <span className="font-mono text-[#18181B]">{draft.slug}.webixo.in</span>.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="border border-[#E4E4E7] rounded-xl p-5 bg-white">
                    <p className="text-xs text-[#71717A]">Page Views</p>
                    <p className="text-2xl font-bold font-mono tabular-nums text-[#18181B] mt-2">
                      {draft.pageViews.toLocaleString('en-IN')}
                    </p>
                  </div>
                  <div className="border border-[#E4E4E7] rounded-xl p-5 bg-white">
                    <p className="text-xs text-[#71717A]">WhatsApp Clicks</p>
                    <p className="text-2xl font-bold font-mono tabular-nums text-[#18181B] mt-2">
                      {draft.whatsappClicks.toLocaleString('en-IN')}
                    </p>
                  </div>
                  <div className="border border-[#E4E4E7] rounded-xl p-5 bg-white">
                    <p className="text-xs text-[#71717A]">Contact Enquiries</p>
                    <p className="text-2xl font-bold font-mono tabular-nums text-[#18181B] mt-2">
                      {siteEnquiries.length}
                    </p>
                  </div>
                  <div className="border border-[#E4E4E7] rounded-xl p-5 bg-white">
                    <p className="text-xs text-[#71717A]">WhatsApp CTR</p>
                    <p className="text-2xl font-bold font-mono tabular-nums text-[#18181B] mt-2">
                      {draft.pageViews > 0
                        ? `${((draft.whatsappClicks / draft.pageViews) * 100).toFixed(1)}%`
                        : '0.0%'}
                    </p>
                  </div>
                </div>

                <div className="border border-[#E4E4E7] rounded-xl overflow-hidden bg-white">
                  <div className="px-5 py-3.5 bg-[#FAFAFA] border-b border-[#E4E4E7]">
                    <h2 className="text-xs font-semibold text-[#18181B]">All Sites Overview</h2>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-[#E4E4E7] text-[11px] font-medium text-[#71717A]">
                          <th className="py-3 px-5">Site</th>
                          <th className="py-3 px-5">Template</th>
                          <th className="py-3 px-5 text-right">Page Views</th>
                          <th className="py-3 px-5 text-right">WhatsApp Clicks</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E4E4E7] text-xs">
                        {sites.map((s) => (
                          <tr key={s.slug} className="hover:bg-[#FAFAFA]">
                            <td className="py-3 px-5 font-medium text-[#18181B]">
                              {s.profile.name}{' '}
                              <span className="font-mono text-[#71717A] font-normal">
                                ({s.slug}.webixo.in)
                              </span>
                            </td>
                            <td className="py-3 px-5 capitalize text-[#52525B]">{s.template}</td>
                            <td className="py-3 px-5 text-right font-mono tabular-nums text-[#18181B]">
                              {s.pageViews.toLocaleString('en-IN')}
                            </td>
                            <td className="py-3 px-5 text-right font-mono tabular-nums text-[#18181B]">
                              {s.whatsappClicks.toLocaleString('en-IN')}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* SITE ADMIN PASSWORD SECURITY TAB */}
            {activeTab === 'security' && (
              <div className="p-6 md:p-8 max-w-3xl w-full space-y-6">
                <div>
                  <h1 className="text-xl font-semibold text-[#18181B]">Site Admin Password</h1>
                  <p className="text-xs text-[#71717A] mt-1">
                    Protect{' '}
                    <span className="font-mono text-[#18181B]">{draft.slug}.webixo.in</span> with a
                    dedicated password so only authorized editors can modify its content, products,
                    or settings.
                  </p>
                </div>

                {/* Protection Status Card */}
                <div className="border border-[#E4E4E7] rounded-xl p-5 bg-[#FAFAFA] flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg border border-[#E4E4E7] bg-white flex items-center justify-center text-[#18181B] shrink-0">
                      {siteProtected ? (
                        <ShieldCheck className="w-4 h-4 text-[#15803D]" strokeWidth={1.5} />
                      ) : (
                        <KeyRound className="w-4 h-4 text-[#71717A]" strokeWidth={1.5} />
                      )}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-[#18181B]">
                        {siteProtected ? 'Site Password Active' : 'No Site Password Set'}
                      </p>
                      <p className="text-xs text-[#71717A]">
                        {siteProtected
                          ? 'Hashed on the server with salted scrypt and brute-force lockout protection.'
                          : 'Anyone with workspace access can currently edit this site.'}
                      </p>
                    </div>
                  </div>

                  {siteProtected && (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => lockSiteSession(draft.slug)}
                    >
                      <Lock className="w-3.5 h-3.5" strokeWidth={1.5} />
                      <span>Lock site now</span>
                    </Button>
                  )}
                </div>

                {securityFeedback && (
                  <div
                    className={cn(
                      'border rounded-xl px-4 py-3 text-xs font-medium flex items-center gap-2',
                      securityFeedback.type === 'ok'
                        ? 'border-[#E4E4E7] bg-[#FAFAFA] text-[#15803D]'
                        : 'border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]'
                    )}
                  >
                    {securityFeedback.type === 'ok' ? (
                      <Check className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                    ) : (
                      <AlertCircle className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                    )}
                    <span>{securityFeedback.text}</span>
                  </div>
                )}

                {/* Set / Update Site Admin Password Form */}
                <form
                  onSubmit={handleSaveSitePassword}
                  className="border border-[#E4E4E7] rounded-xl bg-white p-6 space-y-4"
                >
                  <div>
                    <h2 className="text-sm font-semibold text-[#18181B]">
                      {siteProtected ? 'Change Site Admin Password' : 'Set Site Admin Password'}
                    </h2>
                    <p className="text-xs text-[#71717A] mt-0.5">
                      Use at least 6 characters. Passwords are never saved in browser storage.
                    </p>
                  </div>

                  {siteProtected && (
                    <div>
                      <Label htmlFor="site-current-pwd">Current site password</Label>
                      <Input
                        id="site-current-pwd"
                        type="password"
                        autoComplete="current-password"
                        value={siteCurrentPwd}
                        onChange={(e) => setSiteCurrentPwd(e.target.value)}
                        placeholder="Enter current site password"
                      />
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="site-new-pwd">New site password</Label>
                      <Input
                        id="site-new-pwd"
                        type="password"
                        autoComplete="new-password"
                        value={siteNewPwd}
                        onChange={(e) => setSiteNewPwd(e.target.value)}
                        placeholder="Minimum 6 characters"
                      />
                    </div>
                    <div>
                      <Label htmlFor="site-confirm-pwd">Confirm site password</Label>
                      <Input
                        id="site-confirm-pwd"
                        type="password"
                        autoComplete="new-password"
                        value={siteConfirmPwd}
                        onChange={(e) => setSiteConfirmPwd(e.target.value)}
                        placeholder="Re-enter password"
                      />
                    </div>
                  </div>

                  <Button type="submit" disabled={securityBusy}>
                    <Lock className="w-3.5 h-3.5" strokeWidth={1.5} />
                    <span>
                      {securityBusy
                        ? 'Saving...'
                        : siteProtected
                        ? 'Update site password'
                        : 'Enable site password'}
                    </span>
                  </Button>
                </form>

                {/* Remove Password Form */}
                {siteProtected && (
                  <form
                    onSubmit={handleRemoveSitePassword}
                    className="border border-[#E4E4E7] rounded-xl bg-white p-6 space-y-4"
                  >
                    <div>
                      <h2 className="text-sm font-semibold text-[#18181B]">
                        Remove Site Password
                      </h2>
                      <p className="text-xs text-[#71717A] mt-0.5">
                        Confirm your current site password to disable the editor lock for{' '}
                        <span className="font-mono">{draft.slug}</span>.
                      </p>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-end gap-3">
                      <div className="flex-1">
                        <Label htmlFor="site-remove-pwd">Current site password</Label>
                        <Input
                          id="site-remove-pwd"
                          type="password"
                          autoComplete="current-password"
                          value={removePwdInput}
                          onChange={(e) => setRemovePwdInput(e.target.value)}
                          placeholder="Confirm current password"
                        />
                      </div>
                      <Button type="submit" variant="danger" disabled={securityBusy}>
                        Remove password
                      </Button>
                    </div>
                  </form>
                )}
              </div>
            )}
          </>
        )}
      </div>

      {/* CREATE NEW WEBSITE WIZARD MODAL */}
      {showCreateModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Create a new website"
          data-testid="create-site-modal"
          className="fixed inset-0 z-50 bg-black/30 flex items-center justify-center p-4 overflow-y-auto"
        >
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto border border-[#E4E4E7] rounded-xl bg-white p-6 space-y-5 my-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold tracking-tight text-[#18181B]">
                  Create &amp; Publish Your Website
                </h2>
                <p className="text-xs text-[#71717A] mt-0.5">
                  Pick from 10 tailored templates with curated palettes and optional scroll motion.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close create website dialog"
                onClick={() => setShowCreateModal(false)}
                className="p-1.5 rounded-lg text-[#71717A] hover:text-[#18181B] hover:bg-[#FAFAFA]"
              >
                <X className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>

            {/* Template Cards (10 Distinct Templates) */}
            <div>
              <Label>1. Choose website template (10 models)</Label>
              <div className="grid grid-cols-2 sm:grid-cols-2 gap-2">
                {TEMPLATE_CATALOG.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => setNewSiteTemplate(tpl.id)}
                    className={cn(
                      'p-3 rounded-lg border text-left transition-colors duration-150',
                      newSiteTemplate === tpl.id
                        ? 'border-[#18181B] bg-[#FAFAFA]'
                        : 'border-[#E4E4E7] bg-white hover:border-[#A1A1AA]'
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-[#18181B]">{tpl.label}</p>
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: tpl.defaultAccent }}
                      />
                    </div>
                    <p className="text-[11px] text-[#71717A] mt-0.5 line-clamp-1">
                      {tpl.colorName} · {tpl.motionLabel}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            {/* Name & Slug */}
            <div className="space-y-3.5">
              <div>
                <Label htmlFor="create-site-name">2. Website or business name</Label>
                <Input
                  id="create-site-name"
                  value={newSiteName}
                  onChange={(e) => {
                    const val = e.target.value;
                    setNewSiteName(val);
                    if (!slugTouched) {
                      setNewSiteSlug(normalizeSlug(val));
                    }
                  }}
                  placeholder="e.g., Malabar Bakehouse"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <Label htmlFor="create-site-slug" className="mb-0">
                    3. Live website link (slug)
                  </Label>
                  {slugStatus.checking ? (
                    <span className="text-[11px] font-mono text-[#71717A]">Checking...</span>
                  ) : slugStatus.available === true ? (
                    <span className="text-[11px] font-mono text-[#15803D]">Available</span>
                  ) : slugStatus.available === false ? (
                    <span className="text-[11px] font-mono text-[#B91C1C]">Taken</span>
                  ) : null}
                </div>
                <div className="flex items-center">
                  <Input
                    id="create-site-slug"
                    value={newSiteSlug}
                    onChange={(e) => {
                      setSlugTouched(true);
                      setNewSiteSlug(normalizeSlug(e.target.value));
                    }}
                    placeholder="malabar-bakehouse"
                    className="rounded-r-none font-mono text-xs"
                  />
                  <span className="h-10 px-3 inline-flex items-center bg-[#FAFAFA] border border-l-0 border-[#E4E4E7] rounded-r-lg text-xs font-mono text-[#71717A] shrink-0">
                    .webixo.in
                  </span>
                </div>
                {newSiteSlug && (
                  <p className="text-[11px] font-mono text-[#71717A] mt-1">
                    Instant live URL: /site/{newSiteSlug}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="create-site-role">Category / tagline</Label>
                  <Input
                    id="create-site-role"
                    value={newSiteRole}
                    onChange={(e) => setNewSiteRole(e.target.value)}
                    placeholder="Artisan Bakery & Café"
                  />
                </div>
                <div>
                  <Label htmlFor="create-site-location">City / location</Label>
                  <Input
                    id="create-site-location"
                    value={newSiteLocation}
                    onChange={(e) => setNewSiteLocation(e.target.value)}
                    placeholder="Kochi, Kerala"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="create-site-whatsapp">WhatsApp number</Label>
                  <Input
                    id="create-site-whatsapp"
                    value={newSiteWhatsapp}
                    onChange={(e) => setNewSiteWhatsapp(e.target.value)}
                    placeholder="+91 98470 00000"
                  />
                </div>
                <div>
                  <Label htmlFor="create-site-password">Site admin password (optional)</Label>
                  <Input
                    id="create-site-password"
                    type="password"
                    autoComplete="new-password"
                    value={newSitePassword}
                    onChange={(e) => setNewSitePassword(e.target.value)}
                    placeholder="Min 6 chars to lock edits"
                  />
                </div>
              </div>
            </div>

            {createError && (
              <p className="text-xs text-[#B91C1C] flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
                <span>{createError}</span>
              </p>
            )}

            <div className="pt-2 border-t border-[#E4E4E7] flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2.5">
              <Button
                variant="secondary"
                disabled={creatingSite}
                onClick={() => void handleCreateSiteSubmit(false)}
              >
                Create &amp; Edit First
              </Button>
              <Button
                disabled={creatingSite}
                onClick={() => void handleCreateSiteSubmit(true)}
              >
                {creatingSite ? 'Creating...' : 'Create & Publish Live'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* WEBSITE PUBLISHED LIVE CONFIRMATION MODAL */}
      {publishedModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Website published live"
          data-testid="publish-success-modal"
          className="fixed inset-0 z-50 bg-black/30 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md border border-[#E4E4E7] rounded-xl bg-white p-6 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] flex items-center justify-center text-[#15803D] shrink-0">
                  <Check className="w-5 h-5" strokeWidth={2} />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-[#18181B]">
                    Your website is live!
                  </h2>
                  <p className="text-xs text-[#71717A] mt-0.5">
                    {publishedModal.name} is published and indexed in sitemap.xml.
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close publish confirmation"
                onClick={() => setPublishedModal(null)}
                className="p-1 text-[#71717A] hover:text-[#18181B]"
              >
                <X className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>

            <div className="border border-[#E4E4E7] rounded-lg bg-[#FAFAFA] p-3.5 space-y-2">
              <p className="text-[11px] font-medium text-[#71717A]">Shareable public link</p>
              <div className="flex items-center gap-2">
                <code className="flex-1 text-xs font-mono text-[#18181B] truncate">
                  {publishedModal.publicUrl}
                </code>
                <Button size="sm" variant="secondary" onClick={() => void handleCopyPublishedUrl()}>
                  {copiedLiveUrl ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#15803D]" strokeWidth={1.75} />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />
                      <span>Copy</span>
                    </>
                  )}
                </Button>
              </div>
              <p className="text-[11px] text-[#71717A]">
                Subdomain preview:{' '}
                <span className="font-mono text-[#18181B]">{publishedModal.slug}.webixo.in</span>
                {publishedModal.savedToCloud ? ' · Synced to cloud' : ''}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <Button
                className="flex-1"
                onClick={() => {
                  const target = publishedModal.publicPath;
                  setPublishedModal(null);
                  navigateTo(target);
                }}
              >
                <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>Open live website</span>
              </Button>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(
                  `Check out our website ${publishedModal.name}: ${publishedModal.publicUrl}`
                )}`}
                target="_blank"
                rel="noreferrer"
                className="h-9 px-4 rounded-lg border border-[#E4E4E7] bg-white hover:bg-[#FAFAFA] text-xs font-medium text-[#18181B] inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5 text-[#15803D]" strokeWidth={1.5} />
                <span>Share on WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
