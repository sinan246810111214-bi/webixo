import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import type { CustomSection, CustomSectionPlacement, GridColumnsOption } from '../../types/webixo';
import type { ResolvedThemePalette } from '../../lib/webixo-logic';
import { sanitizeExternalUrl, sanitizeImageSrc } from '../../lib/webixo-logic';
import { cn } from '../../lib/utils';

interface CustomSectionsRendererProps {
  sections: CustomSection[] | undefined;
  placement: CustomSectionPlacement;
  palette: ResolvedThemePalette;
  isMobile: boolean;
  maxWidthClass?: string;
  contained?: boolean;
}

export function getResponsiveGridColsClass(
  cols: GridColumnsOption | undefined,
  fallback: GridColumnsOption,
  isMobile: boolean
): string {
  if (isMobile) return 'grid-cols-1';
  const count = cols ?? fallback;
  switch (count) {
    case 1:
      return 'grid-cols-1';
    case 2:
      return 'grid-cols-1 sm:grid-cols-2';
    case 3:
      return 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3';
    case 4:
      return 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4';
    default:
      return 'grid-cols-1 sm:grid-cols-2';
  }
}

function SectionImage({
  src,
  alt,
  borderRadius,
  borderColor,
  aspectClass = 'aspect-[16/10]',
}: {
  src?: string;
  alt: string;
  borderRadius: string;
  borderColor: string;
  aspectClass?: string;
}) {
  const safe = sanitizeImageSrc(src);
  const [failed, setFailed] = useState(false);

  if (!safe || failed) {
    return (
      <div
        style={{ borderRadius, borderColor }}
        className={cn(
          'w-full border bg-[#F4F4F5] flex items-center justify-center text-xs text-[#71717A] px-4 text-center',
          aspectClass
        )}
      >
        {alt || 'Upload an image in Sections & Columns'}
      </div>
    );
  }

  return (
    <div
      style={{ borderRadius, borderColor }}
      className={cn('w-full border overflow-hidden bg-[#F4F4F5]', aspectClass)}
    >
      <img
        src={safe}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover"
      />
    </div>
  );
}

export function CustomSectionsRenderer({
  sections,
  placement,
  palette,
  isMobile,
  maxWidthClass = 'max-w-5xl',
  contained = false,
}: CustomSectionsRendererProps) {
  const matching = (sections ?? []).filter((s) => s.placement === placement);
  if (matching.length === 0) return null;

  return (
    <>
      {matching.map((section) => {
        let sectionBg = palette.bg;
        let sectionText = palette.text;
        let sectionMuted = palette.muted;
        let cardBg = palette.surface;

        if (section.surface === 'surface') {
          sectionBg = palette.surface;
          cardBg = palette.bg;
        } else if (section.surface === 'accent') {
          sectionBg = palette.accent;
          sectionText = palette.accentText;
          sectionMuted = palette.accentText;
          cardBg = 'rgba(255,255,255,0.1)';
        } else if (section.surface === 'custom' && section.customBg) {
          sectionBg = section.customBg;
          sectionText = section.customText || palette.text;
          sectionMuted = section.customText || palette.muted;
          cardBg = palette.bg;
        }

        const safeBtnUrl = sanitizeExternalUrl(section.buttonUrl);
        const btnIsHash = Boolean(section.buttonUrl?.trim().startsWith('#'));
        const finalBtnHref = btnIsHash ? section.buttonUrl!.trim() : safeBtnUrl || '#';
        const isTinted = section.surface && section.surface !== 'default';

        return (
          <section
            key={section.id}
            data-testid={`rendered-custom-section-${section.type}`}
            style={{
              backgroundColor: sectionBg,
              color: sectionText,
              borderColor: palette.border,
              borderRadius: contained && isTinted ? palette.cardRadius : undefined,
            }}
            className={cn(
              contained
                ? isTinted
                  ? 'my-10 border p-6 md:p-8'
                  : 'py-12 border-b'
                : cn('border-t', isMobile ? 'px-5 py-12' : 'px-8 md:px-12 py-16')
            )}
          >
            <div className={cn(contained ? 'w-full' : cn(maxWidthClass, 'mx-auto'))}>
              {/* TYPE 1: TEXT + IMAGE SPLIT */}
              {section.type === 'text-image' && (
                <div
                  className={cn(
                    'grid items-center gap-8',
                    isMobile ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-12'
                  )}
                >
                  <div
                    className={cn(
                      isMobile ? '' : 'lg:col-span-6',
                      !isMobile && section.imagePosition === 'left' ? 'lg:order-2' : 'lg:order-1'
                    )}
                  >
                    {section.subtitle && (
                      <p
                        style={{
                          color: section.surface === 'accent' ? sectionText : palette.accent,
                        }}
                        className="text-xs font-semibold mb-2 opacity-90"
                      >
                        {section.subtitle}
                      </p>
                    )}
                    <h2
                      style={{ fontFamily: palette.headingFontStack, color: sectionText }}
                      className="text-2xl md:text-3xl font-bold tracking-tight leading-snug"
                    >
                      {section.title}
                    </h2>
                    {section.body && (
                      <p
                        style={{ color: sectionMuted }}
                        className="mt-3.5 text-sm md:text-[15px] leading-[1.7] whitespace-pre-line opacity-90"
                      >
                        {section.body}
                      </p>
                    )}
                    {section.buttonLabel && (
                      <a
                        href={finalBtnHref}
                        target={!btnIsHash && finalBtnHref.startsWith('http') ? '_blank' : undefined}
                        rel={!btnIsHash && finalBtnHref.startsWith('http') ? 'noreferrer' : undefined}
                        style={{
                          backgroundColor:
                            section.surface === 'accent' ? palette.bg : palette.accent,
                          color:
                            section.surface === 'accent' ? palette.text : palette.accentText,
                          borderRadius: palette.buttonRadius,
                        }}
                        className="mt-6 h-10 px-5 text-xs font-semibold inline-flex items-center gap-1.5 transition-opacity hover:opacity-90"
                      >
                        <span>{section.buttonLabel}</span>
                        <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} />
                      </a>
                    )}
                  </div>

                  <div
                    className={cn(
                      isMobile ? '' : 'lg:col-span-6',
                      !isMobile && section.imagePosition === 'left' ? 'lg:order-1' : 'lg:order-2'
                    )}
                  >
                    <SectionImage
                      src={section.imageUrl}
                      alt={section.title}
                      borderRadius={palette.cardRadius}
                      borderColor={palette.border}
                    />
                  </div>
                </div>
              )}

              {/* TYPE 2: MULTI-COLUMN GRID (1-4 COLUMNS) */}
              {section.type === 'columns' && (
                <div className="space-y-8">
                  <div className="max-w-2xl">
                    {section.subtitle && (
                      <p
                        style={{
                          color: section.surface === 'accent' ? sectionText : palette.accent,
                        }}
                        className="text-xs font-semibold mb-1.5 opacity-90"
                      >
                        {section.subtitle}
                      </p>
                    )}
                    <h2
                      style={{ fontFamily: palette.headingFontStack, color: sectionText }}
                      className="text-2xl font-bold tracking-tight"
                    >
                      {section.title}
                    </h2>
                  </div>

                  <div
                    className={cn(
                      'grid gap-5',
                      getResponsiveGridColsClass(section.columnsCount, 3, isMobile)
                    )}
                  >
                    {(section.columns ?? []).map((col) => (
                      <article
                        key={col.id}
                        style={{
                          backgroundColor: cardBg,
                          borderColor:
                            section.surface === 'accent'
                              ? 'rgba(255,255,255,0.22)'
                              : palette.border,
                          borderRadius: palette.cardRadius,
                        }}
                        className="border p-5 flex flex-col gap-3"
                      >
                        {col.imageUrl && (
                          <SectionImage
                            src={col.imageUrl}
                            alt={col.title}
                            borderRadius={palette.cardRadius}
                            borderColor={palette.border}
                            aspectClass="aspect-[4/3]"
                          />
                        )}
                        <h3
                          style={{ fontFamily: palette.headingFontStack, color: sectionText }}
                          className="text-sm font-semibold tracking-tight"
                        >
                          {col.title}
                        </h3>
                        {col.body && (
                          <p
                            style={{ color: sectionMuted }}
                            className="text-xs leading-relaxed opacity-90"
                          >
                            {col.body}
                          </p>
                        )}
                      </article>
                    ))}
                  </div>
                </div>
              )}

              {/* TYPE 3: IMAGE GALLERY */}
              {section.type === 'gallery' && (
                <div className="space-y-7">
                  <div className="max-w-2xl">
                    <h2
                      style={{ fontFamily: palette.headingFontStack, color: sectionText }}
                      className="text-2xl font-bold tracking-tight"
                    >
                      {section.title}
                    </h2>
                    {section.subtitle && (
                      <p
                        style={{ color: sectionMuted }}
                        className="text-sm mt-1.5 opacity-90"
                      >
                        {section.subtitle}
                      </p>
                    )}
                  </div>

                  <div
                    className={cn(
                      'grid gap-4',
                      getResponsiveGridColsClass(section.columnsCount, 3, isMobile)
                    )}
                  >
                    {(section.columns ?? []).map((col) => (
                      <figure key={col.id} className="space-y-2">
                        <SectionImage
                          src={col.imageUrl}
                          alt={col.title}
                          borderRadius={palette.cardRadius}
                          borderColor={palette.border}
                          aspectClass="aspect-[4/3]"
                        />
                        {col.title && (
                          <figcaption
                            style={{ color: sectionMuted }}
                            className="text-xs font-medium opacity-90"
                          >
                            {col.title}
                          </figcaption>
                        )}
                      </figure>
                    ))}
                  </div>
                </div>
              )}

              {/* TYPE 4: CTA BANNER */}
              {section.type === 'cta-banner' && (
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                  <div className="max-w-2xl">
                    {section.subtitle && (
                      <p className="text-xs font-semibold mb-1.5 opacity-85">
                        {section.subtitle}
                      </p>
                    )}
                    <h2
                      style={{ fontFamily: palette.headingFontStack, color: sectionText }}
                      className="text-2xl font-bold tracking-tight"
                    >
                      {section.title}
                    </h2>
                    {section.body && (
                      <p
                        style={{ color: sectionMuted }}
                        className="mt-2 text-sm leading-relaxed opacity-90"
                      >
                        {section.body}
                      </p>
                    )}
                  </div>
                  {section.buttonLabel && (
                    <a
                      href={finalBtnHref}
                      target={!btnIsHash && finalBtnHref.startsWith('http') ? '_blank' : undefined}
                      rel={!btnIsHash && finalBtnHref.startsWith('http') ? 'noreferrer' : undefined}
                      style={{
                        backgroundColor:
                          section.surface === 'accent' ? palette.bg : palette.accent,
                        color:
                          section.surface === 'accent' ? palette.text : palette.accentText,
                        borderRadius: palette.buttonRadius,
                      }}
                      className="h-11 px-6 text-sm font-semibold inline-flex items-center justify-center gap-2 shrink-0 whitespace-nowrap transition-opacity hover:opacity-90"
                    >
                      <span>{section.buttonLabel}</span>
                      <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
                    </a>
                  )}
                </div>
              )}
            </div>
          </section>
        );
      })}
    </>
  );
}
