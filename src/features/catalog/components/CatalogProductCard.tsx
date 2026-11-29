import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import {
  formatProductPrice,
  getCategorySvgPlaceholder,
  getCategoryTheme,
} from '../utils/productImageResolver';
import type { ProductResponse } from '../types/catalogTypes';

export interface CatalogProductCardProps {
  product: ProductResponse;
  className?: string;
}

/**
 * CatalogProductCard Component
 * Displays a single product in the catalog grid with neutral visual, authoritative USD price,
 * physical stock availability badge, and navigation link to details view.
 *
 * Invariants:
 * - Does not invent mock product images or fake ratings.
 * - Displays prices and stock counts derived strictly from backend ProductResponse.
 * - Renders consistent aspect-square media with graceful SVG fallback.
 */
export const CatalogProductCard: React.FC<CatalogProductCardProps> = ({
  product,
  className = '',
}) => {
  const [imageError, setImageError] = useState(false);
  const theme = getCategoryTheme(product.category);
  const placeholderUrl = getCategorySvgPlaceholder(product.category, product.name);

  const isOutOfStock = product.stockQuantity === 0;
  const isLowStock = product.stockQuantity > 0 && product.stockQuantity <= 5;

  return (
    <article
      className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-border bg-card p-4 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:shadow-primary/5 focus-within:ring-2 focus-within:ring-primary ${className}`}
      aria-labelledby={`product-title-${product.id}`}
    >
      {/* Top Media Container with Neutral Category Visual */}
      <div className="relative mb-3.5 aspect-square w-full overflow-hidden rounded-xl bg-muted/30">
        <img
          src={imageError ? placeholderUrl : placeholderUrl}
          alt={product.name}
          loading="lazy"
          onError={() => setImageError(true)}
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
        />

        {/* Category Pill Tag */}
        <div className="absolute left-3 top-3 z-10 flex flex-col gap-1.5">
          <Badge
            variant="secondary"
            className="border border-border/60 bg-background/90 text-xs font-semibold backdrop-blur-md"
          >
            {theme.label}
          </Badge>
        </div>

        {/* Stock Badge Overlay */}
        <div className="absolute right-3 top-3 z-10">
          {isOutOfStock ? (
            <Badge variant="destructive" className="font-semibold shadow-sm text-xs">
              Out of Stock
            </Badge>
          ) : isLowStock ? (
            <Badge
              variant="outline"
              className="border-amber-500/50 bg-amber-500/10 text-amber-600 dark:text-amber-400 font-semibold text-xs backdrop-blur-md"
            >
              Only {product.stockQuantity} left
            </Badge>
          ) : (
            <Badge
              variant="outline"
              className="border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-semibold text-xs backdrop-blur-md"
            >
              In Stock
            </Badge>
          )}
        </div>
      </div>

      {/* Product Content Details */}
      <div className="flex flex-1 flex-col justify-between">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span className="font-mono tracking-wider">{product.sku}</span>
          </div>

          <h3
            id={`product-title-${product.id}`}
            className="text-base font-bold text-foreground line-clamp-1 group-hover:text-primary transition-colors"
            title={product.name}
          >
            <Link to={`/products/${product.id}`} className="focus:outline-none">
              {product.name}
            </Link>
          </h3>

          {product.description && (
            <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
              {product.description}
            </p>
          )}
        </div>

        {/* Bottom Price & Details Link */}
        <div className="mt-4 pt-3 border-t border-border/50 flex items-center justify-between">
          <div className="flex flex-col">
            <span className="text-[10px] uppercase font-semibold text-muted-foreground tracking-wider">
              Price
            </span>
            <span className="text-lg font-extrabold text-foreground tracking-tight">
              {formatProductPrice(product.price)}
            </span>
          </div>

          <Link to={`/products/${product.id}`}>
            <Button
              variant="ghost"
              size="sm"
              className="h-8 gap-1.5 text-xs font-semibold group/btn text-primary hover:text-primary hover:bg-primary/10"
              aria-label={`View details for ${product.name}`}
            >
              <span>View</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover/btn:translate-x-0.5" />
            </Button>
          </Link>
        </div>
      </div>
    </article>
  );
};
