import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Columns3,
  Image as ImageIcon,
  LayoutGrid,
  Megaphone,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  CustomSection,
  CustomSectionColumn,
  CustomSectionPlacement,
  CustomSectionSurface,
  CustomSectionType,
  GridColumnsOption,
  SiteDocument,
} from '../../types/webixo';
import { processAndUploadImage } from '../../lib/image-upload';
import { cn } from '../../lib/utils';
import { Button, Input, Label, Textarea } from '../ui/primitives';

interface CustomSectionsEditorProps {
  draft: SiteDocument;
  onChangeDraft: React.Dispatch<React.SetStateAction<SiteDocument>>;
}

function createTemplateSection(type: CustomSectionType): CustomSection {
  const id = `sec-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
  if (type === 'columns') {
    return {
      id,
      type: 'columns',
      placement: 'after-items',
      title: 'Why clients choose us',
      subtitle: 'Add as many columns and custom images as you need.',
      columnsCount: 3,
      surface: 'surface',
      columns: [
        {
          id: `col-${Date.now()}-1`,
          title: 'Fast Turnaround',
          body: 'Clear milestones from first call to live delivery with direct updates.',
          imageUrl: '',
        },
        {
          id: `col-${Date.now()}-2`,
          title: 'Transparent Pricing',
          body: 'Fixed project scopes with zero hidden fees or surprise monthly retainers.',
          imageUrl: '',
        },
        {
          id: `col-${Date.now()}-3`,
          title: 'Dedicated Support',
          body: 'Direct WhatsApp and email support whenever your team needs an update.',
          imageUrl: '',
        },
      ],
    };
  }
  if (type === 'gallery') {
    return {
      id,
      type: 'gallery',
      placement: 'after-items',
      title: 'Photo Showcase',
      subtitle: 'Upload photos from your studio, products, or recent projects.',
      columnsCount: 3,
      surface: 'default',
      columns: [
        { id: `gal-${Date.now()}-1`, title: 'Featured highlight', body: '', imageUrl: '' },
        { id: `gal-${Date.now()}-2`, title: 'Behind the scenes', body: '', imageUrl: '' },
        { id: `gal-${Date.now()}-3`, title: 'Client showcase', body: '', imageUrl: '' },
      ],
    };
  }
  if (type === 'cta-banner') {
    return {
      id,
      type: 'cta-banner',
      placement: 'before-contact',
      title: 'Ready to start your project?',
      body: 'Message our team today for a clear proposal and timeline tailored to your business.',
      buttonLabel: 'Get a free quote',
      buttonUrl: '#contact',
      surface: 'accent',
    };
  }
  return {
    id,
    type: 'text-image',
    placement: 'after-items',
    title: 'Our Story & Craft',
    subtitle: 'Featured section',
    body: 'Share your story, highlight a key offering, or introduce your team alongside a custom image placed on the left or right.',
    imageUrl: '',
    imagePosition: 'right',
    buttonLabel: 'Learn more',
    buttonUrl: '#contact',
    surface: 'default',
  };
}

export function CustomSectionsEditor({ draft, onChangeDraft }: CustomSectionsEditorProps) {
  const sections = draft.customSections ?? [];
  const [uploadError, setUploadError] = useState('');
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);

  const updateSections = (updater: (prev: CustomSection[]) => CustomSection[]) => {
    onChangeDraft((prev) => ({
      ...prev,
      customSections: updater(prev.customSections ?? []),
    }));
  };

  const addSection = (type: CustomSectionType) => {
    if (sections.length >= 12) return;
    updateSections((prev) => [...prev, createTemplateSection(type)]);
  };

  const patchSection = (id: string, patch: Partial<CustomSection>) => {
    updateSections((prev) => prev.map((sec) => (sec.id === id ? { ...sec, ...patch } : sec)));
  };

  const removeSection = (id: string) => {
    updateSections((prev) => prev.filter((sec) => sec.id !== id));
  };

  const moveSection = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= sections.length) return;
    updateSections((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next;
    });
  };

  const handleUploadForSection = async (
    sectionId: string,
    file: File | undefined,
    columnId?: string
  ) => {
    if (!file) return;
    const key = columnId ? `${sectionId}:${columnId}` : sectionId;
    setUploadError('');
    setUploadingKey(key);
    try {
      const url = await processAndUploadImage(file, { maxDim: 1100, quality: 0.85 });
      if (columnId) {
        updateSections((prev) =>
          prev.map((sec) =>
            sec.id === sectionId
              ? {
                  ...sec,
                  columns: (sec.columns ?? []).map((col) =>
                    col.id === columnId ? { ...col, imageUrl: url } : col
                  ),
                }
              : sec
          )
        );
      } else {
        patchSection(sectionId, { imageUrl: url });
      }
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setUploadingKey(null);
    }
  };

  const addColumnToSection = (sectionId: string) => {
    updateSections((prev) =>
      prev.map((sec) => {
        if (sec.id !== sectionId) return sec;
        const current = sec.columns ?? [];
        if (current.length >= 8) return sec;
        const newCol: CustomSectionColumn = {
          id: `col-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          title: sec.type === 'gallery' ? `Photo ${current.length + 1}` : `Column ${current.length + 1}`,
          body: sec.type === 'gallery' ? '' : 'Describe this feature, benefit, or service clearly.',
          imageUrl: '',
        };
        return { ...sec, columns: [...current, newCol] };
      })
    );
  };

  const updateColumn = (
    sectionId: string,
    colId: string,
    patch: Partial<CustomSectionColumn>
  ) => {
    updateSections((prev) =>
      prev.map((sec) =>
        sec.id === sectionId
          ? {
              ...sec,
              columns: (sec.columns ?? []).map((c) => (c.id === colId ? { ...c, ...patch } : c)),
            }
          : sec
      )
    );
  };

  const removeColumn = (sectionId: string, colId: string) => {
    updateSections((prev) =>
      prev.map((sec) =>
        sec.id === sectionId
          ? { ...sec, columns: (sec.columns ?? []).filter((c) => c.id !== colId) }
          : sec
      )
    );
  };

  return (
    <div data-testid="custom-sections-editor" className="space-y-6 max-w-xl pb-8">
      <div>
        <h1 className="text-base font-semibold text-[#18181B]">
          Custom Sections, Columns &amp; Images
        </h1>
        <p className="text-xs text-[#71717A] mt-0.5">
          Add new sections anywhere on your page, control columns (1–4), pick custom colors, and upload images wherever you want.
        </p>
      </div>

      {/* Quick Add Section Bar */}
      <div className="border border-[#E4E4E7] rounded-xl bg-white p-4 space-y-3">
        <Label className="mb-0">Add a new section ({sections.length}/12)</Label>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={sections.length >= 12}
            onClick={() => addSection('text-image')}
            className="p-3 rounded-lg border border-[#E4E4E7] hover:border-[#18181B] bg-[#FAFAFA] text-left transition-colors disabled:opacity-50"
          >
            <div className="flex items-center gap-2 text-xs font-semibold text-[#18181B]">
              <ImageIcon className="w-3.5 h-3.5" strokeWidth={1.5} />
              <span>+ Text &amp; Image</span>
            </div>
            <p className="text-[11px] text-[#71717A] mt-0.5">Story, offer, or feature with custom image</p>
          </button>

          <button
            type="button"
            disabled={sections.length >= 12}
            onClick={() => addSection('columns')}
            className="p-3 rounded-lg border border-[#E4E4E7] hover:border-[#18181B] bg-[#FAFAFA] text-left transition-colors disabled:opacity-50"
          >
            <div className="flex items-center gap-2 text-xs font-semibold text-[#18181B]">
              <Columns3 className="w-3.5 h-3.5" strokeWidth={1.5} />
              <span>+ Multi-Column Grid</span>
            </div>
            <p className="text-[11px] text-[#71717A] mt-0.5">1 to 4 custom columns with optional photos</p>
          </button>

          <button
            type="button"
            disabled={sections.length >= 12}
            onClick={() => addSection('gallery')}
            className="p-3 rounded-lg border border-[#E4E4E7] hover:border-[#18181B] bg-[#FAFAFA] text-left transition-colors disabled:opacity-50"
          >
            <div className="flex items-center gap-2 text-xs font-semibold text-[#18181B]">
              <LayoutGrid className="w-3.5 h-3.5" strokeWidth={1.5} />
              <span>+ Image Gallery</span>
            </div>
            <p className="text-[11px] text-[#71717A] mt-0.5">Place custom photos anywhere on your site</p>
          </button>

          <button
            type="button"
            disabled={sections.length >= 12}
            onClick={() => addSection('cta-banner')}
            className="p-3 rounded-lg border border-[#E4E4E7] hover:border-[#18181B] bg-[#FAFAFA] text-left transition-colors disabled:opacity-50"
          >
            <div className="flex items-center gap-2 text-xs font-semibold text-[#18181B]">
              <Megaphone className="w-3.5 h-3.5" strokeWidth={1.5} />
              <span>+ CTA Banner</span>
            </div>
            <p className="text-[11px] text-[#71717A] mt-0.5">Highlight strip with custom button link</p>
          </button>
        </div>
      </div>

      {uploadError && (
        <p className="text-xs text-[#B91C1C] flex items-center gap-1.5">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
          <span>{uploadError}</span>
        </p>
      )}

      {/* Existing Custom Sections List */}
      {sections.length === 0 ? (
        <div className="border border-dashed border-[#D4D4D8] rounded-xl bg-white p-8 text-center">
          <p className="text-sm font-medium text-[#18181B]">No custom sections yet</p>
          <p className="text-xs text-[#71717A] mt-1">
            Click any block above to add custom columns, extra image galleries, or feature splits to your site.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {sections.map((section, idx) => (
            <div
              key={section.id}
              data-testid={`custom-section-editor-${idx}`}
              className="border border-[#E4E4E7] rounded-xl bg-white p-4 space-y-4"
            >
              {/* Header row with Reorder & Delete */}
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E4E4E7]">
                <div className="min-w-0">
                  <p className="text-[11px] font-mono text-[#71717A]">
                    Section {idx + 1} · {section.type}
                  </p>
                  <p className="text-xs font-semibold text-[#18181B] truncate">
                    {section.title || 'Untitled section'}
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    aria-label={`Move section ${idx + 1} up`}
                    disabled={idx === 0}
                    onClick={() => moveSection(idx, -1)}
                    className="w-7 h-7 rounded border border-[#E4E4E7] inline-flex items-center justify-center text-[#52525B] hover:text-[#18181B] disabled:opacity-35"
                  >
                    <ArrowUp className="w-3.5 h-3.5" strokeWidth={1.5} />
                  </button>
                  <button
                    type="button"
                    aria-label={`Move section ${idx + 1} down`}
                    disabled={idx === sections.length - 1}
                    onClick={() => moveSection(idx, 1)}
                    className="w-7 h-7 rounded border border-[#E4E4E7] inline-flex items-center justify-center text-[#52525B] hover:text-[#18181B] disabled:opacity-35"
                  >
                    <ArrowDown className="w-3.5 h-3.5" strokeWidth={1.5} />
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete section ${idx + 1}`}
                    onClick={() => removeSection(section.id)}
                    className="w-7 h-7 rounded border border-[#E4E4E7] inline-flex items-center justify-center text-[#71717A] hover:text-[#B91C1C]"
                  >
                    <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                  </button>
                </div>
              </div>

              {/* Placement & Surface Color */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <Label>Position on page</Label>
                  <select
                    aria-label="Section placement"
                    value={section.placement}
                    onChange={(e) =>
                      patchSection(section.id, {
                        placement: e.target.value as CustomSectionPlacement,
                      })
                    }
                    className="w-full h-9 rounded-lg border border-[#E4E4E7] bg-white px-2.5 text-xs text-[#18181B]"
                  >
                    <option value="before-items">Above main projects / services</option>
                    <option value="after-items">Below main projects / services</option>
                    <option value="before-contact">Right above contact section</option>
                  </select>
                </div>

                <div>
                  <Label>Section color style</Label>
                  <select
                    aria-label="Section background surface"
                    value={section.surface ?? 'default'}
                    onChange={(e) =>
                      patchSection(section.id, {
                        surface: e.target.value as CustomSectionSurface,
                      })
                    }
                    className="w-full h-9 rounded-lg border border-[#E4E4E7] bg-white px-2.5 text-xs text-[#18181B]"
                  >
                    <option value="default">Page Background</option>
                    <option value="surface">Soft Tinted Surface</option>
                    <option value="accent">Brand Accent Color</option>
                    <option value="custom">Custom Hex Color</option>
                  </select>
                </div>
              </div>

              {section.surface === 'custom' && (
                <div className="grid grid-cols-2 gap-3 p-3 rounded-lg bg-[#FAFAFA] border border-[#E4E4E7]">
                  <div>
                    <Label>Custom background</Label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={section.customBg || '#F0FDF4'}
                        onChange={(e) => patchSection(section.id, { customBg: e.target.value })}
                        className="w-8 h-8 rounded border border-[#E4E4E7] cursor-pointer"
                      />
                      <Input
                        value={section.customBg || '#F0FDF4'}
                        onChange={(e) => patchSection(section.id, { customBg: e.target.value })}
                        className="h-8 text-xs font-mono"
                      />
                    </div>
                  </div>
                  <div>
                    <Label>Custom text color</Label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={section.customText || '#0F172A'}
                        onChange={(e) => patchSection(section.id, { customText: e.target.value })}
                        className="w-8 h-8 rounded border border-[#E4E4E7] cursor-pointer"
                      />
                      <Input
                        value={section.customText || '#0F172A'}
                        onChange={(e) => patchSection(section.id, { customText: e.target.value })}
                        className="h-8 text-xs font-mono"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Heading & Subtitle */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <Label>Section heading</Label>
                  <Input
                    value={section.title}
                    onChange={(e) => patchSection(section.id, { title: e.target.value })}
                    className="h-9 text-xs"
                  />
                </div>
                <div>
                  <Label>Kicker / subtitle (optional)</Label>
                  <Input
                    value={section.subtitle ?? ''}
                    onChange={(e) => patchSection(section.id, { subtitle: e.target.value })}
                    className="h-9 text-xs"
                  />
                </div>
              </div>

              {/* Type-specific Fields */}
              {(section.type === 'text-image' || section.type === 'cta-banner') && (
                <>
                  <div>
                    <Label>Body text</Label>
                    <Textarea
                      rows={3}
                      value={section.body ?? ''}
                      onChange={(e) => patchSection(section.id, { body: e.target.value })}
                      className="text-xs"
                    />
                  </div>

                  {section.type === 'text-image' && (
                    <div className="space-y-2.5 p-3 rounded-lg bg-[#FAFAFA] border border-[#E4E4E7]">
                      <div className="flex items-center justify-between gap-2">
                        <Label className="mb-0">Section image</Label>
                        <div className="flex items-center gap-1">
                          {(['left', 'right'] as const).map((pos) => (
                            <button
                              key={pos}
                              type="button"
                              onClick={() => patchSection(section.id, { imagePosition: pos })}
                              className={cn(
                                'px-2.5 py-1 rounded text-[11px] font-medium capitalize',
                                (section.imagePosition ?? 'right') === pos
                                  ? 'bg-[#18181B] text-white'
                                  : 'bg-white border border-[#E4E4E7] text-[#52525B]'
                              )}
                            >
                              {pos}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <label className="h-8 px-3 rounded-lg border border-[#E4E4E7] bg-white hover:bg-[#FAFAFA] text-xs font-medium text-[#18181B] inline-flex items-center gap-1.5 cursor-pointer">
                          <Upload className="w-3.5 h-3.5" strokeWidth={1.5} />
                          <span>
                            {uploadingKey === section.id ? 'Uploading...' : 'Upload photo'}
                          </span>
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              e.target.value = '';
                              void handleUploadForSection(section.id, file);
                            }}
                            className="hidden"
                          />
                        </label>
                        <Input
                          value={section.imageUrl && !section.imageUrl.startsWith('data:') ? section.imageUrl : ''}
                          onChange={(e) => patchSection(section.id, { imageUrl: e.target.value })}
                          placeholder="Or paste HTTPS image URL"
                          className="flex-1 min-w-[160px] h-8 text-xs font-mono"
                        />
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <Label>Button label (optional)</Label>
                      <Input
                        value={section.buttonLabel ?? ''}
                        onChange={(e) => patchSection(section.id, { buttonLabel: e.target.value })}
                        placeholder="e.g., Book a Call"
                        className="h-9 text-xs"
                      />
                    </div>
                    <div>
                      <Label>Button link</Label>
                      <Input
                        value={section.buttonUrl ?? ''}
                        onChange={(e) => patchSection(section.id, { buttonUrl: e.target.value })}
                        placeholder="#contact or https://..."
                        className="h-9 text-xs font-mono"
                      />
                    </div>
                  </div>
                </>
              )}

              {(section.type === 'columns' || section.type === 'gallery') && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <Label className="mb-0">Columns per row</Label>
                    <div className="flex items-center gap-1">
                      {([1, 2, 3, 4] as GridColumnsOption[]).map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => patchSection(section.id, { columnsCount: c })}
                          className={cn(
                            'w-8 h-7 rounded text-xs font-medium',
                            (section.columnsCount ?? 3) === c
                              ? 'bg-[#18181B] text-white'
                              : 'bg-[#FAFAFA] border border-[#E4E4E7] text-[#52525B]'
                          )}
                        >
                          {c}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    {(section.columns ?? []).map((col, colIdx) => {
                      const colKey = `${section.id}:${col.id}`;
                      return (
                        <div
                          key={col.id}
                          className="p-3 rounded-lg bg-[#FAFAFA] border border-[#E4E4E7] space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-mono text-[#71717A]">
                              {section.type === 'gallery' ? `Photo ${colIdx + 1}` : `Column ${colIdx + 1}`}
                            </span>
                            <button
                              type="button"
                              onClick={() => removeColumn(section.id, col.id)}
                              className="text-[11px] text-[#71717A] hover:text-[#B91C1C]"
                            >
                              Remove
                            </button>
                          </div>

                          <Input
                            value={col.title}
                            onChange={(e) =>
                              updateColumn(section.id, col.id, { title: e.target.value })
                            }
                            placeholder={section.type === 'gallery' ? 'Photo caption' : 'Column title'}
                            className="h-8 text-xs bg-white"
                          />

                          {section.type === 'columns' && (
                            <Textarea
                              rows={2}
                              value={col.body}
                              onChange={(e) =>
                                updateColumn(section.id, col.id, { body: e.target.value })
                              }
                              placeholder="Column description..."
                              className="text-xs bg-white"
                            />
                          )}

                          <div className="flex flex-wrap items-center gap-2">
                            <label className="h-8 px-2.5 rounded-lg border border-[#E4E4E7] bg-white hover:bg-[#FAFAFA] text-[11px] font-medium text-[#18181B] inline-flex items-center gap-1.5 cursor-pointer">
                              <Upload className="w-3 h-3" strokeWidth={1.5} />
                              <span>
                                {uploadingKey === colKey ? 'Uploading...' : 'Upload image'}
                              </span>
                              <input
                                type="file"
                                accept="image/png,image/jpeg,image/webp"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  e.target.value = '';
                                  void handleUploadForSection(section.id, file, col.id);
                                }}
                                className="hidden"
                              />
                            </label>
                            <Input
                              value={col.imageUrl && !col.imageUrl.startsWith('data:') ? col.imageUrl : ''}
                              onChange={(e) =>
                                updateColumn(section.id, col.id, { imageUrl: e.target.value })
                              }
                              placeholder="Or paste image URL"
                              className="flex-1 min-w-[140px] h-8 text-xs font-mono bg-white"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={(section.columns ?? []).length >= 8}
                    onClick={() => addColumnToSection(section.id)}
                  >
                    <Plus className="w-3.5 h-3.5" strokeWidth={1.5} />
                    <span>
                      {section.type === 'gallery' ? 'Add another photo' : 'Add another column'}
                    </span>
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
