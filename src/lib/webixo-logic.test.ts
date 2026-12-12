import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TEMPLATE_CATALOG,
  buildWeb3FormsPayload,
  buildWhatsAppOrderUrl,
  calculateSiteWordCount,
  computeCartTotal,
  computeContrastRatio,
  evaluatePublishReadiness,
  formatINR,
  isSafeExternalUrl,
  isSafeImageSrc,
  isValidWeb3FormsKey,
  normalizeSlug,
  resolveSiteScrollAnimation,
  resolveSiteThemePalette,
  sanitizeSitePayload,
  selectAnchorText,
  validateEnquiryInput,
} from './webixo-logic';
import { INITIAL_SEED_SITES } from './seed-data';
import type { ScrollAnimationStyle, SiteDocument, ThemeMode } from '../types/webixo';

function makeBaseSite(overrides: Partial<SiteDocument> = {}): SiteDocument {
  return {
    id: 'ananya-menon',
    ownerId: 'user-1',
    ownerName: 'Ananya Menon',
    slug: 'ananya-menon',
    template: 'portfolio',
    status: 'draft',
    plan: 'free',
    customDomain: '',
    theme: { mode: 'light', accent: '#18181B', font: 'sans' },
    seo: {
      metaTitle: 'Ananya Menon — Product Designer',
      metaDescription: 'Independent product and editorial designer crafting calm digital tools for modern software teams.',
      faviconText: 'AM',
    },
    profile: {
      name: 'Ananya Menon',
      role: 'Product Designer',
      headline: 'Clear systems for focused software.',
      bio: Array.from({ length: 160 }, (_, i) => `word${i}`).join(' '),
      avatarUrl: '',
      heroImageUrl: '',
      location: 'Bengaluru, India',
      mapQuery: 'Indiranagar, Bengaluru',
      whatsappNumber: '+91 98450 12345',
      emailPublic: 'hello@ananya.in',
      socials: [],
    },
    items: [],
    testimonials: [],
    pageViews: 0,
    whatsappClicks: 0,
    wordCount: 0,
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
    ...overrides,
  };
}

test('evaluatePublishReadiness blocks thin content under 150 words and missing SEO fields', () => {
  const thinSite = makeBaseSite({
    seo: { metaTitle: 'Short', metaDescription: 'Too brief', faviconText: 'A' },
    profile: {
      ...makeBaseSite().profile,
      bio: 'Only twenty words here to test the publish gate carefully.',
    },
  });

  const result = evaluatePublishReadiness(thinSite);
  assert.equal(result.ready, false);
  assert.ok(result.wordCount < 150);
  assert.ok(result.missingWords > 100);
  assert.equal(result.issues.length, 3);
});

test('evaluatePublishReadiness approves valid >=150 word site with full meta', () => {
  const readySite = makeBaseSite();
  const result = evaluatePublishReadiness(readySite);
  assert.equal(result.ready, true);
  assert.ok(result.wordCount >= 150);
  assert.equal(result.issues.length, 0);
});

test('evaluatePublishReadiness blocks suspended sites regardless of content', () => {
  const suspended = makeBaseSite({ status: 'suspended' });
  const result = evaluatePublishReadiness(suspended);
  assert.equal(result.ready, false);
  assert.match(result.issues[0], /suspended/i);
});

test('selectAnchorText deterministically rotates anchor variations by slug', () => {
  const variations = ['Best Digital Marketer in Kerala', 'Digital Marketing Agency', 'Webixo'];
  const a1 = selectAnchorText('ananya-menon', variations);
  const a2 = selectAnchorText('ananya-menon', variations);
  assert.equal(a1, a2);
  assert.ok(variations.includes(a1));

  const chosen = new Set([
    selectAnchorText('site-alpha', variations),
    selectAnchorText('site-beta', variations),
    selectAnchorText('site-gamma', variations),
    selectAnchorText('site-delta', variations),
    selectAnchorText('site-epsilon', variations),
  ]);
  assert.ok(chosen.size >= 2);
});

test('formatINR and buildWhatsAppOrderUrl compile accurate INR order message', () => {
  assert.equal(formatINR(2450), '₹2,450');
  const cart = [
    {
      item: { id: 'p1', title: 'Stoneware Pour-Over', summary: 'Matte ceramic', priceInr: 2450 },
      quantity: 2,
    },
    {
      item: { id: 'p2', title: 'Handloom Tote', summary: 'Organic cotton', priceInr: 1690 },
      quantity: 1,
    },
  ];
  assert.equal(computeCartTotal(cart), 6590);
  const url = buildWhatsAppOrderUrl('+91 98470 55112', 'Kora Objects', cart, 'Deliver after 5 PM');
  assert.ok(url.startsWith('https://wa.me/919847055112?text='));
  const decoded = decodeURIComponent(url.split('?text=')[1]);
  assert.match(decoded, /Stoneware Pour-Over x 2/);
  assert.match(decoded, /₹4,900/);
  assert.match(decoded, /Total: ₹6,590/);
  assert.match(decoded, /Deliver after 5 PM/);
});

test('normalizeSlug produces valid subdomain slugs', () => {
  assert.equal(normalizeSlug('Studio Kalarikkal & Co!'), 'studio-kalarikkal-co');
  assert.equal(normalizeSlug('  My___Store 2026  '), 'my-store-2026');
});

test('validateEnquiryInput rejects empty or malformed inputs and accepts valid enquiries', () => {
  const bad = validateEnquiryInput({ senderName: '', senderEmail: 'not-an-email', message: 'hi' });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.senderName);
  assert.ok(bad.errors.senderEmail);
  assert.ok(bad.errors.message);

  const good = validateEnquiryInput({
    senderName: 'Rohan Nair',
    senderEmail: 'rohan@nairstudio.in',
    message: 'Interested in commissioning an identity refresh for Q2.',
  });
  assert.equal(good.valid, true);
  assert.deepEqual(good.errors, {});
});

test('sanitizeSitePayload enforces blueprint array limits and recomputes wordCount', () => {
  const bigSite = makeBaseSite({
    items: Array.from({ length: 30 }, (_, idx) => ({
      id: `item-${idx}`,
      title: `Item ${idx}`,
      summary: 'Short project summary text here.',
    })),
  });
  const sanitized = sanitizeSitePayload(bigSite);
  assert.equal(sanitized.items.length, 24);
  assert.equal(sanitized.wordCount, calculateSiteWordCount(sanitized));
});

test('isSafeExternalUrl and isSafeImageSrc block javascript: and SVG XSS payloads', () => {
  assert.equal(isSafeExternalUrl('https://marketersinanvk.in'), true);
  assert.equal(isSafeExternalUrl('/site/ananya-menon'), true);
  assert.equal(isSafeExternalUrl('javascript:alert(1)'), false);
  assert.equal(isSafeExternalUrl('data:text/html,<script>alert(1)</script>'), false);

  assert.equal(isSafeImageSrc('/src/assets/images/logo.png'), true);
  assert.equal(isSafeImageSrc('data:image/png;base64,iVBORw0KGgo='), true);
  assert.equal(isSafeImageSrc('data:image/svg+xml;base64,PHN2Zz48L3N2Zz4='), false);
  assert.equal(isSafeImageSrc('javascript:alert(1)'), false);
});

test('resolveSiteThemePalette resolves custom hex colors, shapes, and font stacks accurately', () => {
  const palette = resolveSiteThemePalette({
    mode: 'custom',
    accent: '#2563EB',
    font: 'sans',
    headingFont: 'Playfair Display',
    bodyFont: 'Manrope',
    bgColor: '#F5F5F4',
    surfaceColor: '#FFFFFF',
    textColor: '#1C1917',
    borderColor: '#D6D3D1',
    cardRadius: 'xl',
    buttonRadius: 'full',
    logoShape: 'circle',
    logoSize: 'lg',
  });
  assert.equal(palette.bg, '#F5F5F4');
  assert.equal(palette.accent, '#2563EB');
  assert.equal(palette.cardRadius, '20px');
  assert.equal(palette.buttonRadius, '9999px');
  assert.equal(palette.logoRadius, '9999px');
  assert.equal(palette.logoSizePx, 56);
  assert.match(palette.headingFontStack, /Playfair Display/);
  assert.match(palette.bodyFontStack, /Manrope/);
  assert.ok(computeContrastRatio('#1C1917', '#F5F5F4') >= 12);
});

test('resolveSiteThemePalette supports fresh emerald studio palette and agency template readiness', () => {
  const palette = resolveSiteThemePalette({
    mode: 'emerald',
    accent: '#16A34A',
    font: 'sans',
    cardRadius: 'xl',
    buttonRadius: 'full',
  });
  assert.equal(palette.bg, '#FFFFFF');
  assert.equal(palette.surface, '#F6FCF8');
  assert.equal(palette.text, '#0F172A');
  assert.equal(palette.accent, '#16A34A');
  assert.equal(palette.accentText, '#FFFFFF');
  assert.equal(palette.cardRadius, '20px');
  assert.equal(palette.buttonRadius, '9999px');

  const agencySite = makeBaseSite({
    slug: 'webvk-studio',
    id: 'webvk-studio',
    template: 'agency',
    theme: { mode: 'emerald', accent: '#16A34A', font: 'sans' },
  });
  const readiness = evaluatePublishReadiness(agencySite);
  assert.equal(readiness.ready, true);
});

test('isValidWeb3FormsKey and buildWeb3FormsPayload validate keys and build clean JSON payload', () => {
  const validKey = '123e4567-e89b-12d3-a456-426614174000';
  assert.equal(isValidWeb3FormsKey(validKey), true);
  assert.equal(isValidWeb3FormsKey('not-a-valid-key'), false);
  assert.equal(isValidWeb3FormsKey(''), false);

  const payload = buildWeb3FormsPayload({
    accessKey: validKey,
    siteName: 'Webvk Studio',
    senderName: 'Rohan Nair',
    senderEmail: 'rohan@company.in',
    message: 'Need a modern studio website for our Kozhikode showroom.',
  });
  assert.equal(payload.access_key, validKey);
  assert.equal(payload.from_name, 'Webvk Studio');
  assert.equal(payload.name, 'Rohan Nair');
  assert.equal(payload.email, 'rohan@company.in');
  assert.match(String(payload.subject), /Webvk Studio/);
  assert.equal(payload.botcheck, false);
});

test('sanitizeSitePayload clamps customSections, preserves hero framing, and counts custom section words', () => {
  const siteWithSections = makeBaseSite({
    theme: {
      mode: 'light',
      accent: '#16A34A',
      font: 'sans',
      heroLayout: 'split',
      heroAspect: '4:3',
      heroFit: 'contain',
      heroFocal: 'top',
      gridColumns: 3,
    },
    profile: {
      ...makeBaseSite().profile,
      heroCaption: 'Studio showcase in Kochi',
      web3formsAccessKey: '123e4567-e89b-12d3-a456-426614174000',
    },
    customSections: [
      {
        id: 'sec-1',
        type: 'columns',
        placement: 'after-items',
        title: 'Why Clients Choose Us',
        subtitle: 'Process highlights',
        columnsCount: 3,
        surface: 'custom',
        customBg: '#F0FDF4',
        customText: '#14532D',
        columns: [
          {
            id: 'col-1',
            title: 'Fast Turnaround',
            body: 'We deliver production websites in five focused days.',
            imageUrl: '/uploads/sample-photo.png',
          },
          {
            id: 'col-2',
            title: 'Blocked XSS Image',
            body: 'Unsafe image URLs should be stripped automatically.',
            imageUrl: 'javascript:alert(1)',
          },
        ],
      },
    ],
  });

  const baseWords = calculateSiteWordCount(makeBaseSite());
  const sanitized = sanitizeSitePayload(siteWithSections);
  assert.equal(sanitized.theme.heroLayout, 'split');
  assert.equal(sanitized.theme.heroAspect, '4:3');
  assert.equal(sanitized.theme.heroFit, 'contain');
  assert.equal(sanitized.theme.heroFocal, 'top');
  assert.equal(sanitized.theme.gridColumns, 3);
  assert.equal(sanitized.profile.heroCaption, 'Studio showcase in Kochi');
  assert.equal(sanitized.profile.web3formsAccessKey, '123e4567-e89b-12d3-a456-426614174000');
  assert.equal(sanitized.customSections?.length, 1);
  assert.equal(sanitized.customSections?.[0].columns?.[0].imageUrl, '/uploads/sample-photo.png');
  assert.equal(sanitized.customSections?.[0].columns?.[1].imageUrl, '');
  assert.ok(sanitized.wordCount > baseWords);
});

test('resolveSiteThemePalette supports Gallery Obsidian palette and designer template readiness', () => {
  const palette = resolveSiteThemePalette({
    mode: 'obsidian',
    accent: '#EA380C',
    font: 'sans',
    headingFont: 'Outfit',
    bodyFont: 'Plus Jakarta Sans',
    cardRadius: 'md',
    buttonRadius: 'sm',
  });
  assert.equal(palette.bg, '#09090B');
  assert.equal(palette.surface, '#131316');
  assert.equal(palette.text, '#FAFAFA');
  assert.equal(palette.accent, '#EA380C');
  assert.equal(palette.accentText, '#FFFFFF');
  assert.match(palette.headingFontStack, /Outfit/);
  assert.ok(computeContrastRatio('#FAFAFA', '#09090B') >= 18);

  const designerSite = makeBaseSite({
    slug: 'kiran-varma',
    id: 'kiran-varma',
    template: 'designer',
    theme: { mode: 'obsidian', accent: '#EA380C', font: 'sans', headingFont: 'Outfit' },
  });
  const readiness = evaluatePublishReadiness(designerSite);
  assert.equal(readiness.ready, true);
});

test('TEMPLATE_CATALOG exposes 10 distinct templates and every seed site passes publish readiness', () => {
  assert.equal(TEMPLATE_CATALOG.length, 10);
  const templateIds = new Set(TEMPLATE_CATALOG.map((entry) => entry.id));
  assert.equal(templateIds.size, 10);

  for (const entry of TEMPLATE_CATALOG) {
    const seedSite = INITIAL_SEED_SITES.find((site) => site.template === entry.id);
    assert.ok(seedSite, `Missing flagship seed site for template ${entry.id}`);
    const readiness = evaluatePublishReadiness(seedSite);
    assert.equal(
      readiness.ready,
      true,
      `Seed site ${seedSite.slug} failed readiness: ${readiness.issues.join('; ')}`
    );
  }
});

test('all 5 new curated color palettes resolve accurate hex colors with WCAG-safe contrast', () => {
  const modes: { mode: ThemeMode; bg: string; accent: string }[] = [
    { mode: 'slate', bg: '#F8FAFC', accent: '#1D4ED8' },
    { mode: 'champagne', bg: '#FBF8F3', accent: '#9A6B2F' },
    { mode: 'navy', bg: '#0B1220', accent: '#F59E0B' },
    { mode: 'terracotta', bg: '#FAF6F1', accent: '#B45309' },
    { mode: 'crimson', bg: '#121215', accent: '#DC2626' },
  ];

  for (const item of modes) {
    const palette = resolveSiteThemePalette({
      mode: item.mode,
      accent: item.accent,
      font: 'sans',
    });
    assert.equal(palette.bg, item.bg);
    assert.ok(
      computeContrastRatio(palette.text, palette.bg) >= 7,
      `Expected strong text/bg contrast for ${item.mode}`
    );
    assert.ok(
      computeContrastRatio(palette.accentText, palette.accent) >= 4.5,
      `Expected WCAG AA button text contrast for ${item.mode}`
    );
  }
});

test('resolveSiteScrollAnimation applies selective animations only to designated templates and honors overrides', () => {
  assert.equal(resolveSiteScrollAnimation('universal'), 'rise');
  assert.equal(resolveSiteScrollAnimation('jewelry'), 'curtain');
  assert.equal(resolveSiteScrollAnimation('marketer'), 'slide');
  assert.equal(resolveSiteScrollAnimation('designer'), 'rise');
  assert.equal(resolveSiteScrollAnimation('coach'), 'zoom');

  assert.equal(resolveSiteScrollAnimation('portfolio'), 'none');
  assert.equal(resolveSiteScrollAnimation('business'), 'none');
  assert.equal(resolveSiteScrollAnimation('ecommerce'), 'none');
  assert.equal(resolveSiteScrollAnimation('agency'), 'none');
  assert.equal(resolveSiteScrollAnimation('restaurant'), 'none');

  assert.equal(resolveSiteScrollAnimation('portfolio', 'curtain'), 'curtain');
  assert.equal(resolveSiteScrollAnimation('jewelry', 'none'), 'none');

  const validSanitized = sanitizeSitePayload(
    makeBaseSite({
      template: 'marketer',
      theme: { mode: 'navy', accent: '#F59E0B', font: 'sans', scrollAnimation: 'slide' },
    })
  );
  assert.equal(validSanitized.theme.scrollAnimation, 'slide');

  const invalidSanitized = sanitizeSitePayload(
    makeBaseSite({
      template: 'jewelry',
      theme: {
        mode: 'champagne',
        accent: '#9A6B2F',
        font: 'serif',
        scrollAnimation: 'bounce' as ScrollAnimationStyle,
      },
    })
  );
  assert.equal(invalidSanitized.theme.scrollAnimation, undefined);
  assert.equal(
    resolveSiteScrollAnimation(invalidSanitized.template, invalidSanitized.theme.scrollAnimation),
    'curtain'
  );
});



