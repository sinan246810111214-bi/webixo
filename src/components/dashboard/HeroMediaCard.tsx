import React, { useRef, useState } from 'react';
import { AlertCircle, Check, Image as ImageIcon, Trash2, Upload } from 'lucide-react';
import type {
  GridColumnsOption,
  HeroAspectOption,
  HeroFitOption,
  HeroFocalOption,
  HeroLayoutOption,
  SiteDocument,
} from '../../types/webixo';
import { processAndUploadImage } from '../../lib/image-upload';
import { isSafeImageSrc } from '../../lib/webixo-logic';
import { cn } from '../../lib/utils';
import { Button, Input, Label } from '../ui/primitives';

interface HeroMediaCardProps {
  draft: SiteDocument;
  assetChoices: { label: string; url: string }[];
  onChangeDraft: React.Dispatch<React.SetStateAction<SiteDocument>>;
}

export function HeroMediaCard({
  draft,
  assetChoices,
  onChangeDraft,
}: HeroMediaCardProps) {
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const heroInputRef = useRef<HTMLInputElement | null>(null);

  const [logoUrlText, setLogoUrlText] = useState(
    draft.profile.logoUrl && !draft.profile.logoUrl.startsWith('data:')
      ? draft.profile.logoUrl
      : ''
  );
  const [heroUrlText, setHeroUrlText] = useState(
    draft.profile.heroImageUrl && !draft.profile.heroImageUrl.startsWith('data:')
      ? draft.profile.heroImageUrl
      : ''
  );
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingHero, setUploadingHero] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const activeHeroSrc =
    draft.template === 'portfolio' && draft.theme.heroLayout === 'default'
      ? draft.profile.avatarUrl || draft.profile.heroImageUrl
      : draft.profile.heroImageUrl || draft.profile.avatarUrl;

  const handleLogoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErrorMsg('');
    setSuccessMsg('');
    setUploadingLogo(true);
    try {
      const url = await processAndUploadImage(file, { maxDim: 320, quality: 0.9 });
      onChangeDraft((prev) => ({
        ...prev,
        profile: { ...prev.profile, logoUrl: url },
      }));
      setLogoUrlText(url.startsWith('data:') ? '' : url);
      setSuccessMsg('Brand logo uploaded.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Logo upload failed.');
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleHeroFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErrorMsg('');
    setSuccessMsg('');
    setUploadingHero(true);
    try {
      const url = await processAndUploadImage(file, { maxDim: 1280, quality: 0.86 });
      onChangeDraft((prev) => ({
        ...prev,
        profile: {
          ...prev.profile,
          heroImageUrl: url,
          ...(prev.template === 'portfolio' ? { avatarUrl: url } : {}),
        },
      }));
      setHeroUrlText(url.startsWith('data:') ? '' : url);
      setSuccessMsg('Hero image uploaded.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Hero image upload failed.');
    } finally {
      setUploadingHero(false);
    }
  };

  const applyManualLogoUrl = () => {
    setErrorMsg('');
    setSuccessMsg('');
    const trimmed = logoUrlText.trim();
    if (!trimmed) {
      onChangeDraft((prev) => ({ ...prev, profile: { ...prev.profile, logoUrl: '' } }));
      return;
    }
    if (!isSafeImageSrc(trimmed)) {
      setErrorMsg('Enter a valid HTTPS image URL or /uploads/ path for the logo.');
      return;
    }
    onChangeDraft((prev) => ({ ...prev, profile: { ...prev.profile, logoUrl: trimmed } }));
    setSuccessMsg('Brand logo URL applied.');
  };

  const applyManualHeroUrl = () => {
    setErrorMsg('');
    setSuccessMsg('');
    const trimmed = heroUrlText.trim();
    if (!trimmed) return;
    if (!isSafeImageSrc(trimmed)) {
      setErrorMsg('Enter a valid HTTPS image URL or /uploads/ path for the hero image.');
      return;
    }
    onChangeDraft((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        heroImageUrl: trimmed,
        ...(prev.template === 'portfolio' ? { avatarUrl: trimmed } : {}),
      },
    }));
    setSuccessMsg('Hero image URL applied.');
  };

  const currentHeroLayout: HeroLayoutOption = draft.theme.heroLayout ?? 'default';
  const currentHeroAspect: HeroAspectOption = draft.theme.heroAspect ?? '16:9';
  const currentHeroFit: HeroFitOption = draft.theme.heroFit ?? 'cover';
  const currentHeroFocal: HeroFocalOption = draft.theme.heroFocal ?? 'center';
  const currentGridCols: GridColumnsOption =
    draft.theme.gridColumns ??
    (draft.template === 'agency' ? 4 : draft.template === 'business' ? 3 : 2);

  return (
    <div
      data-testid="hero-media-card"
      className="border border-[#E4E4E7] rounded-xl bg-white p-4 space-y-5"
    >
      <div>
        <h2 className="text-xs font-semibold text-[#18181B]">
          Brand Logo &amp; Hero Image Studio
        </h2>
        <p className="text-[11px] text-[#71717A] mt-0.5">
          Upload your own logo and hero photo manually, set the hero frame space, and choose grid columns.
        </p>
      </div>

      {/* 1. Manual Brand Logo Upload / URL */}
      <div className="space-y-2 pb-4 border-b border-[#E4E4E7]">
        <Label>Brand logo (manual upload or URL)</Label>
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] flex items-center justify-center overflow-hidden shrink-0">
            {draft.profile.logoUrl ? (
              <img
                src={draft.profile.logoUrl}
                alt="Logo preview"
                className="w-full h-full object-contain p-1"
              />
            ) : (
              <span className="text-xs font-mono text-[#71717A]">
                {draft.seo.faviconText || 'WB'}
              </span>
            )}
          </div>
          <input
            ref={logoInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={handleLogoFile}
            className="hidden"
          />
          <Button
            size="sm"
            variant="secondary"
            disabled={uploadingLogo}
            onClick={() => logoInputRef.current?.click()}
          >
            <Upload className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span>{uploadingLogo ? 'Uploading...' : 'Upload logo'}</span>
          </Button>
          {draft.profile.logoUrl && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setLogoUrlText('');
                onChangeDraft((prev) => ({
                  ...prev,
                  profile: { ...prev.profile, logoUrl: '' },
                }));
              }}
            >
              <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
              <span>Remove</span>
            </Button>
          )}
        </div>
        <div className="flex gap-2">
          <Input
            aria-label="Manual logo URL"
            value={logoUrlText}
            onChange={(e) => setLogoUrlText(e.target.value)}
            placeholder="https://yourdomain.in/logo.png"
            className="text-xs font-mono h-9"
          />
          <Button size="sm" variant="secondary" onClick={applyManualLogoUrl}>
            Apply
          </Button>
        </div>
      </div>

      {/* 2. Dedicated Hero Image Upload, Preview & Framing */}
      <div className="space-y-3 pb-4 border-b border-[#E4E4E7]">
        <div className="flex items-center justify-between gap-2">
          <Label className="mb-0">Hero image (dedicated framed space)</Label>
          <span className="text-[11px] font-mono text-[#71717A]">
            {currentHeroAspect} · {currentHeroFit}
          </span>
        </div>

        {/* Live mini frame preview */}
        <div className="border border-[#E4E4E7] rounded-lg overflow-hidden bg-[#FAFAFA]">
          <div
            className={cn(
              'w-full overflow-hidden flex items-center justify-center bg-[#F4F4F5]',
              currentHeroAspect === '16:9'
                ? 'aspect-video'
                : currentHeroAspect === '4:3'
                ? 'aspect-[4/3]'
                : currentHeroAspect === '1:1'
                ? 'aspect-square max-h-48 mx-auto'
                : 'aspect-[21/9]'
            )}
          >
            {activeHeroSrc ? (
              <img
                src={activeHeroSrc}
                alt="Hero preview"
                className={cn(
                  'w-full h-full',
                  currentHeroFit === 'contain' ? 'object-contain p-2' : 'object-cover',
                  currentHeroFocal === 'top'
                    ? 'object-top'
                    : currentHeroFocal === 'bottom'
                    ? 'object-bottom'
                    : 'object-center'
                )}
              />
            ) : (
              <div className="flex flex-col items-center gap-1 text-[#71717A] py-8">
                <ImageIcon className="w-5 h-5" strokeWidth={1.5} />
                <span className="text-xs">No hero image selected</span>
              </div>
            )}
          </div>
        </div>

        {/* Upload / URL / Preset Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={heroInputRef}
            data-testid="hero-file-input"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={handleHeroFile}
            className="hidden"
          />
          <Button
            size="sm"
            variant="secondary"
            disabled={uploadingHero}
            onClick={() => heroInputRef.current?.click()}
          >
            <Upload className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span>{uploadingHero ? 'Uploading...' : 'Upload hero image'}</span>
          </Button>
          <select
            aria-label="Choose preset hero image"
            value={
              assetChoices.some((a) => a.url === draft.profile.heroImageUrl)
                ? draft.profile.heroImageUrl
                : ''
            }
            onChange={(e) => {
              const val = e.target.value;
              if (!val) return;
              setHeroUrlText(val);
              onChangeDraft((prev) => ({
                ...prev,
                profile: {
                  ...prev.profile,
                  heroImageUrl: val,
                  ...(prev.template === 'portfolio' ? { avatarUrl: val } : {}),
                },
              }));
            }}
            className="h-8 rounded-lg border border-[#E4E4E7] bg-white px-2.5 text-xs text-[#18181B]"
          >
            <option value="">Or pick preset...</option>
            {assetChoices.map((asset) => (
              <option key={asset.url} value={asset.url}>
                {asset.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex gap-2">
          <Input
            id="editor-hero-url"
            aria-label="Hero image URL"
            value={heroUrlText}
            onChange={(e) => setHeroUrlText(e.target.value)}
            placeholder="https://yourdomain.in/hero-banner.jpg"
            className="text-xs font-mono h-9"
          />
          <Button size="sm" variant="secondary" onClick={applyManualHeroUrl}>
            Apply
          </Button>
        </div>

        {/* Hero Placement / Layout */}
        <div>
          <Label>Hero image placement</Label>
          <div className="grid grid-cols-5 gap-1 p-1 bg-[#FAFAFA] border border-[#E4E4E7] rounded-lg">
            {(
              [
                { id: 'default', label: 'Auto' },
                { id: 'split', label: 'Split' },
                { id: 'banner', label: 'Banner' },
                { id: 'backdrop', label: 'Cover' },
                { id: 'none', label: 'Hide' },
              ] as { id: HeroLayoutOption; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() =>
                  onChangeDraft((prev) => ({
                    ...prev,
                    theme: { ...prev.theme, heroLayout: opt.id },
                  }))
                }
                className={cn(
                  'h-7 rounded text-[11px] font-medium transition-colors whitespace-nowrap',
                  currentHeroLayout === opt.id
                    ? 'bg-[#18181B] text-white'
                    : 'text-[#52525B] hover:text-[#18181B]'
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Aspect Ratio + Fit + Focal Alignment */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div>
            <Label>Frame ratio</Label>
            <select
              aria-label="Hero frame aspect ratio"
              value={currentHeroAspect}
              onChange={(e) =>
                onChangeDraft((prev) => ({
                  ...prev,
                  theme: { ...prev.theme, heroAspect: e.target.value as HeroAspectOption },
                }))
              }
              className="w-full h-9 rounded-lg border border-[#E4E4E7] bg-white px-2.5 text-xs text-[#18181B]"
            >
              <option value="16:9">16:9 Wide</option>
              <option value="4:3">4:3 Classic</option>
              <option value="1:1">1:1 Square</option>
              <option value="21:9">21:9 Cinema</option>
            </select>
          </div>

          <div>
            <Label>Image fit</Label>
            <select
              aria-label="Hero image fit"
              value={currentHeroFit}
              onChange={(e) =>
                onChangeDraft((prev) => ({
                  ...prev,
                  theme: { ...prev.theme, heroFit: e.target.value as HeroFitOption },
                }))
              }
              className="w-full h-9 rounded-lg border border-[#E4E4E7] bg-white px-2.5 text-xs text-[#18181B]"
            >
              <option value="cover">Fill frame (Cover)</option>
              <option value="contain">Show full image</option>
            </select>
          </div>

          <div>
            <Label>Focus crop</Label>
            <select
              aria-label="Hero focal alignment"
              value={currentHeroFocal}
              onChange={(e) =>
                onChangeDraft((prev) => ({
                  ...prev,
                  theme: { ...prev.theme, heroFocal: e.target.value as HeroFocalOption },
                }))
              }
              className="w-full h-9 rounded-lg border border-[#E4E4E7] bg-white px-2.5 text-xs text-[#18181B]"
            >
              <option value="center">Center</option>
              <option value="top">Top</option>
              <option value="bottom">Bottom</option>
            </select>
          </div>
        </div>

        <div>
          <Label htmlFor="editor-hero-caption">Hero image caption (optional)</Label>
          <Input
            id="editor-hero-caption"
            value={draft.profile.heroCaption ?? ''}
            onChange={(e) =>
              onChangeDraft((prev) => ({
                ...prev,
                profile: { ...prev.profile, heroCaption: e.target.value },
              }))
            }
            placeholder="e.g., Studio Flagship · Kochi, Kerala"
            className="h-9 text-xs"
          />
        </div>
      </div>

      {/* 3. Main Content Grid Columns (1 / 2 / 3 / 4 Columns) */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <Label className="mb-0">Main grid columns</Label>
          <span className="text-[11px] font-mono text-[#71717A]">{currentGridCols} cols</span>
        </div>
        <div className="grid grid-cols-4 gap-1 p-1 bg-[#FAFAFA] border border-[#E4E4E7] rounded-lg">
          {([1, 2, 3, 4] as GridColumnsOption[]).map((cols) => (
            <button
              key={cols}
              type="button"
              onClick={() =>
                onChangeDraft((prev) => ({
                  ...prev,
                  theme: { ...prev.theme, gridColumns: cols },
                }))
              }
              className={cn(
                'h-8 rounded text-xs font-medium transition-colors',
                currentGridCols === cols
                  ? 'bg-[#18181B] text-white'
                  : 'text-[#52525B] hover:text-[#18181B]'
              )}
            >
              {cols} {cols === 1 ? 'Col' : 'Cols'}
            </button>
          ))}
        </div>
      </div>

      {errorMsg && (
        <p className="text-xs text-[#B91C1C] flex items-center gap-1.5">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
          <span>{errorMsg}</span>
        </p>
      )}
      {successMsg && (
        <p className="text-xs text-[#15803D] flex items-center gap-1.5">
          <Check className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
          <span>{successMsg}</span>
        </p>
      )}
    </div>
  );
}
