import React, { useMemo, useState, useEffect } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import { Info, Search, X } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { useProducts } from '@/features/catalog/hooks/useProducts';
import { ProductGrid } from '@/features/catalog/components/ProductGrid';
import { CategoryFilterBar } from '@/features/catalog/components/CategoryFilterBar';
import { CatalogSortSelect } from '@/features/catalog/components/CatalogSortSelect';
import { CatalogPagination } from '@/features/catalog/components/CatalogPagination';
import {
  getCategoryTheme,
  slugToCategory,
} from '@/features/catalog/utils/productImageResolver';
import type { ProductSortOption } from '@/features/catalog/types/catalogTypes';
import { ROUTES } from '@/routes';

/**
 * CatalogPage Component
 * Public catalog discovery experience mounted at /catalog and /category/:slug.
 *
 * ARCHITECTURAL INVARIANTS:
 * - Publicly accessible without authentication.
 * - Server handles sorting, pagination, and category filtering.
 * - Free-text keyword search is explicitly restricted to currently loaded page results.
 * - Renders a transparent user notification regarding search scope limitations.
 * - No fake product fallbacks; API failure produces an honest RFC 7807 error banner.
 */
export const CatalogPage: React.FC = () => {
  const { slug } = useParams<{ slug?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  // 1. Resolve State from URL Parameters
  const page = parseInt(searchParams.get('page') || '0', 10);
  const sort = (searchParams.get('sort') || 'createdAt,desc') as ProductSortOption;
  const urlCategory = searchParams.get('category');
  const routeCategory = slug ? slugToCategory(slug) : undefined;
  const activeCategory = urlCategory || routeCategory || '';

  const initialSearch = searchParams.get('q') || '';
  const [searchInput, setSearchInput] = useState(initialSearch);
  const [activeSearchTerm, setActiveSearchTerm] = useState(initialSearch);

  // Sync search input if URL changes externally
  useEffect(() => {
    const q = searchParams.get('q') || '';
    setSearchInput(q);
    setActiveSearchTerm(q);
  }, [searchParams]);

  // 2. TanStack Query Fetching from Gateway
  const { data, isLoading, isError, error, refetch } = useProducts({
    page: isNaN(page) || page < 0 ? 0 : page,
    size: 20,
    sort,
    category: activeCategory,
  });

  // 3. Dynamic Category Extraction from live catalog items (case-insensitive dedup)
  const categories = useMemo(() => {
    const fetchedCategories = data?.content?.map((p) => p.category) || [];
    const seenLower = new Set<string>();
    const unique: string[] = [];

    for (const raw of fetchedCategories) {
      if (!raw) continue;
      const lower = raw.toLowerCase();
      if (!seenLower.has(lower)) {
        seenLower.add(lower);
        unique.push(raw);
      }
    }

    if (activeCategory && !seenLower.has(activeCategory.toLowerCase())) {
      unique.push(activeCategory);
    }

    return unique;
  }, [data?.content, activeCategory]);

  // 4. Client-Side Keyword Filter Restricted to Loaded Page Results
  const filteredProducts = useMemo(() => {
    if (!data?.content) return [];
    if (!activeSearchTerm.trim()) return data.content;

    const term = activeSearchTerm.trim().toLowerCase();
    return data.content.filter((product) => {
      const matchName = product.name.toLowerCase().includes(term);
      const matchDesc = product.description
        ? product.description.toLowerCase().includes(term)
        : false;
      const matchSku = product.sku.toLowerCase().includes(term);
      return matchName || matchDesc || matchSku;
    });
  }, [data?.content, activeSearchTerm]);

  // 5. URL Query Synchronization Handlers
  const handleCategorySelect = (category: string) => {
    const newParams = new URLSearchParams();
    if (category) {
      newParams.set('category', category);
    }
    searchParams.forEach((val, key) => {
      if (key !== 'category' && key !== 'page') {
        newParams.set(key, val);
      }
    });
    newParams.set('page', '0'); // Reset to first page
    // Navigate to /catalog with updated params to safely clear :slug route if present
    navigate({
      pathname: ROUTES.CATALOG.ROOT,
      search: newParams.toString(),
    });
  };

  const handleSortChange = (newSort: ProductSortOption) => {
    const newParams = new URLSearchParams(searchParams);
    newParams.set('sort', newSort);
    newParams.set('page', '0');
    setSearchParams(newParams);
  };

  const handlePageChange = (newPage: number) => {
    const newParams = new URLSearchParams(searchParams);
    newParams.set('page', String(newPage));
    setSearchParams(newParams);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchInput.trim();
    setActiveSearchTerm(trimmed);

    const newParams = new URLSearchParams(searchParams);
    if (trimmed) {
      newParams.set('q', trimmed);
    } else {
      newParams.delete('q');
    }
    setSearchParams(newParams);
  };

  const handleClearSearch = () => {
    setSearchInput('');
    setActiveSearchTerm('');
    const newParams = new URLSearchParams(searchParams);
    newParams.delete('q');
    setSearchParams(newParams);
  };

  const handleResetFilters = () => {
    setSearchInput('');
    setActiveSearchTerm('');
    navigate({
      pathname: ROUTES.CATALOG.ROOT,
      search: '',
    });
  };

  // 6. Header Theme Resolution
  const activeTheme = getCategoryTheme(activeCategory);
  const pageTitle = activeCategory
    ? `${activeTheme.label}`
    : 'Products';

  return (
    <div className="container mx-auto px-4 py-8 max-w-7xl space-y-6">
      {/* 1. Header Banner & Search Controls */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-border/60">
        <div>
          <h1
            className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight"
            aria-label={activeCategory ? `${activeTheme.label} Catalog` : 'Product Catalog'}
          >
            {pageTitle}
          </h1>
          <p className="text-sm text-muted-foreground mt-1 max-w-xl">
            Explore authentic products with real-time stock availability, verified specifications,
            and authoritative pricing.
          </p>
        </div>

        {/* Loaded-Results Keyword Search Form */}
        <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 w-full md:w-auto">
          <div className="relative w-full sm:w-72">
            <Input
              type="text"
              placeholder="Search loaded results..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="pl-9 pr-8 h-9 text-xs"
              aria-label="Filter loaded products by name or SKU"
            />
            <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            {searchInput && (
              <button
                type="button"
                onClick={handleClearSearch}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                aria-label="Clear search input"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <Button type="submit" variant="secondary" size="sm" className="h-9 px-3 text-xs shrink-0">
            Search
          </Button>
        </form>
      </div>

      {/* 2. Transparent Search Scope Advisory Notice */}
      {activeSearchTerm && (
        <div
          className="flex items-start sm:items-center justify-between gap-3 p-3 rounded-xl border border-primary/20 bg-primary/5 text-xs text-foreground"
          role="status"
          data-testid="search-scope-notice"
        >
          <div className="flex items-center gap-2">
            <Info className="h-4 w-4 text-primary shrink-0" />
            <span>
              Filtering loaded results on this page for{' '}
              <strong className="text-primary font-semibold">"{activeSearchTerm}"</strong>.
              <span className="text-muted-foreground hidden sm:inline ml-1">
                Full-catalog server-side search is planned as a future backend enhancement.
              </span>
            </span>
          </div>
          <button
            type="button"
            onClick={handleClearSearch}
            className="text-xs font-semibold text-primary hover:underline shrink-0"
          >
            Clear Filter
          </button>
        </div>
      )}

      {/* 3. Category Filter Pills & Sort Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">
        <CategoryFilterBar
          activeCategory={activeCategory}
          categories={categories}
          onSelectCategory={handleCategorySelect}
        />

        <div className="flex items-center justify-end shrink-0">
          <CatalogSortSelect value={sort} onChange={handleSortChange} />
        </div>
      </div>

      {/* 4. Product Grid Display */}
      <ProductGrid
        products={filteredProducts}
        isLoading={isLoading}
        isError={isError}
        errorMessage={
          error?.message ||
          'Failed to load products from server. Please verify gateway connectivity and try again.'
        }
        onRetry={() => refetch()}
        onResetFilters={handleResetFilters}
      />

      {/* 5. Pagination Navigation */}
      {data && (
        <CatalogPagination
          page={data.page}
          totalPages={data.totalPages}
          totalElements={data.totalElements}
          pageSize={data.size}
          isFirst={data.first}
          isLast={data.last}
          onPageChange={handlePageChange}
        />
      )}
    </div>
  );
};
