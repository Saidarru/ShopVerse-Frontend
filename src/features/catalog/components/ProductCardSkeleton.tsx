import React from 'react';
import { Skeleton } from '@/components/ui/Skeleton';

export interface ProductCardSkeletonProps {
  className?: string;
}

/**
 * ProductCardSkeleton Component
 * Matches the layout and dimensions of CatalogProductCard to eliminate Cumulative Layout Shift (CLS).
 */
export const ProductCardSkeleton: React.FC<ProductCardSkeletonProps> = ({ className = '' }) => {
  return (
    <div
      className={`flex flex-col justify-between overflow-hidden rounded-2xl border border-border bg-card p-4 shadow-sm ${className}`}
      aria-hidden="true"
      data-testid="product-card-skeleton"
    >
      <div>
        {/* Media Placeholder */}
        <Skeleton className="mb-3.5 aspect-square w-full rounded-xl" />

        {/* SKU & Category Skeleton */}
        <div className="space-y-2">
          <Skeleton className="h-3 w-20" />
          <Skeleton className="h-5 w-3/4" />
          <Skeleton className="h-3.5 w-full" />
          <Skeleton className="h-3.5 w-2/3" />
        </div>
      </div>

      {/* Footer Price & Action Skeleton */}
      <div className="mt-4 pt-3 border-t border-border/50 flex items-center justify-between">
        <div className="space-y-1">
          <Skeleton className="h-2.5 w-10" />
          <Skeleton className="h-6 w-16" />
        </div>
        <Skeleton className="h-8 w-16 rounded-lg" />
      </div>
    </div>
  );
};
