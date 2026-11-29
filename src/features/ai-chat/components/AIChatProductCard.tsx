import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingCart, ExternalLink, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { useAddToCart } from '@/features/cart/hooks/useAddToCart';
import {
  formatProductPrice,
  getCategorySvgPlaceholder,
} from '@/features/catalog/utils/productImageResolver';
import type { ProductCardData } from '../types/chatTypes';

interface AIChatProductCardProps {
  product: ProductCardData;
}

export const AIChatProductCard: React.FC<AIChatProductCardProps> = ({ product }) => {
  const [imageError, setImageError] = useState(false);
  const addToCartMutation = useAddToCart();
  const isAdding = addToCartMutation.isPending;

  const fallbackUrl = getCategorySvgPlaceholder(product.category, product.name);
  const displayImage = !imageError && product.imageUrl ? product.imageUrl : fallbackUrl;
  const detailUrl = `/products/${product.id}`;

  return (
    <div
      data-testid={`ai-product-card-${product.id}`}
      className="flex flex-col overflow-hidden rounded-xl border border-border/80 bg-card/90 shadow-xs transition-all hover:border-brand-indigo/50 hover:shadow-sm"
    >
      {/* Product Image & Badges */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-muted/40">
        <Link to={detailUrl} tabIndex={-1} aria-hidden="true" className="block h-full w-full">
          <img
            src={displayImage}
            alt={product.name}
            onError={() => setImageError(true)}
            className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
            loading="lazy"
          />
        </Link>

        {/* Category Pill */}
        {product.category && (
          <div className="absolute top-1.5 left-1.5">
            <Badge
              variant="secondary"
              className="text-[9px] px-1.5 py-0.2 font-medium bg-background/85 backdrop-blur-xs border border-border/60"
            >
              {product.category}
            </Badge>
          </div>
        )}

        {/* Out of Stock Overlay */}
        {!product.inStock && (
          <div className="absolute inset-0 flex items-center justify-center bg-background/70 backdrop-blur-[1px]">
            <Badge variant="destructive" className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5">
              Out of Stock
            </Badge>
          </div>
        )}
      </div>

      {/* Product Content */}
      <div className="flex flex-col justify-between flex-1 p-2.5 space-y-2">
        <div className="space-y-0.5">
          <div className="flex items-center justify-between text-[9px] text-muted-foreground font-mono">
            <span>SKU: {product.sku}</span>
            {product.inStock ? (
              <span className="text-emerald-500 font-sans font-medium">{product.stockQuantity} in stock</span>
            ) : (
              <span className="text-destructive font-sans font-medium">Out of stock</span>
            )}
          </div>
          <Link
            to={detailUrl}
            className="font-semibold text-xs text-foreground hover:text-brand-indigo transition-colors line-clamp-1"
            title={product.name}
          >
            {product.name}
          </Link>
          {product.description && (
            <p className="text-[10px] text-muted-foreground line-clamp-1 leading-tight">
              {product.description}
            </p>
          )}
        </div>

        {/* Price & Action Row */}
        <div className="flex items-center justify-between gap-1.5 pt-1.5 border-t border-border/50">
          <span className="text-xs font-bold text-foreground">
            {formatProductPrice(product.price)}
          </span>

          <div className="flex items-center gap-1">
            <Link
              to={detailUrl}
              className="inline-flex items-center justify-center h-6 w-6 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
              title="View Product"
              aria-label={`View ${product.name}`}
            >
              <ExternalLink className="h-3 w-3" />
            </Link>

            <Button
              type="button"
              size="sm"
              variant="gradient"
              data-testid={`ai-add-to-cart-${product.id}`}
              disabled={!product.inStock || isAdding}
              onClick={() => {
                if (isAdding || !product.inStock) return;
                addToCartMutation.mutate({ productId: product.id, quantity: 1 });
              }}
              className="h-6 px-2 text-[10px] font-medium rounded-lg shrink-0"
            >
              {isAdding ? (
                <>
                  <Loader2 className="h-2.5 w-2.5 mr-1 animate-spin shrink-0" />
                  <span>Adding...</span>
                </>
              ) : (
                <>
                  <ShoppingCart className="h-2.5 w-2.5 mr-1 shrink-0" />
                  <span>Add to Cart</span>
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
