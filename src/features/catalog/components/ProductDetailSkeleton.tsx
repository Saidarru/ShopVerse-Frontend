import React from 'react';
import { Skeleton } from '@/components/ui/Skeleton';

export interface ProductDetailSkeletonProps {
  className?: string;
}

/**
 * ProductDetailSkeleton Component
 * Layout-matched skeleton for ProductDetailPage to eliminate Cumulative Layout Shift (CLS).
 */
export const ProductDetailSkeleton: React.FC<ProductDetailSkeletonProps> = ({ className = '' }) => {
  return (
    <div
      className={`grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 py-6 ${className}`}
      aria-hidden="true"
      data-testid="product-detail-skeleton"
    >
      {/* 1. Left Visual Media Skeleton (~55% width on desktop) */}
      <div className="lg:col-span-7 flex flex-col space-y-4">
        <Skeleton className="aspect-square w-full rounded-2xl" />
        <div className="flex gap-3">
          <Skeleton className="h-16 w-16 rounded-xl" />
          <Skeleton className="h-16 w-16 rounded-xl" />
          <Skeleton className="h-16 w-16 rounded-xl" />
        </div>
      </div>

      {/* 2. Right Buy-Box & Specifications Skeleton (~45% width on desktop) */}
      <div className="lg:col-span-5 flex flex-col justify-between space-y-6">
        <div className="space-y-4">
          {/* Breadcrumb Skeleton */}
          <div className="flex gap-2">
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-3 w-4" />
            <Skeleton className="h-3 w-24" />
          </div>

          {/* Title & SKU Skeleton */}
          <div className="space-y-2">
            <Skeleton className="h-8 w-4/5" />
            <Skeleton className="h-4 w-32" />
          </div>

          {/* Price & Stock Skeleton */}
          <div className="flex items-center gap-4 py-2">
            <Skeleton className="h-9 w-28" />
            <Skeleton className="h-6 w-20 rounded-full" />
          </div>

          {/* Description Lines */}
          <div className="space-y-2 pt-2 border-t border-border/40">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-3/4" />
          </div>
        </div>

        {/* Quantity & CTA Skeleton */}
        <div className="space-y-4 pt-6 border-t border-border/50">
          <div className="flex items-center gap-4">
            <Skeleton className="h-10 w-28 rounded-xl" />
            <Skeleton className="h-11 flex-1 rounded-xl" />
          </div>
          <Skeleton className="h-10 w-full rounded-xl" />
        </div>
      </div>
    </div>
  );
};
