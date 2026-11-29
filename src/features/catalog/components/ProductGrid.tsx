import React from 'react';
import { AlertCircle, RefreshCw, ShoppingBag } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { CatalogProductCard } from './CatalogProductCard';
import { ProductCardSkeleton } from './ProductCardSkeleton';
import type { ProductResponse } from '../types/catalogTypes';

export interface ProductGridProps {
  products?: ProductResponse[];
  isLoading?: boolean;
  isError?: boolean;
  errorMessage?: string;
  onRetry?: () => void;
  onResetFilters?: () => void;
  skeletonCount?: number;
  className?: string;
}

/**
 * ProductGrid Component
 * Responsive grid displaying catalog items across mobile, tablet, and desktop viewports.
 * Manages loading skeletons, empty state, error states with retry, and success item grids.
 */
export const ProductGrid: React.FC<ProductGridProps> = ({
  products = [],
  isLoading = false,
  isError = false,
  errorMessage = 'Failed to load products. Please check your connection and try again.',
  onRetry,
  onResetFilters,
  skeletonCount = 8,
  className = '',
}) => {
  // 1. Loading State: Render responsive skeleton grid
  if (isLoading) {
    return (
      <div
        className={`grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 ${className}`}
        aria-busy="true"
        aria-label="Loading products"
      >
        {Array.from({ length: skeletonCount }).map((_, index) => (
          <ProductCardSkeleton key={`skeleton-${index}`} />
        ))}
      </div>
    );
  }

  // 2. Error State: Render honest error alert with retry
  if (isError) {
    return (
      <div
        className="flex flex-col items-center justify-center p-10 text-center rounded-2xl border border-destructive/20 bg-destructive/5 space-y-4 my-8"
        role="alert"
      >
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
          <AlertCircle className="h-6 w-6" />
        </div>
        <div className="space-y-1 max-w-md">
          <h3 className="text-lg font-bold text-foreground">Unable to Load Products</h3>
          <p className="text-sm text-muted-foreground">{errorMessage}</p>
        </div>
        {onRetry && (
          <Button
            onClick={onRetry}
            variant="outline"
            className="gap-2 border-destructive/30 hover:bg-destructive/10 text-destructive"
          >
            <RefreshCw className="h-4 w-4" />
            <span>Try Again</span>
          </Button>
        )}
      </div>
    );
  }

  // 3. Empty State: No products match current filters
  if (products.length === 0) {
    return (
      <div
        className="flex flex-col items-center justify-center p-12 text-center rounded-2xl border border-border bg-card space-y-4 my-8"
        data-testid="catalog-empty-state"
      >
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <ShoppingBag className="h-7 w-7" />
        </div>
        <div className="space-y-1.5 max-w-md">
          <h3 className="text-lg font-bold text-foreground">No Products Found</h3>
          <p className="text-sm text-muted-foreground">
            We couldn't find any products matching your current filters or search query.
          </p>
        </div>
        {onResetFilters && (
          <Button onClick={onResetFilters} variant="secondary" size="sm" className="mt-2">
            Reset Filters
          </Button>
        )}
      </div>
    );
  }

  // 4. Success Grid State
  return (
    <div
      className={`grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 ${className}`}
      data-testid="product-grid"
    >
      {products.map((product) => (
        <CatalogProductCard key={product.id} product={product} />
      ))}
    </div>
  );
};
