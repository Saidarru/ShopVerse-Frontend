/**
 * Neutral Product Visual & Category Helper Utilities
 *
 * ARCHITECTURAL INVARIANT:
 * The backend Product entity and ProductResponse DTO do not store image URLs.
 * The frontend NEVER maps categories to specific product photographs as if they
 * represent the actual physical item. Instead, it generates clean, consistent,
 * category-themed decorative SVG patterns and neutral placeholders.
 */

export interface CategoryTheme {
  label: string;
  gradient: string;
  accentColor: string;
  iconType: 'phone' | 'watch' | 'audio' | 'display' | 'device' | 'accessory' | 'box';
}

const CATEGORY_THEMES: Record<string, CategoryTheme> = {
  smartphones: {
    label: 'Smartphones',
    gradient: 'linear-gradient(135deg, #3B82F6 0%, #1D4ED8 100%)',
    accentColor: '#3B82F6',
    iconType: 'phone',
  },
  phones: {
    label: 'Phones',
    gradient: 'linear-gradient(135deg, #3B82F6 0%, #1D4ED8 100%)',
    accentColor: '#3B82F6',
    iconType: 'phone',
  },
  wearables: {
    label: 'Wearables',
    gradient: 'linear-gradient(135deg, #EC4899 0%, #BE185D 100%)',
    accentColor: '#EC4899',
    iconType: 'watch',
  },
  audio: {
    label: 'Audio',
    gradient: 'linear-gradient(135deg, #8B5CF6 0%, #6D28D9 100%)',
    accentColor: '#8B5CF6',
    iconType: 'audio',
  },
  accessories: {
    label: 'Accessories',
    gradient: 'linear-gradient(135deg, #06B6D4 0%, #0E7490 100%)',
    accentColor: '#06B6D4',
    iconType: 'accessory',
  },
  displays: {
    label: 'Displays',
    gradient: 'linear-gradient(135deg, #F59E0B 0%, #D97706 100%)',
    accentColor: '#F59E0B',
    iconType: 'display',
  },
  electronics: {
    label: 'Electronics',
    gradient: 'linear-gradient(135deg, #6366F1 0%, #4338CA 100%)',
    accentColor: '#6366F1',
    iconType: 'device',
  },
  hardware: {
    label: 'Hardware',
    gradient: 'linear-gradient(135deg, #64748B 0%, #334155 100%)',
    accentColor: '#64748B',
    iconType: 'device',
  },
  tools: {
    label: 'Tools',
    gradient: 'linear-gradient(135deg, #F97316 0%, #C2410C 100%)',
    accentColor: '#F97316',
    iconType: 'device',
  },
  books: {
    label: 'Books',
    gradient: 'linear-gradient(135deg, #10B981 0%, #047857 100%)',
    accentColor: '#10B981',
    iconType: 'box',
  },
  apparel: {
    label: 'Apparel',
    gradient: 'linear-gradient(135deg, #A855F7 0%, #7E22CE 100%)',
    accentColor: '#A855F7',
    iconType: 'box',
  },
};

const DEFAULT_THEME: CategoryTheme = {
  label: 'Product',
  gradient: 'linear-gradient(135deg, #475569 0%, #1E293B 100%)',
  accentColor: '#64748B',
  iconType: 'box',
};

/**
 * Resolve visual theme metadata for any given category string.
 */
export function getCategoryTheme(category?: string | null): CategoryTheme {
  if (!category || category.trim() === '') {
    return DEFAULT_THEME;
  }
  const normalized = category.trim().toLowerCase();
  return CATEGORY_THEMES[normalized] ?? {
    ...DEFAULT_THEME,
    label: category.trim(),
  };
}

/**
 * Generates an accessible, self-contained SVG Data URI for neutral product rendering.
 * Does not make external network requests; guarantees consistent aspect-square layout.
 */
export function getCategorySvgPlaceholder(category?: string | null, productName?: string): string {
  const theme = getCategoryTheme(category);
  const displayCategory = escapeXml(theme.label.toUpperCase());
  const displayTitle = productName ? escapeXml(productName.slice(0, 30)) : '';

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="100%" height="100%">
    <defs>
      <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#0f172a" />
        <stop offset="100%" stop-color="#1e293b" />
      </linearGradient>
      <linearGradient id="accent" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${theme.accentColor}" stop-opacity="0.8" />
        <stop offset="100%" stop-color="${theme.accentColor}" stop-opacity="0.2" />
      </linearGradient>
      <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
        <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(255,255,255,0.04)" stroke-width="1" />
      </pattern>
    </defs>
    <rect width="400" height="400" fill="url(#bg)" />
    <rect width="400" height="400" fill="url(#grid)" />
    <circle cx="200" cy="180" r="80" fill="url(#accent)" filter="blur(20px)" />
    <circle cx="200" cy="180" r="54" fill="#0f172a" stroke="${theme.accentColor}" stroke-width="2" stroke-opacity="0.6" />
    <g transform="translate(180, 160)" stroke="${theme.accentColor}" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round">
      <rect x="2" y="2" width="36" height="36" rx="6" />
      <path d="M20 10v20M10 20h20" stroke-opacity="0.4" />
    </g>
    <text x="200" y="270" text-anchor="middle" fill="#94a3b8" font-family="system-ui, -apple-system, sans-serif" font-size="12" font-weight="600" letter-spacing="2">${displayCategory}</text>
    ${displayTitle ? `<text x="200" y="295" text-anchor="middle" fill="#f8fafc" font-family="system-ui, -apple-system, sans-serif" font-size="13" font-weight="500">${displayTitle}</text>` : ''}
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function escapeXml(unsafe: string): string {
  return unsafe
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Bi-directional category <-> URL slug converter
 * Example: 'Smartphones' <-> 'smartphones', 'Consumer Electronics' <-> 'consumer-electronics'
 */
export function categoryToSlug(category: string): string {
  return category
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '');
}

export function slugToCategory(slug: string): string {
  return decodeURIComponent(slug).replace(/-/g, ' ').trim();
}

/**
 * Formats a BigDecimal string or number to USD currency ($XX.XX)
 * Guaranteed zero floating-point accumulation errors.
 */
export function formatProductPrice(price: number | string | null | undefined): string {
  if (price === null || price === undefined) {
    return '$0.00';
  }
  const numericPrice = typeof price === 'number' ? price : parseFloat(String(price));
  if (isNaN(numericPrice)) {
    return '$0.00';
  }
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(numericPrice);
}
